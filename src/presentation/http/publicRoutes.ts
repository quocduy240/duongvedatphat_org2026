import { Hono } from 'hono';
import { DepartureCrmUseCases } from '../../application/departureCrmUseCases';
import { GenerateVietQrUseCase } from '../../application/paymentUseCases';
import { DomainError, PublicUseCases } from '../../application/publicUseCases';
import { SubscriberUseCases } from '../../application/subscriberUseCases';
import type { CachePort, StoragePort } from '../../domain/repositories';
import { resolveSafePublicMediaPath } from '../../domain/rules';
import { escapeHtml } from '../../infrastructure/email/emailService';
import type { WorkerAppEnv } from './types';

function getClientIp(request: Request): string | null {
  return (
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    null
  );
}

function renderUnsubscribeHtml(params: { ok: boolean; message: string; emailMasked?: string | null }): string {
  const title = params.ok ? 'Đã hủy nhận email lịch trình' : 'Không thể xử lý yêu cầu';
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(title)} — Đường Về Đất Phật</title>
</head>
<body style="margin:0;padding:32px 16px;background:#FAF7F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#2A1E17;">
  <div style="max-width:520px;margin:48px auto;background:#FFFFFF;border:1px solid #E4D9C8;border-radius:10px;overflow:hidden;">
    <div style="background:#6E2220;color:#FAF7F2;padding:20px 24px;">
      <p style="margin:0;font-size:12px;letter-spacing:0.06em;color:#DFB262;">DUONGVEDATPHAT.ORG</p>
      <h1 style="margin:6px 0 0;font-size:22px;font-weight:600;">${escapeHtml(title)}</h1>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 12px;font-size:15px;line-height:1.6;">${escapeHtml(params.message)}</p>
      ${
        params.emailMasked
          ? `<p style="margin:0 0 18px;font-size:13px;color:#57473D;">Địa chỉ email: <strong>${escapeHtml(params.emailMasked)}</strong></p>`
          : ''
      }
      <a href="/" style="display:inline-block;padding:10px 18px;background:#6E2220;color:#FAF7F2;text-decoration:none;border-radius:6px;font-size:14px;font-weight:600;">Quay về trang chủ Đường Về Đất Phật</a>
    </div>
  </div>
