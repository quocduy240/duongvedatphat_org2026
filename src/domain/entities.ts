export type PaymentStatus = 'unpaid' | 'partial' | 'paid';
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';
export type VisaStatus = 'not_started' | 'submitted' | 'approved' | 'rejected';
export type RoomPreference = 'shared' | 'single';
export type DocumentType = 'passport' | 'portrait_4x6' | 'other';
export type ArticleCategory = 'cam_nang' | 'lich_su' | 'tu_tap';

export interface TourEntity {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  departure_date: string;
  return_date: string;
  solar_dates_label: string;
  lunar_dates_label: string;
  gathering_note: string;
  price_vnd: number;
  deposit_phase1_vnd: number;
  deposit_phase2_vnd: number;
  phase2_deadline_days_before: number;
  max_seats: number;
  coordinator_name: string;
  coordinator_phone: string;
  inclusions: string[];
  exclusions: string[];
  deposit_policy_markdown: string;
  pdf_url: string;
  status: string;
  updated_at: string;
}

export interface HolySiteEntity {
  id: string;
  tour_id: string;
  code: string;
  sort_order: number;
  meaning: string;
  name: string;
  location: string;
  country: string;
  short_desc: string;
  spiritual_note: string;
  practice_highlights: string[];
  itinerary_days_label: string;
  image_url: string;
  image_alt: string;
}

export interface ItineraryEventItem {
  time: string;
  activity: string;
}

export interface ItineraryDayEntity {
  id: string;
  tour_id: string;
  day_number: number;
  day_label: string;
  date_label: string;
  weekday: string;
  title: string;
  location_tag: string;
  distance_or_route: string | null;
  region: string;
  accommodation: string | null;
  meal_note: string | null;
  summary: string;
  events: ItineraryEventItem[];
  footnote: string | null;
  highlight_site_code: string | null;
}

export interface ItineraryPillarItem {
  value: string;
  title: string;
  detail: string;
}

export interface ItineraryPrepNoteItem {
  title: string;
  detail: string;
}

export interface ItineraryDayPhotoItem {
  image_url: string;
  caption: string;
}

export interface ItineraryMetaEntity {
  tour_id: string;
  program_badge: string;
  route_summary: string;
  opening_vow: string;
  closing_vow: string;
  pillars: ItineraryPillarItem[];
  prep_notes: ItineraryPrepNoteItem[];
  day_photos: Record<string, ItineraryDayPhotoItem[]>;
  updated_at: string;
}

