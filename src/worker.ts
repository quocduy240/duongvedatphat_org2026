/// <reference types="@cloudflare/workers-types" />

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  ADMIN_TOKEN: string;
}

interface ItemPayload {
  title?: unknown;
  description?: unknown;
  image_url?: unknown;
}

const ALLOWED_ORIGINS = new Set([
  'https://duongvedatphat.org',
  'https://www.duongvedatphat.org',
]);

const ALLOWED_IMAGE_MIME_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 4000;
const CACHE_KEY_ALL_ITEMS = 'cache:items:all';

function getCorsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin');
  const requestOrigin = new URL(request.url).origin;

  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };

  if (
    origin &&
    (origin === requestOrigin ||
      ALLOWED_ORIGINS.has(origin) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))
  ) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

function jsonResponse(request: Request, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...getCorsHeaders(request),
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function verifyAdminToken(request: Request, env: Env): boolean {
  if (!env.ADMIN_TOKEN) return false;
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;

  const token = authHeader.slice(7).trim();
  const expected = env.ADMIN_TOKEN;
  const encoder = new TextEncoder();
  const tokenBytes = encoder.encode(token);
  const expectedBytes = encoder.encode(expected);

  if (tokenBytes.length !== expectedBytes.length) return false;

  let mismatch = 0;
  for (let i = 0; i < tokenBytes.length; i++) {
    mismatch |= tokenBytes[i] ^ expectedBytes[i];
  }
  return mismatch === 0;
}

function validateImageUrl(rawUrl: unknown): string | null {
  if (rawUrl === undefined || rawUrl === null || rawUrl === '') return '';
  if (typeof rawUrl !== 'string') return null;

  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.length > 1024) return null;

  if (trimmed.startsWith('/api/files/uploads/') || trimmed.startsWith('/src/assets/')) {
    if (trimmed.includes('..') || trimmed.includes('\\')) return null;
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }

  return null;
}

function parseItemPayload(body: ItemPayload): {
  title: string;
  description: string;
  image_url: string;
} | null {
  if (typeof body.title !== 'string') return null;
  const title = body.title.trim();
  if (!title || title.length > MAX_TITLE_LENGTH) return null;

  const description =
    typeof body.description === 'string'
      ? body.description.trim().slice(0, MAX_DESCRIPTION_LENGTH)
      : '';

  const validatedImageUrl = validateImageUrl(body.image_url);
  if (validatedImageUrl === null) return null;

  return {
    title,
    description,
    image_url: validatedImageUrl,
  };
}

