import { Hono } from 'hono';
import { GenerateVietQrUseCase } from '../../application/paymentUseCases';
import { DomainError, PublicUseCases } from '../../application/publicUseCases';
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
  buildVietQrUseCase: (env: WorkerAppEnv['Bindings']) => GenerateVietQrUseCase
) {
  const app = new Hono<WorkerAppEnv>();

  app.get('/tour', async (c) => {
    const uc = buildUseCases(c.env);
    const data = await uc.getPublicTourBundle();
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
      contact_name?: string;
      contact_phone?: string;
      contact_email?: string;
      pilgrim_count?: number;
      room_preference?: string;
      passport_status_note?: string;
      special_note?: string;
      turnstile_token?: string;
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
        contact_name: body.contact_name ?? '',
        contact_phone: body.contact_phone ?? '',
        contact_email: body.contact_email,
        pilgrim_count: Number(body.pilgrim_count ?? 1),
        room_preference: body.room_preference,
        passport_status_note: body.passport_status_note,
        special_note: body.special_note,
        turnstile_token: body.turnstile_token ?? '',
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
