import {
  FALLBACK_ARTICLES,
  FALLBACK_FAQS,
  FALLBACK_PUBLIC_BUNDLE,
  FALLBACK_TOUR,
  getFallbackArticleBySlug,
} from '../data/publicContentFallback';
import type { CachePort, ContentRepository, TourRepository } from '../domain/repositories';
import {
  buildBreadcrumbJsonLd,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildOrganizationWebSiteJsonLd,
  buildVideoObjectJsonLd,
} from '../domain/geoLlms';
import {
  buildArticleJsonLd,
  buildFaqPageJsonLd,
  buildRobotsTxt,
  buildSacredSiteJsonLd,
  buildSitemapXml,
  buildTouristTripJsonLd,
  DEFAULT_OG_IMAGE_PATH,
  getSacredSiteCodeBySlug,
  getSacredSitePathByCode,
  normalizeBaseUrl,
  toAbsoluteSiteUrl,
  type SeoPageHeadMetadata,
} from '../domain/seo';
import { SEO_SITEMAP_CACHE_KEY } from './departureCrmUseCases';

export const SEO_LLMS_CACHE_KEY = 'cache:v1:seo:llms';
export const SEO_LLMS_FULL_CACHE_KEY = 'cache:v1:seo:llms-full';

export class SeoUseCases {
  private readonly siteUrl: string;

  constructor(
    private readonly tourRepo: TourRepository,
    private readonly contentRepo: ContentRepository,
    private readonly cache: CachePort,
    publicSiteUrl?: string
  ) {
    this.siteUrl = normalizeBaseUrl(publicSiteUrl);
  }

  async getSitemapXml(): Promise<string> {
    const cached = await this.cache.getJson<{ xml: string }>(SEO_SITEMAP_CACHE_KEY);
    if (cached?.xml) return cached.xml;

    const [tour, articles] = await Promise.all([
      this.tourRepo.getPrimaryTour().catch(() => null),
      this.contentRepo.listArticles(true).catch(() => []),
    ]);

    const effectiveArticles = articles.length > 0 ? articles : FALLBACK_ARTICLES;
    const xml = buildSitemapXml({
      siteUrl: this.siteUrl,
      articles: effectiveArticles,
      tourUpdatedAt: tour?.updated_at ?? FALLBACK_TOUR.updated_at,
    });

    await this.cache.putJson(SEO_SITEMAP_CACHE_KEY, { xml }, 3600);
    return xml;
  }

  getRobotsTxt(): string {
    return buildRobotsTxt(this.siteUrl);
  }

  async getLlmsTxt(): Promise<string> {
    const cached = await this.cache.getJson<{ text: string }>(SEO_LLMS_CACHE_KEY);
    if (cached?.text) return cached.text;

    const [tour, articles] = await Promise.all([
      this.tourRepo.getPrimaryTour().catch(() => null),
      this.contentRepo.listArticles(true).catch(() => []),
    ]);
    const effectiveTour = tour ?? FALLBACK_TOUR;
    const holySites = tour
      ? await this.tourRepo.getHolySites(tour.id).catch(() => [])
      : [];

    const text = buildLlmsTxt({
      tour: effectiveTour,
      holySites: holySites.length > 0 ? holySites : FALLBACK_PUBLIC_BUNDLE.holy_sites,
      articles: articles.length > 0 ? articles : FALLBACK_ARTICLES,
      siteUrl: this.siteUrl,
    });

    await this.cache.putJson(SEO_LLMS_CACHE_KEY, { text }, 3600);
    return text;
  }

