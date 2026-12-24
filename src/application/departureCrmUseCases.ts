import type {
  BookingEntity,
  CrmContactsOverview,
  DepartureEntity,
  DeparturePublicSummary,
  DepartureStatus,
  TourTemplateEntity,
} from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  DepartureRepository,
  TourRepository,
} from '../domain/repositories';
import {
  aggregateCrmContactsByPhone,
  calculateRemainingSeats,
  extractDepartureCodeFromBookingCode,
  formatSolarDateRangeLabel,
  isValidDepartureCode,
  isValidIsoCalendarDate,
  normalizeDepartureCode,
  normalizeVietnamesePhone,
} from '../domain/rules';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';
import { DomainError, PUBLIC_TOUR_CACHE_KEY } from './publicUseCases';

export const PUBLIC_DEPARTURES_CACHE_KEY = 'cache:v1:public:departures';
export const SEO_SITEMAP_CACHE_KEY = 'cache:v1:seo:sitemap';

const VALID_DEPARTURE_STATUSES: DepartureStatus[] = ['open', 'waitlist', 'closed', 'completed'];

export interface CloneDepartureInput {
  departure_code: string;
  start_date_solar: string;
  end_date_solar: string;
  date_lunar_label?: string;
  price_vnd?: number;
  deposit_1_vnd?: number;
  deposit_2_vnd?: number;
  max_seats?: number;
  status?: string;
  contact_name?: string;
  contact_phone?: string;
  is_featured?: boolean;
}

export class DepartureCrmUseCases {
  constructor(
    private readonly departureRepo: DepartureRepository,
    private readonly tourRepo: TourRepository,
    private readonly bookingRepo: BookingRepository,
    private readonly adminRepo: AdminRepository,
    private readonly cache: CachePort
  ) {}

  private async getAllBookingsSafe(): Promise<BookingEntity[]> {
    if (typeof this.bookingRepo.listAllBookingsAcrossTours === 'function') {
      return this.bookingRepo.listAllBookingsAcrossTours();
    }
    const tour = await this.tourRepo.getPrimaryTour();
    if (!tour) return [];
    return this.bookingRepo.listAllBookings(tour.id);
  }

  private enrichDeparture(
    departure: DepartureEntity,
    templatesById: Map<string, TourTemplateEntity>,
    bookings: ReadonlyArray<BookingEntity>
  ): DeparturePublicSummary {
    const tpl = templatesById.get(departure.template_id);
    const matchingBookings = bookings.filter((b) => {
      if (b.tour_id === departure.id) return true;
      const codePrefix = extractDepartureCodeFromBookingCode(b.booking_code);
      return codePrefix === departure.departure_code.toUpperCase();
    });
    const { bookedSeats, remainingSeats } = calculateRemainingSeats(
      departure.max_seats,
      matchingBookings
    );

    return {
      ...departure,
      template_title: tpl?.title ?? 'Hành Trình 12 Ngày Trở Về Đất Phật',
      template_subtitle: tpl?.subtitle ?? 'Ấn Độ – Nepal · Chiêm Bái Tứ Động Tâm',
      duration_days: tpl?.duration_days ?? 12,
      solar_dates_label: formatSolarDateRangeLabel(
        departure.start_date_solar,
        departure.end_date_solar
      ),
      booked_seats: bookedSeats,
      remaining_seats: remainingSeats,
    };
  }

  async listPublicDepartures(): Promise<DeparturePublicSummary[]> {
    const cached = await this.cache.getJson<DeparturePublicSummary[]>(PUBLIC_DEPARTURES_CACHE_KEY);
    if (cached) return cached;

    const [departures, templates, bookings] = await Promise.all([
      this.departureRepo.listDepartures(['open', 'waitlist']),
      this.departureRepo.listTemplates(),
      this.getAllBookingsSafe(),
    ]);

    const templatesById = new Map(templates.map((t) => [t.id, t]));
    let result: DeparturePublicSummary[] = departures.map((dep) =>
      this.enrichDeparture(dep, templatesById, bookings)
    );

    // Graceful fallback if seed_v3.sql hasn't populated departures yet
    if (result.length === 0) {
      const primary = await this.tourRepo.getPrimaryTour();
      if (primary && (primary.status === 'open' || primary.status === 'waitlist')) {
        const { bookedSeats, remainingSeats } = calculateRemainingSeats(
          primary.max_seats,
          bookings.filter((b) => b.tour_id === primary.id)
        );
        result = [
          {
            id: 'dep-dp26',
            template_id: 'tpl-an-do-nepal-12n',
            departure_code: 'DP26',
            start_date_solar: primary.departure_date,
            end_date_solar: primary.return_date,
            date_lunar_label: primary.lunar_dates_label,
            price_vnd: primary.price_vnd,
            deposit_1_vnd: primary.deposit_phase1_vnd,
            deposit_2_vnd: primary.deposit_phase2_vnd,
            max_seats: primary.max_seats,
            status: primary.status === 'waitlist' ? 'waitlist' : 'open',
            contact_name: primary.coordinator_name,
            contact_phone: primary.coordinator_phone,
            is_featured: true,
            created_at: primary.updated_at,
            updated_at: primary.updated_at,
            template_title: primary.title,
            template_subtitle: primary.subtitle,
            duration_days: 12,
            solar_dates_label: primary.solar_dates_label,
            booked_seats: bookedSeats,
            remaining_seats: remainingSeats,
          },
        ];
      }
    }

    await this.cache.putJson(PUBLIC_DEPARTURES_CACHE_KEY, result, 60);
    return result;
  }

