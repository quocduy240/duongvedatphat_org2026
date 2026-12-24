import type {
  AdminOtpEntity,
  AdminRole,
  AdminUserEntity,
  AnnouncementEntity,
  ArticleEntity,
  AuditLogEntity,
  BookingEntity,
  BookingStatus,
  DepartureEntity,
  DepartureStatus,
  DocumentType,
  FaqEntity,
  HolySiteEntity,
  ItineraryDayEntity,
  ItineraryDayPhotoItem,
  ItineraryMetaEntity,
  ItineraryPillarItem,
  ItineraryPrepNoteItem,
  PaymentEntity,
  PaymentStatus,
  PaymentWebhookEventEntity,
  PaymentWebhookProcessStatus,
  PilgrimDocumentEntity,
  PilgrimEntity,
  RoomPreference,
  ScheduleSubscriberEntity,
  SubscriberStatus,
  TourEntity,
  TourTemplateEntity,
  VisaPackPilgrimRecord,
  VisaStatus,
} from './entities';

export interface TourRepository {
  getPrimaryTour(): Promise<TourEntity | null>;
  getTourById?(tourId: string): Promise<TourEntity | null>;
  getHolySites(tourId: string): Promise<HolySiteEntity[]>;
  getItineraryDays(tourId: string): Promise<ItineraryDayEntity[]>;
  cloneTourFromSource?(input: {
    newTourId: string;
    slug: string;
    sourceTourId: string;
    title: string;
    subtitle: string;
    departure_date: string;
    return_date: string;
    solar_dates_label: string;
    lunar_dates_label: string;
    price_vnd: number;
    deposit_phase1_vnd: number;
    deposit_phase2_vnd: number;
    max_seats: number;
    coordinator_name: string;
    coordinator_phone: string;
    status: string;
  }): Promise<void>;
  updateTourPolicyAndConfig(
    tourId: string,
    patch: {
      max_seats?: number;
      inclusions?: string[];
      exclusions?: string[];
      deposit_policy_markdown?: string;
    }
  ): Promise<void>;
  updateTourItineraryDetails?(
    tourId: string,
    patch: {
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
    }
  ): Promise<void>;
  getItineraryMeta?(tourId: string): Promise<ItineraryMetaEntity | null>;
  upsertItineraryMeta?(
    tourId: string,
    patch: {
      program_badge: string;
      route_summary: string;
      opening_vow: string;
      closing_vow: string;
      pillars: ItineraryPillarItem[];
      prep_notes: ItineraryPrepNoteItem[];
      day_photos: Record<string, ItineraryDayPhotoItem[]>;
    }
  ): Promise<ItineraryMetaEntity>;
  createItineraryDay?(
    tourId: string,
    input: {
      day_number: number;
      day_label: string;
      date_label: string;
      weekday: string;
      title: string;
      summary: string;
      location_tag: string;
      distance_or_route?: string | null;
      region: string;
      accommodation?: string | null;
      meal_note?: string | null;
      footnote?: string | null;
      highlight_site_code?: string | null;
      events: { time: string; activity: string }[];
    }
  ): Promise<ItineraryDayEntity>;
  updateItineraryDay(
    dayId: string,
    patch: {
      day_number?: number;
      day_label?: string;
      date_label?: string;
      weekday?: string;
      region?: string;
      highlight_site_code?: string | null;
      title: string;
      summary: string;
      location_tag: string;
      distance_or_route?: string | null;
      accommodation?: string | null;
      meal_note?: string | null;
      footnote?: string | null;
      events: { time: string; activity: string }[];
    }
  ): Promise<void>;
  deleteItineraryDay?(dayId: string): Promise<void>;
  reorderItineraryDays?(tourId: string, orderedDayIds: string[]): Promise<void>;
}

export interface CreateBookingInput {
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
  pilgrims: {
    full_name: string;
    dharma_name?: string | null;
    phone?: string | null;
    passport_expiry?: string | null;
    health_note?: string | null;
  }[];
}

export interface BookingWithDetails {
  booking: BookingEntity;
  pilgrims: PilgrimEntity[];
  payments: PaymentEntity[];
  documents: PilgrimDocumentEntity[];
}