  async getLlmsFullTxt(): Promise<string> {
    const cached = await this.cache.getJson<{ text: string }>(SEO_LLMS_FULL_CACHE_KEY);
    if (cached?.text) return cached.text;

    const [tour, articles, faqs] = await Promise.all([
      this.tourRepo.getPrimaryTour().catch(() => null),
      this.contentRepo.listArticles(true).catch(() => []),
      this.contentRepo.listFaqs(true).catch(() => []),
    ]);
    const effectiveTour = tour ?? FALLBACK_TOUR;
    const [holySites, itineraryDays] = tour
      ? await Promise.all([
          this.tourRepo.getHolySites(tour.id).catch(() => []),
          this.tourRepo.getItineraryDays(tour.id).catch(() => []),
        ])
      : [[], []];

    const text = buildLlmsFullTxt({
      tour: effectiveTour,
      holySites: holySites.length > 0 ? holySites : FALLBACK_PUBLIC_BUNDLE.holy_sites,
      itineraryDays:
        itineraryDays.length > 0 ? itineraryDays : FALLBACK_PUBLIC_BUNDLE.itinerary_days,
      faqs: faqs.length > 0 ? faqs : FALLBACK_FAQS,
      articles: articles.length > 0 ? articles : FALLBACK_ARTICLES,
      siteUrl: this.siteUrl,
    });

    await this.cache.putJson(SEO_LLMS_FULL_CACHE_KEY, { text }, 3600);
    return text;
  }

