import { Hono } from 'hono';
import { AdminUseCases } from '../../application/adminUseCases';
import { DomainError } from '../../application/publicUseCases';
import {
  ADMIN_COOKIE_NAME,
  buildAdminSessionCookie,
  buildClearAdminSessionCookie,
  extractCookieValue,
  verifyAdminJwt,
} from '../../infrastructure/crypto/jwt';
import { isTrustedOrigin } from '../../infrastructure/http/securityHeaders';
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

export function createAdminRoutes(buildUseCases: (env: WorkerAppEnv['Bindings']) => AdminUseCases) {
  const app = new Hono<WorkerAppEnv>();

  // Enforce same-origin CSRF check on all cookie-based admin mutations
  app.use('*', async (c, next) => {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
      if (!isTrustedOrigin(c.req.raw)) {
        return c.json({ success: false, error: 'Origin không hợp lệ.' }, 403);
      }
    }
    await next();
  });

  // Publicly accessible auth status & login/bootstrap routes
  app.get('/auth/status', async (c) => {
    const uc = buildUseCases(c.env);
    const hasAdmin = await uc.hasAnyAdmin();
    const cookieToken = extractCookieValue(c.req.header('Cookie'), ADMIN_COOKIE_NAME);
    const session =
      cookieToken && c.env.JWT_SECRET
        ? await verifyAdminJwt(cookieToken, c.env.JWT_SECRET)
        : null;

    return c.json({
      success: true,
      data: {
        has_admin: hasAdmin,
        authenticated: Boolean(session),
        admin: session
          ? { id: session.sub, email: session.email, full_name: session.name, role: session.role }
          : null,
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
    c.header('Set-Cookie', buildAdminSessionCookie(result.token, isHttpsRequest(c.req.raw)));
    return c.json({ success: true, data: { admin: result.admin } });
  });

  app.post('/auth/logout', (c) => {
    c.header('Set-Cookie', buildClearAdminSessionCookie(isHttpsRequest(c.req.raw)));
    return c.json({ success: true });
  });

  // Guard all remaining /api/v1/admin/* routes with verified HttpOnly JWT Cookie
  app.use('*', async (c, next) => {
    const path = new URL(c.req.url).pathname;
    if (
      path.endsWith('/auth/status') ||
      path.endsWith('/auth/setup') ||
      path.endsWith('/auth/login') ||
      path.endsWith('/auth/logout')
    ) {
      await next();
      return;
    }

    const cookieToken = extractCookieValue(c.req.header('Cookie'), ADMIN_COOKIE_NAME);
    if (!cookieToken || !c.env.JWT_SECRET) {
      return c.json({ success: false, error: 'Chưa đăng nhập quản trị.' }, 401);
    }

    const payload = await verifyAdminJwt(cookieToken, c.env.JWT_SECRET);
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
    headers.set('Content-Disposition', `inline; filename="${doc.original_filename}"`);
    return new Response(object.body, { headers });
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

  // Fallback for unknown admin subroutes
  app.all('*', () => {
    throw new DomainError('Không tìm thấy đường dẫn API quản trị.', 404);
  });

  return app;
}