export interface BookingRepository {
  getSeatUsageByTour(
    tourId: string
  ): Promise<Array<{ pilgrim_count: number; booking_status: string }>>;
  createBookingWithPilgrims(input: CreateBookingInput): Promise<BookingEntity>;
  findBookingByCodeAndPhone(
    bookingCode: string,
    normalizedPhone: string
  ): Promise<BookingWithDetails | null>;
  findBookingByCode(bookingCode: string): Promise<BookingEntity | null>;
  findBookingById(bookingId: string): Promise<BookingWithDetails | null>;
  listAllBookings(tourId: string): Promise<BookingEntity[]>;
  listAllBookingsAcrossTours?(): Promise<BookingEntity[]>;
  listAllBookingsWithPilgrims(
    tourId: string
  ): Promise<Array<{ booking: BookingEntity; pilgrims: PilgrimEntity[] }>>;
  listAllPayments(tourId: string): Promise<PaymentEntity[]>;
  updateBookingAdminFields(
    bookingId: string,
    patch: { booking_status?: BookingStatus; admin_note?: string }
  ): Promise<void>;
  recordPaymentAndUpdateBooking(input: {
    booking_id: string;
    phase: number;
    amount_vnd: number;
    method: string;
    reference_note: string;
    recorded_by_admin_id: string | null;
    paid_at: string;
    next_paid_amount_vnd: number;
    next_payment_status: PaymentStatus;
  }): Promise<PaymentEntity>;
  updatePilgrim(
    pilgrimId: string,
    patch: {
      full_name?: string;
      dharma_name?: string | null;
      phone?: string | null;
      date_of_birth?: string | null;
      passport_number?: string | null;
      passport_expiry?: string | null;
      india_visa_status?: VisaStatus;
      nepal_visa_status?: VisaStatus;
      dietary_note?: string | null;
      health_note?: string | null;
    }
  ): Promise<void>;
  createPilgrimDocument(input: {
    booking_id: string;
    pilgrim_id: string | null;
    doc_type: DocumentType;
    r2_key: string;
    original_filename: string;
    mime_type: string;
    size_bytes: number;
  }): Promise<PilgrimDocumentEntity>;
  findDocumentById(documentId: string): Promise<PilgrimDocumentEntity | null>;
  listPilgrimsWithDocumentsBatch(
    tourId: string,
    offset: number,
    limit: number
  ): Promise<{ totalPilgrims: number; items: VisaPackPilgrimRecord[] }>;
}

export interface DepartureRepository {
  listTemplates(): Promise<TourTemplateEntity[]>;
  findTemplateById(id: string): Promise<TourTemplateEntity | null>;
  listDepartures(statuses?: DepartureStatus[]): Promise<DepartureEntity[]>;
  findDepartureById(id: string): Promise<DepartureEntity | null>;
  findDepartureByCode(departureCode: string): Promise<DepartureEntity | null>;
  createDeparture(input: {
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
  }): Promise<DepartureEntity>;
  updateDeparture(
    id: string,
    patch: Partial<{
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
    }>
  ): Promise<void>;
}

export interface PaymentWebhookRepository {
  insertIdempotentEvent(input: {
    provider: string;
    external_tx_id: string;
    booking_code: string | null;
    amount_vnd: number;
    raw_payload_json: string;
    process_status: PaymentWebhookProcessStatus;
  }): Promise<{ inserted: boolean; event: PaymentWebhookEventEntity }>;
  updateEventProcessStatus(
    eventId: string,
    processStatus: PaymentWebhookProcessStatus,
    bookingCode?: string | null
  ): Promise<void>;
  listRecentEvents(limit: number): Promise<PaymentWebhookEventEntity[]>;
}

export interface TelegramPort {
  sendOpsAlert(message: string): Promise<{ sent: boolean; error?: string }>;
}

export interface ContentRepository {
  listArticles(onlyPublished: boolean): Promise<ArticleEntity[]>;
  getArticleBySlug(slug: string, onlyPublished: boolean): Promise<ArticleEntity | null>;
  createArticle(
    input: Omit<ArticleEntity, 'id' | 'published_at' | 'updated_at'>
  ): Promise<ArticleEntity>;
  updateArticle(
    id: string,
    patch: Partial<Omit<ArticleEntity, 'id' | 'published_at' | 'updated_at'>>
  ): Promise<void>;
  deleteArticle(id: string): Promise<void>;

