import type { ArticleEntity, FaqEntity, HolySiteEntity, TourEntity } from './entities';
import { stripVideoTimelineBlock } from './videoChapters';

export const DEFAULT_PUBLIC_SITE_URL = 'https://duongvedatphat.org';
export const DEFAULT_OG_IMAGE_PATH = '/assets/editorial/bodh_gaya_mahabodhi.jpg';

export interface SacredSiteSlugEntry {
  code: string;
  slug: string;
  path: string;
  geoRegion: string;
  latitude: number;
  longitude: number;
  sameAs: string[];
}

export const SACRED_SITE_SLUGS: ReadonlyArray<SacredSiteSlugEntry> = [
  {
    code: 'bodh-gaya',
    slug: 'bo-de-dao-trang',
    path: '/thanh-tich/bo-de-dao-trang',
    geoRegion: 'Bihar, Ấn Độ',
    latitude: 24.6961,
    longitude: 84.9914,
    sameAs: [
      'https://en.wikipedia.org/wiki/Bodh_Gaya',
      'https://vi.wikipedia.org/wiki/B%E1%BB%93_%C4%90%E1%BB%81_%C4%90%E1%BA%A1o_Tr%C3%A0ng',
    ],
  },
  {
    code: 'sarnath',
    slug: 'vuon-loc-uyen',
    path: '/thanh-tich/vuon-loc-uyen',
    geoRegion: 'Varanasi, Uttar Pradesh, Ấn Độ',
    latitude: 25.3811,
    longitude: 83.0214,
    sameAs: [
      'https://en.wikipedia.org/wiki/Sarnath',
      'https://vi.wikipedia.org/wiki/Sarnath',
    ],
  },
  {
    code: 'kushinagar',
    slug: 'cau-thi-na',
    path: '/thanh-tich/cau-thi-na',
    geoRegion: 'Uttar Pradesh, Ấn Độ',
    latitude: 26.7399,
    longitude: 83.8886,
    sameAs: [
      'https://en.wikipedia.org/wiki/Kushinagar',
      'https://vi.wikipedia.org/wiki/Kushinagar',
    ],
  },
  {
    code: 'lumbini',
    slug: 'lam-ty-ni',
    path: '/thanh-tich/lam-ty-ni',
    geoRegion: 'Rupandehi, Nepal',
    latitude: 27.4698,
    longitude: 83.2757,
    sameAs: [
      'https://en.wikipedia.org/wiki/Lumbini',
      'https://vi.wikipedia.org/wiki/L%C3%A2m-t%E1%BB%B3-ni',
    ],
  },
];

export function getSacredSiteSlugByCode(code: string): string {
  const found = SACRED_SITE_SLUGS.find((item) => item.code === code);
  return found ? found.slug : code;
}

export function getSacredSitePathByCode(code: string): string {
  return `/thanh-tich/${getSacredSiteSlugByCode(code)}`;
}

export function getSacredSiteCodeBySlug(slug: string): string | null {
  const clean = slug.trim().toLowerCase();
  const found = SACRED_SITE_SLUGS.find((item) => item.slug === clean || item.code === clean);
  return found ? found.code : null;
}

export function getSacredSiteGeoByCode(code: string): SacredSiteSlugEntry | null {
  return SACRED_SITE_SLUGS.find((item) => item.code === code) ?? null;
}

export function normalizeBaseUrl(siteUrl?: string): string {
  const raw = (siteUrl ?? DEFAULT_PUBLIC_SITE_URL).trim();
  return (raw || DEFAULT_PUBLIC_SITE_URL).replace(/\/+$/, '');
}