  async resolvePageHeadMetadata(pathname: string): Promise<SeoPageHeadMetadata> {
    const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
    const defaultOgImage = toAbsoluteSiteUrl(DEFAULT_OG_IMAGE_PATH, this.siteUrl);

    // 1. Dedicated Sacred Site pages: /thanh-tich/:slug
    const sacredMatch = cleanPath.match(/^\/thanh-tich\/([^/]+)$/);
    if (sacredMatch) {
      const slug = decodeURIComponent(sacredMatch[1]);
      const siteCode = getSacredSiteCodeBySlug(slug);
      if (siteCode) {
        const tour = await this.tourRepo.getPrimaryTour().catch(() => null);
        const sites = tour
          ? await this.tourRepo.getHolySites(tour.id).catch(() => [])
          : [];
        const resolvedSites = sites.length > 0 ? sites : FALLBACK_PUBLIC_BUNDLE.holy_sites;
        const site = resolvedSites.find((s) => s.code === siteCode);
        if (site) {
          const canonicalPath = getSacredSitePathByCode(site.code);
          const canonicalUrl = `${this.siteUrl}${canonicalPath}`;
          return {
            title: `${site.name} (${site.meaning}) — Hành Hương Tứ Động Tâm | Đường Về Đất Phật`,
            description: `${site.short_desc} Khám phá ý nghĩa tâm linh, lịch trình chiêm bái (${site.itinerary_days_label}) và tư liệu hướng dẫn về ${site.name}, ${site.location}.`,
            canonicalUrl,
            ogType: 'article',
            ogImage: toAbsoluteSiteUrl(site.image_url, this.siteUrl),
            ogImageAlt: site.image_alt || `${site.name} — ${site.meaning}`,
            jsonLdBlocks: [
              buildSacredSiteJsonLd({
                site,
                siteUrl: this.siteUrl,
              }),
              buildBreadcrumbJsonLd([
                { name: 'Trang chủ', url: `${this.siteUrl}/` },
                { name: 'Tứ Động Tâm', url: `${this.siteUrl}/#tu-dong-tam` },
                { name: site.name, url: canonicalUrl },
              ]),
            ],
          };
        }
      }
    }

    // 2. Dedicated Cẩm nang article pages: /cam-nang/:slug
    const articleMatch = cleanPath.match(/^\/cam-nang\/([^/]+)$/);
    if (articleMatch) {
      const slug = decodeURIComponent(articleMatch[1]);
      const dbArticle = await this.contentRepo.getArticleBySlug(slug, true).catch(() => null);
      const article = dbArticle ?? getFallbackArticleBySlug(slug);
      if (article) {
        const canonicalUrl = `${this.siteUrl}/cam-nang/${encodeURIComponent(article.slug)}`;
        const ogImage = article.thumbnail_url
          ? toAbsoluteSiteUrl(article.thumbnail_url, this.siteUrl)
          : article.youtube_video_id
            ? `https://i.ytimg.com/vi/${article.youtube_video_id}/hqdefault.jpg`
            : defaultOgImage;

        const videoJsonLd = buildVideoObjectJsonLd({
          article,
          siteUrl: this.siteUrl,
        });

        const jsonLdBlocks: Array<Record<string, unknown>> = [
          buildArticleJsonLd({
            article,
            siteUrl: this.siteUrl,
          }),
          buildBreadcrumbJsonLd([
            { name: 'Trang chủ', url: `${this.siteUrl}/` },
            { name: 'Cẩm nang hành hương', url: `${this.siteUrl}/#cam-nang` },
            { name: article.title, url: canonicalUrl },
          ]),
        ];
        if (videoJsonLd) {
          jsonLdBlocks.push(videoJsonLd);
        }

        return {
          title: `${article.title} — Cẩm Nang Hành Hương | Đường Về Đất Phật`,
          description: article.excerpt,
          canonicalUrl,
          ogType: 'article',
          ogImage,
          ogImageAlt: article.title,
          jsonLdBlocks,
        };
      }
    }

    // 3. Booking Lookup page: /tra-cuu
    if (cleanPath === '/tra-cuu') {
      return {
        title: 'Tra Cứu Phiếu Giữ Chỗ & Nộp Hồ Sơ Visa — Đường Về Đất Phật',
        description:
          'Tra cứu trạng thái giữ chỗ, tạo mã VietQR thanh toán đợt 1 & đợt 2, và nộp ảnh hộ chiếu/ảnh thẻ e-Visa an toàn cho đoàn hành hương Ấn Độ – Nepal.',
        canonicalUrl: `${this.siteUrl}/tra-cuu`,
        ogType: 'website',
        ogImage: defaultOgImage,
        jsonLdBlocks: [],
      };
    }

    // 3b. Live Printable Infographic PDF Itinerary: /lich-trinh-pdf
    if (cleanPath === '/lich-trinh-pdf') {
      const tour = (await this.tourRepo.getPrimaryTour().catch(() => null)) ?? FALLBACK_TOUR;
      return {
        title: `Tải Lịch Trình PDF — ${tour.title} (${tour.solar_dates_label})`,
        description:
          'Bản lịch trình hành hương Ấn Độ – Nepal chi tiết từng ngày dạng Infographic chuẩn in PDF, đồng bộ trực tiếp từ Ban Tổ Chức Đường Về Đất Phật.',
        canonicalUrl: `${this.siteUrl}/lich-trinh-pdf`,
        ogType: 'website',
        ogImage: defaultOgImage,
        jsonLdBlocks: [],
      };
    }

    // 4. Homepage / default: Organization+WebSite + TouristTrip + FAQPage JSON-LD
    const [tour, faqs] = await Promise.all([
      this.tourRepo.getPrimaryTour().catch(() => null),
      this.contentRepo.listFaqs(true).catch(() => []),
    ]);
    const effectiveTour = tour ?? FALLBACK_TOUR;
    const holySites = tour
      ? await this.tourRepo.getHolySites(tour.id).catch(() => [])
      : [];
    const effectiveHolySites =
      holySites.length > 0 ? holySites : FALLBACK_PUBLIC_BUNDLE.holy_sites;
    const effectiveFaqs = faqs.length > 0 ? faqs : FALLBACK_FAQS;

    return {
      title: `Đường Về Đất Phật — ${effectiveTour.title} (${effectiveTour.solar_dates_label})`,
      description:
        'Chương trình hành hương 12 ngày Đầu Xuân Đinh Mùi 2027 (02/03 – 14/03/2027) chiêm bái Tứ Động Tâm Ấn Độ – Nepal: Bồ Đề Đạo Tràng, Câu Thi Na, Lâm Tỳ Ni và Vườn Lộc Uyển. Trọn gói 28 triệu VNĐ, cơm chay Việt Nam thanh tịnh.',
      canonicalUrl: `${this.siteUrl}/`,
      ogType: 'website',
      ogImage: defaultOgImage,
      ogImageAlt: 'Đại tháp Mahabodhi tại Bồ Đề Đạo Tràng — Đường Về Đất Phật Đầu Xuân 2027',
      jsonLdBlocks: [
        buildOrganizationWebSiteJsonLd({
          tour: effectiveTour,
          siteUrl: this.siteUrl,
        }),
        buildTouristTripJsonLd({
          tour: effectiveTour,
          holySites: effectiveHolySites,
          siteUrl: this.siteUrl,
        }),
        buildFaqPageJsonLd(effectiveFaqs),
      ],
    };
  }
}
