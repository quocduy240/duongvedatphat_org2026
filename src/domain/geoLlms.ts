import type {
  ArticleEntity,
  FaqEntity,
  HolySiteEntity,
  ItineraryDayEntity,
  TourEntity,
} from './entities';
import { THAY_HUYEN_DIEU_FOUR_SECRETS } from '../data/dharmaTeachingsData';
import { resolveArticleVideoSeo } from './videoChapters';
import {
  DEFAULT_OG_IMAGE_PATH,
  getSacredSitePathByCode,
  normalizeBaseUrl,
  toAbsoluteSiteUrl,
} from './seo';

export interface BreadcrumbItem {
  name: string;
  url: string;
}

/**
 * Builds Schema.org BreadcrumbList JSON-LD for Google Search breadcrumbs & GEO hierarchy.
 */
export function buildBreadcrumbJsonLd(items: ReadonlyArray<BreadcrumbItem>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/**
 * Builds Schema.org Organization + WebSite JSON-LD for Knowledge Graph & GEO authority.
 */
export function buildOrganizationWebSiteJsonLd(params: {
  tour: TourEntity;
  siteUrl?: string;
}): Record<string, unknown> {
  const base = normalizeBaseUrl(params.siteUrl);
  const logoUrl = toAbsoluteSiteUrl(DEFAULT_OG_IMAGE_PATH, base);
  const phoneClean = params.tour.coordinator_phone.replace(/\s+/g, '');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${base}/#organization`,
        name: 'Đường Về Đất Phật',
        alternateName: 'Hành Hương Ấn Độ Nepal — Đường Về Đất Phật',
        url: `${base}/`,
        logo: {
          '@type': 'ImageObject',
          url: logoUrl,
        },
        description:
          'Chương trình hành hương tâm linh 12 ngày Ấn Độ – Nepal chiêm bái Tứ Động Tâm, cơm chay Việt Nam thanh tịnh và tuyển tập cẩm nang tu học theo tinh thần Hòa thượng Thích Huyền Diệu.',
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            name: params.tour.coordinator_name,
            telephone: `+84${phoneClean.replace(/^0/, '')}`,
            availableLanguage: ['Vietnamese'],
            areaServed: ['VN', 'IN', 'NP'],
          },
        ],
        sameAs: ['https://www.youtube.com/watch?v=WpRdYwlOWNI'],
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        url: `${base}/`,
        name: 'Đường Về Đất Phật',
        inLanguage: 'vi-VN',
        publisher: {
          '@id': `${base}/#organization`,
        },
        description:
          'Cổng thông tin chính thức hành trình 12 ngày Đầu Xuân Đinh Mùi 2027 chiêm bái Tứ Động Tâm Ấn Độ – Nepal và kho tư liệu pháp thoại Thầy Thích Huyền Diệu.',
      },
    ],
  };
}

/**
 * Builds Schema.org VideoObject with Google Video Key Moments (`hasPart: Clip[]`)
 * from standardized YouTube video metadata & interactive timeline chapters.
 */
