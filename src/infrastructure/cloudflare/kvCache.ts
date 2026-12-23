import type { CachePort } from '../../domain/repositories';

export class KvCacheAdapter implements CachePort {
  constructor(private readonly kv: KVNamespace) {}

  async getJson<T>(key: string): Promise<T | null> {
    const data = await this.kv.get(key, 'json');
    return (data as T | null) ?? null;
  }

  async putJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.kv.put(key, JSON.stringify(value), {
      expirationTtl: Math.max(60, Math.floor(ttlSeconds)),
    });
  }

  async delete(key: string): Promise<void> {
    await this.kv.delete(key);
  }

  async checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number }> {
    const bucketWindow = Math.floor(Date.now() / 1000 / windowSeconds);
    const rlKey = `rl:${key}:${bucketWindow}`;
    const raw = await this.kv.get(rlKey);
    const current = raw ? Number.parseInt(raw, 10) : 0;

    if (current >= maxRequests) {
      return { allowed: false, remaining: 0 };
    }

    const next = current + 1;
    await this.kv.put(rlKey, String(next), {
      expirationTtl: Math.max(60, windowSeconds + 10),
    });

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - next),
    };
  }
}
