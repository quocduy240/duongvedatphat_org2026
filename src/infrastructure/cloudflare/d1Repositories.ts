import type {
  AdminOtpEntity,
  AdminRole,
  AdminUserEntity,
  AnnouncementEntity,
  ArticleCategory,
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
  ItineraryEventItem,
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
} from '../../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  BookingWithDetails,
  ContentRepository,
  CreateBookingInput,
  DepartureRepository,
  PaymentWebhookRepository,
  SubscriberRepository,
  TourRepository,
} from '../../domain/repositories';

function safeParseJsonArray<T>(raw: unknown): T[] {
  if (typeof raw !== 'string' || !raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function mapTourRow(row: Record<string, unknown>): TourEntity {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle),
    departure_date: String(row.departure_date),
    return_date: String(row.return_date),
    solar_dates_label: String(row.solar_dates_label),
    lunar_dates_label: String(row.lunar_dates_label),
    gathering_note: String(row.gathering_note),
    price_vnd: Number(row.price_vnd),
    deposit_phase1_vnd: Number(row.deposit_phase1_vnd),
    deposit_phase2_vnd: Number(row.deposit_phase2_vnd),
    phase2_deadline_days_before: Number(row.phase2_deadline_days_before ?? 15),
    max_seats: Number(row.max_seats ?? 30),
    coordinator_name: String(row.coordinator_name),
    coordinator_phone: String(row.coordinator_phone),
    inclusions: safeParseJsonArray<string>(row.inclusions_json),
    exclusions: safeParseJsonArray<string>(row.exclusions_json),
    deposit_policy_markdown: String(row.deposit_policy_markdown ?? ''),
    pdf_url: String(row.pdf_url ?? ''),
    status: String(row.status ?? 'open'),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapHolySiteRow(row: Record<string, unknown>): HolySiteEntity {
  return {
    id: String(row.id),
    tour_id: String(row.tour_id),
    code: String(row.code),
    sort_order: Number(row.sort_order ?? 0),
    meaning: String(row.meaning),
    name: String(row.name),
    location: String(row.location),
    country: String(row.country),
    short_desc: String(row.short_desc),
    spiritual_note: String(row.spiritual_note),
    practice_highlights: safeParseJsonArray<string>(row.practice_highlights_json),
    itinerary_days_label: String(row.itinerary_days_label),
    image_url: String(row.image_url),
    image_alt: String(row.image_alt),
  };
}

function mapItineraryRow(row: Record<string, unknown>): ItineraryDayEntity {
  return {
    id: String(row.id),
    tour_id: String(row.tour_id),
    day_number: Number(row.day_number),
    day_label: String(row.day_label),
    date_label: String(row.date_label),
    weekday: String(row.weekday),
    title: String(row.title),
    location_tag: String(row.location_tag),
    distance_or_route: row.distance_or_route ? String(row.distance_or_route) : null,
    region: String(row.region),
    accommodation: row.accommodation ? String(row.accommodation) : null,
    meal_note: row.meal_note ? String(row.meal_note) : null,
    summary: String(row.summary),
    events: safeParseJsonArray<ItineraryEventItem>(row.events_json),
    footnote: row.footnote ? String(row.footnote) : null,
    highlight_site_code: row.highlight_site_code ? String(row.highlight_site_code) : null,
  };
}

function mapBookingRow(row: Record<string, unknown>): BookingEntity {
  return {
    id: String(row.id),
    tour_id: String(row.tour_id),
    booking_code: String(row.booking_code),
    contact_name: String(row.contact_name),
    contact_phone: String(row.contact_phone),
    normalized_phone: String(row.normalized_phone),
    contact_email: row.contact_email ? String(row.contact_email) : null,
    pilgrim_count: Number(row.pilgrim_count),
    room_preference: (row.room_preference === 'single' ? 'single' : 'shared') as RoomPreference,
    passport_status_note: String(row.passport_status_note ?? ''),
    special_note: String(row.special_note ?? ''),
    total_amount_vnd: Number(row.total_amount_vnd),
    paid_amount_vnd: Number(row.paid_amount_vnd ?? 0),
    payment_status: String(row.payment_status ?? 'unpaid') as PaymentStatus,
    booking_status: String(row.booking_status ?? 'pending') as BookingStatus,
    admin_note: String(row.admin_note ?? ''),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapPilgrimRow(row: Record<string, unknown>): PilgrimEntity {
  return {
    id: String(row.id),
    booking_id: String(row.booking_id),
    full_name: String(row.full_name),
    dharma_name: row.dharma_name ? String(row.dharma_name) : null,
    phone: row.phone ? String(row.phone) : null,
    date_of_birth: row.date_of_birth ? String(row.date_of_birth) : null,
    passport_number: row.passport_number ? String(row.passport_number) : null,
    passport_expiry: row.passport_expiry ? String(row.passport_expiry) : null,
    india_visa_status: String(row.india_visa_status ?? 'not_started') as VisaStatus,
    nepal_visa_status: String(row.nepal_visa_status ?? 'not_started') as VisaStatus,
    dietary_note: row.dietary_note ? String(row.dietary_note) : null,
    health_note: row.health_note ? String(row.health_note) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapPaymentRow(row: Record<string, unknown>): PaymentEntity {
  return {
    id: String(row.id),
    booking_id: String(row.booking_id),
    phase: Number(row.phase),
    amount_vnd: Number(row.amount_vnd),
    method: String(row.method ?? 'bank_transfer'),
    reference_note: String(row.reference_note ?? ''),
    recorded_by_admin_id: row.recorded_by_admin_id ? String(row.recorded_by_admin_id) : null,
    paid_at: String(row.paid_at),
    created_at: String(row.created_at),
  };
}

function mapDocumentRow(row: Record<string, unknown>): PilgrimDocumentEntity {
  return {
    id: String(row.id),
    booking_id: String(row.booking_id),
    pilgrim_id: row.pilgrim_id ? String(row.pilgrim_id) : null,
    doc_type: String(row.doc_type) as DocumentType,
    r2_key: String(row.r2_key),
    original_filename: String(row.original_filename),
    mime_type: String(row.mime_type),
    size_bytes: Number(row.size_bytes),
    uploaded_at: String(row.uploaded_at),
  };
}

function mapArticleRow(row: Record<string, unknown>): ArticleEntity {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    excerpt: String(row.excerpt),
    content_markdown: String(row.content_markdown),
    category: String(row.category ?? 'cam_nang') as ArticleCategory,
    youtube_video_id: row.youtube_video_id ? String(row.youtube_video_id) : null,
    source_channel: row.source_channel ? String(row.source_channel) : null,
    source_url: row.source_url ? String(row.source_url) : null,
    thumbnail_url: row.thumbnail_url ? String(row.thumbnail_url) : null,
    linked_day_numbers: safeParseJsonArray<number>(row.linked_day_numbers_json),
    linked_holy_site_code: row.linked_holy_site_code ? String(row.linked_holy_site_code) : null,
    is_featured: Number(row.is_featured ?? 0) === 1,
    status: String(row.status ?? 'published'),
    sort_order: Number(row.sort_order ?? 0),
    published_at: String(row.published_at),
    updated_at: String(row.updated_at),
  };
}

function mapFaqRow(row: Record<string, unknown>): FaqEntity {
  return {
    id: String(row.id),
    question: String(row.question),
    answer: String(row.answer),
    sort_order: Number(row.sort_order ?? 0),
    is_published: Number(row.is_published ?? 1) === 1,
    updated_at: String(row.updated_at),
  };
}

function mapAnnouncementRow(row: Record<string, unknown>): AnnouncementEntity {
  return {
    id: String(row.id),
    title: String(row.title),
    body: String(row.body),
    severity: (row.severity === 'urgent' || row.severity === 'warning'
      ? row.severity
      : 'info') as 'info' | 'warning' | 'urgent',
    is_pinned: Number(row.is_pinned ?? 0) === 1,
    is_published: Number(row.is_published ?? 1) === 1,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapAdminRow(row: Record<string, unknown>): AdminUserEntity {
  return {
    id: String(row.id),
    email: String(row.email),
    full_name: String(row.full_name),
    password_hash: String(row.password_hash ?? ''),
    role: (row.role === 'super_admin' ? 'super_admin' : 'admin') as AdminRole,
    must_change_password: Number(row.must_change_password ?? 1) === 1,
    email_verified: Number(row.email_verified ?? 0) === 1,
    is_active: Number(row.is_active ?? 1) === 1,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapAdminOtpRow(row: Record<string, unknown>): AdminOtpEntity {
  return {
    id: String(row.id),
    admin_user_id: String(row.admin_user_id),
    email: String(row.email),
    code_hash: String(row.code_hash),
    purpose: String(row.purpose),
    expires_at: String(row.expires_at),
    attempts: Number(row.attempts ?? 0),
    consumed_at: row.consumed_at ? String(row.consumed_at) : null,
    created_at: String(row.created_at),
  };
}

function mapAuditLogRow(row: Record<string, unknown>): AuditLogEntity {
  return {
    id: String(row.id),
    admin_user_id: row.admin_user_id ? String(row.admin_user_id) : null,
    action: String(row.action),
    target_type: String(row.target_type),
    target_id: String(row.target_id),
    metadata_json: String(row.metadata_json ?? '{}'),
    ip_address: row.ip_address ? String(row.ip_address) : null,
    created_at: String(row.created_at),
  };
}

export class D1TourRepository implements TourRepository {
  constructor(private readonly db: D1Database) {}

  async getPrimaryTour(): Promise<TourEntity | null> {
    const row = await this.db
      .prepare('SELECT * FROM tours ORDER BY departure_date ASC LIMIT 1')
      .first<Record<string, unknown>>();
    return row ? mapTourRow(row) : null;
  }

  async getTourById(tourId: string): Promise<TourEntity | null> {
    const row = await this.db
      .prepare('SELECT * FROM tours WHERE id = ? LIMIT 1')
      .bind(tourId)
      .first<Record<string, unknown>>();
    return row ? mapTourRow(row) : null;
  }

  async getHolySites(tourId: string): Promise<HolySiteEntity[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM holy_sites WHERE tour_id = ? ORDER BY sort_order ASC')
      .bind(tourId)
      .all<Record<string, unknown>>();
    return results.map(mapHolySiteRow);
  }

  async getItineraryDays(tourId: string): Promise<ItineraryDayEntity[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM itinerary_days WHERE tour_id = ? ORDER BY day_number ASC')
      .bind(tourId)
      .all<Record<string, unknown>>();
    return results.map(mapItineraryRow);
  }

  async cloneTourFromSource(input: {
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
  }): Promise<void> {
    const source =
      (await this.getTourById(input.sourceTourId)) ?? (await this.getPrimaryTour());
    const sourceDays = source ? await this.getItineraryDays(source.id) : [];
    const now = new Date().toISOString();

    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(
          'INSERT INTO tours (id, slug, title, subtitle, departure_date, return_date, solar_dates_label, lunar_dates_label, gathering_note, price_vnd, deposit_phase1_vnd, deposit_phase2_vnd, phase2_deadline_days_before, max_seats, coordinator_name, coordinator_phone, inclusions_json, exclusions_json, deposit_policy_markdown, pdf_url, status, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .bind(
          input.newTourId,
          input.slug,
          input.title,
          input.subtitle,
          input.departure_date,
          input.return_date,
          input.solar_dates_label,
          input.lunar_dates_label,
          source?.gathering_note ?? 'Tập trung tại sân bay Tân Sơn Nhất trước giờ bay 3 tiếng',
          input.price_vnd,
          input.deposit_phase1_vnd,
          input.deposit_phase2_vnd,
          source?.phase2_deadline_days_before ?? 15,
          input.max_seats,
          input.coordinator_name,
          input.coordinator_phone,
          JSON.stringify(source?.inclusions ?? []),
          JSON.stringify(source?.exclusions ?? []),
          source?.deposit_policy_markdown ?? '',
          source?.pdf_url ?? '',
          input.status,
          now
        ),
    ];

    for (const day of sourceDays) {
      statements.push(
        this.db
          .prepare(
            'INSERT INTO itinerary_days (id, tour_id, day_number, day_label, date_label, weekday, title, location_tag, distance_or_route, region, accommodation, meal_note, summary, events_json, footnote, highlight_site_code) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(
            `day_${input.newTourId}_${day.day_number}`,
            input.newTourId,
            day.day_number,
            day.day_label,
            day.date_label,
            day.weekday,
            day.title,
            day.location_tag,
            day.distance_or_route,
            day.region,
            day.accommodation,
            day.meal_note,
            day.summary,
            JSON.stringify(day.events),
            day.footnote,
            day.highlight_site_code
          )
      );
    }

    await this.db.batch(statements);
  }

  private itineraryMetaReadyPromise: Promise<void> | null = null;

  private ensureItineraryMetaTable(): Promise<void> {
    if (!this.itineraryMetaReadyPromise) {
      this.itineraryMetaReadyPromise = this.db
        .prepare(
          `CREATE TABLE IF NOT EXISTS tour_itinerary_meta (
            tour_id TEXT PRIMARY KEY,
            program_badge TEXT NOT NULL DEFAULT '',
            route_summary TEXT NOT NULL DEFAULT '',
            opening_vow TEXT NOT NULL DEFAULT '',
            closing_vow TEXT NOT NULL DEFAULT '',
            pillars_json TEXT NOT NULL DEFAULT '[]',
            prep_notes_json TEXT NOT NULL DEFAULT '[]',
            day_photos_json TEXT NOT NULL DEFAULT '{}',
            updated_at TEXT NOT NULL,
            FOREIGN KEY (tour_id) REFERENCES tours(id) ON DELETE CASCADE
          )`
        )
        .run()
        .then(() => undefined)
        .catch((err) => {
          this.itineraryMetaReadyPromise = null;
          throw err;
        });
    }
    return this.itineraryMetaReadyPromise;
  }

  async updateTourPolicyAndConfig(
    tourId: string,
    patch: {
      max_seats?: number;
      inclusions?: string[];
      exclusions?: string[];
      deposit_policy_markdown?: string;
    }
  ): Promise<void> {
    const existing = await this.getPrimaryTour();
    if (!existing || existing.id !== tourId) return;

    const now = new Date().toISOString();
    await this.db
      .prepare(
        'UPDATE tours SET max_seats = ?, inclusions_json = ?, exclusions_json = ?, deposit_policy_markdown = ?, updated_at = ? WHERE id = ?'
      )
      .bind(
        patch.max_seats ?? existing.max_seats,
        JSON.stringify(patch.inclusions ?? existing.inclusions),
        JSON.stringify(patch.exclusions ?? existing.exclusions),
        patch.deposit_policy_markdown ?? existing.deposit_policy_markdown,
        now,
        tourId
      )
      .run();
  }

  async updateTourItineraryDetails(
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
  ): Promise<void> {
    const existing = (await this.getTourById(tourId)) ?? (await this.getPrimaryTour());
    if (!existing || existing.id !== tourId) return;

    const now = new Date().toISOString();
    await this.db
      .prepare(
        `UPDATE tours SET
          title = ?,
          subtitle = ?,
          solar_dates_label = ?,
          lunar_dates_label = ?,
          gathering_note = ?,
          price_vnd = ?,
          deposit_phase1_vnd = ?,
          deposit_phase2_vnd = ?,
          phase2_deadline_days_before = ?,
          coordinator_name = ?,
          coordinator_phone = ?,
          inclusions_json = ?,
          exclusions_json = ?,
          updated_at = ?
        WHERE id = ?`
      )
      .bind(
        patch.title ?? existing.title,
        patch.subtitle ?? existing.subtitle,
        patch.solar_dates_label ?? existing.solar_dates_label,
        patch.lunar_dates_label ?? existing.lunar_dates_label,
        patch.gathering_note ?? existing.gathering_note,
        patch.price_vnd ?? existing.price_vnd,
        patch.deposit_phase1_vnd ?? existing.deposit_phase1_vnd,
        patch.deposit_phase2_vnd ?? existing.deposit_phase2_vnd,
        patch.phase2_deadline_days_before ?? existing.phase2_deadline_days_before,
        patch.coordinator_name ?? existing.coordinator_name,
        patch.coordinator_phone ?? existing.coordinator_phone,
        JSON.stringify(patch.inclusions ?? existing.inclusions),
        JSON.stringify(patch.exclusions ?? existing.exclusions),
        now,
        tourId
      )
      .run();
  }

  async getItineraryMeta(tourId: string): Promise<ItineraryMetaEntity | null> {
    await this.ensureItineraryMetaTable();
    const row = await this.db
      .prepare('SELECT * FROM tour_itinerary_meta WHERE tour_id = ? LIMIT 1')
      .bind(tourId)
      .first<Record<string, unknown>>();
    if (!row) return null;

    let dayPhotos: Record<string, ItineraryDayPhotoItem[]> = {};
    if (typeof row.day_photos_json === 'string' && row.day_photos_json) {
      try {
        const parsed = JSON.parse(row.day_photos_json);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          dayPhotos = parsed as Record<string, ItineraryDayPhotoItem[]>;
        }
      } catch {
        dayPhotos = {};
      }
    }

    return {
      tour_id: String(row.tour_id),
      program_badge: String(row.program_badge ?? ''),
      route_summary: String(row.route_summary ?? ''),
      opening_vow: String(row.opening_vow ?? ''),
      closing_vow: String(row.closing_vow ?? ''),
      pillars: safeParseJsonArray<ItineraryPillarItem>(row.pillars_json),
      prep_notes: safeParseJsonArray<ItineraryPrepNoteItem>(row.prep_notes_json),
      day_photos: dayPhotos,
      updated_at: String(row.updated_at ?? ''),
    };
  }

  async upsertItineraryMeta(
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
  ): Promise<ItineraryMetaEntity> {
    await this.ensureItineraryMetaTable();
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO tour_itinerary_meta (
          tour_id, program_badge, route_summary, opening_vow, closing_vow,
          pillars_json, prep_notes_json, day_photos_json, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(tour_id) DO UPDATE SET
          program_badge = excluded.program_badge,
          route_summary = excluded.route_summary,
          opening_vow = excluded.opening_vow,
          closing_vow = excluded.closing_vow,
          pillars_json = excluded.pillars_json,
          prep_notes_json = excluded.prep_notes_json,
          day_photos_json = excluded.day_photos_json,
          updated_at = excluded.updated_at`
      )
      .bind(
        tourId,
        patch.program_badge,
        patch.route_summary,
        patch.opening_vow,
        patch.closing_vow,
        JSON.stringify(patch.pillars),
        JSON.stringify(patch.prep_notes),
        JSON.stringify(patch.day_photos),
        now
      )
      .run();

    return {
      tour_id: tourId,
      program_badge: patch.program_badge,
      route_summary: patch.route_summary,
      opening_vow: patch.opening_vow,
      closing_vow: patch.closing_vow,
      pillars: patch.pillars,
      prep_notes: patch.prep_notes,
      day_photos: patch.day_photos,
      updated_at: now,
    };
  }

  async createItineraryDay(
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
  ): Promise<ItineraryDayEntity> {
    const id = `day_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    await this.db
      .prepare(
        `INSERT INTO itinerary_days (
          id, tour_id, day_number, day_label, date_label, weekday, title, location_tag,
          distance_or_route, region, accommodation, meal_note, summary, events_json, footnote, highlight_site_code
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        tourId,
        input.day_number,
        input.day_label,
        input.date_label,
        input.weekday,
        input.title,
        input.location_tag,
        input.distance_or_route ?? null,
        input.region,
        input.accommodation ?? null,
        input.meal_note ?? null,
        input.summary,
        JSON.stringify(input.events),
        input.footnote ?? null,
        input.highlight_site_code ?? null
      )
      .run();

    return {
      id,
      tour_id: tourId,
      day_number: input.day_number,
      day_label: input.day_label,
      date_label: input.date_label,
      weekday: input.weekday,
      title: input.title,
      location_tag: input.location_tag,
      distance_or_route: input.distance_or_route ?? null,
      region: input.region,
      accommodation: input.accommodation ?? null,
      meal_note: input.meal_note ?? null,
      summary: input.summary,
      events: input.events,
      footnote: input.footnote ?? null,
      highlight_site_code: input.highlight_site_code ?? null,
    };
  }

  async updateItineraryDay(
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
  ): Promise<void> {
    const existing = await this.db
      .prepare('SELECT * FROM itinerary_days WHERE id = ? LIMIT 1')
      .bind(dayId)
      .first<Record<string, unknown>>();
    if (!existing) return;

    await this.db
      .prepare(
        `UPDATE itinerary_days SET
          day_number = ?,
          day_label = ?,
          date_label = ?,
          weekday = ?,
          region = ?,
          highlight_site_code = ?,
          title = ?,
          summary = ?,
          location_tag = ?,
          distance_or_route = ?,
          accommodation = ?,
          meal_note = ?,
          footnote = ?,
          events_json = ?
        WHERE id = ?`
      )
      .bind(
        patch.day_number !== undefined ? patch.day_number : Number(existing.day_number ?? 0),
        patch.day_label !== undefined ? patch.day_label : String(existing.day_label ?? ''),
        patch.date_label !== undefined ? patch.date_label : String(existing.date_label ?? ''),
        patch.weekday !== undefined ? patch.weekday : String(existing.weekday ?? ''),
        patch.region !== undefined ? patch.region : String(existing.region ?? 'an-do'),
        patch.highlight_site_code !== undefined
          ? patch.highlight_site_code
          : existing.highlight_site_code
            ? String(existing.highlight_site_code)
            : null,
        patch.title,
        patch.summary,
        patch.location_tag,
        patch.distance_or_route ?? null,
        patch.accommodation ?? null,
        patch.meal_note ?? null,
        patch.footnote ?? null,
        JSON.stringify(patch.events),
        dayId
      )
      .run();
  }

  async deleteItineraryDay(dayId: string): Promise<void> {
    await this.db.prepare('DELETE FROM itinerary_days WHERE id = ?').bind(dayId).run();
  }

  async reorderItineraryDays(tourId: string, orderedDayIds: string[]): Promise<void> {
    if (orderedDayIds.length === 0) return;
    const statements = orderedDayIds.map((id, idx) =>
      this.db
        .prepare('UPDATE itinerary_days SET day_number = ? WHERE id = ? AND tour_id = ?')
        .bind(idx, id, tourId)
    );
    await this.db.batch(statements);
  }
}

export class D1BookingRepository implements BookingRepository {
  constructor(private readonly db: D1Database) {}

  async getSeatUsageByTour(
    tourId: string
  ): Promise<Array<{ pilgrim_count: number; booking_status: string }>> {
    const { results } = await this.db
      .prepare('SELECT pilgrim_count, booking_status FROM bookings WHERE tour_id = ?')
      .bind(tourId)
      .all<Record<string, unknown>>();
    return results.map((r) => ({
      pilgrim_count: Number(r.pilgrim_count ?? 0),
      booking_status: String(r.booking_status ?? 'pending'),
    }));
  }

  async createBookingWithPilgrims(input: CreateBookingInput): Promise<BookingEntity> {
    const bookingId = `bkg_${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    const statements: D1PreparedStatement[] = [
      this.db
        .prepare(
          'INSERT INTO bookings (id, tour_id, booking_code, contact_name, contact_phone, normalized_phone, contact_email, pilgrim_count, room_preference, passport_status_note, special_note, total_amount_vnd, paid_amount_vnd, payment_status, booking_status, admin_note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)'
        )
        .bind(
          bookingId,
          input.tour_id,
          input.booking_code,
          input.contact_name,
          input.contact_phone,
          input.normalized_phone,
          input.contact_email,
          input.pilgrim_count,
          input.room_preference,
          input.passport_status_note,
          input.special_note,
          input.total_amount_vnd,
          'unpaid',
          'pending',
          '',
          now,
          now
        ),
    ];

    for (const p of input.pilgrims) {
      statements.push(
        this.db
          .prepare(
            'INSERT INTO pilgrims (id, booking_id, full_name, dharma_name, phone, passport_expiry, india_visa_status, nepal_visa_status, health_note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
          )
          .bind(
            `plg_${crypto.randomUUID()}`,
            bookingId,
            p.full_name,
            p.dharma_name ?? null,
            p.phone ?? null,
            p.passport_expiry ?? null,
            'not_started',
            'not_started',
            p.health_note ?? null,
            now,
            now
          )
      );
    }

    await this.db.batch(statements);

    return {
      id: bookingId,
      tour_id: input.tour_id,
      booking_code: input.booking_code,
      contact_name: input.contact_name,
      contact_phone: input.contact_phone,
      normalized_phone: input.normalized_phone,
      contact_email: input.contact_email,
      pilgrim_count: input.pilgrim_count,
      room_preference: input.room_preference,
      passport_status_note: input.passport_status_note,
      special_note: input.special_note,
      total_amount_vnd: input.total_amount_vnd,
      paid_amount_vnd: 0,
      payment_status: 'unpaid',
      booking_status: 'pending',
      admin_note: '',
      created_at: now,
      updated_at: now,
    };
  }

  private async hydrateBooking(booking: BookingEntity): Promise<BookingWithDetails> {
    const [pilgrimsRes, paymentsRes, docsRes] = await Promise.all([
      this.db
        .prepare('SELECT * FROM pilgrims WHERE booking_id = ? ORDER BY created_at ASC')
        .bind(booking.id)
        .all<Record<string, unknown>>(),
      this.db
        .prepare('SELECT * FROM payments WHERE booking_id = ? ORDER BY paid_at DESC')
        .bind(booking.id)
        .all<Record<string, unknown>>(),
      this.db
        .prepare('SELECT * FROM pilgrim_documents WHERE booking_id = ? ORDER BY uploaded_at DESC')
        .bind(booking.id)
        .all<Record<string, unknown>>(),
    ]);

    return {
      booking,
      pilgrims: pilgrimsRes.results.map(mapPilgrimRow),
      payments: paymentsRes.results.map(mapPaymentRow),
      documents: docsRes.results.map(mapDocumentRow),
    };
  }

  async findBookingByCodeAndPhone(
    bookingCode: string,
    normalizedPhone: string
  ): Promise<BookingWithDetails | null> {
    const row = await this.db
      .prepare('SELECT * FROM bookings WHERE booking_code = ? AND normalized_phone = ? LIMIT 1')
      .bind(bookingCode.toUpperCase(), normalizedPhone)
      .first<Record<string, unknown>>();
    if (!row) return null;
    return this.hydrateBooking(mapBookingRow(row));
  }

  async findBookingByCode(bookingCode: string): Promise<BookingEntity | null> {
    const row = await this.db
      .prepare('SELECT * FROM bookings WHERE booking_code = ? LIMIT 1')
      .bind(bookingCode.toUpperCase())
      .first<Record<string, unknown>>();
    return row ? mapBookingRow(row) : null;
  }

  async findBookingById(bookingId: string): Promise<BookingWithDetails | null> {
    const row = await this.db
      .prepare('SELECT * FROM bookings WHERE id = ? LIMIT 1')
      .bind(bookingId)
      .first<Record<string, unknown>>();
    if (!row) return null;
    return this.hydrateBooking(mapBookingRow(row));
  }

  async listAllBookings(tourId: string): Promise<BookingEntity[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM bookings WHERE tour_id = ? ORDER BY created_at DESC')
      .bind(tourId)
      .all<Record<string, unknown>>();
    return results.map(mapBookingRow);
  }

  async listAllBookingsAcrossTours(): Promise<BookingEntity[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM bookings ORDER BY created_at DESC')
      .all<Record<string, unknown>>();
    return results.map(mapBookingRow);
  }

  async listAllBookingsWithPilgrims(
    tourId: string
  ): Promise<Array<{ booking: BookingEntity; pilgrims: PilgrimEntity[] }>> {
    const bookings = await this.listAllBookings(tourId);
    const { results: pilgrimRows } = await this.db
      .prepare(
        'SELECT p.* FROM pilgrims p INNER JOIN bookings b ON p.booking_id = b.id WHERE b.tour_id = ? ORDER BY p.created_at ASC'
      )
      .bind(tourId)
      .all<Record<string, unknown>>();

    const byBooking = new Map<string, PilgrimEntity[]>();
    for (const row of pilgrimRows) {
      const pilgrim = mapPilgrimRow(row);
      const list = byBooking.get(pilgrim.booking_id) ?? [];
      list.push(pilgrim);
      byBooking.set(pilgrim.booking_id, list);
    }

    return bookings.map((booking) => ({
      booking,
      pilgrims: byBooking.get(booking.id) ?? [],
    }));
  }

  async listAllPayments(tourId: string): Promise<PaymentEntity[]> {
    const { results } = await this.db
      .prepare(
        'SELECT pay.* FROM payments pay INNER JOIN bookings b ON pay.booking_id = b.id WHERE b.tour_id = ? ORDER BY pay.paid_at DESC'
      )
      .bind(tourId)
      .all<Record<string, unknown>>();
    return results.map(mapPaymentRow);
  }

  async updateBookingAdminFields(
    bookingId: string,
    patch: { booking_status?: BookingStatus; admin_note?: string }
  ): Promise<void> {
    const existing = await this.db
      .prepare('SELECT booking_status, admin_note FROM bookings WHERE id = ?')
      .bind(bookingId)
      .first<Record<string, unknown>>();
    if (!existing) return;

    const now = new Date().toISOString();
    await this.db
      .prepare('UPDATE bookings SET booking_status = ?, admin_note = ?, updated_at = ? WHERE id = ?')
      .bind(
        patch.booking_status ?? String(existing.booking_status),
        patch.admin_note ?? String(existing.admin_note ?? ''),
        now,
        bookingId
      )
      .run();
  }

  async recordPaymentAndUpdateBooking(input: {
    booking_id: string;
    phase: number;
    amount_vnd: number;
    method: string;
    reference_note: string;
    recorded_by_admin_id: string | null;
    paid_at: string;
    next_paid_amount_vnd: number;
    next_payment_status: PaymentStatus;
  }): Promise<PaymentEntity> {
    const paymentId = `pay_${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    await this.db.batch([
      this.db
        .prepare(
          'INSERT INTO payments (id, booking_id, phase, amount_vnd, method, reference_note, recorded_by_admin_id, paid_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )
        .bind(
          paymentId,
          input.booking_id,
          input.phase,
          input.amount_vnd,
          input.method,
          input.reference_note,
          input.recorded_by_admin_id,
          input.paid_at,
          now
        ),
      this.db
        .prepare(
          'UPDATE bookings SET paid_amount_vnd = ?, payment_status = ?, booking_status = CASE WHEN booking_status = ? THEN ? ELSE booking_status END, updated_at = ? WHERE id = ?'
        )
        .bind(
          input.next_paid_amount_vnd,
          input.next_payment_status,
          'pending',
          'confirmed',
          now,
          input.booking_id
        ),
    ]);

    return {
      id: paymentId,
      booking_id: input.booking_id,
      phase: input.phase,
      amount_vnd: input.amount_vnd,
      method: input.method,
      reference_note: input.reference_note,
      recorded_by_admin_id: input.recorded_by_admin_id,
      paid_at: input.paid_at,
      created_at: now,
    };
  }

  async updatePilgrim(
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
  ): Promise<void> {
    const row = await this.db
      .prepare('SELECT * FROM pilgrims WHERE id = ?')
      .bind(pilgrimId)
      .first<Record<string, unknown>>();
    if (!row) return;
    const current = mapPilgrimRow(row);
    const now = new Date().toISOString();

    await this.db
      .prepare(
        'UPDATE pilgrims SET full_name = ?, dharma_name = ?, phone = ?, date_of_birth = ?, passport_number = ?, passport_expiry = ?, india_visa_status = ?, nepal_visa_status = ?, dietary_note = ?, health_note = ?, updated_at = ? WHERE id = ?'
      )
      .bind(
        patch.full_name ?? current.full_name,
        patch.dharma_name !== undefined ? patch.dharma_name : current.dharma_name,
        patch.phone !== undefined ? patch.phone : current.phone,
        patch.date_of_birth !== undefined ? patch.date_of_birth : current.date_of_birth,
        patch.passport_number !== undefined ? patch.passport_number : current.passport_number,
        patch.passport_expiry !== undefined ? patch.passport_expiry : current.passport_expiry,
        patch.india_visa_status ?? current.india_visa_status,
        patch.nepal_visa_status ?? current.nepal_visa_status,
        patch.dietary_note !== undefined ? patch.dietary_note : current.dietary_note,
        patch.health_note !== undefined ? patch.health_note : current.health_note,
        now,
        pilgrimId
      )
      .run();
  }

  async createPilgrimDocument(input: {
    booking_id: string;
    pilgrim_id: string | null;
    doc_type: DocumentType;
    r2_key: string;
    original_filename: string;
    mime_type: string;
    size_bytes: number;
  }): Promise<PilgrimDocumentEntity> {
    const id = `doc_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO pilgrim_documents (id, booking_id, pilgrim_id, doc_type, r2_key, original_filename, mime_type, size_bytes, uploaded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        id,
        input.booking_id,
        input.pilgrim_id,
        input.doc_type,
        input.r2_key,
        input.original_filename,
        input.mime_type,
        input.size_bytes,
        now
      )
      .run();

    return {
      id,
      booking_id: input.booking_id,
      pilgrim_id: input.pilgrim_id,
      doc_type: input.doc_type,
      r2_key: input.r2_key,
      original_filename: input.original_filename,
      mime_type: input.mime_type,
      size_bytes: input.size_bytes,
      uploaded_at: now,
    };
  }

  async findDocumentById(documentId: string): Promise<PilgrimDocumentEntity | null> {
    const row = await this.db
      .prepare('SELECT * FROM pilgrim_documents WHERE id = ? LIMIT 1')
      .bind(documentId)
      .first<Record<string, unknown>>();
    return row ? mapDocumentRow(row) : null;
  }

  async listPilgrimsWithDocumentsBatch(
    tourId: string,
    offset: number,
    limit: number
  ): Promise<{ totalPilgrims: number; items: VisaPackPilgrimRecord[] }> {
    const safeOffset = Math.max(0, Math.floor(offset));
    const safeLimit = Math.max(1, Math.min(25, Math.floor(limit)));

    const countRow = await this.db
      .prepare(
        'SELECT COUNT(*) as total FROM pilgrims p INNER JOIN bookings b ON p.booking_id = b.id WHERE b.tour_id = ? AND b.booking_status != ?'
      )
      .bind(tourId, 'cancelled')
      .first<Record<string, unknown>>();
    const totalPilgrims = Number(countRow?.total ?? 0);

    if (totalPilgrims === 0 || safeOffset >= totalPilgrims) {
      return { totalPilgrims, items: [] };
    }

    const { results: pilgrimRows } = await this.db
      .prepare(
        'SELECT p.* FROM pilgrims p INNER JOIN bookings b ON p.booking_id = b.id WHERE b.tour_id = ? AND b.booking_status != ? ORDER BY b.created_at ASC, p.created_at ASC LIMIT ? OFFSET ?'
      )
      .bind(tourId, 'cancelled', safeLimit, safeOffset)
      .all<Record<string, unknown>>();

    const pilgrims = pilgrimRows.map(mapPilgrimRow);
    const bookingIds = Array.from(new Set(pilgrims.map((p) => p.booking_id)));

    if (bookingIds.length === 0) {
      return { totalPilgrims, items: [] };
    }

    const placeholders = bookingIds.map(() => '?').join(', ');
    const [bookingsRes, docsRes] = await Promise.all([
      this.db
        .prepare(`SELECT * FROM bookings WHERE id IN (${placeholders})`)
        .bind(...bookingIds)
        .all<Record<string, unknown>>(),
      this.db
        .prepare(
          `SELECT * FROM pilgrim_documents WHERE booking_id IN (${placeholders}) ORDER BY uploaded_at DESC`
        )
        .bind(...bookingIds)
        .all<Record<string, unknown>>(),
    ]);

    const bookingMap = new Map<string, BookingEntity>();
    for (const row of bookingsRes.results) {
      const booking = mapBookingRow(row);
      bookingMap.set(booking.id, booking);
    }

    const docsByBooking = new Map<string, PilgrimDocumentEntity[]>();
    for (const row of docsRes.results) {
      const doc = mapDocumentRow(row);
      const list = docsByBooking.get(doc.booking_id) ?? [];
      list.push(doc);
      docsByBooking.set(doc.booking_id, list);
    }

    const items: VisaPackPilgrimRecord[] = [];
    for (const pilgrim of pilgrims) {
      const booking = bookingMap.get(pilgrim.booking_id);
      if (!booking) continue;
      items.push({
        booking,
        pilgrim,
        documents: docsByBooking.get(booking.id) ?? [],
      });
    }

    return { totalPilgrims, items };
  }
}

export class D1ContentRepository implements ContentRepository {
  constructor(private readonly db: D1Database) {}

  async listArticles(onlyPublished: boolean): Promise<ArticleEntity[]> {
    const sql = onlyPublished
      ? 'SELECT * FROM articles WHERE status = ? ORDER BY sort_order ASC, published_at DESC'
      : 'SELECT * FROM articles ORDER BY sort_order ASC, published_at DESC';
    const stmt = onlyPublished ? this.db.prepare(sql).bind('published') : this.db.prepare(sql);
    const { results } = await stmt.all<Record<string, unknown>>();
    return results.map(mapArticleRow);
  }

  async getArticleBySlug(slug: string, onlyPublished: boolean): Promise<ArticleEntity | null> {
    const sql = onlyPublished
      ? 'SELECT * FROM articles WHERE slug = ? AND status = ? LIMIT 1'
      : 'SELECT * FROM articles WHERE slug = ? LIMIT 1';
    const stmt = onlyPublished
      ? this.db.prepare(sql).bind(slug, 'published')
      : this.db.prepare(sql).bind(slug);
    const row = await stmt.first<Record<string, unknown>>();
    return row ? mapArticleRow(row) : null;
  }

  async createArticle(
    input: Omit<ArticleEntity, 'id' | 'published_at' | 'updated_at'>
  ): Promise<ArticleEntity> {
    const id = `art_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO articles (id, slug, title, excerpt, content_markdown, category, youtube_video_id, source_channel, source_url, thumbnail_url, linked_day_numbers_json, linked_holy_site_code, is_featured, status, sort_order, published_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        id,
        input.slug,
        input.title,
        input.excerpt,
        input.content_markdown,
        input.category,
        input.youtube_video_id,
        input.source_channel,
        input.source_url,
        input.thumbnail_url,
        JSON.stringify(input.linked_day_numbers),
        input.linked_holy_site_code,
        input.is_featured ? 1 : 0,
        input.status,
        input.sort_order,
        now,
        now
      )
      .run();

    return { ...input, id, published_at: now, updated_at: now };
  }

  async updateArticle(
    id: string,
    patch: Partial<Omit<ArticleEntity, 'id' | 'published_at' | 'updated_at'>>
  ): Promise<void> {
    const row = await this.db
      .prepare('SELECT * FROM articles WHERE id = ? LIMIT 1')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!row) return;
    const current = mapArticleRow(row);
    const now = new Date().toISOString();

    await this.db
      .prepare(
        'UPDATE articles SET slug = ?, title = ?, excerpt = ?, content_markdown = ?, category = ?, youtube_video_id = ?, source_channel = ?, source_url = ?, thumbnail_url = ?, linked_day_numbers_json = ?, linked_holy_site_code = ?, is_featured = ?, status = ?, sort_order = ?, updated_at = ? WHERE id = ?'
      )
      .bind(
        patch.slug ?? current.slug,
        patch.title ?? current.title,
        patch.excerpt ?? current.excerpt,
        patch.content_markdown ?? current.content_markdown,
        patch.category ?? current.category,
        patch.youtube_video_id !== undefined ? patch.youtube_video_id : current.youtube_video_id,
        patch.source_channel !== undefined ? patch.source_channel : current.source_channel,
        patch.source_url !== undefined ? patch.source_url : current.source_url,
        patch.thumbnail_url !== undefined ? patch.thumbnail_url : current.thumbnail_url,
        JSON.stringify(patch.linked_day_numbers ?? current.linked_day_numbers),
        patch.linked_holy_site_code !== undefined
          ? patch.linked_holy_site_code
          : current.linked_holy_site_code,
        (patch.is_featured ?? current.is_featured) ? 1 : 0,
        patch.status ?? current.status,
        patch.sort_order ?? current.sort_order,
        now,
        id
      )
      .run();
  }

  async deleteArticle(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM articles WHERE id = ?').bind(id).run();
  }

  async listFaqs(onlyPublished: boolean): Promise<FaqEntity[]> {
    const sql = onlyPublished
      ? 'SELECT * FROM faqs WHERE is_published = 1 ORDER BY sort_order ASC'
      : 'SELECT * FROM faqs ORDER BY sort_order ASC';
    const { results } = await this.db.prepare(sql).all<Record<string, unknown>>();
    return results.map(mapFaqRow);
  }

  async createFaq(input: Omit<FaqEntity, 'id' | 'updated_at'>): Promise<FaqEntity> {
    const id = `faq_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO faqs (id, question, answer, sort_order, is_published, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(id, input.question, input.answer, input.sort_order, input.is_published ? 1 : 0, now)
      .run();
    return { ...input, id, updated_at: now };
  }

  async updateFaq(
    id: string,
    patch: Partial<Omit<FaqEntity, 'id' | 'updated_at'>>
  ): Promise<void> {
    const row = await this.db
      .prepare('SELECT * FROM faqs WHERE id = ? LIMIT 1')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!row) return;
    const current = mapFaqRow(row);
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'UPDATE faqs SET question = ?, answer = ?, sort_order = ?, is_published = ?, updated_at = ? WHERE id = ?'
      )
      .bind(
        patch.question ?? current.question,
        patch.answer ?? current.answer,
        patch.sort_order ?? current.sort_order,
        (patch.is_published ?? current.is_published) ? 1 : 0,
        now,
        id
      )
      .run();
  }

  async deleteFaq(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM faqs WHERE id = ?').bind(id).run();
  }

  async listAnnouncements(onlyPublished: boolean): Promise<AnnouncementEntity[]> {
    const sql = onlyPublished
      ? 'SELECT * FROM announcements WHERE is_published = 1 ORDER BY is_pinned DESC, created_at DESC'
      : 'SELECT * FROM announcements ORDER BY is_pinned DESC, created_at DESC';
    const { results } = await this.db.prepare(sql).all<Record<string, unknown>>();
    return results.map(mapAnnouncementRow);
  }

  async createAnnouncement(
    input: Omit<AnnouncementEntity, 'id' | 'created_at' | 'updated_at'>
  ): Promise<AnnouncementEntity> {
    const id = `ann_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO announcements (id, title, body, severity, is_pinned, is_published, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        id,
        input.title,
        input.body,
        input.severity,
        input.is_pinned ? 1 : 0,
        input.is_published ? 1 : 0,
        now,
        now
      )
      .run();
    return { ...input, id, created_at: now, updated_at: now };
  }

  async updateAnnouncement(
    id: string,
    patch: Partial<Omit<AnnouncementEntity, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<void> {
    const row = await this.db
      .prepare('SELECT * FROM announcements WHERE id = ? LIMIT 1')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!row) return;
    const current = mapAnnouncementRow(row);
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'UPDATE announcements SET title = ?, body = ?, severity = ?, is_pinned = ?, is_published = ?, updated_at = ? WHERE id = ?'
      )
      .bind(
        patch.title ?? current.title,
        patch.body ?? current.body,
        patch.severity ?? current.severity,
        (patch.is_pinned ?? current.is_pinned) ? 1 : 0,
        (patch.is_published ?? current.is_published) ? 1 : 0,
        now,
        id
      )
      .run();
  }

  async deleteAnnouncement(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM announcements WHERE id = ?').bind(id).run();
  }
}

export class D1AdminRepository implements AdminRepository {
  private schemaReadyPromise: Promise<void> | null = null;

  constructor(private readonly db: D1Database) {}

  private ensureAdminSchema(): Promise<void> {
    if (!this.schemaReadyPromise) {
      this.schemaReadyPromise = (async () => {
        await this.db
          .prepare(
            `CREATE TABLE IF NOT EXISTS admin_users (
              id TEXT PRIMARY KEY,
              email TEXT UNIQUE NOT NULL,
              full_name TEXT NOT NULL,
              password_hash TEXT NOT NULL DEFAULT '',
              role TEXT NOT NULL DEFAULT 'admin',
              must_change_password INTEGER NOT NULL DEFAULT 0,
              email_verified INTEGER NOT NULL DEFAULT 1,
              is_active INTEGER NOT NULL DEFAULT 1,
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL
            )`
          )
          .run();

        await this.db
          .prepare(
            `CREATE TABLE IF NOT EXISTS admin_otp_codes (
              id TEXT PRIMARY KEY,
              admin_user_id TEXT NOT NULL,
              email TEXT NOT NULL,
              code_hash TEXT NOT NULL,
              purpose TEXT NOT NULL DEFAULT 'first_login',
              expires_at TEXT NOT NULL,
              attempts INTEGER NOT NULL DEFAULT 0,
              consumed_at TEXT,
              created_at TEXT NOT NULL,
              FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE
            )`
          )
          .run();

        await this.db
          .prepare(
            `CREATE TABLE IF NOT EXISTS audit_logs (
              id TEXT PRIMARY KEY,
              admin_user_id TEXT,
              action TEXT NOT NULL,
              target_type TEXT NOT NULL,
              target_id TEXT NOT NULL,
              metadata_json TEXT NOT NULL DEFAULT '{}',
              ip_address TEXT,
              created_at TEXT NOT NULL
            )`
          )
          .run();
      })().catch((err) => {
        this.schemaReadyPromise = null;
        throw err;
      });
    }
    return this.schemaReadyPromise;
  }

  async countAdminUsers(): Promise<number> {
    await this.ensureAdminSchema();
    const row = await this.db
      .prepare('SELECT COUNT(*) as total FROM admin_users')
      .first<{ total: number }>();
    return Number(row?.total ?? 0);
  }

  async listAdminUsers(): Promise<AdminUserEntity[]> {
    await this.ensureAdminSchema();
    const { results } = await this.db
      .prepare('SELECT * FROM admin_users ORDER BY role DESC, created_at ASC')
      .all<Record<string, unknown>>();
    return results.map(mapAdminRow);
  }

  async findAdminByEmail(email: string): Promise<AdminUserEntity | null> {
    await this.ensureAdminSchema();
    const row = await this.db
      .prepare('SELECT * FROM admin_users WHERE lower(email) = lower(?) LIMIT 1')
      .bind(email.trim())
      .first<Record<string, unknown>>();
    return row ? mapAdminRow(row) : null;
  }

  async findAdminById(id: string): Promise<AdminUserEntity | null> {
    await this.ensureAdminSchema();
    const row = await this.db
      .prepare('SELECT * FROM admin_users WHERE id = ? LIMIT 1')
      .bind(id)
      .first<Record<string, unknown>>();
    return row ? mapAdminRow(row) : null;
  }

  async createAdminUser(input: {
    email: string;
    full_name: string;
    password_hash: string;
    role: AdminRole;
    must_change_password?: boolean;
    email_verified?: boolean;
  }): Promise<AdminUserEntity> {
    await this.ensureAdminSchema();
    const id = `adm_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const cleanEmail = input.email.trim().toLowerCase();
    const mustChange = input.must_change_password === true;
    const emailVerified = input.email_verified !== false;

    await this.db
      .prepare(
        'INSERT INTO admin_users (id, email, full_name, password_hash, role, must_change_password, email_verified, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)'
      )
      .bind(
        id,
        cleanEmail,
        input.full_name.trim(),
        input.password_hash,
        input.role,
        mustChange ? 1 : 0,
        emailVerified ? 1 : 0,
        now,
        now
      )
      .run();

    return {
      id,
      email: cleanEmail,
      full_name: input.full_name.trim(),
      password_hash: input.password_hash,
      role: input.role,
      must_change_password: mustChange,
      email_verified: emailVerified,
      is_active: true,
      created_at: now,
      updated_at: now,
    };
  }

  async completeFirstLoginCredentials(input: {
    admin_user_id: string;
    password_hash: string;
  }): Promise<void> {
    await this.ensureAdminSchema();
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'UPDATE admin_users SET password_hash = ?, must_change_password = 0, email_verified = 1, updated_at = ? WHERE id = ?'
      )
      .bind(input.password_hash, now, input.admin_user_id)
      .run();
  }

  async markEmailVerified(adminUserId: string): Promise<void> {
    await this.ensureAdminSchema();
    const now = new Date().toISOString();
    await this.db
      .prepare('UPDATE admin_users SET email_verified = 1, updated_at = ? WHERE id = ?')
      .bind(now, adminUserId)
      .run();
  }

  async markMustChangePassword(adminUserId: string, mustChange: boolean): Promise<void> {
    await this.ensureAdminSchema();
    const now = new Date().toISOString();
    await this.db
      .prepare('UPDATE admin_users SET must_change_password = ?, updated_at = ? WHERE id = ?')
      .bind(mustChange ? 1 : 0, now, adminUserId)
      .run();
  }

  async createAdminOtp(input: {
    admin_user_id: string;
    email: string;
    code_hash: string;
    purpose: string;
    expires_at: string;
  }): Promise<AdminOtpEntity> {
    await this.ensureAdminSchema();
    const id = `otp_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO admin_otp_codes (id, admin_user_id, email, code_hash, purpose, expires_at, attempts, consumed_at, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, NULL, ?)'
      )
      .bind(id, input.admin_user_id, input.email, input.code_hash, input.purpose, input.expires_at, now)
      .run();

    return {
      id,
      admin_user_id: input.admin_user_id,
      email: input.email,
      code_hash: input.code_hash,
      purpose: input.purpose,
      expires_at: input.expires_at,
      attempts: 0,
      consumed_at: null,
      created_at: now,
    };
  }

  async findLatestActiveOtp(adminUserId: string, purpose: string): Promise<AdminOtpEntity | null> {
    await this.ensureAdminSchema();
    const row = await this.db
      .prepare(
        'SELECT * FROM admin_otp_codes WHERE admin_user_id = ? AND purpose = ? AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1'
      )
      .bind(adminUserId, purpose)
      .first<Record<string, unknown>>();
    return row ? mapAdminOtpRow(row) : null;
  }

  async incrementOtpAttempts(otpId: string): Promise<void> {
    await this.ensureAdminSchema();
    await this.db
      .prepare('UPDATE admin_otp_codes SET attempts = attempts + 1 WHERE id = ?')
      .bind(otpId)
      .run();
  }

  async consumeOtp(otpId: string): Promise<void> {
    await this.ensureAdminSchema();
    const now = new Date().toISOString();
    await this.db
      .prepare('UPDATE admin_otp_codes SET consumed_at = ? WHERE id = ?')
      .bind(now, otpId)
      .run();
  }

  async listRecentAuditLogs(limit: number): Promise<AuditLogEntity[]> {
    await this.ensureAdminSchema();
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    const { results } = await this.db
      .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?')
      .bind(safeLimit)
      .all<Record<string, unknown>>();
    return results.map(mapAuditLogRow);
  }

  async appendAuditLog(input: Omit<AuditLogEntity, 'id' | 'created_at'>): Promise<void> {
    await this.ensureAdminSchema();
    const id = `aud_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO audit_logs (id, admin_user_id, action, target_type, target_id, metadata_json, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        id,
        input.admin_user_id,
        input.action,
        input.target_type,
        input.target_id,
        input.metadata_json,
        input.ip_address,
        now
      )
      .run();
  }
}

function mapPaymentWebhookRow(row: Record<string, unknown>): PaymentWebhookEventEntity {
  return {
    id: String(row.id),
    provider: String(row.provider),
    external_tx_id: String(row.external_tx_id),
    booking_code: row.booking_code ? String(row.booking_code) : null,
    amount_vnd: Number(row.amount_vnd ?? 0),
    raw_payload_json: String(row.raw_payload_json ?? '{}'),
    process_status: String(row.process_status ?? 'received') as PaymentWebhookProcessStatus,
    received_at: String(row.received_at),
  };
}

export class D1PaymentWebhookRepository implements PaymentWebhookRepository {
  constructor(private readonly db: D1Database) {}

  async insertIdempotentEvent(input: {
    provider: string;
    external_tx_id: string;
    booking_code: string | null;
    amount_vnd: number;
    raw_payload_json: string;
    process_status: PaymentWebhookProcessStatus;
  }): Promise<{ inserted: boolean; event: PaymentWebhookEventEntity }> {
    const id = `whk_${crypto.randomUUID()}`;
    const now = new Date().toISOString();

    const result = await this.db
      .prepare(
        'INSERT OR IGNORE INTO payment_webhook_events (id, provider, external_tx_id, booking_code, amount_vnd, raw_payload_json, process_status, received_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        id,
        input.provider,
        input.external_tx_id,
        input.booking_code,
        input.amount_vnd,
        input.raw_payload_json,
        input.process_status,
        now
      )
      .run();

    const changes = Number(result.meta?.changes ?? 0);
    if (changes > 0) {
      return {
        inserted: true,
        event: {
          id,
          provider: input.provider,
          external_tx_id: input.external_tx_id,
          booking_code: input.booking_code,
          amount_vnd: input.amount_vnd,
          raw_payload_json: input.raw_payload_json,
          process_status: input.process_status,
          received_at: now,
        },
      };
    }

    const existing = await this.db
      .prepare('SELECT * FROM payment_webhook_events WHERE external_tx_id = ? LIMIT 1')
      .bind(input.external_tx_id)
      .first<Record<string, unknown>>();

    return {
      inserted: false,
      event: existing
        ? mapPaymentWebhookRow(existing)
        : {
            id,
            provider: input.provider,
            external_tx_id: input.external_tx_id,
            booking_code: input.booking_code,
            amount_vnd: input.amount_vnd,
            raw_payload_json: input.raw_payload_json,
            process_status: 'ignored_duplicate',
            received_at: now,
          },
    };
  }

  async updateEventProcessStatus(
    eventId: string,
    processStatus: PaymentWebhookProcessStatus,
    bookingCode?: string | null
  ): Promise<void> {
    if (bookingCode !== undefined) {
      await this.db
        .prepare('UPDATE payment_webhook_events SET process_status = ?, booking_code = ? WHERE id = ?')
        .bind(processStatus, bookingCode, eventId)
        .run();
      return;
    }

    await this.db
      .prepare('UPDATE payment_webhook_events SET process_status = ? WHERE id = ?')
      .bind(processStatus, eventId)
      .run();
  }

  async listRecentEvents(limit: number): Promise<PaymentWebhookEventEntity[]> {
    const safeLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    const { results } = await this.db
      .prepare('SELECT * FROM payment_webhook_events ORDER BY received_at DESC LIMIT ?')
      .bind(safeLimit)
      .all<Record<string, unknown>>();
    return results.map(mapPaymentWebhookRow);
  }
}

function mapTourTemplateRow(row: Record<string, unknown>): TourTemplateEntity {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    subtitle: String(row.subtitle),
    duration_days: Number(row.duration_days ?? 12),
    default_price_vnd: Number(row.default_price_vnd ?? 25_000_000),
    default_deposit_1_vnd: Number(row.default_deposit_1_vnd ?? 15_000_000),
    default_deposit_2_vnd: Number(row.default_deposit_2_vnd ?? 10_000_000),
    included: safeParseJsonArray<string>(row.included_json),
    excluded: safeParseJsonArray<string>(row.excluded_json),
    cancellation_policy_md: String(row.cancellation_policy_md ?? ''),
    requirements: safeParseJsonArray<string>(row.requirements_json),
    updated_at: String(row.updated_at ?? ''),
  };
}

function mapDepartureRow(row: Record<string, unknown>): DepartureEntity {
  const rawStatus = String(row.status ?? 'open');
  const status: DepartureStatus =
    rawStatus === 'waitlist' || rawStatus === 'closed' || rawStatus === 'completed'
      ? rawStatus
      : 'open';
  return {
    id: String(row.id),
    template_id: String(row.template_id),
    departure_code: String(row.departure_code).toUpperCase(),
    start_date_solar: String(row.start_date_solar),
    end_date_solar: String(row.end_date_solar),
    date_lunar_label: String(row.date_lunar_label ?? ''),
    price_vnd: Number(row.price_vnd ?? 25_000_000),
    deposit_1_vnd: Number(row.deposit_1_vnd ?? 15_000_000),
    deposit_2_vnd: Number(row.deposit_2_vnd ?? 10_000_000),
    max_seats: Number(row.max_seats ?? 30),
    status,
    contact_name: String(row.contact_name ?? 'Tịnh Thanh'),
    contact_phone: String(row.contact_phone ?? '0388 770 353'),
    is_featured: Number(row.is_featured ?? 0) === 1,
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

export class D1DepartureRepository implements DepartureRepository {
  constructor(private readonly db: D1Database) {}

  async listTemplates(): Promise<TourTemplateEntity[]> {
    try {
      const { results } = await this.db
        .prepare('SELECT * FROM tour_templates ORDER BY updated_at DESC')
        .all<Record<string, unknown>>();
      return results.map(mapTourTemplateRow);
    } catch {
      return [];
    }
  }

  async findTemplateById(id: string): Promise<TourTemplateEntity | null> {
    try {
      const row = await this.db
        .prepare('SELECT * FROM tour_templates WHERE id = ? LIMIT 1')
        .bind(id)
        .first<Record<string, unknown>>();
      return row ? mapTourTemplateRow(row) : null;
    } catch {
      return null;
    }
  }

  async listDepartures(statuses?: DepartureStatus[]): Promise<DepartureEntity[]> {
    try {
      if (statuses && statuses.length > 0) {
        const placeholders = statuses.map(() => '?').join(', ');
        const { results } = await this.db
          .prepare(
            `SELECT * FROM departures WHERE status IN (${placeholders}) ORDER BY is_featured DESC, start_date_solar ASC`
          )
          .bind(...statuses)
          .all<Record<string, unknown>>();
        return results.map(mapDepartureRow);
      }

      const { results } = await this.db
        .prepare('SELECT * FROM departures ORDER BY is_featured DESC, start_date_solar ASC')
        .all<Record<string, unknown>>();
      return results.map(mapDepartureRow);
    } catch {
      return [];
    }
  }

  async findDepartureById(id: string): Promise<DepartureEntity | null> {
    try {
      const row = await this.db
        .prepare('SELECT * FROM departures WHERE id = ? LIMIT 1')
        .bind(id)
        .first<Record<string, unknown>>();
      return row ? mapDepartureRow(row) : null;
    } catch {
      return null;
    }
  }

  async findDepartureByCode(departureCode: string): Promise<DepartureEntity | null> {
    try {
      const row = await this.db
        .prepare('SELECT * FROM departures WHERE upper(departure_code) = upper(?) LIMIT 1')
        .bind(departureCode.trim())
        .first<Record<string, unknown>>();
      return row ? mapDepartureRow(row) : null;
    } catch {
      return null;
    }
  }

  async createDeparture(input: {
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
  }): Promise<DepartureEntity> {
    const now = new Date().toISOString();
    await this.db
      .prepare(
        'INSERT INTO departures (id, template_id, departure_code, start_date_solar, end_date_solar, date_lunar_label, price_vnd, deposit_1_vnd, deposit_2_vnd, max_seats, status, contact_name, contact_phone, is_featured, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        input.id,
        input.template_id,
        input.departure_code,
        input.start_date_solar,
        input.end_date_solar,
        input.date_lunar_label,
        input.price_vnd,
        input.deposit_1_vnd,
        input.deposit_2_vnd,
        input.max_seats,
        input.status,
        input.contact_name,
        input.contact_phone,
        input.is_featured ? 1 : 0,
        now,
        now
      )
      .run();

    return {
      ...input,
      created_at: now,
      updated_at: now,
    };
  }

  async updateDeparture(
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
  ): Promise<void> {
    const existing = await this.findDepartureById(id);
    if (!existing) return;
    const now = new Date().toISOString();

    await this.db
      .prepare(
        'UPDATE departures SET start_date_solar = ?, end_date_solar = ?, date_lunar_label = ?, price_vnd = ?, deposit_1_vnd = ?, deposit_2_vnd = ?, max_seats = ?, status = ?, contact_name = ?, contact_phone = ?, is_featured = ?, updated_at = ? WHERE id = ?'
      )
      .bind(
        patch.start_date_solar ?? existing.start_date_solar,
        patch.end_date_solar ?? existing.end_date_solar,
        patch.date_lunar_label ?? existing.date_lunar_label,
        patch.price_vnd ?? existing.price_vnd,
        patch.deposit_1_vnd ?? existing.deposit_1_vnd,
        patch.deposit_2_vnd ?? existing.deposit_2_vnd,
        patch.max_seats ?? existing.max_seats,
        patch.status ?? existing.status,
        patch.contact_name ?? existing.contact_name,
        patch.contact_phone ?? existing.contact_phone,
        (patch.is_featured ?? existing.is_featured) ? 1 : 0,
        now,
        id
      )
      .run();
  }
}

function mapSubscriberRow(row: Record<string, unknown>): ScheduleSubscriberEntity {
  const rawStatus = String(row.status ?? 'active');
  const status: SubscriberStatus = rawStatus === 'unsubscribed' ? 'unsubscribed' : 'active';
  return {
    id: String(row.id),
    email: String(row.email),
    full_name: row.full_name ? String(row.full_name) : null,
    source: String(row.source ?? 'homepage'),
    status,
    unsubscribe_token: String(row.unsubscribe_token),
    subscribed_at: String(row.subscribed_at),
    unsubscribed_at: row.unsubscribed_at ? String(row.unsubscribed_at) : null,
    last_notified_at: row.last_notified_at ? String(row.last_notified_at) : null,
    updated_at: String(row.updated_at),
  };
}

let subscriberTableEnsured = false;

export class D1SubscriberRepository implements SubscriberRepository {
  constructor(private readonly db: D1Database) {}

  private async ensureTable(): Promise<void> {
    if (subscriberTableEnsured) return;
    await this.db
      .prepare(
        'CREATE TABLE IF NOT EXISTS schedule_subscribers (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, full_name TEXT, source TEXT NOT NULL DEFAULT \'homepage\', status TEXT NOT NULL DEFAULT \'active\', unsubscribe_token TEXT UNIQUE NOT NULL, subscribed_at TEXT NOT NULL, unsubscribed_at TEXT, last_notified_at TEXT, updated_at TEXT NOT NULL)'
      )
      .run();
    await this.db
      .prepare(
        'CREATE INDEX IF NOT EXISTS idx_subscribers_status ON schedule_subscribers(status, subscribed_at)'
      )
      .run();
    subscriberTableEnsured = true;
  }

  async findByEmail(email: string): Promise<ScheduleSubscriberEntity | null> {
    await this.ensureTable();
    const row = await this.db
      .prepare('SELECT * FROM schedule_subscribers WHERE lower(email) = lower(?) LIMIT 1')
      .bind(email.trim())
      .first<Record<string, unknown>>();
    return row ? mapSubscriberRow(row) : null;
  }

  async findById(id: string): Promise<ScheduleSubscriberEntity | null> {
    await this.ensureTable();
    const row = await this.db
      .prepare('SELECT * FROM schedule_subscribers WHERE id = ? LIMIT 1')
      .bind(id)
      .first<Record<string, unknown>>();
    return row ? mapSubscriberRow(row) : null;
  }

  async findByUnsubscribeToken(token: string): Promise<ScheduleSubscriberEntity | null> {
    await this.ensureTable();
    const row = await this.db
      .prepare('SELECT * FROM schedule_subscribers WHERE unsubscribe_token = ? LIMIT 1')
      .bind(token)
      .first<Record<string, unknown>>();
    return row ? mapSubscriberRow(row) : null;
  }

  async upsertActiveSubscriber(input: {
    email: string;
    full_name: string | null;
    source: string;
    unsubscribe_token: string;
  }): Promise<{ subscriber: ScheduleSubscriberEntity; isNew: boolean; reactivated: boolean }> {
    await this.ensureTable();
    const existing = await this.findByEmail(input.email);
    const now = new Date().toISOString();

    if (existing) {
      const nextName = input.full_name ?? existing.full_name;
      if (existing.status === 'active') {
        if (input.full_name && input.full_name !== existing.full_name) {
          await this.db
            .prepare('UPDATE schedule_subscribers SET full_name = ?, updated_at = ? WHERE id = ?')
            .bind(nextName, now, existing.id)
            .run();
          return {
            subscriber: { ...existing, full_name: nextName, updated_at: now },
            isNew: false,
            reactivated: false,
          };
        }
        return { subscriber: existing, isNew: false, reactivated: false };
      }

      await this.db
        .prepare(
          'UPDATE schedule_subscribers SET full_name = ?, source = ?, status = ?, unsubscribe_token = ?, subscribed_at = ?, unsubscribed_at = NULL, updated_at = ? WHERE id = ?'
        )
        .bind(nextName, input.source, 'active', input.unsubscribe_token, now, now, existing.id)
        .run();

      return {
        subscriber: {
          ...existing,
          full_name: nextName,
          source: input.source,
          status: 'active',
          unsubscribe_token: input.unsubscribe_token,
          subscribed_at: now,
          unsubscribed_at: null,
          updated_at: now,
        },
        isNew: false,
        reactivated: true,
      };
    }

    const id = `sub_${crypto.randomUUID()}`;
    await this.db
      .prepare(
        'INSERT INTO schedule_subscribers (id, email, full_name, source, status, unsubscribe_token, subscribed_at, unsubscribed_at, last_notified_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)'
      )
      .bind(
        id,
        input.email,
        input.full_name,
        input.source,
        'active',
        input.unsubscribe_token,
        now,
        now
      )
      .run();

    return {
      subscriber: {
        id,
        email: input.email,
        full_name: input.full_name,
        source: input.source,
        status: 'active',
        unsubscribe_token: input.unsubscribe_token,
        subscribed_at: now,
        unsubscribed_at: null,
        last_notified_at: null,
        updated_at: now,
      },
      isNew: true,
      reactivated: false,
    };
  }

  async updateStatus(id: string, status: SubscriberStatus): Promise<void> {
    await this.ensureTable();
    const now = new Date().toISOString();
    const unsubscribedAt = status === 'unsubscribed' ? now : null;
    await this.db
      .prepare(
        'UPDATE schedule_subscribers SET status = ?, unsubscribed_at = ?, updated_at = ? WHERE id = ?'
      )
      .bind(status, unsubscribedAt, now, id)
      .run();
  }

  async markNotified(ids: string[], notifiedAtIso: string): Promise<void> {
    await this.ensureTable();
    if (ids.length === 0) return;
    const chunkSize = 40;
    for (let i = 0; i < ids.length; i += chunkSize) {
      const chunk = ids.slice(i, i + chunkSize);
      const placeholders = chunk.map(() => '?').join(', ');
      await this.db
        .prepare(
          `UPDATE schedule_subscribers SET last_notified_at = ?, updated_at = ? WHERE id IN (${placeholders})`
        )
        .bind(notifiedAtIso, notifiedAtIso, ...chunk)
        .run();
    }
  }

  async listSubscribers(filters?: {
    status?: SubscriberStatus;
    query?: string;
  }): Promise<ScheduleSubscriberEntity[]> {
    await this.ensureTable();
    const clauses: string[] = [];
    const bindings: unknown[] = [];
    if (filters?.status) {
      clauses.push('status = ?');
      bindings.push(filters.status);
    }
    if (filters?.query?.trim()) {
      const pattern = `%${filters.query.trim().toLowerCase()}%`;
      clauses.push('(lower(email) LIKE ? OR lower(coalesce(full_name, \'\')) LIKE ?)');
      bindings.push(pattern, pattern);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const stmt = this.db.prepare(
      `SELECT * FROM schedule_subscribers ${whereSql} ORDER BY subscribed_at DESC`
    );
    const { results } =
      bindings.length > 0
        ? await stmt.bind(...bindings).all<Record<string, unknown>>()
        : await stmt.all<Record<string, unknown>>();
    return results.map(mapSubscriberRow);
  }

  async deleteSubscriber(id: string): Promise<void> {
    await this.ensureTable();
    await this.db.prepare('DELETE FROM schedule_subscribers WHERE id = ?').bind(id).run();
  }
}

