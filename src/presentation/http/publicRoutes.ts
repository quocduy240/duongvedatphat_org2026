import { Hono } from 'hono';
import { DepartureCrmUseCases } from '../../application/departureCrmUseCases';
import { GenerateVietQrUseCase } from '../../application/paymentUseCases';
import { DomainError, PublicUseCases } from '../../application/publicUseCases';
import type { CachePort, StoragePort } from '../../domain/repositories';
import { resolveSafePublicMediaPath } from '../../domain/rules';
import type { WorkerAppEnv } from './types';

function getClientIp(request: Request): string | null {
  return (
    request.headers.get('CF-Connecting-IP') ??
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ??
    null
  );
}

export function createPublicRoutes(
  buildUseCases: (env: WorkerAppEnv['Bindings']) => PublicUseCases,
  buildVietQrUseCase: (env: WorkerAppEnv['Bindings']) => GenerateVietQrUseCase,
  buildCache: (env: WorkerAppEnv['Bindings']) => CachePort,
  buildStorage: (env: WorkerAppEnv['Bindings']) => StoragePort,
  buildDepartureCrmUseCases: (env: WorkerAppEnv['Bindings']) => DepartureCrmUseCases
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

  app.get('/tour', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.getPublicTourBundle();
    return c.json({ success: true, data });
  });

  app.get('/departures', async (c) => {
    const uc = buildDepartureCrmUseCases(c.env);
    const data = await uc.listPublicDepartures();
    return c.json({ success: true, data });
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
