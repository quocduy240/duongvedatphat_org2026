import type {
  AnnouncementEntity,
  ArticleEntity,
  DocumentType,
  FaqEntity,
  HolySiteEntity,
  ItineraryDayEntity,
  ItineraryMetaEntity,
  RoomPreference,
  TourEntity,
} from '../domain/entities';
import { buildDefaultItineraryMeta } from '../domain/itineraryDefaults';
import type {
  BookingRepository,
  CachePort,
  ContentRepository,
  DepartureRepository,
  EmailPort,
  GoogleSheetsPort,
  StoragePort,
  TourRepository,
  TurnstilePort,
} from '../domain/repositories';
import {
  SHEETS_LAST_SYNC_KV_KEY,
  type SheetLastSyncTelemetry,
} from './googleSheetsUseCases';
import {
  buildZaloPrefillUrl,
  calculateBookingFinancials,
  calculatePhase2DeadlineDate,
  calculateRemainingSeats,
  checkPassportValidity6Months,
  detectAllowedKycDocument,
  generateBookingCode,
  isValidBookingCode,
  isValidVietnamesePhone,
  normalizeDepartureCode,
  normalizeVietnamesePhone,
} from '../domain/rules';

export const PUBLIC_TOUR_CACHE_KEY = 'cache:v1:public:tour';
const MAX_KYC_BYTES = 5 * 1024 * 1024; // 5 MB

export interface PublicTourBundle {
  tour: TourEntity;
  booked_seats: number;
  remaining_seats: number;
  phase2_deadline_date: string;
  holy_sites: HolySiteEntity[];
  itinerary_days: ItineraryDayEntity[];
  itinerary_meta: ItineraryMetaEntity;
  announcements: AnnouncementEntity[];
  faqs: FaqEntity[];
  articles: Array<Omit<ArticleEntity, 'content_markdown'>>;
  turnstile_site_key: string;
}

export class DomainError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

export class PublicUseCases {
  constructor(
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly contentRepo: ContentRepository,
    private readonly cache: CachePort,
    private readonly storage: StoragePort,
    private readonly turnstile: TurnstilePort,
    private readonly turnstileSiteKey: string,
    private readonly emailService: EmailPort,
    private readonly bookingNotifyEmail: string,
    private readonly departureRepo?: DepartureRepository,
    private readonly googleSheets?: GoogleSheetsPort
  ) {}

  async getPublicTourBundle(): Promise<PublicTourBundle> {
    const cached = await this.cache.getJson<PublicTourBundle>(PUBLIC_TOUR_CACHE_KEY);
    if (cached) {
      // Always inject the live Worker Turnstile site key so env/secret changes take effect immediately
      return {
        ...cached,
        turnstile_site_key: this.turnstileSiteKey,
      };
    }

    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) {
      throw new DomainError('Chưa khởi tạo dữ liệu tour hành hương.', 404);
    }

    const [seatUsage, holySites, itineraryDays, announcements, faqs, articles, storedMeta] =
      await Promise.all([
        this.bookingRepo.getSeatUsageByTour(tour.id),
        this.tourRepo.getHolySites(tour.id),
        this.tourRepo.getItineraryDays(tour.id),
        this.contentRepo.listAnnouncements(true),
        this.contentRepo.listFaqs(true),
        this.contentRepo.listArticles(true),
        typeof this.tourRepo.getItineraryMeta === 'function'
          ? this.tourRepo.getItineraryMeta(tour.id).catch(() => null)
          : Promise.resolve(null),
      ]);

    const { bookedSeats, remainingSeats } = calculateRemainingSeats(tour.max_seats, seatUsage);
    const phase2Deadline = calculatePhase2DeadlineDate(
      tour.departure_date,
      tour.phase2_deadline_days_before
    );
    const defaultMeta = buildDefaultItineraryMeta(tour.id);
    const itineraryMeta: ItineraryMetaEntity = storedMeta
      ? {
          ...defaultMeta,
          ...storedMeta,
          program_badge: storedMeta.program_badge || defaultMeta.program_badge,
          route_summary: storedMeta.route_summary || defaultMeta.route_summary,
          opening_vow: storedMeta.opening_vow || defaultMeta.opening_vow,
          closing_vow: storedMeta.closing_vow || defaultMeta.closing_vow,
          pillars: storedMeta.pillars.length > 0 ? storedMeta.pillars : defaultMeta.pillars,
          prep_notes:
            storedMeta.prep_notes.length > 0 ? storedMeta.prep_notes : defaultMeta.prep_notes,
          day_photos:
            Object.keys(storedMeta.day_photos).length > 0
              ? storedMeta.day_photos
              : defaultMeta.day_photos,
        }
      : defaultMeta;

