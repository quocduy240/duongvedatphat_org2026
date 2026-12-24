import type {
  AdminRole,
  AnnouncementEntity,
  ArticleCategory,
  ArticleEntity,
  AuditLogEntity,
  BookingEntity,
  BookingStatus,
  CrmContactsOverview,
  DashboardSummary,
  DeparturePublicSummary,
  DepartureStatus,
  FaqEntity,
  HolySiteEntity,
  ItineraryDayEntity,
  ItineraryDayPhotoItem,
  ItineraryMetaEntity,
  ItineraryPillarItem,
  ItineraryPrepNoteItem,
  PaymentEntity,
  PaymentWebhookEventEntity,
  PilgrimDocumentEntity,
  PilgrimEntity,
  SubscriberListOverview,
  SubscriberStatus,
  TourEntity,
  TourTemplateEntity,
  VietQrResult,
  VisaStatus,
} from '../domain/entities';
import { ApiClientError } from './publicApi';

export interface AdminSessionUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
}

export interface AdminAuthStatusResponse {
  has_admin: boolean;
  authenticated: boolean;
  google_oauth_enabled: boolean;
  google_auth_url_endpoint: string;
  google_redirect_uri?: string;
  admin: AdminSessionUser | null;
}

export type AdminLoginResponse =
  | {
      requires_first_login_verification: true;
      challenge_token: string;
      email_masked: string;
      expires_in_minutes: number;
      otp_skipped?: boolean;
    }
  | {
      requires_first_login_verification: false;
      admin: AdminSessionUser;
    };

export interface AdminPilgrimWithValidity extends PilgrimEntity {
  passport_validity: {
    isValid: boolean;
    status: 'missing' | 'valid' | 'expiring_soon' | 'invalid_format';
    message: string;
    requiredMinExpiryDate: string;
    daysRemainingFromDeparture: number | null;
    reason?: string;
  };
}

export interface AdminBookingListItem extends BookingEntity {
  pilgrims: AdminPilgrimWithValidity[];
}

export interface AdminBookingDetailResponse {
  booking: BookingEntity;
  pilgrims: AdminPilgrimWithValidity[];
  payments: PaymentEntity[];
  documents: PilgrimDocumentEntity[];
}

export interface ManagedAdminUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  must_change_password: boolean;
  email_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

async function adminFetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      cache: 'no-store',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(init?.body && !(init.body instanceof FormData)
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      'Không thể kết nối máy chủ quản trị. Vui lòng kiểm tra kết nối mạng hoặc khởi chạy Wrangler Worker.',
      0,
      true
    );
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ApiClientError(
      'API quản trị (/api/v1/admin/*) chưa được gắn trên môi trường xem trước cục bộ. Hãy chạy bằng Cloudflare Wrangler hoặc sau khi deploy lên duongvedatphat.org.',
      res.status,
      true
    );
  }

  const json = (await res.json()) as {
    success?: boolean;
    data?: T;
    error?: string;
    message?: string;
  };

  if (!res.ok || !json.success) {
    throw new ApiClientError(
      json.error || json.message || 'Thao tác quản trị chưa thành công.',
      res.status
    );
  }

  return json.data as T;
}

// Auth
export function getAdminAuthStatus(): Promise<AdminAuthStatusResponse> {
  return adminFetchJson<AdminAuthStatusResponse>('/api/v1/admin/auth/status');
}