  async listAdminDepartures(): Promise<{
    templates: TourTemplateEntity[];
    departures: DeparturePublicSummary[];
  }> {
    const [departures, templates, bookings] = await Promise.all([
      this.departureRepo.listDepartures(),
      this.departureRepo.listTemplates(),
      this.getAllBookingsSafe(),
    ]);

    const templatesById = new Map(templates.map((t) => [t.id, t]));
    return {
      templates,
      departures: departures.map((dep) => this.enrichDeparture(dep, templatesById, bookings)),
    };
  }

  async cloneDeparture(
    admin: AdminJwtPayload,
    sourceId: string,
    input: CloneDepartureInput,
    remoteIp: string | null
  ): Promise<DeparturePublicSummary> {
    const cleanSourceId = (sourceId ?? '').trim();
    if (!cleanSourceId) {
      throw new DomainError('Thiếu mã đợt khởi hành hoặc mẫu tour nguồn để nhân bản.', 400);
    }

    const departureCode = normalizeDepartureCode(input.departure_code ?? '');
    if (!isValidDepartureCode(departureCode)) {
      throw new DomainError(
        'Mã đợt khởi hành mới phải gồm 3–12 ký tự chữ hoa và số (ví dụ: DP27TET, DP26VL).',
        400
      );
    }

    const existingWithCode = await this.departureRepo.findDepartureByCode(departureCode);
    if (existingWithCode) {
      throw new DomainError(
        `Mã đợt khởi hành "${departureCode}" đã tồn tại. Vui lòng chọn mã khác.`,
        409
      );
    }

    const startDate = (input.start_date_solar ?? '').trim();
    const endDate = (input.end_date_solar ?? '').trim();
    if (!isValidIsoCalendarDate(startDate) || !isValidIsoCalendarDate(endDate)) {
      throw new DomainError('Ngày khởi hành và ngày kết thúc phải đúng định dạng YYYY-MM-DD.', 400);
    }
    if (endDate < startDate) {
      throw new DomainError('Ngày kết thúc không được sớm hơn ngày khởi hành.', 400);
    }

    // Resolve source: existing departure (by id or code) OR tour_template
    let sourceDeparture =
      (await this.departureRepo.findDepartureById(cleanSourceId)) ??
      (await this.departureRepo.findDepartureByCode(cleanSourceId));
    let template: TourTemplateEntity | null = null;

    if (sourceDeparture) {
      template = await this.departureRepo.findTemplateById(sourceDeparture.template_id);
    } else {
      template = await this.departureRepo.findTemplateById(cleanSourceId);
    }

    if (!sourceDeparture && !template) {
      throw new DomainError('Không tìm thấy đợt khởi hành hoặc mẫu tour nguồn để nhân bản.', 404);
    }

    const templateId = sourceDeparture?.template_id ?? template!.id;
    const priceVnd = Math.floor(
      Number(input.price_vnd ?? sourceDeparture?.price_vnd ?? template?.default_price_vnd ?? 25_000_000)
    );
    const deposit1Vnd = Math.floor(
      Number(
        input.deposit_1_vnd ??
          sourceDeparture?.deposit_1_vnd ??
          template?.default_deposit_1_vnd ??
          15_000_000
      )
    );
    const deposit2Vnd = Math.floor(
      Number(
        input.deposit_2_vnd ??
          sourceDeparture?.deposit_2_vnd ??
          template?.default_deposit_2_vnd ??
          10_000_000
      )
    );
    const maxSeats = Math.floor(Number(input.max_seats ?? sourceDeparture?.max_seats ?? 30));

    if (!Number.isSafeInteger(priceVnd) || priceVnd <= 0 || priceVnd > 500_000_000) {
      throw new DomainError('Giá trọn gói không hợp lệ.', 400);
    }
    if (
      !Number.isSafeInteger(deposit1Vnd) ||
      deposit1Vnd < 0 ||
      !Number.isSafeInteger(deposit2Vnd) ||
      deposit2Vnd < 0
    ) {
      throw new DomainError('Mức đặt cọc Đợt 1 / Đợt 2 không hợp lệ.', 400);
    }
    if (!Number.isSafeInteger(maxSeats) || maxSeats < 1 || maxSeats > 500) {
      throw new DomainError('Số ghế tối đa phải từ 1 đến 500.', 400);
    }

    const status: DepartureStatus =
      input.status && VALID_DEPARTURE_STATUSES.includes(input.status as DepartureStatus)
        ? (input.status as DepartureStatus)
        : 'open';

    const contactName =
      (input.contact_name ?? sourceDeparture?.contact_name ?? 'Tịnh Thanh').trim().slice(0, 80) ||
      'Tịnh Thanh';
    const contactPhone =
      (input.contact_phone ?? sourceDeparture?.contact_phone ?? '0388 770 353')
        .trim()
        .slice(0, 30) || '0388 770 353';
    const dateLunarLabel = (
      input.date_lunar_label ??
      sourceDeparture?.date_lunar_label ??
      'Lịch Âm đang cập nhật'
    )
      .trim()
      .slice(0, 80);

    const newId = `dep-${departureCode.toLowerCase()}`;
    const solarLabel = formatSolarDateRangeLabel(startDate, endDate);

    // Clone matching tour + itinerary_days so bookings on this departure remain completely isolated
    if (typeof this.tourRepo.cloneTourFromSource === 'function') {
      const sourceTourId =
        sourceDeparture && sourceDeparture.departure_code !== 'DP26'
          ? sourceDeparture.id
          : 'tour-dp26';
      await this.tourRepo.cloneTourFromSource({
        newTourId: newId,
        slug: `hanh-trinh-${departureCode.toLowerCase()}`,
        sourceTourId,
        title: template?.title ?? 'Hành Trình 12 Ngày Trở Về Đất Phật',
        subtitle: template?.subtitle ?? 'Ấn Độ – Nepal · Chiêm Bái Tứ Động Tâm',
        departure_date: startDate,
        return_date: endDate,
        solar_dates_label: solarLabel,
        lunar_dates_label: dateLunarLabel,
        price_vnd: priceVnd,
        deposit_phase1_vnd: deposit1Vnd,
        deposit_phase2_vnd: deposit2Vnd,
        max_seats: maxSeats,
        coordinator_name: contactName,
        coordinator_phone: contactPhone,
        status,
      });
    }

    const created = await this.departureRepo.createDeparture({
      id: newId,
      template_id: templateId,
      departure_code: departureCode,
      start_date_solar: startDate,
      end_date_solar: endDate,
      date_lunar_label: dateLunarLabel,
      price_vnd: priceVnd,
      deposit_1_vnd: deposit1Vnd,
      deposit_2_vnd: deposit2Vnd,
      max_seats: maxSeats,
      status,
      contact_name: contactName,
      contact_phone: contactPhone,
      is_featured: Boolean(input.is_featured),
    });

    await Promise.all([
      this.cache.delete(PUBLIC_DEPARTURES_CACHE_KEY),
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.cache.delete(SEO_SITEMAP_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'CLONE_DEPARTURE',
        target_type: 'departure',
        target_id: created.id,
        metadata_json: JSON.stringify({
          source_id: cleanSourceId,
          departure_code: created.departure_code,
          start_date_solar: created.start_date_solar,
          end_date_solar: created.end_date_solar,
          max_seats: created.max_seats,
          price_vnd: created.price_vnd,
        }),
        ip_address: remoteIp,
      }),
    ]);