    const bundle: PublicTourBundle = {
      tour,
      booked_seats: bookedSeats,
      remaining_seats: remainingSeats,
      phase2_deadline_date: phase2Deadline,
      holy_sites: holySites,
      itinerary_days: itineraryDays,
      itinerary_meta: itineraryMeta,
      announcements,
      faqs,
      articles: articles.map(({ content_markdown: _omitted, ...summary }) => summary),
      turnstile_site_key: this.turnstileSiteKey,
    };

    await this.cache.putJson(PUBLIC_TOUR_CACHE_KEY, bundle, 60);
    return bundle;
  }

  async listArticles(filters?: { category?: string; site?: string }): Promise<ArticleEntity[]> {
    const all = await this.contentRepo.listArticles(true);
    return all.filter((article) => {
      if (filters?.category && article.category !== filters.category) return false;
      if (filters?.site && article.linked_holy_site_code !== filters.site) return false;
      return true;
    });
  }

  async getArticleBySlug(slug: string): Promise<ArticleEntity> {
    const cleanSlug = slug.trim();
    if (!cleanSlug || cleanSlug.length > 160) {
      throw new DomainError('Đường dẫn bài viết không hợp lệ.', 400);
    }
    const article = await this.contentRepo.getArticleBySlug(cleanSlug, true);
    if (!article) {
      throw new DomainError('Không tìm thấy bài viết cẩm nang.', 404);
    }
    return article;
  }

  async createBooking(
    input: {
      departure_code?: string;
      contact_name: string;
      contact_phone: string;
      contact_email?: string;
      pilgrim_count: number;
      room_preference?: string;
      passport_status_note?: string;
      special_note?: string;
      turnstile_token: string;
      website?: string;
      pilgrims?: Array<{
        full_name: string;
        dharma_name?: string;
        passport_expiry?: string;
        health_note?: string;
      }>;
    },
    remoteIp: string | null
  ) {
    if (input.website && input.website.trim().length > 0) {
      throw new DomainError('Yêu cầu không hợp lệ.', 400);
    }

    const rlKey = `booking:${remoteIp ?? 'unknown'}`;
    const rl = await this.cache.checkRateLimit(rlKey, 5, 600);
    if (!rl.allowed) {
      throw new DomainError(
        'Bạn vừa gửi nhiều yêu cầu liên tiếp. Vui lòng thử lại sau ít phút hoặc gọi trực tiếp cho Tịnh Thanh.',
        429
      );
    }

    const turnstileResult =
      typeof this.turnstile.verifyTokenDetailed === 'function'
        ? await this.turnstile.verifyTokenDetailed(
            input.turnstile_token,
            remoteIp,
            'booking_register'
          )
        : {
            ok: await this.turnstile.verifyToken(
              input.turnstile_token,
              remoteIp,
              'booking_register'
            ),
          };
    if (!turnstileResult.ok) {
      let message =
        'Xác thực chống spam (Turnstile) chưa hợp lệ. Vui lòng xác nhận lại và thử gửi.';
      if (turnstileResult.reason === 'missing_token') {
        message =
          'Chưa nhận được mã xác thực chống spam (Turnstile). Vui lòng đợi ô xác thực hiện dấu tích xanh (hoặc tải lại trang) rồi bấm gửi.';
      } else if (turnstileResult.reason === 'token_expired_or_duplicate') {
        message =
          'Phiên xác thực chống spam đã hết hạn hoặc vừa được dùng. Ô xác thực đã được làm mới — vui lòng xác nhận lại và bấm gửi.';
      } else if (turnstileResult.reason === 'invalid_secret') {
        message =
          'Cấu hình khóa bí mật Turnstile trên máy chủ chưa khớp với Site Key. Ban tổ chức vui lòng kiểm tra lại TURNSTILE_SECRET_KEY trên Cloudflare Workers.';
      } else if (turnstileResult.reason === 'hostname_mismatch') {
        message =
          'Tên miền truy cập hiện tại chưa khớp danh sách tên miền Turnstile cho phép. Vui lòng truy cập qua duongvedatphat.org và thử lại.';
      }
      throw new DomainError(message, 400);
    }

    const contactName = (input.contact_name ?? '').trim();
    const contactPhone = (input.contact_phone ?? '').trim();
    if (contactName.length < 2 || contactName.length > 120) {
      throw new DomainError('Vui lòng nhập họ tên hoặc pháp danh hợp lệ (2–120 ký tự).', 400);
    }
    if (!isValidVietnamesePhone(contactPhone)) {
      throw new DomainError('Số điện thoại / Zalo chưa đúng định dạng Việt Nam.', 400);
    }

    const pilgrimCount = Math.floor(Number(input.pilgrim_count));
    if (!Number.isSafeInteger(pilgrimCount) || pilgrimCount < 1 || pilgrimCount > 15) {
      throw new DomainError('Số lượng đồng đạo đăng ký phải từ 1 đến 15 người mỗi phiếu.', 400);
    }

    const requestedDepCode = input.departure_code
      ? normalizeDepartureCode(input.departure_code)
      : '';
    const selectedDeparture =
      requestedDepCode && this.departureRepo
        ? await this.departureRepo.findDepartureByCode(requestedDepCode)
        : null;

    if (requestedDepCode && this.departureRepo && !selectedDeparture && requestedDepCode !== 'DP26') {
      throw new DomainError(`Không tìm thấy đợt khởi hành mã "${requestedDepCode}".`, 404);
    }

    const primaryTour = await this.tourRepo.getPrimaryTour();
    const targetTour =
      selectedDeparture &&
      selectedDeparture.departure_code !== 'DP26' &&
      typeof this.tourRepo.getTourById === 'function'
        ? (await this.tourRepo.getTourById(selectedDeparture.id)) ?? primaryTour
        : primaryTour;

    const effectiveStatus = selectedDeparture ? selectedDeparture.status : targetTour?.status;
    if (!targetTour || effectiveStatus !== 'open') {
      throw new DomainError('Đợt hành hương hiện đã tạm đóng nhận đăng ký mới.', 409);
    }

    const effectiveMaxSeats = selectedDeparture ? selectedDeparture.max_seats : targetTour.max_seats;
    const effectivePriceVnd = selectedDeparture ? selectedDeparture.price_vnd : targetTour.price_vnd;
    const effectiveDeposit1Vnd = selectedDeparture
      ? selectedDeparture.deposit_1_vnd
      : targetTour.deposit_phase1_vnd;
    const effectiveDeposit2Vnd = selectedDeparture
      ? selectedDeparture.deposit_2_vnd
      : targetTour.deposit_phase2_vnd;
    const effectiveDepartureDate = selectedDeparture
      ? selectedDeparture.start_date_solar
      : targetTour.departure_date;
    const effectiveCoordinatorName = selectedDeparture
      ? selectedDeparture.contact_name
      : targetTour.coordinator_name;
    const effectiveCoordinatorPhone = selectedDeparture
      ? selectedDeparture.contact_phone
      : targetTour.coordinator_phone;
    const codePrefix = selectedDeparture ? selectedDeparture.departure_code : 'DP26';

    const seatUsage = await this.bookingRepo.getSeatUsageByTour(targetTour.id);
    const { remainingSeats } = calculateRemainingSeats(effectiveMaxSeats, seatUsage);
    if (pilgrimCount > remainingSeats) {
      throw new DomainError(
        remainingSeats > 0
          ? `Đoàn hiện chỉ còn ${remainingSeats} ghế trống. Vui lòng liên hệ ${effectiveCoordinatorName} để được hỗ trợ.`
          : `Đoàn đã đủ số lượng đồng đạo đăng ký. Vui lòng liên hệ ${effectiveCoordinatorName} để vào danh sách chờ.`,
        409
      );
    }

    const normalizedPhone = normalizeVietnamesePhone(contactPhone);
    const roomPreference: RoomPreference =
      input.room_preference === 'single' ? 'single' : 'shared';

    const financials = calculateBookingFinancials({
      pilgrimCount,
      pricePerPersonVnd: effectivePriceVnd,
      depositPhase1PerPersonVnd: effectiveDeposit1Vnd,
      depositPhase2PerPersonVnd: effectiveDeposit2Vnd,
      paidAmountVnd: 0,
    });

    // Generate unique <DEPARTURE_CODE>-XXXX code (retry up to 5 times against collision)
    let bookingCode = generateBookingCode(codePrefix);
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await this.bookingRepo.findBookingByCode(bookingCode);
      if (!existing) break;
      bookingCode = generateBookingCode(codePrefix);
    }

    const pilgrimsInput =
      Array.isArray(input.pilgrims) && input.pilgrims.length > 0
        ? input.pilgrims.slice(0, pilgrimCount).map((p, idx) => ({
            full_name: (p.full_name || '').trim() || `${contactName} (Thành viên ${idx + 1})`,
            dharma_name: p.dharma_name?.trim() || null,
            phone: idx === 0 ? contactPhone : null,
            passport_expiry: p.passport_expiry?.trim() || null,
            health_note: p.health_note?.trim() || null,
          }))
        : Array.from({ length: pilgrimCount }, (_, idx) => ({
            full_name: idx === 0 ? contactName : `${contactName} (Người đi cùng ${idx})`,
            phone: idx === 0 ? contactPhone : null,
            health_note: idx === 0 && input.special_note ? input.special_note.trim() : null,
          }));

    const booking = await this.bookingRepo.createBookingWithPilgrims({
      tour_id: targetTour.id,
      booking_code: bookingCode,
      contact_name: contactName,
      contact_phone: contactPhone,
      normalized_phone: normalizedPhone,
      contact_email: input.contact_email?.trim() || null,
      pilgrim_count: pilgrimCount,
      room_preference: roomPreference,
      passport_status_note: (input.passport_status_note ?? '').trim().slice(0, 300),
      special_note: (input.special_note ?? '').trim().slice(0, 1000),
      total_amount_vnd: financials.totalAmountVnd,
      pilgrims: pilgrimsInput,
    });

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.cache.delete('cache:v1:public:departures'),
    ]);

    const { zaloUrl, prefillMessage } = buildZaloPrefillUrl({
      coordinatorPhoneRaw: effectiveCoordinatorPhone,
      bookingCode: booking.booking_code,
      contactName: booking.contact_name,
      pilgrimCount: booking.pilgrim_count,
    });

    const phase2Deadline = calculatePhase2DeadlineDate(
      effectiveDepartureDate,
      targetTour.phase2_deadline_days_before
    );

    const defaultRecipients = 'nguyenthanh770353@gmail.com,thanhthatthanhphat@gmail.com';
    const rawTargets = this.bookingNotifyEmail.trim() || defaultRecipients;
    const notifyTargets = rawTargets
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    let emailNotified = false;
    try {
      const emailRes = await this.emailService.sendBookingNotification({
        toEmail: notifyTargets.length > 0 ? notifyTargets : [defaultRecipients],
        bookingCode: booking.booking_code,
        contactName: booking.contact_name,
        contactPhone: booking.contact_phone,
        contactEmail: booking.contact_email,
        pilgrimCount: booking.pilgrim_count,
        roomPreference: booking.room_preference,
        passportStatusNote: booking.passport_status_note,
        specialNote: booking.special_note,
        totalAmountVnd: financials.totalAmountVnd,
        phase1RequiredVnd: financials.phase1RequiredVnd,
        phase2RequiredVnd: financials.phase2RequiredVnd,
        phase2DeadlineDate: phase2Deadline,
        createdAtIso: booking.created_at,
      });
      emailNotified = emailRes.sent;
    } catch {
      emailNotified = false;
    }

    let sheetSynced = false;
    if (this.googleSheets && this.googleSheets.isConfigured()) {
      try {
        const sheetRes = await this.googleSheets.appendBookingRow({
          bookingCode: booking.booking_code,
          createdAtIso: booking.created_at,
          departureCode: codePrefix,
          contactName: booking.contact_name,
          contactPhone: booking.contact_phone,
          contactEmail: booking.contact_email,
          pilgrimCount: booking.pilgrim_count,
          roomPreference: booking.room_preference,
          totalAmountVnd: financials.totalAmountVnd,
          paidAmountVnd: booking.paid_amount_vnd,
          paymentStatus: booking.payment_status,
          bookingStatus: booking.booking_status,
          passportStatusNote: booking.passport_status_note,
          specialNote: booking.special_note,
          adminNote: booking.admin_note,
        });
        sheetSynced = sheetRes.synced;
        await this.cache
          .putJson(
            SHEETS_LAST_SYNC_KV_KEY,
            {
              last_synced_at: new Date().toISOString(),
              booking_code: booking.booking_code,
              synced: sheetRes.synced,
              error: sheetRes.error,
            } satisfies SheetLastSyncTelemetry,
            60 * 60 * 24 * 30
          )
          .catch(() => {});
      } catch (err) {
        sheetSynced = false;
        await this.cache
          .putJson(
            SHEETS_LAST_SYNC_KV_KEY,
            {
              last_synced_at: new Date().toISOString(),
              booking_code: booking.booking_code,
              synced: false,
              error: err instanceof Error ? err.message : 'Lỗi đồng bộ Google Sheet.',
            } satisfies SheetLastSyncTelemetry,
            60 * 60 * 24 * 30
          )
          .catch(() => {});
      }
    }

    return {
      booking_code: booking.booking_code,
      contact_name: booking.contact_name,
      contact_phone: booking.contact_phone,
      pilgrim_count: booking.pilgrim_count,
      room_preference: booking.room_preference,
      booking_status: booking.booking_status,
      payment_status: booking.payment_status,
      total_amount_vnd: financials.totalAmountVnd,
      phase1_required_vnd: financials.phase1RequiredVnd,
      phase2_required_vnd: financials.phase2RequiredVnd,
      phase2_deadline_date: phase2Deadline,
      zalo_prefill_url: zaloUrl,
      zalo_prefill_message: prefillMessage,
      coordinator_name: effectiveCoordinatorName,
      coordinator_phone: effectiveCoordinatorPhone,
      email_notified: emailNotified,
      sheet_synced: sheetSynced,
      created_at: booking.created_at,
    };
  }

  async lookupBooking(code: string, phone: string, remoteIp: string | null) {
    const rl = await this.cache.checkRateLimit(`lookup:${remoteIp ?? 'unknown'}`, 15, 300);
    if (!rl.allowed) {
      throw new DomainError('Bạn đã tra cứu quá nhiều lần. Vui lòng đợi vài phút.', 429);
    }

    const cleanCode = code.trim().toUpperCase();
    const normalizedPhone = normalizeVietnamesePhone(phone.trim());
    if (!isValidBookingCode(cleanCode) || !isValidVietnamesePhone(normalizedPhone)) {
      throw new DomainError(
        'Vui lòng nhập đúng Mã giữ chỗ (ví dụ: DP26-ABCD) và Số điện thoại đã đăng ký.',
        400
      );
    }

    const [details, tour] = await Promise.all([
      this.bookingRepo.findBookingByCodeAndPhone(cleanCode, normalizedPhone),
      this.tourRepo.getPrimaryTour(),
    ]);

    if (!details || !tour) {
      throw new DomainError(
        'Không tìm thấy hồ sơ khớp với mã giữ chỗ và số điện thoại này. Vui lòng kiểm tra lại.',
        404
      );
    }

    const financials = calculateBookingFinancials({
      pilgrimCount: details.booking.pilgrim_count,
      pricePerPersonVnd: tour.price_vnd,
      depositPhase1PerPersonVnd: tour.deposit_phase1_vnd,
      depositPhase2PerPersonVnd: tour.deposit_phase2_vnd,
      paidAmountVnd: details.booking.paid_amount_vnd,
    });

    const phase2Deadline = calculatePhase2DeadlineDate(
      tour.departure_date,
      tour.phase2_deadline_days_before
    );

    const { zaloUrl, prefillMessage } = buildZaloPrefillUrl({
      coordinatorPhoneRaw: tour.coordinator_phone,
      bookingCode: details.booking.booking_code,
      contactName: details.booking.contact_name,
      pilgrimCount: details.booking.pilgrim_count,
    });

    return {
      booking: {
        booking_code: details.booking.booking_code,
        contact_name: details.booking.contact_name,
        contact_phone: details.booking.contact_phone,
        pilgrim_count: details.booking.pilgrim_count,
        room_preference: details.booking.room_preference,
        booking_status: details.booking.booking_status,
        payment_status: financials.paymentStatus,
        total_amount_vnd: financials.totalAmountVnd,
        paid_amount_vnd: financials.paidAmountVnd,
        remaining_amount_vnd: financials.remainingAmountVnd,
        phase1_required_vnd: financials.phase1RequiredVnd,
        phase2_required_vnd: financials.phase2RequiredVnd,
        phase2_deadline_date: phase2Deadline,
        created_at: details.booking.created_at,
      },
      pilgrims: details.pilgrims.map((p) => ({
        id: p.id,
        full_name: p.full_name,
        dharma_name: p.dharma_name,
        passport_expiry: p.passport_expiry,
        passport_validity: checkPassportValidity6Months(p.passport_expiry, tour.departure_date),
        india_visa_status: p.india_visa_status,
        nepal_visa_status: p.nepal_visa_status,
      })),
      payments: details.payments.map((pay) => ({
        id: pay.id,
        phase: pay.phase,
        amount_vnd: pay.amount_vnd,
        method: pay.method,
        paid_at: pay.paid_at,
      })),
      documents: details.documents.map((doc) => ({
        id: doc.id,
        doc_type: doc.doc_type,
        original_filename: doc.original_filename,
        size_bytes: doc.size_bytes,
        uploaded_at: doc.uploaded_at,
      })),
      zalo_prefill_url: zaloUrl,
      zalo_prefill_message: prefillMessage,
    };
  }

  async uploadBookingDocument(params: {
    bookingCode: string;
    phone: string;
    docType: string;
    file: File;
    remoteIp: string | null;
  }) {
    const rl = await this.cache.checkRateLimit(`upload:${params.remoteIp ?? 'unknown'}`, 10, 600);
    if (!rl.allowed) {
      throw new DomainError('Bạn đã tải nhiều hồ sơ liên tiếp. Vui lòng thử lại sau ít phút.', 429);
    }

    const cleanCode = params.bookingCode.trim().toUpperCase();
    const normalizedPhone = normalizeVietnamesePhone(params.phone.trim());
    const details = await this.bookingRepo.findBookingByCodeAndPhone(cleanCode, normalizedPhone);
    if (!details) {
      throw new DomainError(
        'Mã giữ chỗ hoặc số điện thoại không khớp. Không thể tải hồ sơ.',
        403
      );
    }

    const validTypes: DocumentType[] = ['passport', 'portrait_4x6', 'other'];
    const docType: DocumentType = validTypes.includes(params.docType as DocumentType)
      ? (params.docType as DocumentType)
      : 'other';

    if (params.file.size <= 0 || params.file.size > MAX_KYC_BYTES) {
      throw new DomainError('Kích thước tệp hồ sơ phải nhỏ hơn hoặc bằng 5 MB.', 400);
    }

    const arrayBuffer = await params.file.arrayBuffer();
    const detected = detectAllowedKycDocument(new Uint8Array(arrayBuffer), params.file.type);
    if (!detected) {
      throw new DomainError('Chỉ chấp nhận ảnh JPEG, PNG hoặc tệp PDF hợp lệ.', 400);
    }

    const r2Key = `kyc/${details.booking.id}/${crypto.randomUUID()}.${detected.ext}`;
    await this.storage.putObject(r2Key, arrayBuffer, detected.mime);

    const safeFilename = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    const saved = await this.bookingRepo.createPilgrimDocument({
      booking_id: details.booking.id,
      pilgrim_id: details.pilgrims[0]?.id ?? null,
      doc_type: docType,
      r2_key: r2Key,
      original_filename: safeFilename || `document.${detected.ext}`,
      mime_type: detected.mime,
      size_bytes: params.file.size,
    });

    return {
      id: saved.id,
      doc_type: saved.doc_type,
      original_filename: saved.original_filename,
      size_bytes: saved.size_bytes,
      uploaded_at: saved.uploaded_at,
    };
  }
}