export function toAbsoluteSiteUrl(pathOrUrl: string, siteUrl?: string): string {
  const base = normalizeBaseUrl(siteUrl);
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${normalizedPath}`;
}

export function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeHtmlAttr(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Safely serializes JSON-LD so untrusted strings (e.g. `</script>`) can never break out
 * of a `<script type="application/ld+json">` tag.
 */
export function serializeSafeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildTouristTripJsonLd(params: {
  tour: TourEntity;
  holySites: ReadonlyArray<HolySiteEntity>;
  siteUrl?: string;
  remainingSeats?: number;
}): Record<string, unknown> {
  const base = normalizeBaseUrl(params.siteUrl);
  const availability =
    params.tour.status === 'open' && (params.remainingSeats ?? 1) > 0
      ? 'https://schema.org/InStock'
      : 'https://schema.org/SoldOut';

  return {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: `${params.tour.title} (${params.tour.solar_dates_label})`,
    description:
      'Chương trình hành hương tâm linh 12 ngày Đầu Xuân Đinh Mùi 2027 Ấn Độ – Nepal, chiêm bái Tứ Động Tâm: Bồ Đề Đạo Tràng, Câu Thi Na, Lâm Tỳ Ni và Vườn Lộc Uyển. Cơm chay Việt Nam thanh tịnh do đoàn tự nấu suốt hành trình.',
    url: `${base}/`,
    image: toAbsoluteSiteUrl(DEFAULT_OG_IMAGE_PATH, base),
    departureTime: params.tour.departure_date,
    arrivalTime: params.tour.return_date,
    touristType: ['Phật tử', 'Hành hương tâm linh', 'Chiêm bái Tứ Động Tâm'],
    inLanguage: 'vi',
    provider: {
      '@type': 'Organization',
      '@id': `${base}/#organization`,
      name: 'Đường Về Đất Phật',
      url: base,
      telephone: params.tour.coordinator_phone,
    },
    offers: {
      '@type': 'Offer',
      price: String(params.tour.price_vnd),
      priceCurrency: 'VND',
      availability,
      url: `${base}/#dang-ky`,
      validFrom: params.tour.updated_at || '2026-12-25T00:00:00Z',
    },
    itinerary: {
      '@type': 'ItemList',
      name: 'Tứ Động Tâm Ấn Độ – Nepal',
      numberOfItems: params.holySites.length,
      itemListElement: params.holySites.map((site, idx) => {
        const geo = getSacredSiteGeoByCode(site.code);
        return {
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'TouristAttraction',
            name: site.name,
            description: site.short_desc,
            url: `${base}${getSacredSitePathByCode(site.code)}`,
            address: {
              '@type': 'PostalAddress',
              addressLocality: site.location,
              addressCountry: site.country,
            },
            ...(geo
              ? {
                  sameAs: geo.sameAs,
                  geo: {
                    '@type': 'GeoCoordinates',
                    latitude: geo.latitude,
                    longitude: geo.longitude,
                  },
                }
              : {}),
          },
        };
      }),
    },
  };
}

export function buildFaqPageJsonLd(faqs: ReadonlyArray<FaqEntity>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'vi',
    mainEntity: faqs
      .filter((f) => f.is_published)
      .map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
  };
}

export function buildArticleJsonLd(params: {
  article: ArticleEntity;
  siteUrl?: string;
}): Record<string, unknown> {
  const base = normalizeBaseUrl(params.siteUrl);
  const articleUrl = `${base}/cam-nang/${encodeURIComponent(params.article.slug)}`;
  const sourceChannel =
    params.article.source_channel?.trim() || 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official';
  const image = params.article.thumbnail_url
    ? toAbsoluteSiteUrl(params.article.thumbnail_url, base)
    : params.article.youtube_video_id
      ? `https://i.ytimg.com/vi/${params.article.youtube_video_id}/hqdefault.jpg`
      : toAbsoluteSiteUrl(DEFAULT_OG_IMAGE_PATH, base);

  const plainWords = stripVideoTimelineBlock(params.article.content_markdown || '')
    .replace(/[#>*_`[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const sectionName =
    params.article.category === 'tu_tap'
      ? 'Mật pháp & Tu tập'
      : params.article.category === 'lich_su'
        ? 'Lịch sử Thánh tích'
        : 'Cẩm nang hành hương';

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: params.article.title,
    description: params.article.excerpt,
    articleSection: sectionName,
    wordCount: plainWords > 0 ? plainWords : undefined,
    inLanguage: 'vi',
    image: [image],
    datePublished: params.article.published_at,
    dateModified: params.article.updated_at || params.article.published_at,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': articleUrl,
    },
    author: {
      '@type': 'Person',
      name: sourceChannel,
      ...(params.article.source_url ? { url: params.article.source_url } : {}),
    },
    publisher: {
      '@type': 'Organization',
      '@id': `${base}/#organization`,
      name: 'Đường Về Đất Phật',
      url: base,
      logo: {
        '@type': 'ImageObject',
        url: toAbsoluteSiteUrl(DEFAULT_OG_IMAGE_PATH, base),
      },
    },
    about: [
      {
        '@type': 'Thing',
        name: 'Hành hương Ấn Độ – Nepal Tứ Động Tâm',
      },
      {
        '@type': 'Person',
        name: 'Hòa thượng Thích Huyền Diệu',
      },
    ],
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['article h1', 'article header p', 'article aside'],
    },
    isBasedOn: params.article.source_url || undefined,
  };
}

