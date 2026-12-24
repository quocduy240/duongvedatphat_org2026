import { Hono } from 'hono';
import { AdminUseCases } from '../../application/adminUseCases';
import {
  DepartureCrmUseCases,
  type CloneDepartureInput,
} from '../../application/departureCrmUseCases';
import {
  GenerateVietQrUseCase,
  HandlePaymentWebhookUseCase,
} from '../../application/paymentUseCases';
import { DomainError } from '../../application/publicUseCases';
import { GoogleSheetsUseCases } from '../../application/googleSheetsUseCases';
import { SubscriberUseCases } from '../../application/subscriberUseCases';
import { BuildVisaPackUseCase } from '../../application/visaPackUseCases';
import {
  ADMIN_COOKIE_NAME,
  buildAdminSessionCookie,
  buildClearAdminSessionCookie,
  extractCookieValue,
  verifyAdminJwt,
} from '../../infrastructure/crypto/jwt';
import { isTrustedOrigin } from '../../infrastructure/http/securityHeaders';
import {
  buildOAuthStateCookie,
  resolveCanonicalAppBaseUrl,
} from '../../infrastructure/oauth/googleOAuth';
import type { WorkerAppEnv } from './types';

function getClientIp(request: Request): string | null {
  return (
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    null
  );
}

function isHttpsRequest(request: Request): boolean {
  const url = new URL(request.url);
  if (url.protocol === 'https:') return true;
  return request.headers.get('X-Forwarded-Proto') === 'https';
}

export interface AdminRouteFactories {
  buildAdminUseCases: (env: WorkerAppEnv['Bindings']) => AdminUseCases;
  buildVietQrUseCase: (env: WorkerAppEnv['Bindings']) => GenerateVietQrUseCase;
  buildPaymentWebhookUseCase: (env: WorkerAppEnv['Bindings']) => HandlePaymentWebhookUseCase;
  buildVisaPackUseCase: (env: WorkerAppEnv['Bindings']) => BuildVisaPackUseCase;
  buildDepartureCrmUseCases: (env: WorkerAppEnv['Bindings']) => DepartureCrmUseCases;
  buildSubscriberUseCases: (env: WorkerAppEnv['Bindings']) => SubscriberUseCases;
  buildGoogleSheetsUseCases: (env: WorkerAppEnv['Bindings']) => GoogleSheetsUseCases;
}

