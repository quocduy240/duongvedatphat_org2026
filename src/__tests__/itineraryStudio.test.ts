import { describe, expect, it } from 'vitest';
import { AdminUseCases } from '../application/adminUseCases';
import { PUBLIC_TOUR_CACHE_KEY, PublicUseCases } from '../application/publicUseCases';
import { FALLBACK_PUBLIC_BUNDLE } from '../data/publicContentFallback';
import type {
  HolySiteEntity,
  ItineraryDayEntity,
  ItineraryMetaEntity,
  TourEntity,
} from '../domain/entities';
import { buildDefaultItineraryMeta } from '../domain/itineraryDefaults';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  ContentRepository,
  EmailPort,
  StoragePort,
  TourRepository,
  TurnstilePort,
} from '../domain/repositories';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';

function createInMemoryItineraryHarness() {
  let tour: TourEntity = { ...FALLBACK_PUBLIC_BUNDLE.tour };
  const holySites: HolySiteEntity[] = FALLBACK_PUBLIC_BUNDLE.holy_sites.map((s) => ({ ...s }));
  let days: ItineraryDayEntity[] = FALLBACK_PUBLIC_BUNDLE.itinerary_days.map((d) => ({
    ...d,
    events: d.events.map((e) => ({ ...e })),
  }));
  let meta: ItineraryMetaEntity | null = buildDefaultItineraryMeta(tour.id);

  const cacheStore = new Map<string, unknown>();
  const deletedKeys: string[] = [];
  const auditLogs: Array<{ action: string; target_id: string }> = [];

  const cache: CachePort = {
    async getJson<T>(key: string) {
      return (cacheStore.get(key) as T | undefined) ?? null;
    },
    async putJson(key: string, value: unknown) {
      cacheStore.set(key, value);
    },
    async delete(key: string) {
      deletedKeys.push(key);
      cacheStore.delete(key);
    },
    async checkRateLimit() {
      return { allowed: true, remaining: 100 };
    },
  };

  const tourRepo: TourRepository = {
    async getPrimaryTour() {
      return { ...tour };
    },
    async getHolySites() {
      return holySites.map((s) => ({ ...s }));
    },
    async getItineraryDays() {
      return [...days].sort((a, b) => a.day_number - b.day_number);
    },
    async updateTourPolicyAndConfig(_tourId, patch) {
      tour = { ...tour, ...patch, updated_at: new Date().toISOString() };
    },
    async updateTourItineraryDetails(_tourId, patch) {
      tour = {
        ...tour,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.subtitle !== undefined ? { subtitle: patch.subtitle } : {}),
        ...(patch.solar_dates_label !== undefined
          ? { solar_dates_label: patch.solar_dates_label }
          : {}),
        ...(patch.lunar_dates_label !== undefined
          ? { lunar_dates_label: patch.lunar_dates_label }
          : {}),
        ...(patch.gathering_note !== undefined ? { gathering_note: patch.gathering_note } : {}),
        ...(patch.price_vnd !== undefined ? { price_vnd: patch.price_vnd } : {}),
        ...(patch.deposit_phase1_vnd !== undefined
          ? { deposit_phase1_vnd: patch.deposit_phase1_vnd }
          : {}),
        ...(patch.deposit_phase2_vnd !== undefined
          ? { deposit_phase2_vnd: patch.deposit_phase2_vnd }
          : {}),
        ...(patch.phase2_deadline_days_before !== undefined
          ? { phase2_deadline_days_before: patch.phase2_deadline_days_before }
          : {}),
        ...(patch.coordinator_name !== undefined
          ? { coordinator_name: patch.coordinator_name }
          : {}),
        ...(patch.coordinator_phone !== undefined
          ? { coordinator_phone: patch.coordinator_phone }
          : {}),
        ...(patch.inclusions !== undefined ? { inclusions: patch.inclusions } : {}),
        ...(patch.exclusions !== undefined ? { exclusions: patch.exclusions } : {}),
        updated_at: new Date().toISOString(),
      };
    },
    async getItineraryMeta() {
      return meta ? { ...meta, day_photos: { ...meta.day_photos } } : null;
    },
    async upsertItineraryMeta(tourId, input) {
      meta = {
        tour_id: tourId,
        program_badge: input.program_badge,
        route_summary: input.route_summary,
        opening_vow: input.opening_vow,
        closing_vow: input.closing_vow,
        pillars: input.pillars,
        prep_notes: input.prep_notes,
        day_photos: input.day_photos,
        updated_at: new Date().toISOString(),
      };
      return meta;
    },
    async createItineraryDay(tourId, input) {
      const created: ItineraryDayEntity = {
        id: `day-custom-${days.length + 1}`,
        tour_id: tourId,
        day_number: input.day_number,
        day_label: input.day_label,
        date_label: input.date_label,
        weekday: input.weekday,
        title: input.title,
        summary: input.summary,
        location_tag: input.location_tag,
        distance_or_route: input.distance_or_route ?? null,
        region: input.region,
        accommodation: input.accommodation ?? null,
        meal_note: input.meal_note ?? null,
        footnote: input.footnote ?? null,
        highlight_site_code: input.highlight_site_code ?? null,
        events: input.events,
      };
      days.push(created);
      return created;
    },
    async updateItineraryDay(dayId, patch) {
      days = days.map((d) =>
        d.id === dayId
          ? {
              ...d,
              ...(patch.day_number !== undefined ? { day_number: patch.day_number } : {}),
              ...(patch.day_label !== undefined ? { day_label: patch.day_label } : {}),
              ...(patch.date_label !== undefined ? { date_label: patch.date_label } : {}),
              ...(patch.weekday !== undefined ? { weekday: patch.weekday } : {}),
              ...(patch.region !== undefined ? { region: patch.region } : {}),
              ...(patch.highlight_site_code !== undefined
                ? { highlight_site_code: patch.highlight_site_code ?? null }
                : {}),
              title: patch.title,
              summary: patch.summary,
              location_tag: patch.location_tag,
              distance_or_route: patch.distance_or_route ?? null,
              accommodation: patch.accommodation ?? null,
              meal_note: patch.meal_note ?? null,
              footnote: patch.footnote ?? null,
              events: patch.events,
            }
          : d
      );
    },
    async deleteItineraryDay(dayId) {
      days = days.filter((d) => d.id !== dayId);
    },
    async reorderItineraryDays(_tourId, orderedDayIds) {
      const orderMap = new Map(orderedDayIds.map((id, idx) => [id, idx]));
      days = days.map((d) =>
        orderMap.has(d.id) ? { ...d, day_number: orderMap.get(d.id)! } : d
      );
    },
  };

  const bookingRepo = {
    async getSeatUsageByTour() {
      return [];
    },
  } as unknown as BookingRepository;

  const contentRepo = {
    async listArticles() {
      return [];
    },
    async listFaqs() {
      return [];
    },
    async listAnnouncements() {
      return [];
    },
  } as unknown as ContentRepository;

  const adminRepo = {
    async appendAuditLog(entry: { action: string; target_id: string }) {
      auditLogs.push({ action: entry.action, target_id: entry.target_id });
    },
  } as unknown as AdminRepository;

  const storage = {} as unknown as StoragePort;
  const turnstile = {} as unknown as TurnstilePort;
  const emailService = {} as unknown as EmailPort;

  const adminUseCases = new AdminUseCases(
    adminRepo,
    tourRepo,
    bookingRepo,
    contentRepo,
    cache,
    storage,
    'test-jwt-secret-key-at-least-32-chars!!',
    emailService
  );

  const publicUseCases = new PublicUseCases(
    tourRepo,
    bookingRepo,
    contentRepo,
    cache,
    storage,
    turnstile,
    '',
    emailService,
    'notify@duongvedatphat.org'
  );

  const adminActor: AdminJwtPayload = {
    sub: 'admin-1',
    email: 'admin@duongvedatphat.org',
    name: 'Ban Tổ Chức',
    role: 'super_admin',
    purpose: 'admin_session',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  return {
    adminUseCases,
    publicUseCases,
    adminActor,
    deletedKeys,
    auditLogs,
  };
}