export function buildSacredSiteJsonLd(params: {
  site: HolySiteEntity;
  siteUrl?: string;
}): Record<string, unknown> {
  const base = normalizeBaseUrl(params.siteUrl);
  const pageUrl = `${base}${getSacredSitePathByCode(params.site.code)}`;
  const geo = getSacredSiteGeoByCode(params.site.code);

  return {
    '@context': 'https://schema.org',
    '@type': 'TouristAttraction',
    name: `${params.site.name} — Thánh tích ${params.site.meaning}`,
    description: `${params.site.short_desc} ${params.site.spiritual_note}`,
    url: pageUrl,
    image: toAbsoluteSiteUrl(params.site.image_url, base),
    isAccessibleForFree: true,
    inLanguage: 'vi',
    touristType: ['Phật tử', 'Hành hương tâm linh'],
    address: {
      '@type': 'PostalAddress',
      addressLocality: params.site.location,
      addressCountry: params.site.country,
    },
    ...(geo
      ? {
          sameAs: geo.sameAs,
          geo: {
            '@type': 'GeoCoordinates',
            latitude: geo.latitude,
            longitude: geo.longitude,
          },
        }
      : {}),
  };
}

export interface SeoPageHeadMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'website' | 'article';
  ogImage: string;
  ogImageAlt?: string;
  robots?: string;
  jsonLdBlocks: Array<Record<string, unknown>>;
}

