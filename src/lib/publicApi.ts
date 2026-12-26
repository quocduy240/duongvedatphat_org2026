import type {
  AnnouncementEntity,
  ArticleCategory,
  ArticleEntity,
  BookingStatus,
  DeparturePublicSummary,
  DocumentType,
  FaqEntity,
  HolySiteEntity,
  ItineraryDayEntity,
  ItineraryMetaEntity,
  PaymentStatus,
  RoomPreference,
  TourEntity,
  VietQrResult,
  VisaStatus,
} from '../domain/entities';
import {
  FALLBACK_PUBLIC_BUNDLE,
  FALLBACK_TOUR,
  getFallbackArticleBySlug,
} from '../data/publicContentFallback';

export type PublicArticleSummary = Omit<ArticleEntity, 'content_markdown'>;

export interface PublicTourBundleResponse {
  tour: TourEntity;
  booked_seats: number;
  remaining_seats: number;
  phase2_deadline_date: string;
  holy_sites: HolySiteEntity[];
  itinerary_days: ItineraryDayEntity[];
  itinerary_meta: ItineraryMetaEntity;
  announcements: AnnouncementEntity[];
  faqs: FaqEntity[];
  articles: PublicArticleSummary[];
  turnstile_site_key: string;
}

export interface CreateBookingPayload {
  departure_code?: string;
  contact_name: string;
  contact_phone: string;
  contact_email?: string;
  pilgrim_count: number;
  room_preference: RoomPreference;
  passport_status_note: string;
  special_note: string;
  turnstile_token: string;
  'cf-turnstile-response'?: string;
  website?: string;
}

export interface CreateBookingResponse {
  booking_code: string;
  contact_name: string;
  contact_phone: string;
  pilgrim_count: number;
  room_preference: RoomPreference;
  booking_status: BookingStatus;
  payment_status: PaymentStatus;
  total_amount_vnd: number;
  phase1_required_vnd: number;
  phase2_required_vnd: number;
  phase2_deadline_date: string;
  zalo_prefill_url: string;
  zalo_prefill_message: string;
  coordinator_name: string;
  coordinator_phone: string;
  email_notified: boolean;
  created_at: string;
}

export interface LookupBookingResponse {
  booking: {
    booking_code: string;
    contact_name: string;
    contact_phone: string;
    pilgrim_count: number;
    room_preference: RoomPreference;
    booking_status: BookingStatus;
    payment_status: PaymentStatus;
    total_amount_vnd: number;
    paid_amount_vnd: number;
    remaining_amount_vnd: number;
    phase1_required_vnd: number;
    phase2_required_vnd: number;
    phase2_deadline_date: string;
    created_at: string;
  };
  pilgrims: Array<{
    id: string;
    full_name: string;
    dharma_name: string | null;
    passport_expiry: string | null;
    passport_validity: {
      isValid: boolean;
      status: 'missing' | 'valid' | 'expiring_soon' | 'invalid_format';
      message: string;
      requiredMinExpiryDate: string;
      daysRemainingFromDeparture: number | null;
      reason?: string;
    };
    india_visa_status: VisaStatus;
    nepal_visa_status: VisaStatus;
  }>;
  payments: Array<{
    id: string;
    phase: number;
    amount_vnd: number;
    method: string;
    paid_at: string;
  }>;
  documents: Array<{
    id: string;
    doc_type: DocumentType;
    original_filename: string;
    size_bytes: number;
    uploaded_at: string;
  }>;
  zalo_prefill_url: string;
  zalo_prefill_message: string;
}

export interface UploadedDocumentResponse {
  id: string;
  doc_type: DocumentType;
  original_filename: string;
  size_bytes: number;
  uploaded_at: string;
}

export interface PublicTurnstileConfig {
  enabled: boolean;
  site_key: string;
}

export interface SubscribeSchedulePayload {
  email: string;
  full_name?: string;
  source?: 'homepage' | 'itinerary_section' | 'footer';
  website?: string;
}