function parsePositiveIntId(rawId: string | null): number | null {
  if (!rawId || !/^\d+$/.test(rawId)) return null;
  const parsed = Number.parseInt(rawId, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: getCorsHeaders(request),
      });
    }

    if (path.startsWith('/api/')) {
      try {
        if (path === '/api/auth/verify' && method === 'POST') {
          return verifyAdminToken(request, env)
            ? jsonResponse(request, { success: true })
            : jsonResponse(request, { success: false, error: 'Sai Admin Token' }, 401);
        }

        if (['POST', 'PUT', 'DELETE'].includes(method) && !verifyAdminToken(request, env)) {
          return jsonResponse(request, { success: false, error: 'Unauthorized' }, 401);
        }

        if (path === '/api/items' && method === 'GET') {
          const cached = await env.KV.get(CACHE_KEY_ALL_ITEMS, 'json');
          if (cached) {
            return jsonResponse(request, { source: 'KV_CACHE', data: cached });
          }

          const { results } = await env.DB.prepare(
            'SELECT id, title, description, image_url, status, created_at FROM items ORDER BY id DESC'
          ).all();

          ctx.waitUntil(
            env.KV.put(CACHE_KEY_ALL_ITEMS, JSON.stringify(results), { expirationTtl: 300 })
          );
          return jsonResponse(request, { source: 'D1_DATABASE', data: results });
        }

        if (path === '/api/items' && method === 'POST') {
          const rawBody = (await request.json()) as ItemPayload;
          const payload = parseItemPayload(rawBody);
          if (!payload) {
            return jsonResponse(
              request,
              {
                success: false,
                error: 'Dữ liệu không hợp lệ (kiểm tra tiêu đề hoặc đường dẫn ảnh).',
              },
              400
            );
          }

          const res = await env.DB.prepare(
            'INSERT INTO items (title, description, image_url) VALUES (?, ?, ?)'
          )
            .bind(payload.title, payload.description, payload.image_url)
            .run();

          ctx.waitUntil(env.KV.delete(CACHE_KEY_ALL_ITEMS));
          return jsonResponse(request, { success: true, meta: res.meta }, 201);
        }

        if (path === '/api/items' && method === 'PUT') {
          const itemId = parsePositiveIntId(url.searchParams.get('id'));
          const rawBody = (await request.json()) as ItemPayload;
          const payload = parseItemPayload(rawBody);

          if (!itemId || !payload) {
            return jsonResponse(
              request,
              {
                success: false,
                error: 'Thiếu mã bài viết hợp lệ hoặc dữ liệu không đúng định dạng.',
              },
              400
            );
          }

          await env.DB.prepare(
            'UPDATE items SET title = ?, description = ?, image_url = ? WHERE id = ?'
          )
            .bind(payload.title, payload.description, payload.image_url, itemId)
            .run();

          ctx.waitUntil(env.KV.delete(CACHE_KEY_ALL_ITEMS));
          return jsonResponse(request, { success: true });
        }

        if (path === '/api/items' && method === 'DELETE') {
          const itemId = parsePositiveIntId(url.searchParams.get('id'));
          if (!itemId) {
            return jsonResponse(request, { success: false, error: 'Thiếu id hợp lệ' }, 400);
          }

          await env.DB.prepare('DELETE FROM items WHERE id = ?').bind(itemId).run();
          ctx.waitUntil(env.KV.delete(CACHE_KEY_ALL_ITEMS));
          return jsonResponse(request, { success: true });
        }

        if (path === '/api/upload' && method === 'POST') {
          const formData = await request.formData();
          const fileEntry = formData.get('file');
          if (!(fileEntry instanceof File)) {
            return jsonResponse(request, { success: false, error: 'Không có tệp hợp lệ' }, 400);
          }

          if (fileEntry.size === 0 || fileEntry.size > MAX_UPLOAD_BYTES) {
            return jsonResponse(
              request,
              { success: false, error: 'Kích thước ảnh phải từ 1 byte đến tối đa 10 MB.' },
              400
            );
          }

          const ext = ALLOWED_IMAGE_MIME_TYPES[fileEntry.type];
          if (!ext) {
            return jsonResponse(
              request,
              {
                success: false,
                error: 'Chỉ hỗ trợ tải lên ảnh định dạng JPG, PNG, WebP hoặc GIF.',
              },
              400
            );
          }

          const fileKey = `uploads/${Date.now()}-${crypto.randomUUID()}.${ext}`;
          await env.R2.put(fileKey, await fileEntry.arrayBuffer(), {
            httpMetadata: { contentType: fileEntry.type },
          });

          return jsonResponse(request, {
            success: true,
            key: fileKey,
            url: `/api/files/${fileKey}`,
          });
        }

        if (path.startsWith('/api/files/') && method === 'GET') {
          const rawKey = decodeURIComponent(path.slice('/api/files/'.length));
          if (
            !rawKey.startsWith('uploads/') ||
            rawKey.includes('..') ||
            rawKey.includes('\\') ||
            !/^uploads\/[a-zA-Z0-9._-]+$/.test(rawKey)
          ) {
            return jsonResponse(request, { error: 'Đường dẫn tệp không hợp lệ' }, 400);
          }

          const object = await env.R2.get(rawKey);
          if (!object) {
            return jsonResponse(request, { error: 'Không tìm thấy tệp' }, 404);
          }

          const headers = new Headers(getCorsHeaders(request));
          object.writeHttpMetadata(headers);
          headers.set('etag', object.httpEtag);
          headers.set('Cache-Control', 'public, max-age=86400');
          headers.set('X-Content-Type-Options', 'nosniff');
          headers.set('Content-Disposition', 'inline');
          return new Response(object.body, { headers });
        }

        return jsonResponse(request, { error: 'API route not found' }, 404);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Server Error';
        return jsonResponse(request, { success: false, error: message }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
