import { describe, expect, it } from 'vitest';
import { SubscriberUseCases } from '../application/subscriberUseCases';
import type {
  AuditLogEntity,
  ScheduleSubscriberEntity,
  SubscriberStatus,
  TourEntity,
} from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  EmailPort,
  ItineraryBroadcastEmailPayload,
  ScheduleWelcomeEmailPayload,
  SubscriberRepository,
  TourRepository,
} from '../domain/repositories';
import { isValidEmailAddress, normalizeEmailAddress } from '../domain/rules';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';

function buildFixture(opts?: { emailConfigured?: boolean }) {
  const emailConfigured = opts?.emailConfigured ?? true;
  const rows: ScheduleSubscriberEntity[] = [];
  const auditLogs: Array<Omit<AuditLogEntity, 'id' | 'created_at'>> = [];
  const welcomeEmails: ScheduleWelcomeEmailPayload[] = [];
  const broadcastEmails: ItineraryBroadcastEmailPayload[] = [];
  const rlHits = new Map<string, number>();

  const subscriberRepo: SubscriberRepository = {
    async findByEmail(email) {
      return rows.find((r) => r.email === email.toLowerCase()) ?? null;
    },
    async findById(id) {
      return rows.find((r) => r.id === id) ?? null;
    },
    async findByUnsubscribeToken(token) {
      return rows.find((r) => r.unsubscribe_token === token) ?? null;
    },
    async upsertActiveSubscriber(input) {
      const now = new Date().toISOString();
      const existing = rows.find((r) => r.email === input.email);
      if (existing) {
        if (existing.status === 'active') {
          if (input.full_name) existing.full_name = input.full_name;
          existing.updated_at = now;
          return { subscriber: existing, isNew: false, reactivated: false };
        }
        existing.status = 'active';
        existing.full_name = input.full_name ?? existing.full_name;
        existing.unsubscribe_token = input.unsubscribe_token;
        existing.unsubscribed_at = null;
        existing.updated_at = now;
        return { subscriber: existing, isNew: false, reactivated: true };
      }
      const created: ScheduleSubscriberEntity = {
        id: `sub_${rows.length + 1}`,
        email: input.email,
        full_name: input.full_name,
        source: input.source,
        status: 'active',
        unsubscribe_token: input.unsubscribe_token,
        subscribed_at: now,
        unsubscribed_at: null,
        last_notified_at: null,
        updated_at: now,
      };
      rows.push(created);
      return { subscriber: created, isNew: true, reactivated: false };
    },
    async listSubscribers(filters) {
      return rows.filter((r) => (!filters?.status ? true : r.status === filters.status));
    },
    async updateStatus(id, status: SubscriberStatus) {
      const found = rows.find((r) => r.id === id);
      if (found) {
        found.status = status;
        found.unsubscribed_at = status === 'unsubscribed' ? new Date().toISOString() : null;
      }
    },
    async deleteSubscriber(id) {
      const idx = rows.findIndex((r) => r.id === id);
      if (idx >= 0) rows.splice(idx, 1);
    },
    async markNotified(ids, notifiedAt) {
      for (const r of rows) {
        if (ids.includes(r.id)) {
          r.last_notified_at = notifiedAt;
        }
      }
    },
  };

  const sampleTour: TourEntity = {
    id: 'tour-dp26',
    slug: 'an-do-nepal-12n-2026',
    title: 'Hành Trình 12 Ngày Trở Về Đất Phật',
    subtitle: 'Ấn Độ – Nepal',
    departure_date: '2026-10-20',
    return_date: '2026-10-31',
    solar_dates_label: '20/10 – 31/10/2026 (DL)',
    lunar_dates_label: '11/09 – 22/09 (ÂL)',
    gathering_note: 'Tối 19/10 tại TSN',
    price_vnd: 25_000_000,
    deposit_phase1_vnd: 15_000_000,
    deposit_phase2_vnd: 10_000_000,
    phase2_deadline_days_before: 15,
    max_seats: 30,
    coordinator_name: 'Tịnh Thanh',
    coordinator_phone: '0388 770 353',
    inclusions: [],
    exclusions: [],
    deposit_policy_markdown: '',
    pdf_url: '/api/v1/public/media/brochure/test.pdf',
    status: 'open',
    updated_at: '2026-09-01T00:00:00.000Z',
  };

  const tourRepo = {
    getPrimaryTour: async () => sampleTour,
  } as unknown as TourRepository;

  const bookingRepo = {
    getSeatUsageByTour: async () => [],
  } as unknown as BookingRepository;

  const adminRepo = {
    appendAuditLog: async (entry: Omit<AuditLogEntity, 'id' | 'created_at'>) => {
      auditLogs.push(entry);
    },
  } as unknown as AdminRepository;

  const cache: CachePort = {
    getJson: async () => null,
    putJson: async () => {},
    delete: async () => {},
    checkRateLimit: async (key, maxRequests) => {
      const next = (rlHits.get(key) ?? 0) + 1;
      rlHits.set(key, next);
      return { allowed: next <= maxRequests, remaining: Math.max(0, maxRequests - next) };
    },
  };

  const emailService: EmailPort = {
    isConfigured: () => emailConfigured,
    sendBookingNotification: async () => ({ sent: emailConfigured, provider: 'resend' }),
    sendAdminLoginOtp: async () => ({ sent: emailConfigured, provider: 'resend' }),
    sendScheduleWelcomeEmail: async (payload) => {
      welcomeEmails.push(payload);
      return { sent: emailConfigured, provider: 'resend' };
    },
    sendItineraryBroadcastEmail: async (payload) => {
      broadcastEmails.push(payload);
      return { sent: emailConfigured, provider: 'resend' };
    },
  };

  const uc = new SubscriberUseCases(
    subscriberRepo,
    tourRepo,
    bookingRepo,
    adminRepo,
    cache,
    emailService,
    'https://duongvedatphat.org'
  );

  const adminSession: AdminJwtPayload = {
    sub: 'adm_super_1',
    email: 'quocduy240@gmail.com',
    name: 'SuperAdmin Quốc Duy',
    role: 'super_admin',
    purpose: 'admin_session',
    iat: 1000,
    exp: 9999999999,
  };

  return { uc, rows, auditLogs, welcomeEmails, broadcastEmails, adminSession };
}