export interface SubscribeScheduleResponse {
  email: string;
  full_name: string | null;
  status: 'active' | 'unsubscribed';
  already_subscribed: boolean;
  reactivated: boolean;
  welcome_email_sent: boolean;
  message: string;
}

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly isNetworkOrOffline = false
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function parseJsonEnvelope<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiClientError(
      'Hệ thống đang chạy ở chế độ xem trước cục bộ. Khi triển khai trên duongvedatphat.org, dữ liệu sẽ được kết nối trực tiếp.',
      response.status,
      true
    );
  }
  const payload = (await response.json()) as {
    success?: boolean;
    data?: T;
    error?: string;
    message?: string;
  };
  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new ApiClientError(
      payload.error || payload.message || 'Không thể xử lý yêu cầu lúc này. Vui lòng thử lại.',
      response.status
    );
  }
  return payload.data;
}

const KNOWN_PRODUCTION_TURNSTILE_HOSTS = new Set([
  'duongvedatphat.org',
  'www.duongvedatphat.org',
  'duongvedatphatorg2026.quocduy240.workers.dev',
]);
const PUBLIC_PRODUCTION_TURNSTILE_SITE_KEY = '0x4AAAAAAG98wA5yZs3zhDda';

export async function fetchPublicTurnstileConfig(): Promise<PublicTurnstileConfig> {
  try {
    const res = await fetch('/api/v1/public/turnstile-config', {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    const data = await parseJsonEnvelope<PublicTurnstileConfig>(res);
    return {
      enabled: Boolean(data.enabled && data.site_key),
      site_key: data.enabled ? String(data.site_key || '').trim() : '',
    };
  } catch {
    const currentHost =
      typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    if (KNOWN_PRODUCTION_TURNSTILE_HOSTS.has(currentHost)) {
      return {
        enabled: true,
        site_key: PUBLIC_PRODUCTION_TURNSTILE_SITE_KEY,
      };
    }
    return { enabled: false, site_key: '' };
  }
}

export async function fetchPublicTourBundle(): Promise<{
  bundle: PublicTourBundleResponse;
  isLiveApi: boolean;
}> {
  try {
    const res = await fetch('/api/v1/public/tour', {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    const data = await parseJsonEnvelope<PublicTourBundleResponse>(res);
    return { bundle: data, isLiveApi: true };
  } catch {
    return {
      bundle: FALLBACK_PUBLIC_BUNDLE,
      isLiveApi: false,
    };
  }
}

export async function subscribeScheduleEmail(
  payload: SubscribeSchedulePayload
): Promise<SubscribeScheduleResponse> {
  let res: Response;
  try {
    res = await fetch('/api/v1/public/subscribers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError(
      'Không thể kết nối máy chủ lúc này. Quý đồng đạo vui lòng thử lại sau ít phút.',
      0,
      true
    );
  }
  return parseJsonEnvelope<SubscribeScheduleResponse>(res);
}

export async function fetchPublicDepartures(): Promise<DeparturePublicSummary[]> {
  try {
    const res = await fetch('/api/v1/public/departures', {
      headers: { Accept: 'application/json' },
    });
    const list = await parseJsonEnvelope<DeparturePublicSummary[]>(res);
    if (Array.isArray(list) && list.length > 0) return list;
  } catch {
    // Fallback cleanly to primary DP26 departure
  }
  return [
    {
      id: 'dep-dp26',
      template_id: 'tpl-an-do-nepal-12n',
      departure_code: 'DP26',
      start_date_solar: FALLBACK_TOUR.departure_date,
      end_date_solar: FALLBACK_TOUR.return_date,
      date_lunar_label: FALLBACK_TOUR.lunar_dates_label,
      price_vnd: FALLBACK_TOUR.price_vnd,
      deposit_1_vnd: FALLBACK_TOUR.deposit_phase1_vnd,
      deposit_2_vnd: FALLBACK_TOUR.deposit_phase2_vnd,
      max_seats: FALLBACK_TOUR.max_seats,
      status: 'open',
      contact_name: FALLBACK_TOUR.coordinator_name,
      contact_phone: FALLBACK_TOUR.coordinator_phone,
      is_featured: true,
      created_at: FALLBACK_TOUR.updated_at,
      updated_at: FALLBACK_TOUR.updated_at,
      template_title: FALLBACK_TOUR.title,
      template_subtitle: FALLBACK_TOUR.subtitle,
      duration_days: 12,
      solar_dates_label: FALLBACK_TOUR.solar_dates_label,
      booked_seats: 0,
      remaining_seats: FALLBACK_TOUR.max_seats,
    },
  ];
}

export async function fetchPublicArticleBySlug(slug: string): Promise<ArticleEntity> {
  try {
    const res = await fetch(`/api/v1/public/articles/${encodeURIComponent(slug)}`, {
      headers: { Accept: 'application/json' },
    });
    return await parseJsonEnvelope<ArticleEntity>(res);
  } catch {
    const fallback = getFallbackArticleBySlug(slug);
    if (fallback) return fallback;
    throw new ApiClientError('Không tìm thấy bài viết cẩm nang này.', 404);
  }
}

export async function createPublicBooking(
  payload: CreateBookingPayload
): Promise<CreateBookingResponse> {
  let res: Response;
  try {
    res = await fetch('/api/v1/public/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError(
      'Không thể kết nối máy chủ ghi danh. Quý đồng đạo vui lòng gọi hoặc nhắn Zalo trực tiếp cho Tịnh Thanh (0388 770 353).',
      0,
      true
    );
  }
  return parseJsonEnvelope<CreateBookingResponse>(res);
}

export async function lookupPublicBooking(
  code: string,
  phone: string
): Promise<LookupBookingResponse> {
  const qs = new URLSearchParams({ code: code.trim().toUpperCase(), phone: phone.trim() });
  let res: Response;
  try {
    res = await fetch(`/api/v1/public/bookings/lookup?${qs.toString()}`, {
      headers: { Accept: 'application/json' },
    });
  } catch {
    throw new ApiClientError(
      'Không thể kết nối máy chủ tra cứu lúc này. Vui lòng thử lại hoặc liên hệ Zalo Tịnh Thanh (0388 770 353).',
      0,
      true
    );
  }
  return parseJsonEnvelope<LookupBookingResponse>(res);
}

export async function fetchPublicVietQr(
  code: string,
  phone: string,
  phase: 'auto' | 1 | 2 = 'auto'
): Promise<VietQrResult | null> {
  const qs = new URLSearchParams({
    code: code.trim().toUpperCase(),
    phone: phone.trim(),
    phase: String(phase),
  });
  try {
    const res = await fetch(`/api/v1/public/bookings/vietqr?${qs.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    return await parseJsonEnvelope<VietQrResult>(res);
  } catch {
    return null;
  }
}

export async function uploadPublicBookingDocument(params: {
  bookingCode: string;
  phone: string;
  docType: DocumentType;
  file: File;
}): Promise<UploadedDocumentResponse> {
  const formData = new FormData();
  formData.append('phone', params.phone.trim());
  formData.append('doc_type', params.docType);
  formData.append('file', params.file);

  let res: Response;
  try {
    res = await fetch(
      `/api/v1/public/bookings/${encodeURIComponent(params.bookingCode.trim().toUpperCase())}/documents`,
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      }
    );
  } catch {
    throw new ApiClientError(
      'Không thể tải hồ sơ lên lúc này. Quý đồng đạo có thể gửi ảnh hộ chiếu trực tiếp qua Zalo Tịnh Thanh (0388 770 353).',
      0,
      true
    );
  }
  return parseJsonEnvelope<UploadedDocumentResponse>(res);
}

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} VNĐ`;
}

export function formatIsoDateVi(isoDate: string): string {
  if (!isoDate) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('vi-VN');
}

export function getArticleCategoryLabel(category: ArticleCategory): string {
  switch (category) {
    case 'cam_nang':
      return 'Cẩm nang';
    case 'lich_su':
      return 'Lịch sử Thánh tích';
    case 'tu_tap':
      return 'Mật pháp & Tu tập';
    default:
      return 'Cẩm nang';
  }
}

export function getBookingStatusLabel(status: BookingStatus): string {
  switch (status) {
    case 'confirmed':
      return 'Đã xác nhận giữ chỗ';
    case 'cancelled':
      return 'Đã hủy phiếu';
    default:
      return 'Đang chờ xác nhận';
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'Đã hoàn tất 100%';
    case 'partial':
      return 'Đã đặt cọc Đợt 1';
    default:
      return 'Chưa ghi nhận chuyển khoản';
  }
}

export function getVisaStatusLabel(status: VisaStatus): string {
  switch (status) {
    case 'approved':
      return 'Đã có Visa';
    case 'submitted':
      return 'Đang nộp hồ sơ';
    case 'rejected':
      return 'Cần bổ sung hồ sơ';
    default:
      return 'Chưa nộp';
  }
}
