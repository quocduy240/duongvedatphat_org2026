import type {
  AnnouncementEntity,
  ArticleCategory,
  ArticleEntity,
  BookingStatus,
  DashboardSummary,
  FaqEntity,
  VisaStatus,
} from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  ContentRepository,
  StoragePort,
  TourRepository,
} from '../domain/repositories';
import {
  buildUtf8BomCsv,
  calculateBookingFinancials,
  calculateRemainingSeats,
  checkPassportValidity6Months,
  isSafePublicUrl,
} from '../domain/rules';
import { hashPassword, verifyPassword } from '../infrastructure/crypto/password';
import { signAdminJwt, type AdminJwtPayload } from '../infrastructure/crypto/jwt';
import { DomainError, PUBLIC_TOUR_CACHE_KEY } from './publicUseCases';

export class AdminUseCases {
  constructor(
    private readonly adminRepo: AdminRepository,
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly contentRepo: ContentRepository,
    private readonly cache: CachePort,
    private readonly storage: StoragePort,
    private readonly jwtSecret: string
  ) {}

  async hasAnyAdmin(): Promise<boolean> {
    const count = await this.adminRepo.countAdminUsers();
    return count > 0;
  }

  async setupInitialAdmin(
    input: { email: string; full_name: string; password: string },
    remoteIp: string | null
  ): Promise<{ token: string; admin: { id: string; email: string; full_name: string; role: string } }> {
    const count = await this.adminRepo.countAdminUsers();
    if (count > 0) {
      throw new DomainError('Tài khoản quản trị ban đầu đã được thiết lập.', 403);
    }

    const email = (input.email ?? '').trim().toLowerCase();
    const fullName = (input.full_name ?? '').trim();
    const password = input.password ?? '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new DomainError('Email quản trị không hợp lệ.', 400);
    }
    if (fullName.length < 2 || fullName.length > 100) {
      throw new DomainError('Vui lòng nhập họ tên quản trị viên (2–100 ký tự).', 400);
    }
    if (password.length < 10) {
      throw new DomainError('Mật khẩu quản trị phải dài tối thiểu 10 ký tự.', 400);
    }

    const passwordHash = await hashPassword(password);
    const admin = await this.adminRepo.createAdminUser({
      email,
      full_name: fullName,
      password_hash: passwordHash,
      role: 'super_admin',
    });