describe('Itinerary Email Subscriptions & Broadcast', () => {
  it('validates email format strictly and blocks CRLF header injection', () => {
    expect(isValidEmailAddress(normalizeEmailAddress('  PhapDanh@Gmail.com  '))).toBe(true);
    expect(isValidEmailAddress('bad-email')).toBe(false);
    expect(isValidEmailAddress('victim@gmail.com\r\nBcc: attacker@evil.com')).toBe(false);
  });

  it('rejects honeypot bot submissions', async () => {
    const { uc } = buildFixture();
    await expect(
      uc.subscribePublicEmail(
        { email: 'bot@example.com', website: 'https://spam.example.com' },
        '1.2.3.4'
      )
    ).rejects.toThrow(/không hợp lệ/);
  });

  it('subscribes new email, sends one welcome email, handles duplicates idempotently, and supports unsubscribe + reactivate', async () => {
    const { uc, rows, welcomeEmails } = buildFixture();

    const first = await uc.subscribePublicEmail(
      { email: 'DongDao@Gmail.com', full_name: 'Phật tử Minh Tâm', source: 'itinerary_section' },
      '10.0.0.1'
    );
    expect(first.email).toBe('dongdao@gmail.com');
    expect(first.already_subscribed).toBe(false);
    expect(first.welcome_email_sent).toBe(true);
    expect(welcomeEmails).toHaveLength(1);
    expect(welcomeEmails[0].unsubscribeUrl).toContain(
      'https://duongvedatphat.org/api/v1/public/subscribers/unsubscribe?token='
    );

    // Duplicate signup is idempotent and does not send another welcome email
    const dup = await uc.subscribePublicEmail(
      { email: 'dongdao@gmail.com', full_name: 'Phật tử Minh Tâm' },
      '10.0.0.1'
    );
    expect(dup.already_subscribed).toBe(true);
    expect(dup.welcome_email_sent).toBe(false);
    expect(welcomeEmails).toHaveLength(1);

    // One-click unsubscribe via token
    const token = rows[0].unsubscribe_token;
    const unsub = await uc.unsubscribeByToken(token);
    expect(unsub.unsubscribed).toBe(true);
    expect(rows[0].status).toBe('unsubscribed');

    // Re-subscribe reactivates cleanly (cooldown prevents duplicate welcome spam within 24h)
    const reactivated = await uc.subscribePublicEmail({ email: 'dongdao@gmail.com' }, '10.0.0.1');
    expect(reactivated.reactivated).toBe(true);
    expect(reactivated.welcome_email_sent).toBe(false);
    expect(rows[0].status).toBe('active');
  });

  it('neutralizes CSV formula payloads and broadcasts only to active subscribers with audit logs', async () => {
    const { uc, broadcastEmails, auditLogs, adminSession } = buildFixture();

    await uc.subscribePublicEmail(
      { email: 'alice@gmail.com', full_name: '=CMD|calc!A0' },
      '10.0.0.2'
    );
    await uc.subscribePublicEmail(
      { email: 'bob@gmail.com', full_name: 'Minh An' },
      '10.0.0.3'
    );

    const overview = await uc.listAdminSubscribers();
    expect(overview.active_count).toBe(2);

    // Unsubscribe Bob
    const bobRow = overview.subscribers.find((s) => s.email === 'bob@gmail.com')!;
    await uc.updateAdminSubscriberStatus(adminSession, bobRow.id, 'unsubscribed', '127.0.0.1');

    // Export CSV neutralizes leading '=' formula
    const csv = await uc.exportAdminSubscribersCsv(adminSession, '127.0.0.1', false);
    expect(csv).toContain("'=CMD|calc!A0");

    // Broadcast sends only to active subscriber (Alice) and sanitizes javascript: CTA links
    const sent = await uc.broadcastItineraryUpdate(
      adminSession,
      {
        subject: 'Cập nhật lịch trình đoàn tháng 10/2026',
        headline: 'Lịch trình chính thức 12 ngày Ấn Độ – Nepal',
        message_body: 'Kính gửi quý đồng đạo bản cập nhật lịch trình và thời gian tập trung.',
        cta_url: 'javascript:alert(1)',
      },
      '127.0.0.1'
    );
    expect(sent.sent_count).toBe(1);
    expect(broadcastEmails).toHaveLength(1);
    expect(broadcastEmails[0].toEmail).toBe('alice@gmail.com');
    expect(broadcastEmails[0].ctaUrl).toBe('https://duongvedatphat.org/#lich-trinh');
    expect(auditLogs.some((l) => l.action === 'broadcast_itinerary_update')).toBe(true);
  });
});
