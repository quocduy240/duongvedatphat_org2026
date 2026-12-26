import { describe, expect, it } from 'vitest';
import {
  DepartureCrmUseCases,
  PUBLIC_DEPARTURES_CACHE_KEY,
  SEO_SITEMAP_CACHE_KEY,
} from '../application/departureCrmUseCases';
import { SeoUseCases } from '../application/seoUseCases';
import {
  FALLBACK_ARTICLES,
  FALLBACK_FAQS,
  FALLBACK_PUBLIC_BUNDLE,
  FALLBACK_TOUR,
} from '../data/publicContentFallback';
import type {
  BookingEntity,
  DepartureEntity,
  TourTemplateEntity,
} from '../domain/entities';
import type {
  AdminRepository,
  BookingRepository,
  CachePort,
  ContentRepository,
  DepartureRepository,
  TourRepository,
} from '../domain/repositories';
import {
  aggregateCrmContactsByPhone,
  isValidBookingCode,
} from '../domain/rules';
import {
  buildArticleJsonLd,
  buildFaqPageJsonLd,
  buildRobotsTxt,
  buildSacredSiteJsonLd,
  buildSitemapXml,
  buildTouristTripJsonLd,
  injectSeoIntoHtml,
  SACRED_SITE_SLUGS,
  serializeSafeJsonLd,
} from '../domain/seo';
import type { AdminJwtPayload } from '../infrastructure/crypto/jwt';

function createMemoryCache(): CachePort & { store: Map<string, unknown> } {
  const store = new Map<string, unknown>();
  return {
    store,
    async getJson<T>(key: string): Promise<T | null> {
      return (store.get(key) as T | undefined) ?? null;
    },
    async putJson<T>(key: string, value: T): Promise<void> {
      store.set(key, value);
    },
    async delete(key: string): Promise<void> {
      store.delete(key);
    },
    async checkRateLimit() {
      return { allowed: true, remaining: 10 };
    },
  };
}

const ADMIN_SESSION: AdminJwtPayload = {
  sub: 'admin-1',
  email: 'admin@duongvedatphat.org',
  name: 'Ban Tổ Chức',
  role: 'super_admin',
  purpose: 'admin_session',
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 3600,
};

