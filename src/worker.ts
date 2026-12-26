/// <reference types="@cloudflare/workers-types" />

import { Hono, type Context } from 'hono';
import { AdminUseCases } from './application/adminUseCases';
import { DepartureCrmUseCases } from './application/departureCrmUseCases';
import {
  GenerateVietQrUseCase,
  HandlePaymentWebhookUseCase,
} from './application/paymentUseCases';
import { DomainError, PublicUseCases } from './application/publicUseCases';
import { GoogleSheetsUseCases } from './application/googleSheetsUseCases';
import { SeoUseCases } from './application/seoUseCases';
import { SubscriberUseCases } from './application/subscriberUseCases';
import { BuildVisaPackUseCase } from './application/visaPackUseCases';
import { injectSeoIntoHtml } from './domain/seo';
import {
  D1AdminRepository,
  D1BookingRepository,
  D1ContentRepository,
  D1DepartureRepository,
  D1PaymentWebhookRepository,
  D1SubscriberRepository,
  D1TourRepository,
} from './infrastructure/cloudflare/d1Repositories';
import { KvCacheAdapter } from './infrastructure/cloudflare/kvCache';
import { R2StorageAdapter } from './infrastructure/cloudflare/r2Storage';
import {
  BOOKING_TURNSTILE_ACTION,
  CloudflareTurnstileAdapter,
} from './infrastructure/cloudflare/turnstile';
import {
  buildAdminSessionCookie,
  extractCookieValue,
} from './infrastructure/crypto/jwt';
import { WorkersEmailAdapter } from './infrastructure/email/emailService';
import { WorkersGoogleSheetsAdapter } from './infrastructure/google/googleSheetsService';
import { applySecurityHeaders } from './infrastructure/http/securityHeaders';
import { WorkersTelegramAdapter } from './infrastructure/notifications/telegramService';
import {
  buildClearOAuthStateCookie,
  generateRandomHex,
  OAUTH_STATE_COOKIE_NAME,
  renderOAuthCallbackHtml,
  WorkersGoogleOAuthAdapter,
} from './infrastructure/oauth/googleOAuth';
import { createAdminRoutes } from './presentation/http/adminRoutes';
import { createPublicRoutes } from './presentation/http/publicRoutes';
import type { WorkerAppEnv, WorkerBindings } from './presentation/http/types';
import { createWebhookRoutes } from './presentation/http/webhookRoutes';

const DEFAULT_BOOKING_NOTIFY_EMAILS =
  'nguyenthanh770353@gmail.com,thanhthatthanhphat@gmail.com';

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

function buildGoogleOAuthService(env: WorkerBindings): WorkersGoogleOAuthAdapter {
  return new WorkersGoogleOAuthAdapter({
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
  });
}

function buildGoogleSheetsService(env: WorkerBindings): WorkersGoogleSheetsAdapter {
  return new WorkersGoogleSheetsAdapter({
    serviceAccountEmail: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    privateKeyPem: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
    spreadsheetId: env.GOOGLE_SHEET_ID,
    sheetTabName: env.GOOGLE_SHEET_TAB,
    ownerEmail: env.GOOGLE_SHEET_OWNER_EMAIL ?? 'thanhthatthanhphat@gmail.com',
  });
}

const DEFAULT_PRODUCTION_TURNSTILE_HOSTNAMES = [
  'duongvedatphat.org',
  'www.duongvedatphat.org',
  'duongvedatphatorg2026.quocduy240.workers.dev',
];

function resolveTurnstileHostnames(env: WorkerBindings): string {
  const explicit = (env.TURNSTILE_HOSTNAMES ?? '').trim();
  if (explicit) return explicit;
  const fallbackHosts = new Set<string>(DEFAULT_PRODUCTION_TURNSTILE_HOSTNAMES);
  if (env.PUBLIC_SITE_URL) {
    try {
      const host = new URL(env.PUBLIC_SITE_URL).hostname.toLowerCase();
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        fallbackHosts.add(host);
      }
    } catch {
      // Ignore malformed URL
    }
  }
  return Array.from(fallbackHosts).join(',');
}

