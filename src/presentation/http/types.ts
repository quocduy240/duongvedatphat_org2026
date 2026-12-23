import type { AdminJwtPayload } from '../../infrastructure/crypto/jwt';

export interface WorkerBindings {
  ASSETS: Fetcher;
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  JWT_SECRET: string;
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_SITE_KEY?: string;
  PUBLIC_SITE_URL?: string;
  ALLOW_DEV_BYPASS_TURNSTILE?: string;
}

export interface WorkerAppEnv {
  Bindings: WorkerBindings;
  Variables: {
    adminSession: AdminJwtPayload;
  };
}