    const token = await signAdminJwt(
      { sub: admin.id, email: admin.email, name: admin.full_name, role: admin.role },
      this.jwtSecret
    );

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.id,
      action: 'ADMIN_BOOTSTRAP_SETUP',
      target_type: 'admin_user',
      target_id: admin.id,
      metadata_json: JSON.stringify({ email: admin.email }),
      ip_address: remoteIp,
    });

    return {
      token,
      admin: { id: admin.id, email: admin.email, full_name: admin.full_name, role: admin.role },
    };
  }

  async loginAdmin(
    input: { email: string; password: string },
    remoteIp: string | null
  ): Promise<{ token: string; admin: { id: string; email: string; full_name: string; role: string } }> {
    const rl = await this.cache.checkRateLimit(`admin_login:${remoteIp ?? 'unknown'}`, 10, 900);
    if (!rl.allowed) {
      throw new DomainError('Quá nhiều lần đăng nhập thất bại. Vui lòng thử lại sau 15 phút.', 429);
    }

    const email = (input.email ?? '').trim().toLowerCase();
    const password = input.password ?? '';
    if (!email || !password) {
      throw new DomainError('Vui lòng nhập đầy đủ Email và Mật khẩu.', 400);
    }

    const admin = await this.adminRepo.findAdminByEmail(email);
    if (!admin || !admin.is_active) {
      throw new DomainError('Email hoặc mật khẩu không chính xác.', 401);
    }

    const valid = await verifyPassword(password, admin.password_hash);
    if (!valid) {
      throw new DomainError('Email hoặc mật khẩu không chính xác.', 401);
    }

    const token = await signAdminJwt(
      { sub: admin.id, email: admin.email, name: admin.full_name, role: admin.role },
      this.jwtSecret
    );

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.id,
      action: 'ADMIN_LOGIN',
      target_type: 'admin_user',
      target_id: admin.id,
      metadata_json: JSON.stringify({ email: admin.email }),
      ip_address: remoteIp,
    });

    return {
      token,
      admin: { id: admin.id, email: admin.email, full_name: admin.full_name, role: admin.role },
    };
  }

  async getDashboardSummary(): Promise<DashboardSummary> {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) {
      throw new DomainError('Không tìm thấy thông tin tour.', 404);
    }

    const [bookingsWithPilgrims, payments] = await Promise.all([
      this.bookingRepo.listAllBookingsWithPilgrims(tour.id),
      this.bookingRepo.listAllPayments(tour.id),
    ]);

    const activeBookings = bookingsWithPilgrims.map((item) => item.booking);
    const { bookedSeats, remainingSeats } = calculateRemainingSeats(tour.max_seats, activeBookings);

    let pendingBookings = 0;
    let confirmedBookings = 0;
    let totalExpectedVnd = 0;
    let totalCollectedVnd = 0;
    let passportWarningsCount = 0;

    for (const { booking, pilgrims } of bookingsWithPilgrims) {
      if (booking.booking_status === 'cancelled') continue;
      if (booking.booking_status === 'pending') pendingBookings++;
      if (booking.booking_status === 'confirmed') confirmedBookings++;
      totalExpectedVnd += booking.total_amount_vnd;
      totalCollectedVnd += booking.paid_amount_vnd;

      for (const pilgrim of pilgrims) {
        const validity = checkPassportValidity6Months(pilgrim.passport_expiry, tour.departure_date);
        if (!validity.isValid) {
          passportWarningsCount++;
        }
      }
    }

    let collectedPhase1Vnd = 0;
    let collectedPhase2Vnd = 0;
    for (const pay of payments) {
      if (pay.phase === 1) collectedPhase1Vnd += pay.amount_vnd;
      if (pay.phase === 2) collectedPhase2Vnd += pay.amount_vnd;
    }

    return {
      max_seats: tour.max_seats,
      booked_seats: bookedSeats,
      remaining_seats: remainingSeats,
      total_bookings: activeBookings.length,
      pending_bookings: pendingBookings,
      confirmed_bookings: confirmedBookings,
      total_expected_vnd: totalExpectedVnd,
      total_collected_vnd: totalCollectedVnd,
      collected_phase1_vnd: collectedPhase1Vnd,
      collected_phase2_vnd: collectedPhase2Vnd,
      passport_warnings_count: passportWarningsCount,
    };
  }

  async listBookings() {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) return [];
    const items = await this.bookingRepo.listAllBookingsWithPilgrims(tour.id);
    return items.map(({ booking, pilgrims }) => ({
      ...booking,
      pilgrims: pilgrims.map((p) => ({
        ...p,
        passport_validity: checkPassportValidity6Months(p.passport_expiry, tour.departure_date),
      })),
    }));
  }

  async getBookingDetail(bookingId: string) {
    const [details, tour] = await Promise.all([
      this.bookingRepo.findBookingById(bookingId),
      this.tourRepo.getPrimaryTour(),
    ]);
    if (!details || !tour) {
      throw new DomainError('Không tìm thấy đơn đăng ký.', 404);
    }

    return {
      ...details,
      pilgrims: details.pilgrims.map((p) => ({
        ...p,
        passport_validity: checkPassportValidity6Months(p.passport_expiry, tour.departure_date),
      })),
    };
  }

  async updateBookingStatusOrNote(
    admin: AdminJwtPayload,
    bookingId: string,
    patch: { booking_status?: string; admin_note?: string },
    remoteIp: string | null
  ) {
    const existing = await this.bookingRepo.findBookingById(bookingId);
    if (!existing) throw new DomainError('Không tìm thấy đơn đăng ký.', 404);

    const allowedStatuses: BookingStatus[] = ['pending', 'confirmed', 'cancelled'];
    const bookingStatus =
      patch.booking_status && allowedStatuses.includes(patch.booking_status as BookingStatus)
        ? (patch.booking_status as BookingStatus)
        : undefined;

    await this.bookingRepo.updateBookingAdminFields(bookingId, {
      booking_status: bookingStatus,
      admin_note: patch.admin_note !== undefined ? patch.admin_note.trim().slice(0, 1000) : undefined,
    });

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_BOOKING',
        target_type: 'booking',
        target_id: bookingId,
        metadata_json: JSON.stringify({ booking_status: bookingStatus }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async recordPayment(
    admin: AdminJwtPayload,
    bookingId: string,
    input: { phase: number; amount_vnd: number; method?: string; reference_note?: string; paid_at?: string },
    remoteIp: string | null
  ) {
    const [details, tour] = await Promise.all([
      this.bookingRepo.findBookingById(bookingId),
      this.tourRepo.getPrimaryTour(),
    ]);
    if (!details || !tour) throw new DomainError('Không tìm thấy đơn đăng ký.', 404);

    const phase = input.phase === 2 ? 2 : 1;
    const amountVnd = Math.floor(Number(input.amount_vnd));
    if (!Number.isSafeInteger(amountVnd) || amountVnd <= 0 || amountVnd > 2_000_000_000) {
      throw new DomainError('Số tiền thanh toán không hợp lệ.', 400);
    }

    const nextPaidAmount = details.booking.paid_amount_vnd + amountVnd;
    const financials = calculateBookingFinancials({
      pilgrimCount: details.booking.pilgrim_count,
      pricePerPersonVnd: tour.price_vnd,
      depositPhase1PerPersonVnd: tour.deposit_phase1_vnd,
      depositPhase2PerPersonVnd: tour.deposit_phase2_vnd,
      paidAmountVnd: nextPaidAmount,
    });

    const payment = await this.bookingRepo.recordPaymentAndUpdateBooking({
      booking_id: bookingId,
      phase,
      amount_vnd: amountVnd,
      method: (input.method ?? 'bank_transfer').trim().slice(0, 60),
      reference_note: (input.reference_note ?? '').trim().slice(0, 300),
      recorded_by_admin_id: admin.sub,
      paid_at: input.paid_at?.trim() || new Date().toISOString(),
      next_paid_amount_vnd: financials.paidAmountVnd,
      next_payment_status: financials.paymentStatus,
    });

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'RECORD_PAYMENT',
        target_type: 'booking',
        target_id: bookingId,
        metadata_json: JSON.stringify({
          phase,
          amount_vnd: amountVnd,
          next_payment_status: financials.paymentStatus,
        }),
        ip_address: remoteIp,
      }),
    ]);

    return {
      payment,
      paid_amount_vnd: financials.paidAmountVnd,
      remaining_amount_vnd: financials.remainingAmountVnd,
      payment_status: financials.paymentStatus,
    };
  }

  async updatePilgrim(
    admin: AdminJwtPayload,
    pilgrimId: string,
    patch: {
      full_name?: string;
      dharma_name?: string | null;
      phone?: string | null;
      date_of_birth?: string | null;
      passport_number?: string | null;
      passport_expiry?: string | null;
      india_visa_status?: string;
      nepal_visa_status?: string;
      dietary_note?: string | null;
      health_note?: string | null;
    },
    remoteIp: string | null
  ) {
    const validVisa: VisaStatus[] = ['not_started', 'submitted', 'approved', 'rejected'];
    const indiaVisa =
      patch.india_visa_status && validVisa.includes(patch.india_visa_status as VisaStatus)
        ? (patch.india_visa_status as VisaStatus)
        : undefined;
    const nepalVisa =
      patch.nepal_visa_status && validVisa.includes(patch.nepal_visa_status as VisaStatus)
        ? (patch.nepal_visa_status as VisaStatus)
        : undefined;

    await this.bookingRepo.updatePilgrim(pilgrimId, {
      full_name: patch.full_name?.trim(),
      dharma_name: patch.dharma_name !== undefined ? patch.dharma_name?.trim() || null : undefined,
      phone: patch.phone !== undefined ? patch.phone?.trim() || null : undefined,
      date_of_birth:
        patch.date_of_birth !== undefined ? patch.date_of_birth?.trim() || null : undefined,
      passport_number:
        patch.passport_number !== undefined ? patch.passport_number?.trim() || null : undefined,
      passport_expiry:
        patch.passport_expiry !== undefined ? patch.passport_expiry?.trim() || null : undefined,
      india_visa_status: indiaVisa,
      nepal_visa_status: nepalVisa,
      dietary_note:
        patch.dietary_note !== undefined ? patch.dietary_note?.trim() || null : undefined,
      health_note: patch.health_note !== undefined ? patch.health_note?.trim() || null : undefined,
    });

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'UPDATE_PILGRIM',
      target_type: 'pilgrim',
      target_id: pilgrimId,
      metadata_json: JSON.stringify({ india_visa_status: indiaVisa, nepal_visa_status: nepalVisa }),
      ip_address: remoteIp,
    });
  }

  async streamDocumentForAdmin(
    admin: AdminJwtPayload,
    documentId: string,
    remoteIp: string | null
  ) {
    const doc = await this.bookingRepo.findDocumentById(documentId);
    if (!doc) throw new DomainError('Không tìm thấy tài liệu hồ sơ.', 404);
    if (!doc.r2_key.startsWith('kyc/') || doc.r2_key.includes('..')) {
      throw new DomainError('Đường dẫn tài liệu không hợp lệ.', 400);
    }

    const object = await this.storage.getObject(doc.r2_key);
    if (!object || !object.body) {
      throw new DomainError('Tệp không tồn tại trên kho lưu trữ.', 404);
    }

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'VIEW_KYC_DOCUMENT',
      target_type: 'pilgrim_document',
      target_id: doc.id,
      metadata_json: JSON.stringify({ booking_id: doc.booking_id, doc_type: doc.doc_type }),
      ip_address: remoteIp,
    });

    return { doc, object };
  }

  async exportManifestCsv(admin: AdminJwtPayload, remoteIp: string | null): Promise<string> {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Không tìm thấy thông tin tour.', 404);

    const list = await this.bookingRepo.listAllBookingsWithPilgrims(tour.id);
    const headers = [
      'Mã giữ chỗ',
      'Trạng thái đơn',
      'Trạng thái thanh toán',
      'Họ tên hành giả',
      'Pháp danh',
      'SĐT liên hệ',
      'Số hộ chiếu',
      'Hạn hộ chiếu',
      'Đủ hạn 6 tháng',
      'Visa Ấn Độ',
      'Visa Nepal',
      'Phòng nghỉ',
      'Đã thanh toán (VNĐ)',
      'Tổng tiền đơn (VNĐ)',
      'Ghi chú sức khỏe / ăn chay',
    ];

    const rows: unknown[][] = [];
    for (const { booking, pilgrims } of list) {
      if (booking.booking_status === 'cancelled') continue;
      for (const pilgrim of pilgrims) {
        const validity = checkPassportValidity6Months(pilgrim.passport_expiry, tour.departure_date);
        rows.push([
          booking.booking_code,
          booking.booking_status,
          booking.payment_status,
          pilgrim.full_name,
          pilgrim.dharma_name ?? '',
          pilgrim.phone ?? booking.contact_phone,
          pilgrim.passport_number ?? '',
          pilgrim.passport_expiry ?? '',
          validity.isValid ? 'Đạt' : 'Cần kiểm tra',
          pilgrim.india_visa_status,
          pilgrim.nepal_visa_status,
          booking.room_preference === 'single' ? 'Phòng đơn' : 'Ở ghép theo đoàn',
          booking.paid_amount_vnd,
          booking.total_amount_vnd,
          [pilgrim.health_note, pilgrim.dietary_note, booking.special_note]
            .filter(Boolean)
            .join(' | '),
        ]);
      }
    }

    await this.adminRepo.appendAuditLog({
      admin_user_id: admin.sub,
      action: 'EXPORT_MANIFEST_CSV',
      target_type: 'tour',
      target_id: tour.id,
      metadata_json: JSON.stringify({ row_count: rows.length }),
      ip_address: remoteIp,
    });

    return buildUtf8BomCsv(headers, rows);
  }

  // CMS Content Management
  async updateTourConfig(
    admin: AdminJwtPayload,
    patch: {
      max_seats?: number;
      inclusions?: string[];
      exclusions?: string[];
      deposit_policy_markdown?: string;
    },
    remoteIp: string | null
  ) {
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) throw new DomainError('Không tìm thấy tour.', 404);
    await this.tourRepo.updateTourPolicyAndConfig(tour.id, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_TOUR_CONFIG',
        target_type: 'tour',
        target_id: tour.id,
        metadata_json: JSON.stringify({ max_seats: patch.max_seats }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async updateItineraryDay(
    admin: AdminJwtPayload,
    dayId: string,
    patch: {
      title: string;
      summary: string;
      location_tag: string;
      distance_or_route?: string | null;
      accommodation?: string | null;
      meal_note?: string | null;
      footnote?: string | null;
      events: { time: string; activity: string }[];
    },
    remoteIp: string | null
  ) {
    if (!patch.title?.trim()) throw new DomainError('Tiêu đề ngày không được để trống.', 400);
    await this.tourRepo.updateItineraryDay(dayId, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_ITINERARY_DAY',
        target_type: 'itinerary_day',
        target_id: dayId,
        metadata_json: JSON.stringify({ title: patch.title }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async listAllArticles(): Promise<ArticleEntity[]> {
    return this.contentRepo.listArticles(false);
  }

  async createArticle(
    admin: AdminJwtPayload,
    input: {
      slug: string;
      title: string;
      excerpt: string;
      content_markdown: string;
      category?: string;
      youtube_video_id?: string | null;
      source_channel?: string | null;
      source_url?: string | null;
      thumbnail_url?: string | null;
      linked_day_numbers?: number[];
      linked_holy_site_code?: string | null;
      is_featured?: boolean;
      status?: string;
      sort_order?: number;
    },
    remoteIp: string | null
  ): Promise<ArticleEntity> {
    if (!input.slug?.trim() || !input.title?.trim()) {
      throw new DomainError('Vui lòng nhập slug và tiêu đề bài viết.', 400);
    }
    if (input.thumbnail_url && !isSafePublicUrl(input.thumbnail_url)) {
      throw new DomainError('Đường dẫn ảnh thumbnail không hợp lệ.', 400);
    }
    const validCategories: ArticleCategory[] = ['cam_nang', 'lich_su', 'tu_tap'];
    const category: ArticleCategory = validCategories.includes(input.category as ArticleCategory)
      ? (input.category as ArticleCategory)
      : 'cam_nang';

    const created = await this.contentRepo.createArticle({
      slug: input.slug.trim().toLowerCase(),
      title: input.title.trim(),
      excerpt: (input.excerpt ?? '').trim(),
      content_markdown: (input.content_markdown ?? '').trim(),
      category,
      youtube_video_id: input.youtube_video_id?.trim() || null,
      source_channel: input.source_channel?.trim() || null,
      source_url: input.source_url?.trim() || null,
      thumbnail_url: input.thumbnail_url?.trim() || null,
      linked_day_numbers: Array.isArray(input.linked_day_numbers) ? input.linked_day_numbers : [],
      linked_holy_site_code: input.linked_holy_site_code?.trim() || null,
      is_featured: Boolean(input.is_featured),
      status: input.status === 'draft' ? 'draft' : 'published',
      sort_order: Number(input.sort_order ?? 0),
    });

    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CREATE_ARTICLE',
        target_type: 'article',
        target_id: created.id,
        metadata_json: JSON.stringify({ slug: created.slug }),
        ip_address: remoteIp,
      }),
    ]);

    return created;
  }

  async updateArticle(
    admin: AdminJwtPayload,
    id: string,
    patch: Partial<Omit<ArticleEntity, 'id' | 'published_at' | 'updated_at'>>,
    remoteIp: string | null
  ) {
    if (patch.thumbnail_url && !isSafePublicUrl(patch.thumbnail_url)) {
      throw new DomainError('Đường dẫn ảnh thumbnail không hợp lệ.', 400);
    }
    await this.contentRepo.updateArticle(id, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_ARTICLE',
        target_type: 'article',
        target_id: id,
        metadata_json: JSON.stringify({ title: patch.title }),
        ip_address: remoteIp,
      }),
    ]);
  }

  async deleteArticle(admin: AdminJwtPayload, id: string, remoteIp: string | null) {
    await this.contentRepo.deleteArticle(id);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'DELETE_ARTICLE',
        target_type: 'article',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async listAllFaqs(): Promise<FaqEntity[]> {
    return this.contentRepo.listFaqs(false);
  }

  async createFaq(
    admin: AdminJwtPayload,
    input: { question: string; answer: string; sort_order?: number; is_published?: boolean },
    remoteIp: string | null
  ) {
    if (!input.question?.trim() || !input.answer?.trim()) {
      throw new DomainError('Vui lòng nhập đầy đủ câu hỏi và câu trả lời.', 400);
    }
    const created = await this.contentRepo.createFaq({
      question: input.question.trim(),
      answer: input.answer.trim(),
      sort_order: Number(input.sort_order ?? 0),
      is_published: input.is_published !== false,
    });
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CREATE_FAQ',
        target_type: 'faq',
        target_id: created.id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
    return created;
  }

  async updateFaq(
    admin: AdminJwtPayload,
    id: string,
    patch: Partial<Omit<FaqEntity, 'id' | 'updated_at'>>,
    remoteIp: string | null
  ) {
    await this.contentRepo.updateFaq(id, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_FAQ',
        target_type: 'faq',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async deleteFaq(admin: AdminJwtPayload, id: string, remoteIp: string | null) {
    await this.contentRepo.deleteFaq(id);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'DELETE_FAQ',
        target_type: 'faq',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async listAllAnnouncements(): Promise<AnnouncementEntity[]> {
    return this.contentRepo.listAnnouncements(false);
  }

  async createAnnouncement(
    admin: AdminJwtPayload,
    input: {
      title: string;
      body: string;
      severity?: 'info' | 'warning' | 'urgent';
      is_pinned?: boolean;
      is_published?: boolean;
    },
    remoteIp: string | null
  ) {
    if (!input.title?.trim() || !input.body?.trim()) {
      throw new DomainError('Vui lòng nhập tiêu đề và nội dung thông báo.', 400);
    }
    const created = await this.contentRepo.createAnnouncement({
      title: input.title.trim(),
      body: input.body.trim(),
      severity: input.severity ?? 'info',
      is_pinned: Boolean(input.is_pinned),
      is_published: input.is_published !== false,
    });
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CREATE_ANNOUNCEMENT',
        target_type: 'announcement',
        target_id: created.id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
    return created;
  }

  async updateAnnouncement(
    admin: AdminJwtPayload,
    id: string,
    patch: Partial<Omit<AnnouncementEntity, 'id' | 'created_at' | 'updated_at'>>,
    remoteIp: string | null
  ) {
    await this.contentRepo.updateAnnouncement(id, patch);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_ANNOUNCEMENT',
        target_type: 'announcement',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }

  async deleteAnnouncement(admin: AdminJwtPayload, id: string, remoteIp: string | null) {
    await this.contentRepo.deleteAnnouncement(id);
    await Promise.all([
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'DELETE_ANNOUNCEMENT',
        target_type: 'announcement',
        target_id: id,
        metadata_json: '{}',
        ip_address: remoteIp,
      }),
    ]);
  }
}