export function createAdminRoutes(factories: AdminRouteFactories) {
  const { buildAdminUseCases: buildUseCases } = factories;
  const app = new Hono<WorkerAppEnv>();

  // Enforce same-origin CSRF check on all cookie-based admin mutations
  app.use('*', async (c, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
      const canonicalBase = resolveCanonicalAppBaseUrl(c.env);
      if (!isTrustedOrigin(c.req.raw, canonicalBase)) {
        return c.json({ success: false, error: 'Origin không hợp lệ.' }, 403);
      }
    }
    await next();
  });

  // Publicly accessible auth status & login/bootstrap routes
  app.get('/auth/status', async (c) => {
    const uc = buildUseCases(c.env);
    const hasAdmin = await uc.hasAnyAdmin();
    const baseUrl = resolveCanonicalAppBaseUrl(c.env);
    const cookieToken = extractCookieValue(c.req.header('Cookie'), ADMIN_COOKIE_NAME);
    const session =
      cookieToken && c.env.JWT_SECRET
        ? await verifyAdminJwt(cookieToken, c.env.JWT_SECRET)
        : null;

    c.header('Cache-Control', 'no-store, max-age=0');
    return c.json({
      success: true,
      data: {
        has_admin: hasAdmin,
        authenticated: Boolean(session),
        google_oauth_enabled: uc.isGoogleOAuthConfigured(),
        google_auth_url_endpoint: '/api/v1/admin/auth/google/url',
        google_redirect_uri: `${baseUrl}/auth/callback`,
        admin: session
          ? { id: session.sub, email: session.email, full_name: session.name, role: session.role }
          : null,
      },
    });
  });

  app.get('/auth/google/url', async (c) => {
    const uc = buildUseCases(c.env);
    const baseUrl = resolveCanonicalAppBaseUrl(c.env);
    const redirectUri = `${baseUrl}/auth/callback`;
    const rawMode = (c.req.query('mode') ?? 'default').trim().toLowerCase();
    const mode: 'default' | 'silent' | 'select_account' =
      rawMode === 'silent'
        ? 'silent'
        : rawMode === 'select_account'
          ? 'select_account'
          : 'default';
    const loginHint = c.req.query('login_hint') ?? undefined;

    const { authorizeUrl, nonce } = await uc.startGoogleOAuthLogin(redirectUri, {
      mode,
      loginHint,
    });

    c.header('Cache-Control', 'no-store, max-age=0');
    c.header('Set-Cookie', buildOAuthStateCookie(nonce, isHttpsRequest(c.req.raw)));
    return c.json({
      success: true,
      data: {
        url: authorizeUrl,
        redirect_uri: redirectUri,
        mode,
      },
    });
  });

  app.post('/auth/setup', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as {
      email?: string;
      full_name?: string;
      password?: string;
    };
    const result = await uc.setupInitialAdmin(
      {
        email: body.email ?? '',
        full_name: body.full_name ?? '',
        password: body.password ?? '',
      },
      getClientIp(c.req.raw)
    );
    c.header('Set-Cookie', buildAdminSessionCookie(result.token, isHttpsRequest(c.req.raw)));
    return c.json({ success: true, data: { admin: result.admin } }, 201);
  });

  app.post('/auth/login', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as { email?: string; password?: string };
    const result = await uc.loginAdmin(
      { email: body.email ?? '', password: body.password ?? '' },
      getClientIp(c.req.raw)
    );

    if (result.requires_first_login_verification) {
      return c.json({
        success: true,
        data: {
          requires_first_login_verification: true,
          challenge_token: result.challenge_token,
          email_masked: result.email_masked,
          expires_in_minutes: result.expires_in_minutes,
          otp_skipped: result.otp_skipped === true,
        },
      });
    }

    c.header('Set-Cookie', buildAdminSessionCookie(result.token, isHttpsRequest(c.req.raw)));
    return c.json({
      success: true,
      data: {
        requires_first_login_verification: false,
        admin: result.admin,
      },
    });
  });

  app.post('/auth/complete-first-login', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as {
      challenge_token?: string;
      otp_code?: string;
      new_password?: string;
    };
    const result = await uc.completeFirstLogin(
      {
        challenge_token: body.challenge_token ?? '',
        otp_code: body.otp_code ?? '',
        new_password: body.new_password ?? '',
      },
      getClientIp(c.req.raw)
    );
    c.header('Set-Cookie', buildAdminSessionCookie(result.token, isHttpsRequest(c.req.raw)));
    return c.json({ success: true, data: { admin: result.admin } });
  });

  app.post('/auth/resend-otp', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as { challenge_token?: string };
    const data = await uc.resendFirstLoginOtp(body.challenge_token ?? '', getClientIp(c.req.raw));
    return c.json({ success: true, data });
  });

  app.post('/auth/logout', (c) => {
    c.header('Set-Cookie', buildClearAdminSessionCookie(isHttpsRequest(c.req.raw)));
    return c.json({ success: true });
  });

  // Guard all remaining /api/v1/admin/* routes with verified HttpOnly JWT Cookie (purpose = admin_session)
  app.use('*', async (c, next) => {
    const path = new URL(c.req.url).pathname;
    if (
      path.endsWith('/auth/status') ||
      path.endsWith('/auth/setup') ||
      path.endsWith('/auth/login') ||
      path.endsWith('/auth/google/url') ||
      path.endsWith('/auth/complete-first-login') ||
      path.endsWith('/auth/resend-otp') ||
      path.endsWith('/auth/logout')
    ) {
      await next();
      return;
    }

    const cookieToken = extractCookieValue(c.req.header('Cookie'), ADMIN_COOKIE_NAME);
    if (!cookieToken || !c.env.JWT_SECRET) {
      return c.json({ success: false, error: 'Chưa đăng nhập quản trị.' }, 401);
    }

    const payload = await verifyAdminJwt(cookieToken, c.env.JWT_SECRET, 'admin_session');
    if (!payload) {
      return c.json({ success: false, error: 'Phiên đăng nhập hết hạn hoặc không hợp lệ.' }, 401);
    }

    c.set('adminSession', payload);
    await next();
  });

  app.get('/auth/me', (c) => {
    const admin = c.get('adminSession');
    return c.json({
      success: true,
      data: { id: admin.sub, email: admin.email, full_name: admin.name, role: admin.role },
    });
  });

  // SuperAdmin-only user & audit log management
  app.get('/users', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.listAdminUsersForSuperAdmin(c.get('adminSession'));
    return c.json({ success: true, data });
  });

  app.post('/users', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as { email?: string; full_name?: string; role?: string };
    const created = await uc.createManagedAdminUser(
      c.get('adminSession'),
      { email: body.email ?? '', full_name: body.full_name ?? '', role: body.role },
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data: created }, 201);
  });

  app.get('/audit-logs', async (c) => {
    const uc = buildUseCases(c.env);
    const limit = Number(c.req.query('limit') ?? 100);
    const data = await uc.listAuditLogsForSuperAdmin(c.get('adminSession'), limit);
    return c.json({ success: true, data });
  });

  app.get('/dashboard/summary', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.getDashboardSummary();
    return c.json({ success: true, data });
  });

  app.get('/bookings', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.listBookings();
    return c.json({ success: true, data });
  });

  app.get('/bookings/:id', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.getBookingDetail(c.req.param('id'));
    return c.json({ success: true, data });
  });

  app.patch('/bookings/:id', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as { booking_status?: string; admin_note?: string };
    await uc.updateBookingStatusOrNote(
      c.get('adminSession'),
      c.req.param('id'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.post('/bookings/:id/payments', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as {
      phase?: number;
      amount_vnd?: number;
      method?: string;
      reference_note?: string;
      paid_at?: string;
    };
    const result = await uc.recordPayment(
      c.get('adminSession'),
      c.req.param('id'),
      {
        phase: Number(body.phase ?? 1),
        amount_vnd: Number(body.amount_vnd ?? 0),
        method: body.method,
        reference_note: body.reference_note,
        paid_at: body.paid_at,
      },
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data: result }, 201);
  });

  app.patch('/pilgrims/:id', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Record<string, unknown>;
    await uc.updatePilgrim(
      c.get('adminSession'),
      c.req.param('id'),
      body as Parameters<AdminUseCases['updatePilgrim']>[2],
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.get('/documents/:id/stream', async (c) => {
    const uc = buildUseCases(c.env);
    const { doc, object } = await uc.streamDocumentForAdmin(
      c.get('adminSession'),
      c.req.param('id'),
      getClientIp(c.req.raw)
    );

    const headers = new Headers();
    headers.set('Content-Type', object.contentType || doc.mime_type);
    headers.set('Cache-Control', 'no-store, private');
    headers.set('X-Content-Type-Options', 'nosniff');
    const safeHeaderFilename =
      (doc.original_filename || 'document').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) ||
      'document';
    headers.set('Content-Disposition', `inline; filename="${safeHeaderFilename}"`);
    return new Response(object.body, { headers });
  });

  app.get('/bookings/:id/vietqr', async (c) => {
    const vietQrUc = factories.buildVietQrUseCase(c.env);
    const rawPhase = c.req.query('phase');
    const phase: 'auto' | 1 | 2 = rawPhase === '1' ? 1 : rawPhase === '2' ? 2 : 'auto';
    const data = await vietQrUc.generateForAdminBooking({
      bookingId: c.req.param('id'),
      phase,
    });
    return c.json({ success: true, data });
  });

  app.get('/payment-webhooks', async (c) => {
    const webhookUc = factories.buildPaymentWebhookUseCase(c.env);
    const limit = Number(c.req.query('limit') ?? 50);
    const data = await webhookUc.listRecentWebhookEvents(limit);
    return c.json({ success: true, data });
  });

  app.get('/exports/manifest.csv', async (c) => {
    const uc = buildUseCases(c.env);
    const csv = await uc.exportManifestCsv(c.get('adminSession'), getClientIp(c.req.raw));
    const dateStamp = new Date().toISOString().slice(0, 10);
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="danh-sach-doan-dp26-${dateStamp}.csv"`,
        'Cache-Control': 'no-store, private',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });

  app.post('/exports/visa-pack', async (c) => {
    const visaPackUc = factories.buildVisaPackUseCase(c.env);
    let body: { departure_code?: string; part?: number; batch_size?: number } = {};
    try {
      const text = await c.req.text();
      if (text.trim()) {
        body = JSON.parse(text) as { departure_code?: string; part?: number; batch_size?: number };
      }
    } catch {
      throw new DomainError('Dữ liệu yêu cầu xuất Visa Pack không hợp lệ.', 400);
    }

    const result = await visaPackUc.execute(
      c.get('adminSession'),
      {
        departureCode: body.departure_code,
        part: body.part,
        batchSize: body.batch_size,
      },
      getClientIp(c.req.raw)
    );

    const bodyBytes = new Uint8Array(result.bytes.byteLength);
    bodyBytes.set(result.bytes);

    return new Response(bodyBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${result.filename}"`,
        'Cache-Control': 'no-store, private',
        'X-Content-Type-Options': 'nosniff',
        'X-Visa-Pack-Part': String(result.summary.part),
        'X-Visa-Pack-Total-Parts': String(result.summary.totalParts),
        'X-Visa-Pack-Pilgrims': String(result.summary.pilgrimsInBatch),
      },
    });
  });

  // Multi-Departure & CRM routes (Batch B — Module C)
  app.get('/departures', async (c) => {
    const depUc = factories.buildDepartureCrmUseCases(c.env);
    const data = await depUc.listAdminDepartures();
    return c.json({ success: true, data });
  });

  app.post('/departures/:id/clone', async (c) => {
    const depUc = factories.buildDepartureCrmUseCases(c.env);
    const body = (await c.req.json()) as CloneDepartureInput;
    const created = await depUc.cloneDeparture(
      c.get('adminSession'),
      c.req.param('id'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data: created }, 201);
  });

  app.patch('/departures/:id', async (c) => {
    const depUc = factories.buildDepartureCrmUseCases(c.env);
    const body = (await c.req.json()) as Parameters<DepartureCrmUseCases['updateDeparture']>[2];
    await depUc.updateDeparture(
      c.get('adminSession'),
      c.req.param('id'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.get('/crm/contacts', async (c) => {
    const depUc = factories.buildDepartureCrmUseCases(c.env);
    const q = c.req.query('q') || undefined;
    const onlyReturning = c.req.query('returning') === '1' || c.req.query('returning') === 'true';
    const data = await depUc.listCrmContacts({ query: q, onlyReturning });
    return c.json({ success: true, data });
  });

  // Schedule Email Subscribers management & broadcast
  app.get('/subscribers', async (c) => {
    const subUc = factories.buildSubscriberUseCases(c.env);
    const status = c.req.query('status') || undefined;
    const q = c.req.query('q') || undefined;
    const data = await subUc.listAdminSubscribers({ status, query: q });
    return c.json({ success: true, data });
  });

  app.get('/subscribers/export.csv', async (c) => {
    const subUc = factories.buildSubscriberUseCases(c.env);
    const onlyActive = c.req.query('active') === '1' || c.req.query('active') === 'true';
    const csv = await subUc.exportAdminSubscribersCsv(
      c.get('adminSession'),
      getClientIp(c.req.raw),
      onlyActive
    );
    const dateStamp = new Date().toISOString().slice(0, 10);
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="email-nhan-lich-trinh-${dateStamp}.csv"`,
        'Cache-Control': 'no-store, private',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  });

  app.post('/subscribers/broadcast', async (c) => {
    const subUc = factories.buildSubscriberUseCases(c.env);
    const body = (await c.req.json()) as {
      subject?: string;
      headline?: string;
      message_body?: string;
      highlight_dates?: string;
      cta_label?: string;
      cta_url?: string;
      test_only?: boolean;
    };
    const result = await subUc.broadcastItineraryUpdate(
      c.get('adminSession'),
      {
        subject: body.subject ?? '',
        headline: body.headline ?? '',
        message_body: body.message_body ?? '',
        highlight_dates: body.highlight_dates,
        cta_label: body.cta_label,
        cta_url: body.cta_url,
        test_only: Boolean(body.test_only),
      },
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data: result });
  });

  app.patch('/subscribers/:id', async (c) => {
    const subUc = factories.buildSubscriberUseCases(c.env);
    const body = (await c.req.json()) as { status?: string };
    await subUc.updateAdminSubscriberStatus(
      c.get('adminSession'),
      c.req.param('id'),
      body.status ?? '',
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.delete('/subscribers/:id', async (c) => {
    const subUc = factories.buildSubscriberUseCases(c.env);
    await subUc.deleteAdminSubscriber(
      c.get('adminSession'),
      c.req.param('id'),
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  // CMS Content routes
  app.put('/tour', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as {
      max_seats?: number;
      inclusions?: string[];
      exclusions?: string[];
      deposit_policy_markdown?: string;
    };
    await uc.updateTourConfig(c.get('adminSession'), body, getClientIp(c.req.raw));
    return c.json({ success: true });
  });

  // Dedicated Itinerary & PDF Infographic Management routes
  app.get('/itinerary', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.getAdminItineraryWorkspace();
    c.header('Cache-Control', 'no-store, max-age=0');
    return c.json({ success: true, data });
  });

  app.put('/itinerary/meta', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['saveItineraryOverviewAndMeta']>[1];
    const data = await uc.saveItineraryOverviewAndMeta(
      c.get('adminSession'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data });
  });

  app.put('/itinerary/reorder', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as { ordered_day_ids?: string[] };
    await uc.reorderItineraryDays(
      c.get('adminSession'),
      body.ordered_day_ids ?? [],
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.post('/itinerary/days', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['createItineraryDay']>[1];
    const created = await uc.createItineraryDay(
      c.get('adminSession'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data: created }, 201);
  });

  app.put('/itinerary/:id', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['updateItineraryDay']>[2];
    await uc.updateItineraryDay(
      c.get('adminSession'),
      c.req.param('id'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.delete('/itinerary/:id', async (c) => {
    const uc = buildUseCases(c.env);
    await uc.deleteItineraryDay(
      c.get('adminSession'),
      c.req.param('id'),
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.get('/articles', async (c) => {
    const uc = buildUseCases(c.env);
    return c.json({ success: true, data: await uc.listAllArticles() });
  });

  app.post('/articles', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['createArticle']>[1];
    const created = await uc.createArticle(c.get('adminSession'), body, getClientIp(c.req.raw));
    return c.json({ success: true, data: created }, 201);
  });

  app.put('/articles/:id', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['updateArticle']>[2];
    await uc.updateArticle(
      c.get('adminSession'),
      c.req.param('id'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.delete('/articles/:id', async (c) => {
    const uc = buildUseCases(c.env);
    await uc.deleteArticle(c.get('adminSession'), c.req.param('id'), getClientIp(c.req.raw));
    return c.json({ success: true });
  });

  app.get('/faqs', async (c) => {
    const uc = buildUseCases(c.env);
    return c.json({ success: true, data: await uc.listAllFaqs() });
  });

  app.post('/faqs', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['createFaq']>[1];
    const created = await uc.createFaq(c.get('adminSession'), body, getClientIp(c.req.raw));
    return c.json({ success: true, data: created }, 201);
  });

  app.put('/faqs/:id', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['updateFaq']>[2];
    await uc.updateFaq(c.get('adminSession'), c.req.param('id'), body, getClientIp(c.req.raw));
    return c.json({ success: true });
  });

  app.delete('/faqs/:id', async (c) => {
    const uc = buildUseCases(c.env);
    await uc.deleteFaq(c.get('adminSession'), c.req.param('id'), getClientIp(c.req.raw));
    return c.json({ success: true });
  });

  app.get('/announcements', async (c) => {
    const uc = buildUseCases(c.env);
    return c.json({ success: true, data: await uc.listAllAnnouncements() });
  });

  app.post('/announcements', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['createAnnouncement']>[1];
    const created = await uc.createAnnouncement(
      c.get('adminSession'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data: created }, 201);
  });

  app.put('/announcements/:id', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as Parameters<AdminUseCases['updateAnnouncement']>[2];
    await uc.updateAnnouncement(
      c.get('adminSession'),
      c.req.param('id'),
      body,
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  app.delete('/announcements/:id', async (c) => {
    const uc = buildUseCases(c.env);
    await uc.deleteAnnouncement(c.get('adminSession'), c.req.param('id'), getClientIp(c.req.raw));
    return c.json({ success: true });
  });

  // Google Sheets & Drive Read-Only Sync Integration
  app.get('/sheets/status', async (c) => {
    const sheetsUc = factories.buildGoogleSheetsUseCases(c.env);
    const data = await sheetsUc.getOverview();
    c.header('Cache-Control', 'no-store, max-age=0');
    return c.json({ success: true, data });
  });

  app.post('/sheets/lock-readonly', async (c) => {
    const sheetsUc = factories.buildGoogleSheetsUseCases(c.env);
    const data = await sheetsUc.ensureHeaderAndReadOnlyLock(
      c.get('adminSession'),
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data });
  });

  app.post('/sheets/sync-all', async (c) => {
    const sheetsUc = factories.buildGoogleSheetsUseCases(c.env);
    const data = await sheetsUc.syncMissingBookings(
      c.get('adminSession'),
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data });
  });

  app.post('/sheets/viewers', async (c) => {
    const sheetsUc = factories.buildGoogleSheetsUseCases(c.env);
    const body = (await c.req.json()) as { email?: string };
    const data = await sheetsUc.grantReadOnlyViewer(
      c.get('adminSession'),
      body.email ?? '',
      getClientIp(c.req.raw)
    );
    return c.json({ success: true, data }, 201);
  });

  app.delete('/sheets/viewers/:permissionId', async (c) => {
    const sheetsUc = factories.buildGoogleSheetsUseCases(c.env);
    await sheetsUc.revokeViewerPermission(
      c.get('adminSession'),
      c.req.param('permissionId'),
      getClientIp(c.req.raw)
    );
    return c.json({ success: true });
  });

  // Fallback for unknown admin subroutes
  app.all('*', () => {
    throw new DomainError('Không tìm thấy đường dẫn API quản trị.', 404);
  });

  return app;
}
