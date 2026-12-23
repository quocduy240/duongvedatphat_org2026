import { constantTimeStringEqual } from './password';

const textEncoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export async function computeHmacSha256Hex(rawBody: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, textEncoder.encode(rawBody));
  return bytesToHex(new Uint8Array(sigBuffer));
}

export interface WebhookAuthHeaders {
  authorization?: string | null;
  webhookSecret?: string | null;
  secureToken?: string | null;
  hmacSignature?: string | null;
}

/**
 * Verifies inbound payment webhook authentication against PAYMENT_WEBHOOK_SECRET.
 * Supports:
 * 1) HMAC-SHA256 hex digest over raw body (x-webhook-signature / x-sepay-signature / x-casso-signature)
 * 2) Constant-time API key headers (Authorization: Apikey <secret>, Authorization: Bearer <secret>, x-webhook-secret, secure-token)
 * Fails closed when secret is empty or credentials do not match.
 */
export async function verifyPaymentWebhookRequest(params: {
  rawBody: string;
  secret: string | undefined;
  headers: WebhookAuthHeaders;
}): Promise<boolean> {
  const expectedSecret = (params.secret ?? '').trim();
  if (!expectedSecret || expectedSecret.length < 12) {
    return false;
  }

  // 1) Check HMAC-SHA256 signature header first when supplied
  const sigHeader = (params.headers.hmacSignature ?? '').trim();
  if (sigHeader) {
    const normalizedSig = sigHeader.replace(/^sha256=/i, '').trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(normalizedSig)) {
      return false;
    }
    const expectedHex = await computeHmacSha256Hex(params.rawBody, expectedSecret);
    return constantTimeStringEqual(normalizedSig, expectedHex);
  }

  // 2) Check API Key / Shared Secret headers in constant time (SePay Apikey, Casso secure-token, generic x-webhook-secret)
  const candidates: string[] = [];
  if (params.headers.webhookSecret) {
    candidates.push(params.headers.webhookSecret.trim());
  }
  if (params.headers.secureToken) {
    candidates.push(params.headers.secureToken.trim());
  }
  if (params.headers.authorization) {
    const auth = params.headers.authorization.trim();
    const match = /^(?:Apikey|Bearer)\s+(.+)$/i.exec(auth);
    if (match) {
      candidates.push(match[1].trim());
    }
  }

  for (const candidate of candidates) {
    if (candidate && constantTimeStringEqual(candidate, expectedSecret)) {
      return true;
    }
  }

  return false;
}
