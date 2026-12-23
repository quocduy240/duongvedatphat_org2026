/// <reference types="@cloudflare/workers-types" />

import { Hono } from 'hono';
import { AdminUseCases } from './application/adminUseCases';
import {
  GenerateVietQrUseCase,
  HandlePaymentWebhookUseCase,
} from './application/paymentUseCases';
import { DomainError, PublicUseCases } from './application/publicUseCases';
import { BuildVisaPackUseCase } from './application/visaPackUseCases';
import {
  D1AdminRepository,
  D1BookingRepository,
  D1ContentRepository,
  D1PaymentWebhookRepository,
  D1TourRepository,
} from './infrastructure/cloudflare/d1Repositories';
import { KvCacheAdapter } from './infrastructure/cloudflare/kvCache';
import { R2StorageAdapter } from './infrastructure/cloudflare/r2Storage';
import { CloudflareTurnstileAdapter } from './infrastructure/cloudflare/turnstile';
import { WorkersEmailAdapter } from './infrastructure/email/emailService';
import { applySecurityHeaders } from './infrastructure/http/securityHeaders';
import { WorkersTelegramAdapter } from './infrastructure/notifications/telegramService';
import { createAdminRoutes } from './presentation/http/adminRoutes';
import { createPublicRoutes } from './presentation/http/publicRoutes';
import type { WorkerAppEnv, WorkerBindings } from './presentation/http/types';
import { createWebhookRoutes } from './presentation/http/webhookRoutes';

function buildEmailService(env: WorkerBindings): WorkersEmailAdapter {
  return new WorkersEmailAdapter({
    resendApiKey: env.RESEND_API_KEY,
    brevoApiKey: env.BREVO_API_KEY,
    fromAddress: env.EMAIL_FROM ?? 'Đường Về Đất Phật <no-reply@duongvedatphat.org>',
  });
}

function buildTelegramService(env: WorkerBindings): WorkersTelegramAdapter {
  return new WorkersTelegramAdapter({
    botToken: env.TELEGRAM_BOT_TOKEN,
    chatId: env.TELEGRAM_CHAT_ID,
  });
}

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
    env.TURNSTILE_SITE_KEY ?? '',
    buildEmailService(env),
    env.BOOKING_NOTIFY_EMAIL ?? 'nguyenthanh770353@gmail.com'
  );
}

function buildVietQrUseCase(env: WorkerBindings): GenerateVietQrUseCase {
  return new GenerateVietQrUseCase(
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    {
      bankCode: env.BANK_CODE ?? '',
      accountNo: env.BANK_ACCOUNT_NO ?? '',
      accountName: env.BANK_ACCOUNT_NAME ?? '',
    }
  );
}

function buildPaymentWebhookUseCase(env: WorkerBindings): HandlePaymentWebhookUseCase {
  return new HandlePaymentWebhookUseCase(
    new D1PaymentWebhookRepository(env.DB),
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new KvCacheAdapter(env.KV),
    buildTelegramService(env),
    env.PAYMENT_WEBHOOK_SECRET
  );
}

function buildVisaPackUseCase(env: WorkerBindings): BuildVisaPackUseCase {
  return new BuildVisaPackUseCase(
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new D1AdminRepository(env.DB),
    new R2StorageAdapter(env.R2)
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
    env.JWT_SECRET,
    buildEmailService(env),
    env.ADMIN_INITIAL_PASSWORD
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
app.route('/api/v1/public', createPublicRoutes(buildPublicUseCases, buildVietQrUseCase));
app.route('/api/v1/webhooks', createWebhookRoutes(buildPaymentWebhookUseCase));
app.route(
  '/api/v1/admin',
  createAdminRoutes({
    buildAdminUseCases,
    buildVietQrUseCase,
    buildPaymentWebhookUseCase,
    buildVisaPackUseCase,
  })
);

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

export default {
  fetch: app.fetch,
  async scheduled(
    _controller: ScheduledController,
    _env: WorkerBindings,
    _ctx: ExecutionContext
  ): Promise<void> {
    // Scheduled Cron handler placeholder for Batch C (Module F: D1->R2 gzip backup, KYC purge & daily digest).
  },
};