export function buildVideoObjectJsonLd(params: {
  article: ArticleEntity;
  siteUrl?: string;
}): Record<string, unknown> | null {
  const video = resolveArticleVideoSeo(params.article);
  if (!video) return null;

  const base = normalizeBaseUrl(params.siteUrl);
  const thumbnail = params.article.thumbnail_url
    ? toAbsoluteSiteUrl(params.article.thumbnail_url, base)
    : `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`;

  const clips = video.chapters.map((chapter, idx) => {
    const nextChapter = video.chapters[idx + 1];
    return {
      '@type': 'Clip',
      name: chapter.title,
      description: chapter.summary || chapter.title,
      startOffset: chapter.seconds,
      ...(nextChapter ? { endOffset: Math.max(chapter.seconds + 1, nextChapter.seconds) } : {}),
      url: `https://www.youtube.com/watch?v=${video.videoId}&t=${chapter.seconds}s`,
    };
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.seoTitle,
    description: video.seoDescription,
    thumbnailUrl: [thumbnail, `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`],
    uploadDate: params.article.published_at || '2026-12-25T08:00:00Z',
    duration: video.durationIso,
    inLanguage: 'vi',
    contentUrl: video.watchUrl,
    embedUrl: video.embedBaseUrl,
    author: {
      '@type': 'Person',
      name: video.speaker,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Đường Về Đất Phật',
      url: `${base}/`,
    },
    ...(clips.length > 0 ? { hasPart: clips } : {}),
  };
}

/**
 * Generates `/llms.txt` following the llmstxt.org standard for GEO
 * (Generative Engine Optimization — ChatGPT Search, Perplexity, Google AI Overviews, Claude).
 */
export function buildLlmsTxt(params: {
  tour: TourEntity;
  holySites: ReadonlyArray<HolySiteEntity>;
  articles: ReadonlyArray<Pick<ArticleEntity, 'slug' | 'title' | 'excerpt' | 'category'>>;
  siteUrl?: string;
}): string {
  const base = normalizeBaseUrl(params.siteUrl);
  const priceLabel = `${Math.round(params.tour.price_vnd).toLocaleString('vi-VN')} VNĐ`;
  const dep1Label = `${Math.round(params.tour.deposit_phase1_vnd).toLocaleString('vi-VN')} VNĐ`;
  const dep2Label = `${Math.round(params.tour.deposit_phase2_vnd).toLocaleString('vi-VN')} VNĐ`;

  const lines: string[] = [
    '# Đường Về Đất Phật (duongvedatphat.org)',
    '',
    `> Cổng thông tin chính thức chương trình hành hương tâm linh 12 ngày Đầu Xuân Đinh Mùi 2027 Ấn Độ – Nepal (${params.tour.solar_dates_label}, Âm lịch ${params.tour.lunar_dates_label}), chiêm bái Tứ Động Tâm, cơm chay Việt Nam thanh tịnh do đoàn tự nấu, kèm tuyển tập tư liệu và mật pháp tu tập của Hòa thượng Thích Huyền Diệu.`,
    '',
    '## Thông tin cốt lõi đoàn Đầu Xuân Đinh Mùi 2027',
    `- Thời gian khởi hành: ${params.tour.solar_dates_label} (${params.tour.lunar_dates_label})`,
    `- Điểm tập trung: ${params.tour.gathering_note}`,
    `- Đường bay: Chiều đi SGN → DEL → GAY; Chiều về Chủ Nhật 14/03/2027 GAY (13h15) → BKK (17h40–19h20, không cần lấy lại hành lý) → SGN (21h05)`,
    `- Chi phí trọn gói: ${priceLabel} / người (Đợt 1 cọc ${dep1Label}; Đợt 2 hoàn tất ${dep2Label} trước ngày khởi hành ${params.tour.phase2_deadline_days_before} ngày)`,
    `- Ẩm thực & Lưu trú: Cơm chay Việt Nam thanh tịnh do đoàn tự nấu mỗi ngày, lưu trú trang nghiêm tại chùa và khách sạn`,
    `- Liên hệ phụ trách: ${params.tour.coordinator_name} — Điện thoại / Zalo: ${params.tour.coordinator_phone}`,
    '',
    '## Trang chính & Tài liệu',
    `- [Trang chủ & Ghi danh giữ chỗ](${base}/): Tổng quan lịch trình 12 ngày, chi phí, câu hỏi thường gặp và form ghi danh`,
    `- [Tải Lịch Trình Infographic PDF](${base}/lich-trinh-pdf): Bản lịch trình 12 ngày chuẩn in PDF đồng bộ từ Ban Tổ Chức`,
    `- [Tra Cứu Phiếu Giữ Chỗ & Nộp Hồ Sơ Visa](${base}/tra-cuu): Tra cứu mã phiếu, mã VietQR và nộp hồ sơ e-Visa`,
    `- [Tài liệu tri thức đầy đủ cho AI (llms-full.txt)](${base}/llms-full.txt): Lịch trình từng ngày, 4 mật pháp Thầy Huyền Diệu, FAQ và mốc timeline video`,
    '',
    '## Tứ Động Tâm Thiêng Liêng',
    ...params.holySites.map(
      (site) =>
        `- [${site.name} — ${site.meaning}](${base}${getSacredSitePathByCode(site.code)}): ${site.short_desc} (${site.location} · ${site.itinerary_days_label})`
    ),
    '',
    '## Cẩm Nang Hành Hương & Mật Pháp Thầy Thích Huyền Diệu',
    ...params.articles.map(
      (art) => `- [${art.title}](${base}/cam-nang/${encodeURIComponent(art.slug)}): ${art.excerpt}`
    ),
    '',
  ];

  return lines.join('\n');
}

/**
 * Generates `/llms-full.txt` — rich structured Markdown corpus for Generative Engine citation.
 */
export function buildLlmsFullTxt(params: {
  tour: TourEntity;
  holySites: ReadonlyArray<HolySiteEntity>;
  itineraryDays: ReadonlyArray<ItineraryDayEntity>;
  faqs: ReadonlyArray<FaqEntity>;
  articles: ReadonlyArray<ArticleEntity>;
  siteUrl?: string;
}): string {
  const base = normalizeBaseUrl(params.siteUrl);
  const sections: string[] = [
    buildLlmsTxt({
      tour: params.tour,
      holySites: params.holySites,
      articles: params.articles,
      siteUrl: base,
    }),
    '## 4 Mật Pháp Cốt Lõi từ Hòa thượng Thích Huyền Diệu',
    ...THAY_HUYEN_DIEU_FOUR_SECRETS.map(
      (p) =>
        `### ${p.order}. ${p.title}\n${p.summary}\n- Gợi ý thực hành: ${p.practiceCue}\n- Bài chi tiết: ${base}/cam-nang/${encodeURIComponent(p.articleSlug)}\n`
    ),
    '## Lịch Trình Chi Tiết 12 Ngày (Ấn Độ – Nepal)',
    ...params.itineraryDays.map((day) => {
      const eventsText = day.events.map((ev) => `  - ${ev.time}: ${ev.activity}`).join('\n');
      return `### ${day.day_label} (${day.date_label} · ${day.weekday}) — ${day.title}\n${day.summary}\n${eventsText}\n`;
    }),
    '## Câu Hỏi Thường Gặp (FAQ)',
    ...params.faqs
      .filter((f) => f.is_published)
      .map((faq) => `### ${faq.question}\n${faq.answer}\n`),
    '## Mục Lục Video Pháp Thoại Chuẩn Hóa (Theo Mốc Thời Gian)',
    ...params.articles.flatMap((art) => {
      const video = resolveArticleVideoSeo(art);
      if (!video) return [];
      const chaptersText = video.chapters
        .map((ch) => `  - [${ch.timeLabel}] ${ch.title}${ch.summary ? ` — ${ch.summary}` : ''}`)
        .join('\n');
      return [
        `### ${video.seoTitle}\n- Trang bài viết: ${base}/cam-nang/${encodeURIComponent(art.slug)}\n- Nguồn YouTube: ${video.watchUrl} (${video.durationLabel})\n${chaptersText}\n`,
      ];
    }),
  ];

  return sections.join('\n');
}