describe('Module C — Multi-Departure Engine & Phone-Merged CRM', () => {
  it('validates multi-departure booking codes (DP26-XXXX, DP27TET-XXXX, etc.)', () => {
    expect(isValidBookingCode('DP26-A9F2')).toBe(true);
    expect(isValidBookingCode('DP27TET-9K2M')).toBe(true);
    expect(isValidBookingCode('INVALID')).toBe(false);
    expect(isValidBookingCode('DP-12')).toBe(false);
  });

  it('merges bookings across departures by normalized Vietnamese phone (+84 / 84 / 0) and excludes cancelled from revenue', () => {
    const bookings: BookingEntity[] = [
      {
        id: 'bk-1',
        booking_code: 'DP26-1001',
        tour_id: 'tour-dp26',
        contact_name: 'Nguyễn Minh Tâm',
        contact_phone: '+84 912 345 678',
        normalized_phone: '0912345678',
        contact_email: 'tam@example.com',
        pilgrim_count: 2,
        room_preference: 'shared',
        passport_status_note: '',
        special_note: '',
        admin_note: '',
        booking_status: 'confirmed',
        payment_status: 'paid',
        total_amount_vnd: 50_000_000,
        paid_amount_vnd: 50_000_000,
        created_at: '2026-04-01T10:00:00Z',
        updated_at: '2026-04-02T10:00:00Z',
      },
      {
        id: 'bk-2',
        booking_code: 'DP27TET-2002',
        tour_id: 'dep-dp27tet',
        contact_name: 'Phật tử Minh Tâm',
        contact_phone: '0912-345-678',
        normalized_phone: '0912345678',
        contact_email: null,
        pilgrim_count: 1,
        room_preference: 'single',
        passport_status_note: '',
        special_note: '',
        admin_note: '',
        booking_status: 'confirmed',
        payment_status: 'partial',
        total_amount_vnd: 25_000_000,
        paid_amount_vnd: 15_000_000,
        created_at: '2026-11-15T10:00:00Z',
        updated_at: '2026-11-16T10:00:00Z',
      },
      {
        id: 'bk-3',
        booking_code: 'DP27VL-3003',
        tour_id: 'dep-dp27vl',
        contact_name: 'Nguyễn Minh Tâm',
        contact_phone: '84912345678',
        normalized_phone: '0912345678',
        contact_email: null,
        pilgrim_count: 1,
        room_preference: 'shared',
        passport_status_note: '',
        special_note: '',
        admin_note: '',
        booking_status: 'cancelled',
        payment_status: 'unpaid',
        total_amount_vnd: 25_000_000,
        paid_amount_vnd: 0,
        created_at: '2026-12-01T10:00:00Z',
        updated_at: '2026-12-01T10:00:00Z',
      },
      {
        id: 'bk-4',
        booking_code: 'DP26-1009',
        tour_id: 'tour-dp26',
        contact_name: 'Trần Thị An',
        contact_phone: '0988777666',
        normalized_phone: '0988777666',
        contact_email: null,
        pilgrim_count: 1,
        room_preference: 'shared',
        passport_status_note: '',
        special_note: '',
        admin_note: '',
        booking_status: 'pending',
        payment_status: 'unpaid',
        total_amount_vnd: 25_000_000,
        paid_amount_vnd: 0,
        created_at: '2026-04-05T10:00:00Z',
        updated_at: '2026-04-05T10:00:00Z',
      },
    ];

    const overview = aggregateCrmContactsByPhone(bookings);
    expect(overview.total_unique_contacts).toBe(2);
    expect(overview.returning_contacts).toBe(1);
    expect(overview.total_paid_vnd).toBe(65_000_000);

    const returning = overview.contacts.find((c) => c.normalized_phone === '0912345678');
    expect(returning).toBeDefined();
    expect(returning!.is_returning_pilgrim).toBe(true);
    expect(returning!.trip_count).toBe(2);
    expect(returning!.cancelled_count).toBe(1);
    expect(returning!.bookings).toHaveLength(3);
    expect(returning!.total_pilgrims).toBe(3);
    expect(returning!.total_committed_vnd).toBe(75_000_000);
    expect(returning!.total_paid_vnd).toBe(65_000_000);
    expect(returning!.email).toBe('tam@example.com');
  });

  it('clones a departure to a unique code without touching original bookings, invalidates caches, and logs audit', async () => {
    const template: TourTemplateEntity = {
      id: 'tpl-an-do-nepal-12n',
      slug: 'an-do-nepal-12-ngay',
      title: FALLBACK_TOUR.title,
      subtitle: FALLBACK_TOUR.subtitle,
      duration_days: 12,
      default_price_vnd: 25_000_000,
      default_deposit_1_vnd: 15_000_000,
      default_deposit_2_vnd: 10_000_000,
      included: FALLBACK_TOUR.inclusions,
      excluded: FALLBACK_TOUR.exclusions,
      cancellation_policy_md: FALLBACK_TOUR.deposit_policy_markdown,
      requirements: ['Hộ chiếu còn hạn ≥ 6 tháng'],
      updated_at: '2026-04-01T00:00:00Z',
    };
    const departures: DepartureEntity[] = [
      {
        id: 'dep-dp26',
        template_id: template.id,
        departure_code: 'DP26',
        start_date_solar: '2026-10-20',
        end_date_solar: '2026-10-31',
        date_lunar_label: '11/09 – 22/09 ÂL',
        price_vnd: 25_000_000,
        deposit_1_vnd: 15_000_000,
        deposit_2_vnd: 10_000_000,
        max_seats: 30,
        status: 'open',
        contact_name: 'Tịnh Thanh',
        contact_phone: '0388 770 353',
        is_featured: true,
        created_at: '2026-04-01T00:00:00Z',
        updated_at: '2026-04-01T00:00:00Z',
      },
    ];
    const clonedTours: string[] = [];
    const auditLogs: Array<{ action: string; target_id: string | null }> = [];
    const cache = createMemoryCache();
    await cache.putJson(PUBLIC_DEPARTURES_CACHE_KEY, [{ stale: true }], 60);

    const departureRepo: DepartureRepository = {
      listTemplates: async () => [template],
      findTemplateById: async (id) => (id === template.id ? template : null),
      listDepartures: async (statuses) =>
        statuses ? departures.filter((d) => statuses.includes(d.status)) : [...departures],
      findDepartureById: async (id) => departures.find((d) => d.id === id) ?? null,
      findDepartureByCode: async (code) =>
        departures.find((d) => d.departure_code === code.toUpperCase()) ?? null,
      createDeparture: async (input) => {
        const created: DepartureEntity = {
          ...input,
          created_at: '2026-04-10T00:00:00Z',
          updated_at: '2026-04-10T00:00:00Z',
        };
        departures.push(created);
        return created;
      },
      updateDeparture: async () => {},
    };

    const tourRepo = {
      getPrimaryTour: async () => FALLBACK_TOUR,
      cloneTourFromSource: async (input: { newTourId: string }) => {
        clonedTours.push(input.newTourId);
      },
    } as unknown as TourRepository;

    const existingBooking: BookingEntity = {
      id: 'bk-orig',
      booking_code: 'DP26-5555',
      tour_id: 'tour-dp26',
      contact_name: 'Nguyễn Văn A',
      contact_phone: '0909111222',
      normalized_phone: '0909111222',
      contact_email: null,
      pilgrim_count: 3,
      room_preference: 'shared',
      passport_status_note: '',
      special_note: '',
      admin_note: '',
      booking_status: 'confirmed',
      payment_status: 'partial',
      total_amount_vnd: 75_000_000,
      paid_amount_vnd: 45_000_000,
      created_at: '2026-04-02T00:00:00Z',
      updated_at: '2026-04-02T00:00:00Z',
    };

    const bookingRepo = {
      listAllBookingsAcrossTours: async () => [existingBooking],
    } as unknown as BookingRepository;

    const adminRepo = {
      appendAuditLog: async (entry: { action: string; target_id?: string | null }) => {
        auditLogs.push({ action: entry.action, target_id: entry.target_id ?? null });
      },
    } as unknown as AdminRepository;

    const uc = new DepartureCrmUseCases(departureRepo, tourRepo, bookingRepo, adminRepo, cache);

    const cloned = await uc.cloneDeparture(
      ADMIN_SESSION,
      'dep-dp26',
      {
        departure_code: 'dp27tet',
        start_date_solar: '2027-02-20',
        end_date_solar: '2027-03-03',
        date_lunar_label: '15/01 – 26/01 ÂL',
        max_seats: 28,
      },
      '127.0.0.1'
    );

    expect(cloned.departure_code).toBe('DP27TET');
    expect(cloned.id).toBe('dep-dp27tet');
    expect(cloned.booked_seats).toBe(0);
    expect(cloned.remaining_seats).toBe(28);
    expect(clonedTours).toEqual(['dep-dp27tet']);
    expect(cache.store.has(PUBLIC_DEPARTURES_CACHE_KEY)).toBe(false);
    expect(auditLogs).toContainEqual({ action: 'CLONE_DEPARTURE', target_id: 'dep-dp27tet' });

    // Reject duplicate departure_code
    await expect(
      uc.cloneDeparture(
        ADMIN_SESSION,
        'dep-dp26',
        {
          departure_code: 'DP27TET',
          start_date_solar: '2027-04-01',
          end_date_solar: '2027-04-12',
        },
        null
      )
    ).rejects.toThrow(/đã tồn tại/);

    // Public list includes both open departures and caches result in KV
    const publicList = await uc.listPublicDepartures();
    expect(publicList.map((d) => d.departure_code)).toEqual(['DP26', 'DP27TET']);
    expect(publicList[0].booked_seats).toBe(3);
    expect(publicList[1].booked_seats).toBe(0);
    expect(cache.store.has(PUBLIC_DEPARTURES_CACHE_KEY)).toBe(true);
  });
});

