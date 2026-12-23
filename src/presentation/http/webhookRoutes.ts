import { Hono } from 'hono';
import { HandlePaymentWebhookUseCase } from '../../application/paymentUseCases';
import type { WorkerAppEnv } from './types';

export function createWebhookRoutes(
  buildPaymentWebhookUseCase: (env: WorkerAppEnv['Bindings']) => HandlePaymentWebhookUseCase
) {
  const app = new Hono<WorkerAppEnv>();

  app.post('/payment', async (c) => {
    const rawBody = await c.req.text();
    const uc = buildPaymentWebhookUseCase(c.env);

    const hmacSignature =
      c.req.header('x-webhook-signature') ??
      c.req.header('x-sepay-signature') ??
      c.req.header('x-casso-signature') ??
      null;

    const result = await uc.handleInboundWebhook({
      rawBody,
      headers: {
        authorization: c.req.header('Authorization') ?? null,
        webhookSecret: c.req.header('x-webhook-secret') ?? null,
        secureToken: c.req.header('secure-token') ?? null,
        hmacSignature,
      },
    });

    return c.json({ success: true, data: result });
  });

  return app;
}
