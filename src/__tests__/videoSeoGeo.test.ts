import { describe, expect, it } from 'vitest';
import {
  FALLBACK_ARTICLES,
  FALLBACK_FAQS,
  FALLBACK_PUBLIC_BUNDLE,
  FALLBACK_TOUR,
} from '../data/publicContentFallback';
import {
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildOrganizationWebSiteJsonLd,
  buildVideoObjectJsonLd,
} from '../domain/geoLlms';
import { buildRobotsTxt, buildSitemapXml, injectSeoIntoHtml } from '../domain/seo';
import {
  extractYouTubeVideoId,
  parseChapterLines,
  resolveArticleVideoSeo,
  stripVideoTimelineBlock,
  upsertVideoTimelineBlock,
} from '../domain/videoChapters';

describe('Video SEO & Timeline Chapters Standardization', () => {
  it('extracts YouTube IDs cleanly from watch URLs, short links, embed URLs, and raw IDs', () => {
    expect(extractYouTubeVideoId('WpRdYwlOWNI')).toBe('WpRdYwlOWNI');
    expect(extractYouTubeVideoId('https://www.youtube.com/watch?v=6iB1n65RtWc&t=120s')).toBe(
      '6iB1n65RtWc'
    );
    expect(extractYouTubeVideoId('https://youtu.be/XKAIyiT4uMU')).toBe('XKAIyiT4uMU');
    expect(extractYouTubeVideoId('https://www.youtube-nocookie.com/embed/SFBKwcWLpoA')).toBe(
      'SFBKwcWLpoA'
    );
  });

  it('standardizes all 9 fallback articles with unique editorial covers, SEO video titles, and timeline chapters', () => {
    expect(FALLBACK_ARTICLES).toHaveLength(9);
    const covers = new Set(FALLBACK_ARTICLES.map((a) => a.thumbnail_url));
    expect(covers.size).toBe(9);

    for (const art of FALLBACK_ARTICLES) {
      expect(art.thumbnail_url).toMatch(/^\/assets\/editorial\/.+\.jpg$/);
      const video = resolveArticleVideoSeo(art);
      expect(video).not.toBeNull();
      expect(video!.seoTitle.length).toBeGreaterThan(25);
      expect(video!.chapters.length).toBeGreaterThanOrEqual(4);
      expect(video!.chapters[0].seconds).toBe(0);
    }
  });

  it('round-trips Admin video-timeline blocks cleanly without leaking metadata into rendered prose', () => {
    const rawBody = '### Mở đầu\n\nNội dung hướng dẫn chiêm bái chuẩn mực.';
    const chapters = parseChapterLines(
      '00:00 | Giới thiệu | Tóm tắt mở đầu\n04:30 | Mật pháp thực hành | Gợi ý chi tiết'
    );
    expect(chapters).toHaveLength(2);
    expect(chapters[1].seconds).toBe(270);

    const saved = upsertVideoTimelineBlock(rawBody, {
      seoTitle: 'Bài Pháp Thoại Mới — Hòa thượng Thích Huyền Diệu',
      durationLabel: '14:20',
      chapters,
    });
    expect(saved).toContain(':::video-timeline');
    expect(stripVideoTimelineBlock(saved)).toBe(rawBody);

    const resolved = resolveArticleVideoSeo({
      slug: 'bai-moi-tuong-lai',
      title: 'Bài mới',
      excerpt: 'Mô tả ngắn',
      youtube_video_id: 'AbCdEf12345',
      source_channel: null,
      source_url: null,
      content_markdown: saved,
    });
    expect(resolved?.source).toBe('custom_block');
    expect(resolved?.seoTitle).toBe('Bài Pháp Thoại Mới — Hòa thượng Thích Huyền Diệu');
    expect(resolved?.durationIso).toBe('PT14M20S');
    expect(resolved?.chapters).toHaveLength(2);
  });
});

describe('Comprehensive SEO & GEO (VideoObject, llms.txt, robots.txt, hreflang)', () => {
  it('emits VideoObject JSON-LD with Google Key Moments Clips', () => {
    const schema = buildVideoObjectJsonLd({
      article: FALLBACK_ARTICLES[0],
      siteUrl: 'https://duongvedatphat.org',
    });
    expect(schema).not.toBeNull();
    expect(schema?.['@type']).toBe('VideoObject');
    const clips = schema?.hasPart as Array<Record<string, unknown>>;
    expect(Array.isArray(clips)).toBe(true);
    expect(clips.length).toBeGreaterThanOrEqual(4);
    expect(clips[0]['@type']).toBe('Clip');
    expect(clips[0].startOffset).toBe(0);
    expect(String(clips[1].url)).toContain('&t=');
  });

  it('generates /llms.txt, /llms-full.txt, Organization+WebSite JSON-LD, and AI-friendly robots.txt', () => {
    const llms = buildLlmsTxt({
      tour: FALLBACK_TOUR,
      holySites: FALLBACK_PUBLIC_BUNDLE.holy_sites,
      articles: FALLBACK_ARTICLES,
      siteUrl: 'https://duongvedatphat.org',
    });
    expect(llms).toContain('# Đường Về Đất Phật');
    expect(llms).toContain('02/03 – 14/03/2027');
    expect(llms).toContain('28.000.000 VNĐ');
    expect(llms).toContain('/cam-nang/mat-phap-thanh-cong-an-lac-thay-huyen-dieu');
    expect(llms).toContain('/llms-full.txt');

    const llmsFull = buildLlmsFullTxt({
      tour: FALLBACK_TOUR,
      holySites: FALLBACK_PUBLIC_BUNDLE.holy_sites,
      itineraryDays: FALLBACK_PUBLIC_BUNDLE.itinerary_days,
      faqs: FALLBACK_FAQS,
      articles: FALLBACK_ARTICLES,
      siteUrl: 'https://duongvedatphat.org',
    });
    expect(llmsFull).toContain('4 Mật Pháp Cốt Lõi');
    expect(llmsFull).toContain('Lịch Trình Chi Tiết 12 Ngày');
    expect(llmsFull).toContain('Mục Lục Video Pháp Thoại Chuẩn Hóa');

    const orgGraph = buildOrganizationWebSiteJsonLd({
      tour: FALLBACK_TOUR,
      siteUrl: 'https://duongvedatphat.org',
    });
    expect(Array.isArray(orgGraph['@graph'])).toBe(true);

    const robots = buildRobotsTxt('https://duongvedatphat.org');
    expect(robots).toContain('User-agent: OAI-SearchBot');
    expect(robots).toContain('User-agent: PerplexityBot');
    expect(robots).toContain('llms.txt');

    const sitemap = buildSitemapXml({
      siteUrl: 'https://duongvedatphat.org',
      articles: FALLBACK_ARTICLES,
      tourUpdatedAt: FALLBACK_TOUR.updated_at,
    });
    expect(sitemap).toContain('<loc>https://duongvedatphat.org/lich-trinh-pdf</loc>');
    expect(sitemap).toContain('mat-phap-thanh-cong-an-lac-thay-huyen-dieu');

    const html = injectSeoIntoHtml('<!doctype html><html><head><title>X</title></head><body></body></html>', {
      title: 'Test',
      description: 'Desc',
      canonicalUrl: 'https://duongvedatphat.org/',
      ogType: 'website',
      ogImage: 'https://duongvedatphat.org/assets/editorial/bodh_gaya_mahabodhi.jpg',
      jsonLdBlocks: [],
    });
    expect(html).toContain('hreflang="vi-VN"');
    expect(html).toContain('property="og:locale" content="vi_VN"');
    expect(html).toContain('max-image-preview:large');
  });
});