  listFaqs(onlyPublished: boolean): Promise<FaqEntity[]>;
  createFaq(input: Omit<FaqEntity, 'id' | 'updated_at'>): Promise<FaqEntity>;
  updateFaq(id: string, patch: Partial<Omit<FaqEntity, 'id' | 'updated_at'>>): Promise<void>;
  deleteFaq(id: string): Promise<void>;

  listAnnouncements(onlyPublished: boolean): Promise<AnnouncementEntity[]>;
  createAnnouncement(
    input: Omit<AnnouncementEntity, 'id' | 'created_at' | 'updated_at'>
  ): Promise<AnnouncementEntity>;
  updateAnnouncement(
    id: string,
    patch: Partial<Omit<AnnouncementEntity, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<void>;
  deleteAnnouncement(id: string): Promise<void>;
}

export interface AdminRepository {
  countAdminUsers(): Promise<number>;
  listAdminUsers(): Promise<AdminUserEntity[]>;
  findAdminByEmail(email: string): Promise<AdminUserEntity | null>;
  findAdminById(id: string): Promise<AdminUserEntity | null>;
  createAdminUser(input: {
    email: string;
    full_name: string;
    password_hash: string;
    role: AdminRole;
    must_change_password?: boolean;
    email_verified?: boolean;
  }): Promise<AdminUserEntity>;
  completeFirstLoginCredentials(input: {
    admin_user_id: string;
    password_hash: string;
  }): Promise<void>;
  markEmailVerified(adminUserId: string): Promise<void>;
  markMustChangePassword(adminUserId: string, mustChange: boolean): Promise<void>;
  createAdminOtp(input: {
    admin_user_id: string;
    email: string;
    code_hash: string;
    purpose: string;
    expires_at: string;
  }): Promise<AdminOtpEntity>;
  findLatestActiveOtp(adminUserId: string, purpose: string): Promise<AdminOtpEntity | null>;
  incrementOtpAttempts(otpId: string): Promise<void>;
  consumeOtp(otpId: string): Promise<void>;
  listRecentAuditLogs(limit: number): Promise<AuditLogEntity[]>;
  appendAuditLog(input: Omit<AuditLogEntity, 'id' | 'created_at'>): Promise<void>;
}

export interface BookingNotificationEmailPayload {
  toEmail: string | string[];
  bookingCode: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  pilgrimCount: number;
  roomPreference: 'shared' | 'single';
  passportStatusNote: string;
  specialNote: string;
  totalAmountVnd: number;
  phase1RequiredVnd: number;
  phase2RequiredVnd: number;
  phase2DeadlineDate: string;
  createdAtIso: string;
}

export interface ScheduleWelcomeEmailPayload {
  toEmail: string;
  fullName: string | null;
  tourTitle: string;
  solarDatesLabel: string;
  lunarDatesLabel: string;
  priceVnd: number;
  remainingSeats: number;
  maxSeats: number;
  itineraryUrl: string;
  pdfUrl: string;
  unsubscribeUrl: string;
}

export interface ItineraryBroadcastEmailPayload {
  toEmail: string;
  fullName: string | null;
  subject: string;
  headline: string;
  messageBody: string;
  highlightDates?: string;
  ctaLabel: string;
  ctaUrl: string;
  unsubscribeUrl: string;
}

export interface SubscriberRepository {
  findByEmail(email: string): Promise<ScheduleSubscriberEntity | null>;
  findById(id: string): Promise<ScheduleSubscriberEntity | null>;
  findByUnsubscribeToken(token: string): Promise<ScheduleSubscriberEntity | null>;
  upsertActiveSubscriber(input: {
    email: string;
    full_name: string | null;
    source: string;
    unsubscribe_token: string;
  }): Promise<{ subscriber: ScheduleSubscriberEntity; isNew: boolean; reactivated: boolean }>;
  updateStatus(id: string, status: SubscriberStatus): Promise<void>;
  markNotified(ids: string[], notifiedAtIso: string): Promise<void>;
  listSubscribers(filters?: {
    status?: SubscriberStatus;
    query?: string;
  }): Promise<ScheduleSubscriberEntity[]>;
  deleteSubscriber(id: string): Promise<void>;
}

export interface EmailSendResult {
  sent: boolean;
  provider: 'resend' | 'brevo' | 'none';
  error?: string;
}

export interface EmailPort {
  isConfigured?(): boolean;
  sendBookingNotification(payload: BookingNotificationEmailPayload): Promise<EmailSendResult>;
  sendAdminLoginOtp(params: {
    toEmail: string;
    fullName: string;
    otpCode: string;
    expiresMinutes: number;
  }): Promise<EmailSendResult>;
  sendScheduleWelcomeEmail?(payload: ScheduleWelcomeEmailPayload): Promise<EmailSendResult>;
  sendItineraryBroadcastEmail?(payload: ItineraryBroadcastEmailPayload): Promise<EmailSendResult>;
}

export interface CachePort {
  getJson<T>(key: string): Promise<T | null>;
  putJson(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
  checkRateLimit(
    key: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<{ allowed: boolean; remaining: number }>;
}

export interface StoragePort {
  putObject(
    key: string,
    body: ArrayBuffer,
    contentType: string
  ): Promise<void>;
  getObject(key: string): Promise<{
    body: ReadableStream | null;
    contentType: string;
    etag: string;
  } | null>;
  getObjectBytes(key: string): Promise<{
    bytes: Uint8Array;
    contentType: string;
  } | null>;
}

export interface TurnstileVerifyResult {
  ok: boolean;
  reason?:
    | 'bypassed'
    | 'disabled'
    | 'missing_token'
    | 'token_too_long'
    | 'hostnames_not_configured'
    | 'http_error'
    | 'network_error'
    | 'invalid_secret'
    | 'token_expired_or_duplicate'
    | 'siteverify_rejected'
    | 'action_mismatch'
    | 'hostname_mismatch';
  errorCodes?: string[];
}

export interface TurnstilePort {
  verifyToken(
    token: string,
    remoteIp: string | null,
    expectedAction?: string
  ): Promise<boolean>;
  verifyTokenDetailed?(
    token: string,
    remoteIp: string | null,
    expectedAction?: string
  ): Promise<TurnstileVerifyResult>;
}

export interface GoogleVerifiedProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  fullName: string;
}

export interface GoogleOAuthPort {
  isConfigured(): boolean;
  buildAuthorizeUrl(params: {
    redirectUri: string;
    state: string;
    codeChallenge: string;
    prompt?: 'none' | 'select_account' | 'consent';
    loginHint?: string;
  }): string;
  exchangeCodeForProfile(params: {
    code: string;
    codeVerifier: string;
    redirectUri: string;
  }): Promise<GoogleVerifiedProfile>;
}

export interface BookingSheetRowPayload {
  bookingCode: string;
  createdAtIso: string;
  departureCode: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  pilgrimCount: number;
  roomPreference: 'shared' | 'single';
  totalAmountVnd: number;
  paidAmountVnd: number;
  paymentStatus: string;
  bookingStatus: string;
  passportStatusNote: string;
  specialNote: string;
  adminNote: string;
}

export interface GoogleSheetViewerPermission {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
  type: string;
}

export interface GoogleSheetStatusInfo {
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
}

export interface GoogleSheetsPort {
  isConfigured(): boolean;
  getConfigSummary(): {
    configured: boolean;
    serviceAccountEmail: string | null;
    ownerEmail: string;
    spreadsheetId: string | null;
    spreadsheetUrl: string | null;
    sheetTabName: string | null;
  };
  inspectSpreadsheet(): Promise<GoogleSheetStatusInfo>;
  ensureHeaderAndProtection(): Promise<{
    sheetTabName: string;
    headerInitialized: boolean;
    protectionApplied: boolean;
  }>;
  appendBookingRow(payload: BookingSheetRowPayload): Promise<{
    synced: boolean;
    updatedRange?: string;
    error?: string;
  }>;
  upsertBookingRowByCode?(payload: BookingSheetRowPayload): Promise<{
    synced: boolean;
    action: 'updated' | 'appended' | 'skipped';
    error?: string;
  }>;
  listExistingBookingCodes(): Promise<Set<string>>;
  appendMultipleBookingRows(rows: BookingSheetRowPayload[]): Promise<{
    appendedCount: number;
  }>;
  listReadOnlyViewers(): Promise<GoogleSheetViewerPermission[]>;
  grantReadOnlyViewer(email: string): Promise<GoogleSheetViewerPermission>;
  revokeViewerPermission(permissionId: string): Promise<void>;
}