function buildTurnstileAdapter(env: WorkerBindings): CloudflareTurnstileAdapter {
  return new CloudflareTurnstileAdapter(
    env.TURNSTILE_SECRET_KEY,
    env.ALLOW_DEV_BYPASS_TURNSTILE === 'true',
    env.TURNSTILE_SITE_KEY ?? '',
    resolveTurnstileHostnames(env),
    BOOKING_TURNSTILE_ACTION
  );
}

function buildTurnstilePublicConfig(env: WorkerBindings): { enabled: boolean; site_key: string } {
  const adapter = buildTurnstileAdapter(env);
  const enabled = adapter.isEnabled() && env.ALLOW_DEV_BYPASS_TURNSTILE !== 'true';
  return {
    enabled,
    site_key: enabled ? (env.TURNSTILE_SITE_KEY ?? '').trim() : '',
  };
}

function buildPublicUseCases(env: WorkerBindings): PublicUseCases {
  const turnstileAdapter = buildTurnstileAdapter(env);
  const turnstileConfig = buildTurnstilePublicConfig(env);

  return new PublicUseCases(
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new D1ContentRepository(env.DB),
    new KvCacheAdapter(env.KV),
    new R2StorageAdapter(env.R2),
    turnstileAdapter,
    turnstileConfig.site_key,
    buildEmailService(env),
    env.BOOKING_NOTIFY_EMAIL ?? DEFAULT_BOOKING_NOTIFY_EMAILS,
    new D1DepartureRepository(env.DB),
    buildGoogleSheetsService(env)
  );
}

function buildGoogleSheetsUseCases(env: WorkerBindings): GoogleSheetsUseCases {
  return new GoogleSheetsUseCases(
    buildGoogleSheetsService(env),
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new D1AdminRepository(env.DB),
    new KvCacheAdapter(env.KV)
  );
}

function buildSubscriberUseCases(env: WorkerBindings): SubscriberUseCases {
  return new SubscriberUseCases(
    new D1SubscriberRepository(env.DB),
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new D1AdminRepository(env.DB),
    new KvCacheAdapter(env.KV),
    buildEmailService(env),
    env.PUBLIC_SITE_URL ?? env.APP_URL
  );
}

function buildDepartureCrmUseCases(env: WorkerBindings): DepartureCrmUseCases {
  return new DepartureCrmUseCases(
    new D1DepartureRepository(env.DB),
    new D1TourRepository(env.DB),
    new D1BookingRepository(env.DB),
    new D1AdminRepository(env.DB),
    new KvCacheAdapter(env.KV)
  );
}

function buildSeoUseCases(env: WorkerBindings): SeoUseCases {
  return new SeoUseCases(
    new D1TourRepository(env.DB),
    new D1ContentRepository(env.DB),
    new KvCacheAdapter(env.KV),
    env.PUBLIC_SITE_URL ?? env.APP_URL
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
  if (!env.DB) {
    throw new DomainError(
      'Máy chủ chưa gắn kết nối cơ sở dữ liệu D1 (DB binding). Vui lòng kiểm tra cấu hình wrangler.toml của worker duongvedatphatorg2026.',
      503
    );
  }
  if (!env.KV) {
    throw new DomainError(
      'Máy chủ chưa gắn kết nối Cloudflare KV (KV binding). Vui lòng kiểm tra cấu hình wrangler.toml của worker duongvedatphatorg2026.',
      503
    );
  }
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
    env.ADMIN_INITIAL_PASSWORD,
    buildGoogleOAuthService(env),
    env.ALLOW_FIRST_LOGIN_WITHOUT_EMAIL_OTP === 'true',
    buildGoogleSheetsService(env)
  );
}