describe('Admin Itinerary & Live PDF Studio synchronization', () => {
  it('creates a new itinerary day block with sanitized photos and immediately syncs to public bundle + PDF', async () => {
    const { adminUseCases, publicUseCases, adminActor, deletedKeys } =
      createInMemoryItineraryHarness();

    // Prime public cache first to verify invalidation
    const initialBundle = await publicUseCases.getPublicTourBundle();
    const initialCount = initialBundle.itinerary_days.length;

    const created = await adminUseCases.createItineraryDay(
      adminActor,
      {
        day_label: 'Ngày 13',
        date_label: '01/11',
        weekday: 'CN',
        region: 'an-do',
        location_tag: 'TP.HCM',
        distance_or_route: 'HOÀN MÃN',
        title: 'Hồi Hướng Công Đức & Chia Tay Đoàn Tại TP.HCM',
        summary: 'Đoàn đáp sân bay Tân Sơn Nhất, hồi hướng công đức viên mãn.',
        events: [
          { time: '03h00', activity: 'Đáp chuyến bay về đến sân bay Tân Sơn Nhất.' },
          { time: '04h00', activity: 'Chụp ảnh lưu niệm, chia tay quý đồng đạo.' },
        ],
        photos: [
          {
            image_url: '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
            caption: 'Bồ Đề Đạo Tràng',
          },
          {
            image_url: 'javascript:alert(1)',
            caption: 'Unsafe XSS attempt must be stripped',
          },
        ],
      },
      '127.0.0.1'
    );

    expect(deletedKeys).toContain(PUBLIC_TOUR_CACHE_KEY);

    const updatedBundle = await publicUseCases.getPublicTourBundle();
    expect(updatedBundle.itinerary_days.length).toBe(initialCount + 1);
    const added = updatedBundle.itinerary_days.find((d) => d.id === created.id);
    expect(added?.title).toBe('Hồi Hướng Công Đức & Chia Tay Đoàn Tại TP.HCM');
    expect(added?.events).toHaveLength(2);

    // Unsafe javascript: photo URL must have been stripped while safe photo remained
    const savedPhotos = updatedBundle.itinerary_meta.day_photos[created.id] ?? [];
    expect(savedPhotos).toHaveLength(1);
    expect(savedPhotos[0].image_url).toBe(
      '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg'
    );
  });

  it('updates, reorders, and deletes itinerary blocks while keeping day_photos clean', async () => {
    const { adminUseCases, publicUseCases, adminActor } = createInMemoryItineraryHarness();

    const ws = await adminUseCases.getAdminItineraryWorkspace();
    expect(ws.itinerary_days.length).toBeGreaterThan(2);

    const firstDay = ws.itinerary_days[0];
    const secondDay = ws.itinerary_days[1];

    // Edit first day block
    await adminUseCases.updateItineraryDay(
      adminActor,
      firstDay.id,
      {
        day_label: 'Đêm Tập Trung 19/10',
        date_label: '19/10',
        weekday: 'Thứ 2',
        region: 'chuyen-bay',
        location_tag: 'KHỞI HÀNH',
        title: 'Họp Đoàn & Làm Thủ Tục Xuất Cảnh Tân Sơn Nhất',
        summary: 'Phổ biến nội quy đoàn và phát thẻ hành lý.',
        events: [{ time: '20h00', activity: 'Tập trung tại ga đi quốc tế Tân Sơn Nhất.' }],
        photos: [
          {
            image_url: 'https://duongvedatphat.org/assets/demo.jpg',
            caption: 'Đoàn khởi hành',
          },
        ],
      },
      '127.0.0.1'
    );

    // Swap first two days
    const reorderedIds = [
      secondDay.id,
      firstDay.id,
      ...ws.itinerary_days.slice(2).map((d) => d.id),
    ];
    await adminUseCases.reorderItineraryDays(adminActor, reorderedIds, '127.0.0.1');

    const afterReorder = await publicUseCases.getPublicTourBundle();
    expect(afterReorder.itinerary_days[0].id).toBe(secondDay.id);
    expect(afterReorder.itinerary_days[1].id).toBe(firstDay.id);
    expect(afterReorder.itinerary_days[1].day_label).toBe('Đêm Tập Trung 19/10');
    expect(afterReorder.itinerary_meta.day_photos[firstDay.id]).toHaveLength(1);

    // Delete edited day and ensure its day_photos entry is also removed
    await adminUseCases.deleteItineraryDay(adminActor, firstDay.id, '127.0.0.1');
    const afterDelete = await publicUseCases.getPublicTourBundle();
    expect(afterDelete.itinerary_days.some((d) => d.id === firstDay.id)).toBe(false);
    expect(afterDelete.itinerary_meta.day_photos[firstDay.id]).toBeUndefined();
  });

  it('saves header, route summary, pillars, cost, and prep notes synchronized with both Web and PDF', async () => {
    const { adminUseCases, publicUseCases, adminActor } = createInMemoryItineraryHarness();

    await adminUseCases.saveItineraryOverviewAndMeta(
      adminActor,
      {
        program_badge: 'CHƯƠNG TRÌNH HÀNH HƯƠNG MÙA THU 2026',
        title: 'Hành Trình 12 Ngày Về Nguồn Đất Phật',
        solar_dates_label: '20/10 – 31/10/2026 (DL)',
        route_summary: 'TP.HCM → Bodh Gaya → Lumbini → Sarnath → TP.HCM',
        price_vnd: 26_000_000,
        deposit_phase1_vnd: 16_000_000,
        deposit_phase2_vnd: 10_000_000,
        coordinator_name: 'TỊNH THANH',
        coordinator_phone: '0388 770 353',
        pillars: [
          { value: '12 Ngày', title: 'Trọn vẹn', detail: 'Khởi hành 20/10 từ Tân Sơn Nhất' },
        ],
        prep_notes: [
          { title: 'Hộ chiếu gốc', detail: 'Còn hạn tối thiểu 6 tháng tính từ ngày về.' },
        ],
        inclusions: ['Vé máy bay khứ hồi', 'Visa Ấn Độ & Nepal'],
      },
      '127.0.0.1'
    );

    const bundle = await publicUseCases.getPublicTourBundle();
    expect(bundle.tour.title).toBe('Hành Trình 12 Ngày Về Nguồn Đất Phật');
    expect(bundle.tour.price_vnd).toBe(26_000_000);
    expect(bundle.tour.inclusions).toEqual(['Vé máy bay khứ hồi', 'Visa Ấn Độ & Nepal']);
    expect(bundle.itinerary_meta.program_badge).toBe('CHƯƠNG TRÌNH HÀNH HƯƠNG MÙA THU 2026');
    expect(bundle.itinerary_meta.route_summary).toBe(
      'TP.HCM → Bodh Gaya → Lumbini → Sarnath → TP.HCM'
    );
    expect(bundle.itinerary_meta.pillars).toHaveLength(1);
    expect(bundle.itinerary_meta.prep_notes).toHaveLength(1);
  });
});