export interface BookingEntity {
  id: string;
  tour_id: string;
  booking_code: string;
  contact_name: string;
  contact_phone: string;
  normalized_phone: string;
  contact_email: string | null;
  pilgrim_count: number;
  room_preference: RoomPreference;
  passport_status_note: string;
  special_note: string;
  total_amount_vnd: number;
  paid_amount_vnd: number;
  payment_status: PaymentStatus;
  booking_status: BookingStatus;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

export interface PilgrimEntity {
  id: string;
  booking_id: string;
  full_name: string;
  dharma_name: string | null;
  phone: string | null;
  date_of_birth: string | null;
  passport_number: string | null;
  passport_expiry: string | null;
  india_visa_status: VisaStatus;
  nepal_visa_status: VisaStatus;
  dietary_note: string | null;
  health_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentEntity {
  id: string;
  booking_id: string;
  phase: number;
  amount_vnd: number;
  method: string;
  reference_note: string;
  recorded_by_admin_id: string | null;
  paid_at: string;
  created_at: string;
}

export interface PilgrimDocumentEntity {
  id: string;
  booking_id: string;
  pilgrim_id: string | null;
  doc_type: DocumentType;
  r2_key: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  uploaded_at: string;
}

export interface ArticleEntity {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content_markdown: string;
  category: ArticleCategory;
  youtube_video_id: string | null;
  source_channel: string | null;
  source_url: string | null;
  thumbnail_url: string | null;
  linked_day_numbers: number[];
  linked_holy_site_code: string | null;
  is_featured: boolean;
  status: string;
  sort_order: number;
  published_at: string;
  updated_at: string;
}

export interface FaqEntity {
  id: string;
  question: string;
  answer: string;
  sort_order: number;
  is_published: boolean;
  updated_at: string;
}

export interface AnnouncementEntity {
  id: string;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'urgent';
  is_pinned: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export type AdminRole = 'super_admin' | 'admin';

export interface AdminUserEntity {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  role: AdminRole;
  must_change_password: boolean;
  email_verified: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminOtpEntity {
  id: string;
  admin_user_id: string;
  email: string;
  code_hash: string;
  purpose: string;
  expires_at: string;
  attempts: number;
  consumed_at: string | null;
  created_at: string;
}

export interface AuditLogEntity {
  id: string;
  admin_user_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  metadata_json: string;
  ip_address: string | null;
  created_at: string;
}

export interface DashboardSummary {
  max_seats: number;
  booked_seats: number;
  remaining_seats: number;
  total_bookings: number;
  pending_bookings: number;
  confirmed_bookings: number;
  total_expected_vnd: number;
  total_collected_vnd: number;
  collected_phase1_vnd: number;
  collected_phase2_vnd: number;
  passport_warnings_count: number;
}

export type PaymentWebhookProcessStatus =
  | 'received'
  | 'matched'
  | 'manual_review'
  | 'ignored_duplicate'
  | 'invalid_amount';

export interface PaymentWebhookEventEntity {
  id: string;
  provider: string;
  external_tx_id: string;
  booking_code: string | null;
  amount_vnd: number;
  raw_payload_json: string;
  process_status: PaymentWebhookProcessStatus;
  received_at: string;
}

export interface VietQrConfig {
  bankCode: string;
  accountNo: string;
  accountName: string;
}

export interface VietQrResult {
  bookingCode: string;
  phase: 1 | 2;
  amountVnd: number;
  addInfo: string;
  bankCode: string;
  accountNo: string;
  accountName: string;
  qrImageUrl: string;
  emvQrPayload: string;
  isBankConfigured: boolean;
}

export interface VisaPackPilgrimRecord {
  booking: BookingEntity;
  pilgrim: PilgrimEntity;
  documents: PilgrimDocumentEntity[];
}

export type DepartureStatus = 'open' | 'waitlist' | 'closed' | 'completed';

export interface TourTemplateEntity {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  duration_days: number;
  default_price_vnd: number;
  default_deposit_1_vnd: number;
  default_deposit_2_vnd: number;
  included: string[];
  excluded: string[];
  cancellation_policy_md: string;
  requirements: string[];
  updated_at: string;
}

export interface DepartureEntity {
  id: string;
  template_id: string;
  departure_code: string;
  start_date_solar: string;
  end_date_solar: string;
  date_lunar_label: string;
  price_vnd: number;
  deposit_1_vnd: number;
  deposit_2_vnd: number;
  max_seats: number;
  status: DepartureStatus;
  contact_name: string;
  contact_phone: string;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeparturePublicSummary extends DepartureEntity {
  template_title: string;
  template_subtitle: string;
  duration_days: number;
  solar_dates_label: string;
  booked_seats: number;
  remaining_seats: number;
}

export interface CrmContactBookingRef {
  booking_id: string;
  booking_code: string;
  departure_code: string;
  tour_id: string;
  pilgrim_count: number;
  total_amount_vnd: number;
  paid_amount_vnd: number;
  booking_status: BookingStatus;
  payment_status: PaymentStatus;
  created_at: string;
}

export interface CrmContactSummary {
  normalized_phone: string;
  display_phone: string;
  primary_name: string;
  email: string | null;
  trip_count: number;
  cancelled_count: number;
  total_pilgrims: number;
  total_committed_vnd: number;
  total_paid_vnd: number;
  is_returning_pilgrim: boolean;
  first_booking_at: string;
  last_booking_at: string;
  bookings: CrmContactBookingRef[];
}

export interface CrmContactsOverview {
  total_unique_contacts: number;
  returning_contacts: number;
  total_active_bookings: number;
  total_paid_vnd: number;
  total_committed_vnd: number;
  contacts: CrmContactSummary[];
}

export type SubscriberStatus = 'active' | 'unsubscribed';

export interface ScheduleSubscriberEntity {
  id: string;
  email: string;
  full_name: string | null;
  source: string;
  status: SubscriberStatus;
  unsubscribe_token: string;
  subscribed_at: string;
  unsubscribed_at: string | null;
  last_notified_at: string | null;
  updated_at: string;
}

export interface SubscriberPublicSummary {
  id: string;
  email: string;
  full_name: string | null;
  source: string;
  status: SubscriberStatus;
  subscribed_at: string;
  unsubscribed_at: string | null;
  last_notified_at: string | null;
  updated_at: string;
}

export interface SubscriberListOverview {
  total: number;
  active_count: number;
  unsubscribed_count: number;
  subscribers: SubscriberPublicSummary[];
}