const SILENT_OAUTH_INTERACTION_ERRORS = new Set([
  'login_required',
  'interaction_required',
  'consent_required',
  'account_selection_required',
]);

async function handleGoogleOAuthCallback(c: Context<WorkerAppEnv>): Promise<Response> {
  const https = isHttpsRequest(c.req.raw);
  const scriptNonce = generateRandomHex(16);
  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, private',
  });
  headers.append('Set-Cookie', buildClearOAuthStateCookie(https));
  applySecurityHeaders(headers, { scriptNonce });

  const oauthError = c.req.query('error');
  const code = c.req.query('code') ?? '';
  const state = c.req.query('state') ?? '';
  const cookieNonce = extractCookieValue(c.req.header('Cookie'), OAUTH_STATE_COOKIE_NAME);

  if (oauthError) {
    if (SILENT_OAUTH_INTERACTION_ERRORS.has(oauthError) && state) {
      try {
        const uc = buildAdminUseCases(c.env);
        const wasSilent = await uc.consumeSilentOAuthState(state);
        if (wasSilent) {
          return new Response(
            renderOAuthCallbackHtml({
              success: false,
              silentFallback: true,
              scriptNonce,
            }),
            { status: 200, headers }
          );
        }
      } catch {
        // Fall through to standard error rendering
      }
    }

    return new Response(
      renderOAuthCallbackHtml({
        success: false,
        scriptNonce,
        errorMessage:
          oauthError === 'access_denied'
            ? 'Bạn đã hủy đăng nhập Google.'
            : `Google từ chối đăng nhập (${oauthError}).`,
      }),
      { status: 400, headers }
    );
  }

  try {
    const uc = buildAdminUseCases(c.env);
    const result = await uc.completeGoogleOAuthCallback({
      code,
      state,
      cookieNonce,
      remoteIp: getClientIp(c.req.raw),
    });

    headers.append('Set-Cookie', buildAdminSessionCookie(result.token, https));
    return new Response(
      renderOAuthCallbackHtml({
        success: true,
        scriptNonce,
      }),
      { status: 200, headers }
    );
  } catch (err) {
    // Avoid 502/503/504 in OAuth callback (reverse proxies intercept them and drop Set-Cookie).
    const status =
      err instanceof DomainError && err.statusCode >= 400 && err.statusCode < 500
        ? err.statusCode
        : 500;
    const message =
      err instanceof Error ? err.message : 'Xác thực Google OAuth thất bại. Vui lòng thử lại.';
    return new Response(
      renderOAuthCallbackHtml({
        success: false,
        scriptNonce,
        errorMessage: message,
      }),
      { status, headers }
    );
  }
}

const app = new Hono<WorkerAppEnv>();

// Attach strict CSP & security headers on every response (preserve custom nonce CSP if already set)
app.use('*', async (c, next) => {
  await next();
  if (!c.res.headers.has('Content-Security-Policy')) {
    applySecurityHeaders(c.res.headers);
  }
});

app.onError((err, c) => {
  if (err instanceof DomainError) {
    return c.json(
      { success: false, error: err.message },
      err.statusCode as 400 | 401 | 403 | 404 | 409 | 429 | 500 | 503
    );
  }
  const rawMessage = err instanceof Error ? err.message : String(err ?? '');
  console.error('[worker] unhandled error', rawMessage);
  if (/D1_ERROR|no such table|no such column|SQLITE_/i.test(rawMessage)) {
    return c.json(
      {
        success: false,
        error:
          'Cơ sở dữ liệu D1 chưa đồng bộ bảng dữ liệu. Vui lòng chạy lại schema.sql trên Cloudflare D1 (duongvedatphatorg2026-db) hoặc thử tải lại.',
      },
      503
    );
  }
  return c.json({ success: false, error: 'Lỗi hệ thống. Vui lòng thử lại sau.' }, 500);
});

