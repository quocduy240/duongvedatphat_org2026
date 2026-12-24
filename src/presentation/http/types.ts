import type { AdminJwtPayload } from '../../infrastructure/crypto/jwt';

export interface WorkerBindings {
  ASSETS: Fetcher;
  DB: D1Database;
  KV: KVNamespace;
  R2: R2Bucket;
  JWT_SECRET: string;
  ADMIN_INITIAL_PASSWORD?: string;
  RESEND_API_KEY?: string;
  BREVO_API_KEY?: string;
  ALLOW_FIRST_LOGIN_WITHOUT_EMAIL_OTP?: string;
  EMAIL_FROM?: string;
  BOOKING_NOTIFY_EMAIL?: string;
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_HOSTNAMES?: string;
  PUBLIC_SITE_URL?: string;
  APP_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  ALLOW_DEV_BYPASS_TURNSTILE?: string;
  BANK_CODE?: string;
  BANK_ACCOUNT_NO?: string;
  BANK_ACCOUNT_NAME?: string;
  PAYMENT_WEBHOOK_SECRET?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  KYC_RETENTION_DAYS_AFTER_TRIP?: string;
  BACKUP_RETENTION_DAYS?: string;
  GOOGLE_SERVICE_ACCOUNT_EMAIL?: string;
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY?: string;
  GOOGLE_SHEET_ID?: string;
  GOOGLE_SHEET_TAB?: string;
  GOOGLE_SHEET_OWNER_EMAIL?: string;
}

export interface WorkerAppEnv {
  Bindings: WorkerBindings;
  Variables: {
    adminSession: AdminJwtPayload;
  };
}
