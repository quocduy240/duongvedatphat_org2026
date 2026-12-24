export type AdminJwtPurpose = 'admin_session' | 'first_login_verify';

export interface AdminJwtPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  purpose: AdminJwtPurpose;
  iat: number;
  exp: number;
}

export const ADMIN_COOKIE_NAME = 'dvdp_admin_session';

function base64UrlEncodeBytes(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlEncodeString(input: string): string {
  return base64UrlEncodeBytes(new TextEncoder().encode(input));
}

function base64UrlDecodeToBytes(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (padded.length % 4)) % 4;
    const binary = atob(padded + '='.repeat(padLength));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signAdminJwt(
  claims: Omit<AdminJwtPayload, 'iat' | 'exp' | 'purpose'> & { purpose?: AdminJwtPurpose },
  secret: string,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  if (!secret || secret.length < 16) {
    throw new Error('JWT_SECRET must be configured with at least 16 characters.');
  }

  const now = Math.floor(Date.now() / 1000);
  const payload: AdminJwtPayload = {
    sub: claims.sub,
    email: claims.email,
    name: claims.name,
    role: claims.role,
    purpose: claims.purpose ?? 'admin_session',
    iat: now,
    exp: now + ttlSeconds,
  };

  const headerEncoded = base64UrlEncodeString(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadEncoded = base64UrlEncodeString(JSON.stringify(payload));
  const signingInput = `${headerEncoded}.${payloadEncoded}`;

  const key = await importHmacKey(secret);
  const signatureBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(signingInput)
  );
  const signatureEncoded = base64UrlEncodeBytes(new Uint8Array(signatureBuffer));
  return `${signingInput}.${signatureEncoded}`;
}

export async function verifyAdminJwt(
  token: string,
  secret: string,
  expectedPurpose: AdminJwtPurpose = 'admin_session'
): Promise<AdminJwtPayload | null> {
  if (!secret || !token) return null;
  const segments = token.split('.');
  if (segments.length !== 3) return null;

  const [headerEncoded, payloadEncoded, signatureEncoded] = segments;
  const signatureBytes = base64UrlDecodeToBytes(signatureEncoded);
  if (!signatureBytes) return null;

  try {
    const key = await importHmacKey(secret);
    const sigCopy = new Uint8Array(signatureBytes.length);
    sigCopy.set(signatureBytes);

    const validSignature = await crypto.subtle.verify(
      'HMAC',
      key,
      sigCopy,
      new TextEncoder().encode(`${headerEncoded}.${payloadEncoded}`)
    );
    if (!validSignature) return null;

    const payloadBytes = base64UrlDecodeToBytes(payloadEncoded);
    if (!payloadBytes) return null;

    const parsed = JSON.parse(new TextDecoder().decode(payloadBytes)) as Partial<AdminJwtPayload>;
    const now = Math.floor(Date.now() / 1000);
    const tokenPurpose: AdminJwtPurpose =
      parsed.purpose === 'first_login_verify' ? 'first_login_verify' : 'admin_session';

    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.role !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= now ||
      tokenPurpose !== expectedPurpose
    ) {
      return null;
    }

    return {
      sub: parsed.sub,
      email: parsed.email,
      name: typeof parsed.name === 'string' ? parsed.name : parsed.email,
      role: parsed.role,
      purpose: tokenPurpose,
      iat: typeof parsed.iat === 'number' ? parsed.iat : 0,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function extractCookieValue(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      const rawValue = part.slice(idx + 1).trim();
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return rawValue;
      }
    }
  }
  return null;
}

export function buildAdminSessionCookie(
  token: string,
  isHttps: boolean,
  maxAgeSeconds = 60 * 60 * 24 * 7
): string {
  const attrs = [
    `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) {
    attrs.push('Secure');
  }
  return attrs.join('; ');
}

export function buildClearAdminSessionCookie(isHttps: boolean): string {
  const attrs = [
    `${ADMIN_COOKIE_NAME}=`,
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