describe('Module D — SEO / GEO, Sitemap, Robots & XSS-Safe JSON-LD', () => {
  it('generates valid sitemap.xml with all 4 sacred site URLs and 6 cẩm nang articles', () => {
    const xml = buildSitemapXml({
      siteUrl: 'https://duongvedatphat.org',
      articles: FALLBACK_ARTICLES,
      tourUpdatedAt: FALLBACK_TOUR.updated_at,
    });

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    for (const site of SACRED_SITE_SLUGS) {
      expect(xml).toContain(`<loc>https://duongvedatphat.org${site.path}</loc>`);
    }
    for (const art of FALLBACK_ARTICLES) {
      expect(xml).toContain(`<loc>https://duongvedatphat.org/cam-nang/${art.slug}</loc>`);
    }
  });

  it('generates robots.txt disallowing /admin and linking sitemap.xml', () => {
    const robots = buildRobotsTxt('https://duongvedatphat.org');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Sitemap: https://duongvedatphat.org/sitemap.xml');
  });

  it('builds TouristTrip (28,000,000 VND), FAQPage, Article (Thầy Huyền Diệu Official), and TouristAttraction JSON-LD', () => {
    const trip = buildTouristTripJsonLd({
      tour: FALLBACK_TOUR,
      holySites: FALLBACK_PUBLIC_BUNDLE.holy_sites,
      siteUrl: 'https://duongvedatphat.org',
      remainingSeats: 20,
    });
    expect(trip['@type']).toBe('TouristTrip');
    expect((trip.offers as Record<string, unknown>).price).toBe('28000000');
    expect((trip.offers as Record<string, unknown>).priceCurrency).toBe('VND');
    expect((trip.itinerary as Record<string, unknown>).numberOfItems).toBe(4);

    const faqSchema = buildFaqPageJsonLd(FALLBACK_FAQS);
    expect(faqSchema['@type']).toBe('FAQPage');
    expect((faqSchema.mainEntity as unknown[]).length).toBe(FALLBACK_FAQS.length);

    const articleSchema = buildArticleJsonLd({
      article: FALLBACK_ARTICLES[0],
      siteUrl: 'https://duongvedatphat.org',
    });
    expect(articleSchema['@type']).toBe('Article');
    expect((articleSchema.author as Record<string, unknown>).name).toContain('Thầy Huyền Diệu');

    const siteSchema = buildSacredSiteJsonLd({
      site: FALLBACK_PUBLIC_BUNDLE.holy_sites[0],
      siteUrl: 'https://duongvedatphat.org',
    });
    expect(siteSchema['@type']).toBe('TouristAttraction');
    expect((siteSchema.geo as Record<string, unknown>).latitude).toBeCloseTo(24.6961, 3);
  });

  it('escapes </script> payloads in JSON-LD and injects route meta into HTML cleanly', () => {
    const safe = serializeSafeJsonLd({ headline: '</script><script>alert(1)</script>' });
    expect(safe).not.toContain('</script>');
    expect(safe).toContain('\\u003c/script\\u003e');

    const baseHtml = `<!doctype html><html><head><title>Old</title><meta name="description" content="Old" /></head><body></body></html>`;
    const injected = injectSeoIntoHtml(baseHtml, {
      title: 'Bồ Đề Đạo Tràng — Đường Về Đất Phật',
      description: 'Nơi Đức Phật Thành Đạo dưới cội Bồ Đề.',
      canonicalUrl: 'https://duongvedatphat.org/thanh-tich/bo-de-dao-trang',
      ogType: 'article',
      ogImage: 'https://duongvedatphat.org/api/v1/public/media/images/sacred_bodhgaya.jpg',
      jsonLdBlocks: [{ '@type': 'TouristAttraction', name: 'Bồ Đề Đạo Tràng' }],
    });

    expect(injected).toContain('<title>Bồ Đề Đạo Tràng — Đường Về Đất Phật</title>');
    expect(injected).toContain(
      '<link rel="canonical" href="https://duongvedatphat.org/thanh-tich/bo-de-dao-trang" />'
    );
    expect(injected).toContain('property="og:type" content="article"');
    expect(injected).toContain('<script id="dvdp-jsonld-0" type="application/ld+json">');
  });

  it('caches sitemap.xml in KV via SeoUseCases and resolves sacred-site & article metadata', async () => {
    const cache = createMemoryCache();
    const tourRepo = {
      getPrimaryTour: async () => FALLBACK_TOUR,
      getHolySites: async () => FALLBACK_PUBLIC_BUNDLE.holy_sites,
    } as unknown as TourRepository;
    const contentRepo = {
      listArticles: async () => FALLBACK_ARTICLES,
      getArticleBySlug: async (slug: string) =>
        FALLBACK_ARTICLES.find((a) => a.slug === slug) ?? null,
      listFaqs: async () => FALLBACK_FAQS,
    } as unknown as ContentRepository;

    const seoUc = new SeoUseCases(tourRepo, contentRepo, cache, 'https://duongvedatphat.org');
    const xml = await seoUc.getSitemapXml();
    expect(xml).toContain('/thanh-tich/bo-de-dao-trang');
    expect(cache.store.has(SEO_SITEMAP_CACHE_KEY)).toBe(true);

    const sacredMeta = await seoUc.resolvePageHeadMetadata('/thanh-tich/lam-ty-ni');
    expect(sacredMeta.canonicalUrl).toBe('https://duongvedatphat.org/thanh-tich/lam-ty-ni');
    expect(sacredMeta.title).toContain('Lâm Tỳ Ni');
    expect(sacredMeta.jsonLdBlocks).toHaveLength(1);

    const articleMeta = await seoUc.resolvePageHeadMetadata(
      '/cam-nang/ky-tich-lam-ty-ni-hong-hac'
    );
    expect(articleMeta.ogType).toBe('article');
    expect(articleMeta.title).toContain('Kỳ tích Lâm Tỳ Ni');
    expect(articleMeta.jsonLdBlocks).toHaveLength(1);

    const homeMeta = await seoUc.resolvePageHeadMetadata('/');
    expect(homeMeta.jsonLdBlocks).toHaveLength(2);
  });
});
