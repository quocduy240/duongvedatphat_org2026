export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: https://i.ytimg.com https://img.vietqr.io https://challenges.cloudflare.com",
  "frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com",
  "child-src https://challenges.cloudflare.com blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const ALLOWED_PUBLIC_ORIGINS = new Set([
  'https://duongvedatphat.org',
  'https://www.duongvedatphat.org',
]);

export function isTrustedOrigin(request: Request, allowedBaseUrl?: string): boolean {
  const origin = request.headers.get('Origin');
  if (!origin) {
    const fetchSite = (request.headers.get('Sec-Fetch-Site') ?? '').toLowerCase();
    return fetchSite !== 'cross-site';
  }
  const requestOrigin = new URL(request.url).origin;
  if (origin === requestOrigin) return true;
  if (ALLOWED_PUBLIC_ORIGINS.has(origin)) return true;
  if (allowedBaseUrl && /^https?:\/\//i.test(allowedBaseUrl)) {
    try {
      if (origin === new URL(allowedBaseUrl).origin) return true;
    } catch {
      // Ignore malformed env URL
    }
  }
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return false;
}

export function applySecurityHeaders(
  headers: Headers,
  options?: { scriptNonce?: string }
): void {
  const csp = options?.scriptNonce
    ? CONTENT_SECURITY_POLICY.replace(
        "script-src 'self' https://challenges.cloudflare.com",
        `script-src 'self' 'nonce-${options.scriptNonce}' https://challenges.cloudflare.com`
      )
    : CONTENT_SECURITY_POLICY;
  headers.set('Content-Security-Policy', csp);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}
