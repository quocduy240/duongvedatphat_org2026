import type {
  ScheduleSubscriberEntity,
  SubscriberListOverview,
  SubscriberPublicSummary,
  SubscriberStatus,
} from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  EmailPort,
  SubscriberRepository,
  TourRepository,
} from '../domain/repositories';
import {
  buildUtf8BomCsv,
  calculateRemainingSeats,
  generateSecureTokenHex,
  isValidEmailAddress,
  normalizeEmailAddress,
} from '../domain/rules';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';
import { DomainError } from './publicUseCases';

const ALLOWED_SOURCES = new Set(['homepage', 'itinerary_section', 'footer']);

function sanitizeOptionalName(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[\r\n\t\u0000-\u001f\u007f]+/g, ' ').trim();
  if (!cleaned) return null;
  return cleaned.slice(0, 100);
}

function sanitizeSource(raw?: string | null): string {
  const cleaned = (raw ?? '').trim().toLowerCase();
  return ALLOWED_SOURCES.has(cleaned) ? cleaned : 'homepage';
}

function toPublicSummary(entity: ScheduleSubscriberEntity): SubscriberPublicSummary {
  return {
    id: entity.id,
    email: entity.email,
    full_name: entity.full_name,
    source: entity.source,
    status: entity.status,
    subscribed_at: entity.subscribed_at,
    unsubscribed_at: entity.unsubscribed_at,
    last_notified_at: entity.last_notified_at,
    updated_at: entity.updated_at,
  };
}

function resolveCanonicalBaseUrl(rawBaseUrl?: string): string {
  const candidate = (rawBaseUrl ?? '').trim();
  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
      }
    } catch {
      // Fall through to default
    }
  }
  return 'https://duongvedatphat.org';
}