</body>
</html>`;
}

export function createPublicRoutes(
  buildUseCases: (env: WorkerAppEnv['Bindings']) => PublicUseCases,
  buildVietQrUseCase: (env: WorkerAppEnv['Bindings']) => GenerateVietQrUseCase,
  buildCache: (env: WorkerAppEnv['Bindings']) => CachePort,
  buildStorage: (env: WorkerAppEnv['Bindings']) => StoragePort,
  buildDepartureCrmUseCases: (env: WorkerAppEnv['Bindings']) => DepartureCrmUseCases,
  buildTurnstilePublicConfig: (env: WorkerAppEnv['Bindings']) => { enabled: boolean; site_key: string },
  buildSubscriberUseCases: (env: WorkerAppEnv['Bindings']) => SubscriberUseCases
) {
  const app = new Hono<WorkerAppEnv>();

  app.get('/media/*', async (c) => {
    const pathname = new URL(c.req.url).pathname;
    const prefix = '/api/v1/public/media/';
    const rawSubpath = pathname.startsWith(prefix)
      ? decodeURIComponent(pathname.slice(prefix.length))
      : '';
    const resolved = resolveSafePublicMediaPath(rawSubpath);
    if (!resolved) {
      return c.json({ success: false, error: 'Tài nguyên không hợp lệ.' }, 404);
    }

    const storage = buildStorage(c.env);
    const r2Object = await storage.getObject(resolved.r2Key);
    if (r2Object && r2Object.body) {
      const headers = new Headers();
      headers.set('Content-Type', r2Object.contentType || resolved.contentType);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('X-Content-Type-Options', 'nosniff');
      if (r2Object.etag) {
        headers.set('ETag', r2Object.etag);
      }
      return new Response(r2Object.body, { status: 200, headers });
    }

    // Fallback to static ASSETS bundle if R2 objects have not yet been uploaded
    const fallbackUrl = new URL(resolved.fallbackAssetPath, c.req.url);
    const assetResponse = await c.env.ASSETS.fetch(new Request(fallbackUrl.toString(), { method: 'GET' }));
    if (assetResponse.ok) {
      const headers = new Headers(assetResponse.headers);
      headers.set('Content-Type', resolved.contentType);
      headers.set('Cache-Control', 'public, max-age=86400');
      headers.set('X-Content-Type-Options', 'nosniff');
      return new Response(assetResponse.body, { status: 200, headers });
    }

    return c.json({ success: false, error: 'Không tìm thấy tệp phương tiện.' }, 404);
  });

  app.get('/turnstile-config', (c) => {
    const cfg = buildTurnstilePublicConfig(c.env);
    c.header('Cache-Control', 'no-store, max-age=0');
    return c.json({ success: true, data: cfg });
  });

  app.get('/tour', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.getPublicTourBundle();
    c.header('Cache-Control', 'no-store, max-age=0');
    return c.json({ success: true, data });
  });

  app.get('/departures', async (c) => {
    const uc = buildDepartureCrmUseCases(c.env);
    const data = await uc.listPublicDepartures();
    return c.json({ success: true, data });
  });

  app.post('/subscribers', async (c) => {
    const uc = buildSubscriberUseCases(c.env);
    let body: {
      email?: string;
      full_name?: string;
      source?: string;
      website?: string;
    };
    try {
      body = (await c.req.json()) as {
        email?: string;
        full_name?: string;
        source?: string;
        website?: string;
      };
    } catch {
      throw new DomainError('Dữ liệu đăng ký email không hợp lệ.', 400);
    }

    const result = await uc.subscribePublicEmail(
      {
        email: body.email ?? '',
        full_name: body.full_name,
        source: body.source,
        website: body.website,
      },
      getClientIp(c.req.raw)
    );

    return c.json({ success: true, data: result }, result.already_subscribed ? 200 : 201);
  });

  app.get('/subscribers/unsubscribe', async (c) => {
    const uc = buildSubscriberUseCases(c.env);
    const token = c.req.query('token') ?? '';
    const wantsJson = (c.req.header('Accept') ?? '').includes('application/json');

    try {
      const result = await uc.unsubscribeByToken(token);
      if (wantsJson) {
        return c.json({ success: true, data: result });
      }
      return new Response(
        renderUnsubscribeHtml({
          ok: true,
          message: result.message,
          emailMasked: result.email_masked,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, private',
          },
        }
      );
    } catch (err) {
      const status = err instanceof DomainError ? err.statusCode : 400;
      const message =
        err instanceof Error ? err.message : 'Liên kết hủy đăng ký không hợp lệ.';
      if (wantsJson) {
        return c.json({ success: false, error: message }, status as 400 | 404);
      }
      return new Response(
        renderUnsubscribeHtml({
          ok: false,
          message,
        }),
        {
          status,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store, private',
          },
        }
      );
    }
  });

  app.get('/articles', async (c) => {
    const uc = buildUseCases(c.env);
    const category = c.req.query('category') || undefined;
    const site = c.req.query('site') || undefined;
    const data = await uc.listArticles({ category, site });
    return c.json({ success: true, data });
  });

  app.get('/articles/:slug', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.getArticleBySlug(c.req.param('slug'));
    return c.json({ success: true, data });
  });

  app.post('/bookings', async (c) => {
    const uc = buildUseCases(c.env);
    const body = (await c.req.json()) as {
      departure_code?: string;
      contact_name?: string;
      contact_phone?: string;
      contact_email?: string;
      pilgrim_count?: number;
      room_preference?: string;
      passport_status_note?: string;
      special_note?: string;
      turnstile_token?: string;
      'cf-turnstile-response'?: string;
      website?: string;
      pilgrims?: Array<{
        full_name: string;
        dharma_name?: string;
        passport_expiry?: string;
        health_note?: string;
      }>;
    };

    const result = await uc.createBooking(
      {
        departure_code: body.departure_code,
        contact_name: body.contact_name ?? '',
        contact_phone: body.contact_phone ?? '',
        contact_email: body.contact_email,
        pilgrim_count: Number(body.pilgrim_count ?? 1),
        room_preference: body.room_preference,
        passport_status_note: body.passport_status_note,
        special_note: body.special_note,
        turnstile_token: body['cf-turnstile-response'] ?? body.turnstile_token ?? '',
        website: body.website ?? '',
        pilgrims: body.pilgrims,
      },
      getClientIp(c.req.raw)
    );

    return c.json({ success: true, data: result }, 201);
  });

  app.get('/bookings/lookup', async (c) => {
    const uc = buildUseCases(c.env);
    const code = c.req.query('code') ?? '';
    const phone = c.req.query('phone') ?? '';
    const data = await uc.lookupBooking(code, phone, getClientIp(c.req.raw));
    return c.json({ success: true, data });
  });

  app.get('/bookings/vietqr', async (c) => {
    const cache = buildCache(c.env);
    const ip = getClientIp(c.req.raw) ?? 'unknown';
    const rl = await cache.checkRateLimit(`vietqr:${ip}`, 15, 300);
    if (!rl.allowed) {
      throw new DomainError('Bạn đã yêu cầu tạo mã VietQR quá nhiều lần. Vui lòng thử lại sau ít phút.', 429);
    }

    const vietQrUc = buildVietQrUseCase(c.env);
    const code = c.req.query('code') ?? '';
    const phone = c.req.query('phone') ?? '';
    const rawPhase = c.req.query('phase');
    const phase: 'auto' | 1 | 2 = rawPhase === '1' ? 1 : rawPhase === '2' ? 2 : 'auto';
    const data = await vietQrUc.generateForPublicBooking({
      bookingCode: code,
      phone,
      phase,
    });
    return c.json({ success: true, data });
  });

  app.post('/bookings/:code/documents', async (c) => {
    const uc = buildUseCases(c.env);
    const formData = await c.req.formData();
    const phone = String(formData.get('phone') ?? '');
    const docType = String(formData.get('doc_type') ?? 'passport');
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw new DomainError('Vui lòng chọn tệp hộ chiếu hoặc ảnh thẻ hợp lệ.', 400);
    }

    const result = await uc.uploadBookingDocument({
      bookingCode: c.req.param('code'),
      phone,
      docType,
      file,
      remoteIp: getClientIp(c.req.raw),
    });

    return c.json({ success: true, data: result }, 201);
  });

  return app;
}