app.get('/api/v1/health', (c) => c.json({ ok: true }));

// Register Google OAuth callback routes (both with and without trailing slash)
app.get('/auth/callback', handleGoogleOAuthCallback);
app.get('/auth/callback/', handleGoogleOAuthCallback);
app.get('/api/v1/admin/auth/google/callback', handleGoogleOAuthCallback);
app.get('/api/v1/admin/auth/google/callback/', handleGoogleOAuthCallback);

app.route(
  '/api/v1/public',
  createPublicRoutes(
    buildPublicUseCases,
    buildVietQrUseCase,
    (env) => new KvCacheAdapter(env.KV),
    (env) => new R2StorageAdapter(env.R2),
    buildDepartureCrmUseCases,
    buildTurnstilePublicConfig,
    buildSubscriberUseCases
  )
);
app.route('/api/v1/webhooks', createWebhookRoutes(buildPaymentWebhookUseCase));
app.route(
  '/api/v1/admin',
  createAdminRoutes({
    buildAdminUseCases,
    buildVietQrUseCase,
    buildPaymentWebhookUseCase,
    buildVisaPackUseCase,
    buildDepartureCrmUseCases,
    buildSubscriberUseCases,
    buildGoogleSheetsUseCases,
  })
);

app.all('/api/*', (c) =>
  c.json({ success: false, error: 'Đường dẫn API không tồn tại.' }, 404)
);

// Dynamic SEO routes served directly from Cloudflare Worker
app.get('/sitemap.xml', async (c) => {
  const seoUc = buildSeoUseCases(c.env);
  const xml = await seoUc.getSitemapXml();
  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});

app.get('/robots.txt', (c) => {
  const seoUc = buildSeoUseCases(c.env);
  const body = seoUc.getRobotsTxt();
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});

app.get('/llms.txt', async (c) => {
  const seoUc = buildSeoUseCases(c.env);
  const body = await seoUc.getLlmsTxt();
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});

app.get('/llms-full.txt', async (c) => {
  const seoUc = buildSeoUseCases(c.env);
  const body = await seoUc.getLlmsFullTxt();
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});

// Serve SPA static assets, inject dynamic SEO/OG/JSON-LD on public HTML pages & attach CSP headers
app.all('*', async (c) => {
  const reqUrl = new URL(c.req.url);
  const pathname = reqUrl.pathname;
  if (/^\/assets\/aistudio\/.+\.(md|json)$/i.test(pathname)) {
    return c.text('Not Found', 404);
  }

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  if (isAdminRoute && reqUrl.hostname.toLowerCase() === 'www.duongvedatphat.org') {
    const canonicalTarget = new URL(reqUrl.toString());
    canonicalTarget.hostname = 'duongvedatphat.org';
    canonicalTarget.protocol = 'https:';
    return c.redirect(canonicalTarget.toString(), 302);
  }

  const assetResponse = await c.env.ASSETS.fetch(c.req.raw);
  const headers = new Headers(assetResponse.headers);
  applySecurityHeaders(headers);
  if (isAdminRoute) {
    headers.set('Cache-Control', 'no-store, max-age=0');
  }

  const contentType = headers.get('Content-Type') ?? '';
  const isPublicHtmlRoute =
    c.req.method === 'GET' &&
    assetResponse.ok &&
    contentType.includes('text/html') &&
    !isAdminRoute;

  if (isPublicHtmlRoute) {
    const rawHtml = await assetResponse.text();
    headers.delete('Content-Length');
    headers.set('Content-Type', 'text/html; charset=utf-8');
    try {
      const seoUc = buildSeoUseCases(c.env);
      const headMeta = await seoUc.resolvePageHeadMetadata(pathname);
      const enhancedHtml = injectSeoIntoHtml(rawHtml, headMeta);
      return new Response(enhancedHtml, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    } catch {
      return new Response(rawHtml, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }
  }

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