export function injectSeoIntoHtml(html: string, meta: SeoPageHeadMetadata): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeCanonical = escapeHtmlAttr(meta.canonicalUrl);
  const safeOgType = escapeHtmlAttr(meta.ogType);
  const safeOgImage = escapeHtmlAttr(meta.ogImage);
  const safeOgImageAlt = escapeHtmlAttr(meta.ogImageAlt || meta.title);
  const safeRobots = escapeHtmlAttr(
    meta.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );

  let out = html;

  if (/<title>[\s\S]*?<\/title>/i.test(out)) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  }

  const upsertMeta = (
    inputHtml: string,
    attrName: 'name' | 'property',
    key: string,
    content: string
  ): string => {
    const pattern = new RegExp(
      `<meta\\s+[^>]*${attrName}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>`,
      'i'
    );
    const replacement = `<meta ${attrName}="${key}" content="${content}" />`;
    if (pattern.test(inputHtml)) {
      return inputHtml.replace(pattern, replacement);
    }
    return inputHtml.replace(/<\/head>/i, `    ${replacement}\n  </head>`);
  };

  out = upsertMeta(out, 'name', 'description', safeDesc);
  out = upsertMeta(out, 'name', 'robots', safeRobots);
  out = upsertMeta(out, 'property', 'og:locale', 'vi_VN');
  out = upsertMeta(out, 'property', 'og:title', safeTitle);
  out = upsertMeta(out, 'property', 'og:description', safeDesc);
  out = upsertMeta(out, 'property', 'og:url', safeCanonical);
  out = upsertMeta(out, 'property', 'og:type', safeOgType);
  out = upsertMeta(out, 'property', 'og:image', safeOgImage);
  out = upsertMeta(out, 'property', 'og:image:alt', safeOgImageAlt);
  out = upsertMeta(out, 'name', 'twitter:card', 'summary_large_image');
  out = upsertMeta(out, 'name', 'twitter:title', safeTitle);
  out = upsertMeta(out, 'name', 'twitter:description', safeDesc);
  out = upsertMeta(out, 'name', 'twitter:image', safeOgImage);

  if (/<link\s+[^>]*rel=["']canonical["'][^>]*>/i.test(out)) {
    out = out.replace(
      /<link\s+[^>]*rel=["']canonical["'][^>]*>/i,
      `<link rel="canonical" href="${safeCanonical}" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <link rel="canonical" href="${safeCanonical}" />\n  </head>`
    );
  }

  if (/<link\s+[^>]*hreflang=["']vi-VN["'][^>]*>/i.test(out)) {
    out = out.replace(
      /<link\s+[^>]*hreflang=["']vi-VN["'][^>]*>/i,
      `<link rel="alternate" hreflang="vi-VN" href="${safeCanonical}" />`
    );
  } else {
    out = out.replace(
      /<\/head>/i,
      `    <link rel="alternate" hreflang="vi-VN" href="${safeCanonical}" />\n  </head>`
    );
  }

  // Remove any previously injected dynamic json-ld block and inject fresh blocks
  out = out.replace(
    /<script[^>]*id=["']dvdp-jsonld-\d+["'][^>]*>[\s\S]*?<\/script>\s*/gi,
    ''
  );

  if (meta.jsonLdBlocks.length > 0) {
    const scripts = meta.jsonLdBlocks
      .map(
        (block, index) =>
          `    <script id="dvdp-jsonld-${index}" type="application/ld+json">${serializeSafeJsonLd(block)}</script>`
      )
      .join('\n');
    out = out.replace(/<\/head>/i, `${scripts}\n  </head>`);
  }

  return out;
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod?: string;
  changefreq?: 'daily' | 'weekly' | 'monthly';
  priority?: string;
}

export function buildSitemapXml(params: {
  siteUrl?: string;
  articles: ReadonlyArray<{ slug: string; updated_at?: string; published_at?: string }>;
  tourUpdatedAt?: string;
}): string {
  const base = normalizeBaseUrl(params.siteUrl);
  const defaultLastmod = (params.tourUpdatedAt || '2026-12-25T00:00:00Z').slice(0, 10);

  const entries: SitemapUrlEntry[] = [
    {
      loc: `${base}/`,
      lastmod: defaultLastmod,
      changefreq: 'daily',
      priority: '1.0',
    },
    {
      loc: `${base}/lich-trinh-pdf`,
      lastmod: defaultLastmod,
      changefreq: 'weekly',
      priority: '0.85',
    },
    {
      loc: `${base}/tra-cuu`,
      lastmod: defaultLastmod,
      changefreq: 'weekly',
      priority: '0.6',
    },
    ...SACRED_SITE_SLUGS.map((site) => ({
      loc: `${base}${site.path}`,
      lastmod: defaultLastmod,
      changefreq: 'monthly' as const,
      priority: '0.9',
    })),
    ...params.articles.map((art) => ({
      loc: `${base}/cam-nang/${encodeURIComponent(art.slug)}`,
      lastmod: (art.updated_at || art.published_at || defaultLastmod).slice(0, 10),
      changefreq: 'monthly' as const,
      priority: '0.8',
    })),
  ];

  const urlsXml = entries
    .map((entry) => {
      const lines = [`  <url>`, `    <loc>${escapeXml(entry.loc)}</loc>`];
      if (entry.lastmod) lines.push(`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`);
      if (entry.changefreq) lines.push(`    <changefreq>${entry.changefreq}</changefreq>`);
      if (entry.priority) lines.push(`    <priority>${entry.priority}</priority>`);
      lines.push(`  </url>`);
      return lines.join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
}

export function buildRobotsTxt(siteUrl?: string): string {
  const base = normalizeBaseUrl(siteUrl);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/v1/admin/',
    'Disallow: /api/v1/webhooks/',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: ClaudeBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: Google-Extended',
    'Allow: /',
    'Disallow: /admin',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    `# GEO / LLM Discovery: ${base}/llms.txt`,
    `# GEO / Full Knowledge Corpus: ${base}/llms-full.txt`,
    '',
  ].join('\n');
}
