/// <reference types="@cloudflare/workers-types" />

import { Hono } from 'hono';
import { AdminUseCases } from './application/adminUseCases';
import { DomainError, PublicUseCases } from './application/publicUseCases';
import {
  D1AdminRepository,
  D1BookingRepository,
  D1ContentRepository,
  D1TourRepository,
} from './infrastructure/cloudflare/d1Repositories';
import { KvCacheAdapter } from './infrastructure/cloudflare/kvCache';
import { R2StorageAdapter } from './infrastructure/cloudflare/r2Storage';
import { CloudflareTurnstileAdapter } from './infrastructure/cloudflare/turnstile';
import { applySecurityHeaders } from './infrastructure/http/securityHeaders';
import { createAdminRoutes } from './presentation/http/adminRoutes';
import { createPublicRoutes } from './presentation/http/publicRoutes';
import type { WorkerAppEnv, WorkerBindings } from './presentation/http/types';

function buildPublicUseCases(env: WorkerBindings): PublicUseCases {
  return new PublicUseCases(
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new D1ContentRepository(env.DB),
    new KvCacheAdapter(env.KV),
    new R2StorageAdapter(env.R2),
    new CloudflareTurnstileAdapter(
      env.TURNSTILE_SECRET_KEY,
      env.ALLOW_DEV_BYPASS_TURNSTILE === 'true'
    ),
    env.TURNSTILE_SITE_KEY ?? ''
  );
}

function buildAdminUseCases(env: WorkerBindings): AdminUseCases {
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 16) {
    throw new DomainError(
      'Máy chủ chưa cấu hình JWT_SECRET (tối thiểu 16 ký tự). Vui lòng thiết lập qua wrangler secret put JWT_SECRET.',
      503
    );
  }
  return new AdminUseCases(
    new D1AdminRepository(env.DB),
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new D1ContentRepository(env.DB),
    new KvCacheAdapter(env.KV),
    new R2StorageAdapter(env.R2),
    env.JWT_SECRET
  );
}

const app = new Hono<WorkerAppEnv>();

// Attach strict CSP & security headers on every response
app.use('*', async (c, next) => {
  await next();
  applySecurityHeaders(c.res.headers);
});

app.onError((err, c) => {
  if (err instanceof DomainError) {
    return c.json(
      { success: false, error: err.message },
      err.statusCode as 400 | 401 | 403 | 404 | 409 | 429 | 500 | 503
    );
  }
  const message = err instanceof Error ? err.message : 'Lỗi hệ thống không xác định.';
  return c.json({ success: false, error: message }, 500);
});

app.get('/api/v1/health', (c) => c.json({ ok: true }));
app.route('/api/v1/public', createPublicRoutes(buildPublicUseCases));
app.route('/api/v1/admin', createAdminRoutes(buildAdminUseCases));

app.all('/api/*', (c) =>
  c.json({ success: false, error: 'Đường dẫn API không tồn tại.' }, 404)
);

// Serve SPA static assets & attach CSP security headers
app.all('*', async (c) => {
  const assetResponse = await c.env.ASSETS.fetch(c.req.raw);
  const headers = new Headers(assetResponse.headers);
  applySecurityHeaders(headers);
  return new Response(assetResponse.body, {
    status: assetResponse.status,
    statusText: assetResponse.statusText,
    headers,
  });
});

export default app;