    return {
      ...created,
      template_title: template?.title ?? 'Hành Trình 12 Ngày Trở Về Đất Phật',
      template_subtitle: template?.subtitle ?? 'Ấn Độ – Nepal · Chiêm Bái Tứ Động Tâm',
      duration_days: template?.duration_days ?? 12,
      solar_dates_label: solarLabel,
      booked_seats: 0,
      remaining_seats: created.max_seats,
    };
  }

  async updateDeparture(
    admin: AdminJwtPayload,
    id: string,
    patch: {
      start_date_solar?: string;
      end_date_solar?: string;
      date_lunar_label?: string;
      price_vnd?: number;
      deposit_1_vnd?: number;
      deposit_2_vnd?: number;
      max_seats?: number;
      status?: string;
      contact_name?: string;
      contact_phone?: string;
      is_featured?: boolean;
    },
    remoteIp: string | null
  ): Promise<void> {
    const existing = await this.departureRepo.findDepartureById(id);
    if (!existing) {
      throw new DomainError('Không tìm thấy đợt khởi hành này.', 404);
    }

    const sanitized: Parameters<DepartureRepository['updateDeparture']>[1] = {};

    if (patch.start_date_solar !== undefined) {
      if (!isValidIsoCalendarDate(patch.start_date_solar)) {
        throw new DomainError('Ngày khởi hành không hợp lệ (YYYY-MM-DD).', 400);
      }
      sanitized.start_date_solar = patch.start_date_solar.trim();
    }
    if (patch.end_date_solar !== undefined) {
      if (!isValidIsoCalendarDate(patch.end_date_solar)) {
        throw new DomainError('Ngày kết thúc không hợp lệ (YYYY-MM-DD).', 400);
      }
      sanitized.end_date_solar = patch.end_date_solar.trim();
    }
    const nextStart = sanitized.start_date_solar ?? existing.start_date_solar;
    const nextEnd = sanitized.end_date_solar ?? existing.end_date_solar;
    if (nextEnd < nextStart) {
      throw new DomainError('Ngày kết thúc không được sớm hơn ngày khởi hành.', 400);
    }

    if (patch.date_lunar_label !== undefined) {
      sanitized.date_lunar_label = patch.date_lunar_label.trim().slice(0, 80);
    }
    if (patch.price_vnd !== undefined) {
      const val = Math.floor(Number(patch.price_vnd));
      if (!Number.isSafeInteger(val) || val <= 0 || val > 500_000_000) {
        throw new DomainError('Giá trọn gói không hợp lệ.', 400);
      }
      sanitized.price_vnd = val;
    }
    if (patch.deposit_1_vnd !== undefined) {
      const val = Math.floor(Number(patch.deposit_1_vnd));
      if (!Number.isSafeInteger(val) || val < 0) {
        throw new DomainError('Mức đặt cọc Đợt 1 không hợp lệ.', 400);
      }
      sanitized.deposit_1_vnd = val;
    }
    if (patch.deposit_2_vnd !== undefined) {
      const val = Math.floor(Number(patch.deposit_2_vnd));
      if (!Number.isSafeInteger(val) || val < 0) {
        throw new DomainError('Mức đặt cọc Đợt 2 không hợp lệ.', 400);
      }
      sanitized.deposit_2_vnd = val;
    }
    if (patch.max_seats !== undefined) {
      const val = Math.floor(Number(patch.max_seats));
      if (!Number.isSafeInteger(val) || val < 1 || val > 500) {
        throw new DomainError('Số ghế tối đa phải từ 1 đến 500.', 400);
      }
      sanitized.max_seats = val;
    }
    if (patch.status !== undefined) {
      if (!VALID_DEPARTURE_STATUSES.includes(patch.status as DepartureStatus)) {
        throw new DomainError('Trạng thái đợt khởi hành không hợp lệ.', 400);
      }
      sanitized.status = patch.status as DepartureStatus;
    }
    if (patch.contact_name !== undefined) {
      sanitized.contact_name = patch.contact_name.trim().slice(0, 80);
    }
    if (patch.contact_phone !== undefined) {
      sanitized.contact_phone = patch.contact_phone.trim().slice(0, 30);
    }
    if (patch.is_featured !== undefined) {
      sanitized.is_featured = Boolean(patch.is_featured);
    }

    await this.departureRepo.updateDeparture(id, sanitized);

    await Promise.all([
      this.cache.delete(PUBLIC_DEPARTURES_CACHE_KEY),
      this.cache.delete(PUBLIC_TOUR_CACHE_KEY),
      this.adminRepo.appendAuditLog({
        admin_user_id: admin.sub,
        action: 'UPDATE_DEPARTURE',
        target_type: 'departure',
        target_id: id,
        metadata_json: JSON.stringify(sanitized),
        ip_address: remoteIp,
      }),
    ]);
  }

  async listCrmContacts(filters?: {
    query?: string;
    onlyReturning?: boolean;
  }): Promise<CrmContactsOverview> {
    const bookings = await this.getAllBookingsSafe();
    const overview = aggregateCrmContactsByPhone(bookings);

    const rawQuery = (filters?.query ?? '').trim().toLowerCase();
    const normalizedPhoneQuery = rawQuery ? normalizeVietnamesePhone(rawQuery) : '';

    const filteredContacts = overview.contacts.filter((contact) => {
      if (filters?.onlyReturning && !contact.is_returning_pilgrim) return false;
      if (!rawQuery) return true;
      const matchName = contact.primary_name.toLowerCase().includes(rawQuery);
      const matchPhone =
        contact.normalized_phone.includes(normalizedPhoneQuery || rawQuery) ||
        contact.display_phone.toLowerCase().includes(rawQuery);
      const matchEmail = (contact.email ?? '').toLowerCase().includes(rawQuery);
      const matchBooking = contact.bookings.some(
        (b) =>
          b.booking_code.toLowerCase().includes(rawQuery) ||
          b.departure_code.toLowerCase().includes(rawQuery)
      );
      return matchName || matchPhone || matchEmail || matchBooking;
    });

    return {
      ...overview,
      contacts: filteredContacts,
    };
  }
}