export function getGoogleOAuthUrl(options?: {
  mode?: 'default' | 'silent' | 'select_account';
  loginHint?: string;
}): Promise<{ url: string; redirect_uri: string; mode?: string }> {
  const qs = new URLSearchParams();
  if (options?.mode && options.mode !== 'default') {
    qs.set('mode', options.mode);
  }
  if (options?.loginHint?.trim()) {
    qs.set('login_hint', options.loginHint.trim().toLowerCase());
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminFetchJson<{ url: string; redirect_uri: string; mode?: string }>(
    `/api/v1/admin/auth/google/url${suffix}`
  );
}

export function setupInitialAdmin(payload: {
  email: string;
  full_name: string;
  password: string;
}): Promise<{ admin: AdminSessionUser }> {
  return adminFetchJson<{ admin: AdminSessionUser }>('/api/v1/admin/auth/setup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginAdminPassword(payload: {
  email: string;
  password: string;
}): Promise<AdminLoginResponse> {
  return adminFetchJson<AdminLoginResponse>('/api/v1/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function completeFirstLoginOtp(payload: {
  challenge_token: string;
  otp_code: string;
  new_password: string;
}): Promise<{ admin: AdminSessionUser }> {
  return adminFetchJson<{ admin: AdminSessionUser }>('/api/v1/admin/auth/complete-first-login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function resendFirstLoginOtp(challengeToken: string): Promise<{
  challenge_token: string;
  email_masked: string;
  expires_in_minutes: number;
}> {
  return adminFetchJson('/api/v1/admin/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ challenge_token: challengeToken }),
  });
}

export async function logoutAdmin(): Promise<void> {
  await adminFetchJson<undefined>('/api/v1/admin/auth/logout', { method: 'POST' });
}

// Dashboard & Bookings
export function getDashboardSummary(): Promise<DashboardSummary> {
  return adminFetchJson<DashboardSummary>('/api/v1/admin/dashboard/summary');
}

export function listAdminBookings(): Promise<AdminBookingListItem[]> {
  return adminFetchJson<AdminBookingListItem[]>('/api/v1/admin/bookings');
}

export function getAdminBookingDetail(bookingId: string): Promise<AdminBookingDetailResponse> {
  return adminFetchJson<AdminBookingDetailResponse>(
    `/api/v1/admin/bookings/${encodeURIComponent(bookingId)}`
  );
}

export async function updateAdminBooking(
  bookingId: string,
  patch: { booking_status?: BookingStatus; admin_note?: string }
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function recordAdminPayment(
  bookingId: string,
  payload: {
    phase: 1 | 2;
    amount_vnd: number;
    method: string;
    reference_note: string;
  }
): Promise<{
  payment: PaymentEntity;
  paid_amount_vnd: number;
  remaining_amount_vnd: number;
  payment_status: string;
}> {
  return adminFetchJson(`/api/v1/admin/bookings/${encodeURIComponent(bookingId)}/payments`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminPilgrim(
  pilgrimId: string,
  patch: {
    full_name?: string;
    dharma_name?: string | null;
    passport_number?: string | null;
    passport_expiry?: string | null;
    india_visa_status?: VisaStatus;
    nepal_visa_status?: VisaStatus;
    health_note?: string | null;
    dietary_note?: string | null;
  }
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/pilgrims/${encodeURIComponent(pilgrimId)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function getAdminBookingVietQr(
  bookingId: string,
  phase: 'auto' | 1 | 2 = 'auto'
): Promise<VietQrResult> {
  return adminFetchJson<VietQrResult>(
    `/api/v1/admin/bookings/${encodeURIComponent(bookingId)}/vietqr?phase=${phase}`
  );
}

export function listPaymentWebhooks(limit = 50): Promise<PaymentWebhookEventEntity[]> {
  return adminFetchJson<PaymentWebhookEventEntity[]>(
    `/api/v1/admin/payment-webhooks?limit=${limit}`
  );
}

export function getKycDocumentStreamUrl(documentId: string): string {
  return `/api/v1/admin/documents/${encodeURIComponent(documentId)}/stream`;
}

// Binary Downloads: CSV Manifest & Visa Pack ZIP
function triggerBrowserDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadManifestCsv(): Promise<void> {
  const res = await fetch('/api/v1/admin/exports/manifest.csv', {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new ApiClientError('Không thể xuất file CSV danh sách đoàn.', res.status);
  }
  const blob = await res.blob();
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBrowserDownload(blob, `danh-sach-doan-dp26-${stamp}.csv`);
}

export async function downloadVisaPackZip(params: {
  part?: number;
  batch_size?: number;
}): Promise<{ part: number; totalParts: number; pilgrimsInBatch: number; filename: string }> {
  const res = await fetch('/api/v1/admin/exports/visa-pack', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const errJson = (await res.json()) as { error?: string };
      throw new ApiClientError(errJson.error || 'Không thể đóng gói Visa Pack ZIP.', res.status);
    }
    throw new ApiClientError('Không thể đóng gói Visa Pack ZIP.', res.status);
  }

  const disposition = res.headers.get('content-disposition') ?? '';
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] || `visa-pack-dp26-part${params.part ?? 1}.zip`;
  const part = Number(res.headers.get('x-visa-pack-part') ?? params.part ?? 1);
  const totalParts = Number(res.headers.get('x-visa-pack-total-parts') ?? 1);
  const pilgrimsInBatch = Number(res.headers.get('x-visa-pack-pilgrims') ?? 0);

  const blob = await res.blob();
  triggerBrowserDownload(blob, filename);
  return { part, totalParts, pilgrimsInBatch, filename };
}

// CMS Management
export async function updateTourConfig(patch: {
  max_seats?: number;
  inclusions?: string[];
  exclusions?: string[];
  deposit_policy_markdown?: string;
}): Promise<void> {
  await adminFetchJson<undefined>('/api/v1/admin/tour', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export function listAdminArticles(): Promise<ArticleEntity[]> {
  return adminFetchJson<ArticleEntity[]>('/api/v1/admin/articles');
}

export function createAdminArticle(payload: {
  slug: string;
  title: string;
  excerpt: string;
  content_markdown: string;
  category: ArticleCategory;
  youtube_video_id?: string | null;
  source_channel?: string | null;
  source_url?: string | null;
  linked_day_numbers?: number[];
  linked_holy_site_code?: string | null;
  is_featured?: boolean;
  status?: string;
  sort_order?: number;
}): Promise<ArticleEntity> {
  return adminFetchJson<ArticleEntity>('/api/v1/admin/articles', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminArticle(
  id: string,
  patch: Partial<Omit<ArticleEntity, 'id' | 'published_at' | 'updated_at'>>
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/articles/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export async function deleteAdminArticle(id: string): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/articles/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function listAdminFaqs(): Promise<FaqEntity[]> {
  return adminFetchJson<FaqEntity[]>('/api/v1/admin/faqs');
}

export function createAdminFaq(payload: {
  question: string;
  answer: string;
  sort_order?: number;
  is_published?: boolean;
}): Promise<FaqEntity> {
  return adminFetchJson<FaqEntity>('/api/v1/admin/faqs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminFaq(
  id: string,
  patch: Partial<Omit<FaqEntity, 'id' | 'updated_at'>>
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/faqs/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export async function deleteAdminFaq(id: string): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/faqs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function listAdminAnnouncements(): Promise<AnnouncementEntity[]> {
  return adminFetchJson<AnnouncementEntity[]>('/api/v1/admin/announcements');
}

export function createAdminAnnouncement(payload: {
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'urgent';
  is_pinned: boolean;
  is_published: boolean;
}): Promise<AnnouncementEntity> {
  return adminFetchJson<AnnouncementEntity>('/api/v1/admin/announcements', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminAnnouncement(
  id: string,
  patch: Partial<Omit<AnnouncementEntity, 'id' | 'created_at' | 'updated_at'>>
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/announcements/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export async function deleteAdminAnnouncement(id: string): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/announcements/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// SuperAdmin RBAC
export function listAdminUsers(): Promise<ManagedAdminUser[]> {
  return adminFetchJson<ManagedAdminUser[]>('/api/v1/admin/users');
}

export function createAdminUser(payload: {
  email: string;
  full_name: string;
  role: AdminRole;
}): Promise<ManagedAdminUser> {
  return adminFetchJson<ManagedAdminUser>('/api/v1/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function listAuditLogs(limit = 100): Promise<AuditLogEntity[]> {
  return adminFetchJson<AuditLogEntity[]>(`/api/v1/admin/audit-logs?limit=${limit}`);
}

// Multi-Departure & CRM (Batch B — Module C)
export function listAdminDepartures(): Promise<{
  templates: TourTemplateEntity[];
  departures: DeparturePublicSummary[];
}> {
  return adminFetchJson('/api/v1/admin/departures');
}

export function cloneAdminDeparture(
  sourceId: string,
  payload: {
    departure_code: string;
    start_date_solar: string;
    end_date_solar: string;
    date_lunar_label?: string;
    price_vnd?: number;
    deposit_1_vnd?: number;
    deposit_2_vnd?: number;
    max_seats?: number;
    status?: DepartureStatus;
    contact_name?: string;
    contact_phone?: string;
    is_featured?: boolean;
  }
): Promise<DeparturePublicSummary> {
  return adminFetchJson<DeparturePublicSummary>(
    `/api/v1/admin/departures/${encodeURIComponent(sourceId)}/clone`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function updateAdminDeparture(
  id: string,
  patch: {
    start_date_solar?: string;
    end_date_solar?: string;
    date_lunar_label?: string;
    price_vnd?: number;
    deposit_1_vnd?: number;
    deposit_2_vnd?: number;
    max_seats?: number;
    status?: DepartureStatus;
    contact_name?: string;
    contact_phone?: string;
    is_featured?: boolean;
  }
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/departures/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function listAdminCrmContacts(params?: {
  q?: string;
  returning?: boolean;
}): Promise<CrmContactsOverview> {
  const qs = new URLSearchParams();
  if (params?.q?.trim()) qs.set('q', params.q.trim());
  if (params?.returning) qs.set('returning', '1');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminFetchJson<CrmContactsOverview>(`/api/v1/admin/crm/contacts${suffix}`);
}

// Schedule Email Subscribers Management
export function listAdminSubscribers(params?: {
  q?: string;
  status?: SubscriberStatus;
}): Promise<SubscriberListOverview> {
  const qs = new URLSearchParams();
  if (params?.q?.trim()) qs.set('q', params.q.trim());
  if (params?.status) qs.set('status', params.status);
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return adminFetchJson<SubscriberListOverview>(`/api/v1/admin/subscribers${suffix}`);
}

export async function updateAdminSubscriberStatus(
  id: string,
  status: SubscriberStatus
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/subscribers/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function deleteAdminSubscriber(id: string): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/subscribers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function downloadSubscribersCsv(onlyActive = false): Promise<void> {
  const suffix = onlyActive ? '?active=1' : '';
  const res = await fetch(`/api/v1/admin/subscribers/export.csv${suffix}`, {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new ApiClientError('Không thể xuất file CSV danh sách email nhận lịch trình.', res.status);
  }
  const blob = await res.blob();
  const stamp = new Date().toISOString().slice(0, 10);
  triggerBrowserDownload(blob, `email-nhan-lich-trinh-${stamp}.csv`);
}

export function broadcastItineraryEmail(payload: {
  subject: string;
  headline: string;
  message_body: string;
  highlight_dates?: string;
  cta_label?: string;
  cta_url?: string;
  test_only?: boolean;
}): Promise<{
  test_only: boolean;
  total_recipients: number;
  sent_count: number;
  failed_count: number;
}> {
  return adminFetchJson('/api/v1/admin/subscribers/broadcast', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export interface GoogleSheetViewerItem {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
  type: string;
}

export interface GoogleSheetsOverviewResponse {
  status: {
    configured: boolean;
    service_account_email: string | null;
    owner_email: string;
    spreadsheet_id: string | null;
    spreadsheet_url: string | null;
    spreadsheet_title: string | null;
    sheet_tab_name: string | null;
    sheet_locked_read_only: boolean;
    connected: boolean;
    error?: string;
  };
  last_sync: {
    last_synced_at: string;
    booking_code: string;
    synced: boolean;
    error?: string;
  } | null;
  total_bookings_in_db: number;
  viewers: GoogleSheetViewerItem[];
  viewers_error?: string;
}

export function getGoogleSheetsOverview(): Promise<GoogleSheetsOverviewResponse> {
  return adminFetchJson<GoogleSheetsOverviewResponse>('/api/v1/admin/sheets/status');
}

export function lockGoogleSheetReadOnly(): Promise<{
  sheet_tab_name: string;
  header_initialized: boolean;
  protection_applied: boolean;
}> {
  return adminFetchJson('/api/v1/admin/sheets/lock-readonly', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function syncAllBookingsToGoogleSheet(): Promise<{
  total_bookings: number;
  already_synced: number;
  newly_appended: number;
}> {
  return adminFetchJson('/api/v1/admin/sheets/sync-all', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export function grantGoogleSheetReadOnlyViewer(email: string): Promise<GoogleSheetViewerItem> {
  return adminFetchJson<GoogleSheetViewerItem>('/api/v1/admin/sheets/viewers', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function revokeGoogleSheetViewer(permissionId: string): Promise<void> {
  await adminFetchJson<undefined>(
    `/api/v1/admin/sheets/viewers/${encodeURIComponent(permissionId)}`,
    {
      method: 'DELETE',
    }
  );
}

// Itinerary & Live PDF Studio
export interface AdminItineraryWorkspaceResponse {
  tour: TourEntity;
  holy_sites: HolySiteEntity[];
  itinerary_days: ItineraryDayEntity[];
  itinerary_meta: ItineraryMetaEntity;
}

export function getAdminItineraryWorkspace(): Promise<AdminItineraryWorkspaceResponse> {
  return adminFetchJson<AdminItineraryWorkspaceResponse>('/api/v1/admin/itinerary');
}

export function saveAdminItineraryMeta(payload: {
  title?: string;
  subtitle?: string;
  solar_dates_label?: string;
  lunar_dates_label?: string;
  gathering_note?: string;
  price_vnd?: number;
  deposit_phase1_vnd?: number;
  deposit_phase2_vnd?: number;
  phase2_deadline_days_before?: number;
  coordinator_name?: string;
  coordinator_phone?: string;
  inclusions?: string[];
  exclusions?: string[];
  program_badge?: string;
  route_summary?: string;
  opening_vow?: string;
  closing_vow?: string;
  pillars?: ItineraryPillarItem[];
  prep_notes?: ItineraryPrepNoteItem[];
  day_photos?: Record<string, ItineraryDayPhotoItem[]>;
}): Promise<ItineraryMetaEntity> {
  return adminFetchJson<ItineraryMetaEntity>('/api/v1/admin/itinerary/meta', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function createAdminItineraryDay(payload: {
  day_number?: number;
  day_label: string;
  date_label?: string;
  weekday?: string;
  region?: string;
  location_tag?: string;
  distance_or_route?: string | null;
  highlight_site_code?: string | null;
  title: string;
  summary?: string;
  accommodation?: string | null;
  meal_note?: string | null;
  footnote?: string | null;
  events: { time: string; activity: string }[];
  photos?: ItineraryDayPhotoItem[];
}): Promise<ItineraryDayEntity> {
  return adminFetchJson<ItineraryDayEntity>('/api/v1/admin/itinerary/days', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminItineraryDay(
  dayId: string,
  payload: {
    day_number?: number;
    day_label?: string;
    date_label?: string;
    weekday?: string;
    region?: string;
    location_tag?: string;
    distance_or_route?: string | null;
    highlight_site_code?: string | null;
    title: string;
    summary: string;
    accommodation?: string | null;
    meal_note?: string | null;
    footnote?: string | null;
    events: { time: string; activity: string }[];
    photos?: ItineraryDayPhotoItem[];
  }
): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/itinerary/${encodeURIComponent(dayId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminItineraryDay(dayId: string): Promise<void> {
  await adminFetchJson<undefined>(`/api/v1/admin/itinerary/${encodeURIComponent(dayId)}`, {
    method: 'DELETE',
  });
}

export async function reorderAdminItineraryDays(orderedDayIds: string[]): Promise<void> {
  await adminFetchJson<undefined>('/api/v1/admin/itinerary/reorder', {
    method: 'PUT',
    body: JSON.stringify({ ordered_day_ids: orderedDayIds }),
  });
}