function toSafeAbsoluteLink(rawUrl: string | undefined, baseUrl: string, fallbackPath: string): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) {
    return `${baseUrl}${fallbackPath}`;
  }
  if (trimmed.startsWith('/')) {
    return `${baseUrl}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject unsafe or malformed schemes such as javascript: or data:
  }
  return `${baseUrl}${fallbackPath}`;
}

export interface SubscribePublicResult {
  email: string;
  full_name: string | null;
  status: SubscriberStatus;
  already_subscribed: boolean;
  reactivated: boolean;
  welcome_email_sent: boolean;
  message: string;
}

export interface BroadcastItineraryResult {
  test_only: boolean;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
}

export class SubscriberUseCases {
  private readonly siteBaseUrl: string;

  constructor(
    private readonly subscriberRepo: SubscriberRepository,
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly adminRepo: AdminRepository,
    private readonly cache: CachePort,
    private readonly emailService: EmailPort,
    publicSiteUrl?: string
  ) {
    this.siteBaseUrl = resolveCanonicalBaseUrl(publicSiteUrl);
  }

  async subscribePublicEmail(
    input: {
      email: string;
      full_name?: string;
      source?: string;
      website?: string;
    },
    remoteIp: string | null
  ): Promise<SubscribePublicResult> {
    if (input.website && input.website.trim().length > 0) {
      throw new DomainError('Yêu cầu không hợp lệ.', 400);
    }

    const rl = await this.cache.checkRateLimit(`subscribe:${remoteIp ?? 'unknown'}`, 6, 600);
    if (!rl.allowed) {
      throw new DomainError(
        'Bạn vừa gửi nhiều yêu cầu đăng ký email liên tiếp. Vui lòng thử lại sau ít phút.',
        429
      );
    }

    const normalizedEmail = normalizeEmailAddress(input.email ?? '');
    if (!isValidEmailAddress(normalizedEmail)) {
      throw new DomainError('Địa chỉ email chưa đúng định dạng. Vui lòng kiểm tra lại.', 400);
    }

    const cleanName = sanitizeOptionalName(input.full_name);
    const cleanSource = sanitizeSource(input.source);
    const unsubscribeToken = generateSecureTokenHex(24);

    const { subscriber, isNew, reactivated } = await this.subscriberRepo.upsertActiveSubscriber({
      email: normalizedEmail,
      full_name: cleanName,
      source: cleanSource,
      unsubscribe_token: unsubscribeToken,
    });

    if (!isNew && !reactivated) {
      return {
        email: subscriber.email,
        full_name: subscriber.full_name,
        status: subscriber.status,
        already_subscribed: true,
        reactivated: false,
        welcome_email_sent: false,
        message:
          'Email này đã có trong danh sách nhận lịch trình mới nhất của Đường Về Đất Phật. Ban tổ chức sẽ gửi tin ngay khi có đợt khởi hành hoặc lịch trình cập nhật.',
      };
    }

    // Send a welcome email with the latest itinerary snapshot (protected by per-email cooldown to prevent inbox flooding)
    let welcomeEmailSent = false;
    const canSendWelcome =
      typeof this.emailService.sendScheduleWelcomeEmail === 'function' &&
      (typeof this.emailService.isConfigured !== 'function' || this.emailService.isConfigured());

    if (canSendWelcome) {
      const welcomeCooldown = await this.cache.checkRateLimit(
        `subscribe_welcome:${normalizedEmail}`,
        1,
        24 * 60 * 60
      );
      if (welcomeCooldown.allowed) {
        try {
          const tour = await this.tourRepo.getPrimaryTour();
          let remainingSeats = tour?.max_seats ?? 30;
          const maxSeats = tour?.max_seats ?? 30;
          if (tour) {
            const seatUsage = await this.bookingRepo.getSeatUsageByTour(tour.id);
            remainingSeats = calculateRemainingSeats(tour.max_seats, seatUsage).remainingSeats;
          }

          const unsubscribeUrl = `${this.siteBaseUrl}/api/v1/public/subscribers/unsubscribe?token=${encodeURIComponent(subscriber.unsubscribe_token)}`;
          const itineraryUrl = `${this.siteBaseUrl}/#lich-trinh`;
          const pdfUrl = toSafeAbsoluteLink(
            tour?.pdf_url,
            this.siteBaseUrl,
            '/api/v1/public/media/brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf'
          );

          const res = await this.emailService.sendScheduleWelcomeEmail!({
            toEmail: subscriber.email,
            fullName: subscriber.full_name,
            tourTitle: tour?.title ?? 'Hành Trình 12 Ngày Trở Về Đất Phật',
            solarDatesLabel: tour?.solar_dates_label ?? '20/10 – 31/10/2026 (DL)',
            lunarDatesLabel: tour?.lunar_dates_label ?? '11/09 – 22/09 năm Bính Ngọ (ÂL)',
            priceVnd: tour?.price_vnd ?? 25_000_000,
            remainingSeats,
            maxSeats,
            itineraryUrl,
            pdfUrl,
            unsubscribeUrl,
          });
          welcomeEmailSent = res.sent;
        } catch {
          welcomeEmailSent = false;
        }
      }
    }

    return {
      email: subscriber.email,
      full_name: subscriber.full_name,
      status: subscriber.status,
      already_subscribed: false,
      reactivated,
      welcome_email_sent: welcomeEmailSent,
      message: reactivated
        ? 'Đã kích hoạt lại đăng ký nhận lịch trình mới nhất cho email của quý đồng đạo.'
        : welcomeEmailSent
          ? 'Đăng ký thành công! Chúng tôi đã gửi bản tóm tắt lịch trình mới nhất tới hộp thư của quý đồng đạo.'
          : 'Đăng ký thành công! Quý đồng đạo sẽ nhận được thông báo qua email ngay khi đoàn mở đợt mới hoặc cập nhật lịch trình.',
    };
  }

  async unsubscribeByToken(rawToken: string): Promise<{
    unsubscribed: boolean;
    email_masked: string | null;
    message: string;
  }> {
    const token = (rawToken ?? '').trim();
    if (!/^[a-f0-9]{32,128}$/i.test(token)) {
      throw new DomainError('Liên kết hủy đăng ký không hợp lệ hoặc đã hết hạn.', 400);
    }

    const subscriber = await this.subscriberRepo.findByUnsubscribeToken(token);
    if (!subscriber) {
      throw new DomainError('Không tìm thấy đăng ký tương ứng với liên kết này.', 404);
    }

    if (subscriber.status !== 'unsubscribed') {
      await this.subscriberRepo.updateStatus(subscriber.id, 'unsubscribed');
    }

    const [local, domain] = subscriber.email.split('@');
    const maskedLocal =
      local.length <= 2 ? `${local[0] ?? '*'}*` : `${local.slice(0, 2)}${'*'.repeat(Math.min(4, local.length - 2))}`;
    return {
      unsubscribed: true,
      email_masked: domain ? `${maskedLocal}@${domain}` : null,
      message: 'Quý đồng đạo đã hủy nhận email thông báo lịch trình thành công.',
    };
  }

  async listAdminSubscribers(filters?: {
    status?: string;
    query?: string;
  }): Promise<SubscriberListOverview> {
    const validStatus: SubscriberStatus | undefined =
      filters?.status === 'active' || filters?.status === 'unsubscribed'
        ? filters.status
        : undefined;
    const all = await this.subscriberRepo.listSubscribers();
    const activeCount = all.filter((s) => s.status === 'active').length;
    const unsubscribedCount = all.length - activeCount;

    const cleanQuery = (filters?.query ?? '').trim().toLowerCase();
    const filtered = all.filter((item) => {
      if (validStatus && item.status !== validStatus) return false;
      if (cleanQuery) {
        const matchEmail = item.email.toLowerCase().includes(cleanQuery);
        const matchName = (item.full_name ?? '').toLowerCase().includes(cleanQuery);
        if (!matchEmail && !matchName) return false;
      }
      return true;
    });

    return {
      total: all.length,
      active_count: activeCount,
      unsubscribed_count: unsubscribedCount,
      subscribers: filtered.map(toPublicSummary),
    };
  }

  async updateAdminSubscriberStatus(
    admin: AdminJwtPayload,
    subscriberId: string,
    status: string,
    remoteIp: string | null
  ): Promise<void> {
    if (status !== 'active' && status !== 'unsubscribed') {
      throw new DomainError('Trạng thái đăng ký email không hợp lệ.', 400);
    }
    const existing = await this.subscriberRepo.findById(subscriberId);
    if (!existing) {
      throw new DomainError('Không tìm thấy người đăng ký email này.', 404);
    }

    await this.subscriberRepo.updateStatus(subscriberId, status);
    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'update_subscriber_status',
      target_type: 'schedule_subscriber',
      target_id: subscriberId,
      metadata_json: JSON.stringify({ email: existing.email, status }),
      ip_address: remoteIp,
    });
  }

  async deleteAdminSubscriber(
    admin: AdminJwtPayload,
    subscriberId: string,
    remoteIp: string | null
  ): Promise<void> {
    const existing = await this.subscriberRepo.findById(subscriberId);
    if (!existing) {
      throw new DomainError('Không tìm thấy người đăng ký email này.', 404);
    }

    await this.subscriberRepo.deleteSubscriber(subscriberId);
    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'delete_subscriber',
      target_type: 'schedule_subscriber',
      target_id: subscriberId,
      metadata_json: JSON.stringify({ email: existing.email }),
      ip_address: remoteIp,
    });
  }

  async exportAdminSubscribersCsv(
    admin: AdminJwtPayload,
    remoteIp: string | null,
    onlyActive = false
  ): Promise<string> {
    const list = await this.subscriberRepo.listSubscribers(
      onlyActive ? { status: 'active' } : undefined
    );

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'export_subscribers_csv',
      target_type: 'schedule_subscriber',
      target_id: 'all',
      metadata_json: JSON.stringify({ count: list.length, only_active: onlyActive }),
      ip_address: remoteIp,
    });

    const headers = [
      'Email',
      'Họ tên / Pháp danh',
      'Trạng thái',
      'Nguồn đăng ký',
      'Ngày đăng ký',
      'Lần gửi thông báo gần nhất',
    ];
    const rows = list.map((sub) => [
      sub.email,
      sub.full_name ?? '',
      sub.status === 'active' ? 'Đang nhận tin' : 'Đã hủy',
      sub.source,
      sub.subscribed_at,
      sub.last_notified_at ?? '',
    ]);

    return buildUtf8BomCsv(headers, rows);
  }

  async broadcastItineraryUpdate(
    admin: AdminJwtPayload,
    input: {
      subject: string;
      headline: string;
      message_body: string;
      highlight_dates?: string;
      cta_label?: string;
      cta_url?: string;
      test_only?: boolean;
    },
    remoteIp: string | null
  ): Promise<BroadcastItineraryResult> {
    const subject = (input.subject ?? '').replace(/[\r\n]+/g, ' ').trim();
    const headline = (input.headline ?? '').replace(/[\r\n]+/g, ' ').trim();
    const messageBody = (input.message_body ?? '').trim();
    const highlightDates = (input.highlight_dates ?? '').replace(/[\r\n]+/g, ' ').trim();
    const ctaLabel = (input.cta_label ?? 'Xem lịch trình chi tiết').trim().slice(0, 60) || 'Xem lịch trình chi tiết';
    const ctaUrl = toSafeAbsoluteLink(input.cta_url, this.siteBaseUrl, '/#lich-trinh');

    if (subject.length < 4 || subject.length > 160) {
      throw new DomainError('Tiêu đề email phải từ 4 đến 160 ký tự.', 400);
    }
    if (headline.length < 4 || headline.length > 160) {
      throw new DomainError('Tiêu đề nội dung phải từ 4 đến 160 ký tự.', 400);
    }
    if (messageBody.length < 10 || messageBody.length > 5000) {
      throw new DomainError('Nội dung thông báo phải từ 10 đến 5.000 ký tự.', 400);
    }

    const canSend =
      typeof this.emailService.sendItineraryBroadcastEmail === 'function' &&
      (typeof this.emailService.isConfigured !== 'function' || this.emailService.isConfigured());
    if (!canSend) {
      throw new DomainError(
        'Máy chủ chưa cấu hình RESEND_API_KEY hoặc BREVO_API_KEY nên chưa thể gửi email hàng loạt. Ban tổ chức có thể xuất file CSV danh sách email để gửi thủ công.',
        503
      );
    }

    if (input.test_only) {
      const testRes = await this.emailService.sendItineraryBroadcastEmail!({
        toEmail: admin.email,
        fullName: admin.name,
        subject: `[Thử nghiệm] ${subject}`,
        headline,
        messageBody,
        highlightDates: highlightDates || undefined,
        ctaLabel,
        ctaUrl,
        unsubscribeUrl: `${this.siteBaseUrl}/#nhan-lich-trinh`,
      });

      if (!testRes.sent) {
        throw new DomainError(
          `Không thể gửi email thử nghiệm (${testRes.error ?? 'lỗi dịch vụ email'}).`,
          502
        );
      }

      return {
        test_only: true,
        total_recipients: 1,
        sent_count: 1,
        failed_count: 0,
      };
    }

    const activeSubscribers = await this.subscriberRepo.listSubscribers({ status: 'active' });
    if (activeSubscribers.length === 0) {
      throw new DomainError('Hiện chưa có email nào đang đăng ký nhận lịch trình.', 400);
    }

    // Limit single synchronous Worker invocation batch safely to avoid execution timeout
    const MAX_PER_BROADCAST = 100;
    const batch = activeSubscribers.slice(0, MAX_PER_BROADCAST);
    const sentIds: string[] = [];
    let failedCount = 0;

    for (const sub of batch) {
      const unsubscribeUrl = `${this.siteBaseUrl}/api/v1/public/subscribers/unsubscribe?token=${encodeURIComponent(sub.unsubscribe_token)}`;
      try {
        const res = await this.emailService.sendItineraryBroadcastEmail!({
          toEmail: sub.email,
          fullName: sub.full_name,
          subject,
          headline,
          messageBody,
          highlightDates: highlightDates || undefined,
          ctaLabel,
          ctaUrl,
          unsubscribeUrl,
        });
        if (res.sent) {
          sentIds.push(sub.id);
        } else {
          failedCount += 1;
        }
      } catch {
        failedCount += 1;
      }
    }

    if (sentIds.length > 0) {
      await this.subscriberRepo.markNotified(sentIds, new Date().toISOString());
    }

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'broadcast_itinerary_update',
      target_type: 'schedule_subscriber',
      target_id: 'broadcast',
      metadata_json: JSON.stringify({
        subject,
        total_recipients: batch.length,
        sent_count: sentIds.length,
        failed_count: failedCount,
      }),
      ip_address: remoteIp,
    });

    return {
      test_only: false,
      total_recipients: batch.length,
      sent_count: sentIds.length,
      failed_count: failedCount,
    };
  }
}
