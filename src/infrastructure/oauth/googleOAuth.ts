import type { GoogleOAuthPort, GoogleVerifiedProfile } from '../../domain/repositories';

export const OAUTH_STATE_COOKIE_NAME = 'dvdp_oauth_state_nonce';

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
const GOOGLE_OAUTH_SCOPE = 'openid email profile';

const textEncoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateRandomHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

export async function generatePkcePair(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
}> {
  const verifierBytes = new Uint8Array(32);
  crypto.getRandomValues(verifierBytes);
  const codeVerifier = bytesToBase64Url(verifierBytes);
  const challengeDigest = await crypto.subtle.digest('SHA-256', textEncoder.encode(codeVerifier));
  const codeChallenge = bytesToBase64Url(new Uint8Array(challengeDigest));
  return { codeVerifier, codeChallenge };
}

export function resolveCanonicalAppBaseUrl(env: {
  APP_URL?: string;
  PUBLIC_SITE_URL?: string;
}): string {
  const appUrl = (env.APP_URL ?? '').trim();
  if (appUrl && appUrl !== 'MY_APP_URL' && /^https?:\/\//i.test(appUrl)) {
    return appUrl.replace(/\/+$/, '');
  }
  const publicUrl = (env.PUBLIC_SITE_URL ?? '').trim();
  if (publicUrl && /^https?:\/\//i.test(publicUrl)) {
    return publicUrl.replace(/\/+$/, '');
  }
  return 'https://duongvedatphat.org';
}

function escapeHtmlText(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildOAuthStateCookie(nonce: string, isHttps: boolean): string {
  const attrs = [
    `${OAUTH_STATE_COOKIE_NAME}=${encodeURIComponent(nonce)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=600',
  ];
  if (isHttps) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

export function buildClearOAuthStateCookie(isHttps: boolean): string {
  const attrs = [
    `${OAUTH_STATE_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

export function renderOAuthCallbackHtml(params: {
  success: boolean;
  scriptNonce: string;
  errorMessage?: string;
  silentFallback?: boolean;
}): string {
  const errorText = params.errorMessage || 'Đăng nhập Google không thành công.';
  const payload = params.success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : params.silentFallback
      ? { type: 'OAUTH_SILENT_REQUIRED' }
      : {
          type: 'OAUTH_AUTH_ERROR',
          error: errorText,
        };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const redirectTarget = params.success
    ? '/admin'
    : params.silentFallback
      ? '/admin?auto_login=manual'
      : `/admin?oauth_error=${encodeURIComponent(errorText)}`;
  const safeRedirectJson = JSON.stringify(redirectTarget).replace(/</g, '\\u003c');
  const statusText = params.success
    ? 'Đăng nhập Google thành công. Đang chuyển về trang quản trị...'
    : params.silentFallback
      ? 'Đang chuyển về màn hình đăng nhập Google quản trị...'
      : errorText;

  return `<!doctype html>
<html lang="vi">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Xác thực Google — Đường Về Đất Phật</title>
  </head>
  <body style="font-family:system-ui,-apple-system,sans-serif;background:#FAF7F2;color:#2A1E17;padding:32px;text-align:center;">
    <script nonce="${params.scriptNonce}">
      (function () {
        var msg = ${safeJson};
        var redirectUrl = ${safeRedirectJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.replace(redirectUrl);
        }
      })();
    </script>
    <p>${escapeHtmlText(statusText)}</p>
    <p style="margin-top:16px;"><a href="${escapeHtmlText(redirectTarget)}" style="color:#6E2220;">Quay lại trang quản trị /admin</a></p>
  </body>
</html>`;
}

export class WorkersGoogleOAuthAdapter implements GoogleOAuthPort {
  private readonly clientId: string;
  private readonly clientSecret: string;

  constructor(config: { clientId?: string; clientSecret?: string }) {
    this.clientId = (config.clientId ?? '').trim();
    this.clientSecret = (config.clientSecret ?? '').trim();
  }

  isConfigured(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  buildAuthorizeUrl(params: {
    redirectUri: string;
    state: string;
    codeChallenge: string;
    prompt?: 'none' | 'select_account' | 'consent';
    loginHint?: string;
  }): string {
    const query = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: params.redirectUri,
      response_type: 'code',
      scope: GOOGLE_OAUTH_SCOPE,
      state: params.state,
      code_challenge: params.codeChallenge,
      code_challenge_method: 'S256',
      access_type: 'online',
    });
    if (params.prompt) {
      query.set('prompt', params.prompt);
    }
    const cleanHint = (params.loginHint ?? '').trim().toLowerCase();
    if (cleanHint && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanHint) && cleanHint.length <= 120) {
      query.set('login_hint', cleanHint);
    }
    return `${GOOGLE_AUTHORIZE_URL}?${query.toString()}`;
  }

  async exchangeCodeForProfile(params: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
  }): Promise<GoogleVerifiedProfile> {
    const tokenResp = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code: params.code,
        code_verifier: params.codeVerifier,
        redirect_uri: params.redirectUri,
      }),
    });

    const tokenJson = (await tokenResp.json().catch(() => ({}))) as {
      access_token?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenResp.ok || !tokenJson.access_token) {
      throw new Error(
        tokenJson.error_description || tokenJson.error || 'Không thể đổi mã xác thực Google OAuth.'
      );
    }

    const userResp = await fetch(GOOGLE_USERINFO_URL, {
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        Accept: 'application/json',
      },
    });

    const userJson = (await userResp.json().catch(() => ({}))) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!userResp.ok || !userJson.email || !userJson.sub) {
      throw new Error('Không thể đọc thông tin Gmail từ Google.');
    }

    return {
      sub: String(userJson.sub),
      email: String(userJson.email).trim().toLowerCase(),
      emailVerified: userJson.email_verified === true,
      fullName: String(userJson.name ?? userJson.email).trim(),
    };
  }
}
