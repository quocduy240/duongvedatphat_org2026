import { useState, useEffect } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  ListVideo,
  MapPin,
  Play,
  X,
} from 'lucide-react';
import type { ArticleCategory, ArticleEntity, HolySiteEntity } from '../domain/entities';
import {
  FALLBACK_PUBLIC_BUNDLE,
  getDayLabelFromDayNumber,
} from '../data/publicContentFallback';
import {
  getArticleEditorialMeta,
  THAY_HUYEN_DIEU_FOUR_SECRETS,
} from '../data/dharmaTeachingsData';
import { resolveArticleVideoSeo } from '../domain/videoChapters';
import {
  fetchPublicArticleBySlug,
  getArticleCategoryLabel,
  type PublicArticleSummary,
} from '../lib/publicApi';
import { buildArticleSharePayload } from '../lib/socialShare';
import { EditorialCoverImage } from './EditorialCoverImage';
import { EditorialMarkdown } from './EditorialMarkdown';
import { QuickShareButton, SocialShareBar } from './SocialShareBar';
import { YouTubeChapterPlayer } from './YouTubeChapterPlayer';

interface CamNangSectionProps {
  holySites: HolySiteEntity[];
  articles: PublicArticleSummary[];
  activeArticleSlug: string | null;
  onOpenArticle: (slug: string) => void;
  onCloseArticle: () => void;
  onJumpToDay: (dayNumber: number) => void;
  onJumpToSite: (siteId: string) => void;
}

const CATEGORY_TABS: Array<{ id: 'all' | ArticleCategory; label: string }> = [
  { id: 'all', label: 'Tất cả tư liệu' },
  { id: 'tu_tap', label: 'Mật pháp & Tu tập' },
  { id: 'lich_su', label: 'Lịch sử Thánh tích' },
  { id: 'cam_nang', label: 'Cẩm nang' },
];

export function CamNangSection({
  holySites,
  articles,
  activeArticleSlug,
  onOpenArticle,
  onCloseArticle,
  onJumpToDay,
  onJumpToSite,
}: CamNangSectionProps) {
  const sites = holySites.length > 0 ? holySites : FALLBACK_PUBLIC_BUNDLE.holy_sites;
  const [activeCategory, setActiveCategory] = useState<'all' | ArticleCategory>('all');
  const [loadedArticle, setLoadedArticle] = useState<ArticleEntity | null>(null);
  const [loadingArticle, setLoadingArticle] = useState(false);

  const filteredArticles = articles.filter((art) =>
    activeCategory === 'all' ? true : art.category === activeCategory
  );

  // 3-Tier Editorial Salience: show Lead Featured Essay on 'all' tab
  const showLeadFeature = activeCategory === 'all' && filteredArticles.length > 1;
  const leadArticle = showLeadFeature ? filteredArticles[0] : null;
  const gridArticles = showLeadFeature ? filteredArticles.slice(1) : filteredArticles;

  useEffect(() => {
    if (!activeArticleSlug) {
      setLoadedArticle(null);
      return;
    }

    let cancelled = false;
    setLoadingArticle(true);

    fetchPublicArticleBySlug(activeArticleSlug)
      .then((art) => {
        if (!cancelled) setLoadedArticle(art);
      })
      .catch(() => {
        if (!cancelled) setLoadedArticle(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingArticle(false);
      });

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseArticle();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeArticleSlug, onCloseArticle]);

  const linkedSite = loadedArticle?.linked_holy_site_code
    ? sites.find((s) => s.code === loadedArticle.linked_holy_site_code) ?? null
    : null;
  const modalVideo = loadedArticle ? resolveArticleVideoSeo(loadedArticle) : null;
  const modalMeta = loadedArticle
    ? getArticleEditorialMeta(loadedArticle.slug, loadedArticle.content_markdown)
    : null;

  const leadSite = leadArticle?.linked_holy_site_code
    ? sites.find((s) => s.code === leadArticle.linked_holy_site_code) ?? null
    : null;
  const leadMeta = leadArticle ? getArticleEditorialMeta(leadArticle.slug) : null;
  const leadVideo = leadArticle ? resolveArticleVideoSeo(leadArticle) : null;

  return (
    <section id="cam-nang" className="py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
              Cẩm Nang Hành Hương &amp; Pháp Thoại Thầy Thích Huyền Diệu
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-[#2A1E17] leading-tight">
              Hiểu sâu Thánh tích để bước chân thêm tỉnh thức
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#57473D]">
              Tuyển tập chuyên khảo về mật pháp tu tập của Hòa thượng Thích Huyền Diệu, lịch sử An
              Việt Nam Phật Quốc Tự, kỳ tích Lâm Tỳ Ni và các Thánh tích trên tuyến Đầu Xuân 2027 —
              đi kèm video chuẩn hóa có mục lục mốc thời gian xem nhanh.
            </p>
          </div>

          {/* Category Filter Tabs — Strictly Single-Row */}
          <div
            role="tablist"
            aria-label="Lọc cẩm nang theo chuyên mục"
            className="inline-flex flex-nowrap overflow-x-auto no-scrollbar max-w-full items-center gap-1 p-1 rounded-lg bg-[#F2EBE0] border border-[#E4D9C8] self-start lg:self-auto shrink-0"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              const count =
                tab.id === 'all'
                  ? articles.length
                  : articles.filter((a) => a.category === tab.id).length;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'bg-[#FAF7F2] text-[#6E2220] shadow-xs'
                      : 'text-[#57473D] hover:text-[#2A1E17]'
                  }`}
                >
                  {tab.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-Column Hairline Editorial Strip: 4 Mật Pháp Cốt Lõi Thầy Thích Huyền Diệu */}
        <div className="mt-9 rounded-lg border border-[#E4D9C8] bg-[#F6F0E6]/70 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4D9C8] flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs sm:text-sm font-semibold text-[#2A1E17]">
              Tóm lược 4 Mật Pháp Cốt Lõi từ Hòa thượng Thích Huyền Diệu
            </p>
            <p className="text-xs text-[#7A6A5F]">
              Nguồn pháp thoại: Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4D9C8]">
            {THAY_HUYEN_DIEU_FOUR_SECRETS.map((pillar) => (
              <a
                key={pillar.order}
                href={`/cam-nang/${encodeURIComponent(pillar.articleSlug)}`}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenArticle(pillar.articleSlug);
                }}
                className="group p-5 flex flex-col justify-between hover:bg-[#FAF7F2] transition-colors text-left"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-xl font-semibold text-[#B86B1A] tabular-nums">
                      {pillar.order}
                    </span>
                    <span className="text-[11px] font-medium text-[#965310]">{pillar.label}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-[#2A1E17] group-hover:text-[#6E2220] leading-snug transition-colors">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#57473D] line-clamp-3">
                    {pillar.summary}
                  </p>
                </div>

                <span className="mt-4 pt-3 border-t border-[#E4D9C8]/70 inline-flex items-center justify-between gap-2 text-xs font-medium text-[#6E2220]">
                  <span>Đọc bài chuyên sâu</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </a>
            ))}
          </div>
        </div>

        {/* Tier 1 — Lead Featured Essay Spotlight (only on 'all' tab) */}
        {leadArticle && leadMeta && (
          <article className="mt-9 group rounded-lg border border-[#E4D9C8] bg-[#FAF7F2] overflow-hidden grid grid-cols-1 lg:grid-cols-12 hover:border-[#C9963B] transition-colors">
            <a
              href={`/cam-nang/${encodeURIComponent(leadArticle.slug)}`}
              onClick={(e) => {
                e.preventDefault();
                onOpenArticle(leadArticle.slug);
              }}
              aria-label={`Đọc bài tiêu điểm: ${leadArticle.title}`}
              className="lg:col-span-7 relative aspect-[16/9] lg:aspect-auto lg:min-h-[360px] block overflow-hidden bg-[#2A1E17]"
            >
              <EditorialCoverImage
                thumbnailUrl={leadArticle.thumbnail_url}
                youtubeVideoId={leadArticle.youtube_video_id}
                title={leadArticle.title}
                hoverZoom
              />
              {leadVideo && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <span className="w-14 h-14 rounded-full bg-[#6E2220]/90 text-[#FAF7F2] flex items-center justify-center border border-[#DFB262]/60 group-hover:scale-105 group-hover:bg-[#551917] transition-transform duration-200">
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </span>
                </span>
              )}
              <span className="absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#FAF7F2]/95">
                <span className="font-medium">
                  Bài tiêu điểm · {getArticleCategoryLabel(leadArticle.category)}
                </span>
                {leadVideo && leadVideo.chapters.length > 0 && (
                  <span className="inline-flex items-center gap-1 tabular-nums text-[#FAF7F2]/90">
                    <ListVideo className="w-3.5 h-3.5 text-[#DFB262]" />
                    <span>
                      {leadVideo.chapters.length} mốc video · {leadVideo.durationLabel}
                    </span>
                  </span>
                )}
              </span>
            </a>

            <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#965310] font-medium">
                  <span>{leadSite ? leadSite.name : 'Tứ Động Tâm Ấn Độ – Nepal'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-[#7A6A5F]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{leadMeta.readingMinutes} phút đọc</span>
                  </span>
                </div>

                <h3 className="mt-2.5 font-serif text-2xl sm:text-[1.75rem] font-semibold text-[#2A1E17] leading-snug">
                  <a
                    href={`/cam-nang/${encodeURIComponent(leadArticle.slug)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenArticle(leadArticle.slug);
                    }}
                    className="hover:text-[#6E2220] transition-colors"
                  >
                    {leadArticle.title}
                  </a>
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[#57473D]">
                  {leadArticle.excerpt}
                </p>

                {leadMeta.keyTakeaways.length > 0 && (
                  <ul className="mt-4 pt-3.5 border-t border-[#E4D9C8] space-y-2 text-xs text-[#3F2F26]">
                    {leadMeta.keyTakeaways.slice(0, 2).map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#B86B1A] shrink-0"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-6 pt-4 border-t border-[#E4D9C8] flex items-center justify-between gap-3">
                <QuickShareButton payload={buildArticleSharePayload(leadArticle)} />
                <a
                  href={`/cam-nang/${encodeURIComponent(leadArticle.slug)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenArticle(leadArticle.slug);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Đọc &amp; xem mốc video</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </article>
        )}

        {/* Tier 2 — Curated 3-Column Editorial Grid */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8 items-stretch">
          {gridArticles.map((art) => {
            const site = art.linked_holy_site_code
              ? sites.find((s) => s.code === art.linked_holy_site_code)
              : null;
            const meta = getArticleEditorialMeta(art.slug);
            const video = resolveArticleVideoSeo(art);

            return (
              <article
                key={art.id}
                className="group h-full bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] overflow-hidden flex flex-col transition-colors duration-200 hover:border-[#C9963B]"
              >
                <a
                  href={`/cam-nang/${encodeURIComponent(art.slug)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenArticle(art.slug);
                  }}
                  aria-label={`Đọc bài và xem video: ${art.title}`}
                  className="relative aspect-[16/9] overflow-hidden bg-[#2A1E17] text-left block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#B86B1A]"
                >
                  <EditorialCoverImage
                    thumbnailUrl={art.thumbnail_url}
                    youtubeVideoId={art.youtube_video_id}
                    title={art.title}
                    hoverZoom
                  />
                  {video && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <span className="w-11 h-11 rounded-full bg-[#6E2220]/90 text-[#FAF7F2] flex items-center justify-center border border-[#DFB262]/50 group-hover:scale-105 group-hover:bg-[#551917] transition-transform duration-200">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </span>
                    </span>
                  )}
                  <span className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11px] text-[#FAF7F2]/95">
                    <span className="font-medium truncate">
                      {getArticleCategoryLabel(art.category)}
                    </span>
                    {art.linked_day_numbers.length > 0 && (
                      <span className="tabular-nums text-[#FAF7F2]/85 shrink-0">
                        {art.linked_day_numbers.slice(0, 3).map(getDayLabelFromDayNumber).join(' · ')}
                      </span>
                    )}
                  </span>
                </a>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[#965310] font-medium truncate">
                        {site ? site.name : 'Hành hương Ấn Độ – Nepal'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#7A6A5F] tabular-nums shrink-0">
                        <BookOpen className="w-3 h-3" />
                        <span>{meta.readingMinutes} phút</span>
                        {video && video.chapters.length > 0 && (
                          <span>· {video.chapters.length} mốc</span>
                        )}
                      </span>
                    </div>

                    <h3 className="mt-2 font-serif text-xl sm:text-[1.35rem] font-semibold text-[#2A1E17] leading-snug">
                      <a
                        href={`/cam-nang/${encodeURIComponent(art.slug)}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenArticle(art.slug);
                        }}
                        className="text-left hover:text-[#6E2220] transition-colors"
                      >
                        {art.title}
                      </a>
                    </h3>

                    <p className="mt-2 text-sm text-[#57473D] leading-relaxed line-clamp-3">
                      {art.excerpt}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#E4D9C8] flex items-center justify-between gap-2.5">
                    <QuickShareButton payload={buildArticleSharePayload(art)} />
                    <a
                      href={`/cam-nang/${encodeURIComponent(art.slug)}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenArticle(art.slug);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] text-sm font-medium text-[#6E2220] hover:text-[#965310] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Đọc &amp; xem</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Article & Standardized Video Chapter Modal (for inline previews if triggered) */}
      {activeArticleSlug && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2A1E17]/65 backdrop-blur-[2px] p-0 sm:p-6"
          onClick={onCloseArticle}
        >
          <div
            className="w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden bg-[#FAF7F2] rounded-t-xl sm:rounded-xl border border-[#E4D9C8]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 px-5 sm:px-7 py-3.5 border-b border-[#E4D9C8] bg-[#F2EBE0]/65 flex items-center justify-between gap-4">
              <p className="text-xs font-medium text-[#965310] truncate">
                {loadedArticle
                  ? `${getArticleCategoryLabel(loadedArticle.category)} · ${loadedArticle.source_channel || 'Cẩm nang Đường Về Đất Phật'}`
                  : 'Đang mở tư liệu cẩm nang...'}
              </p>
              <button
                type="button"
                aria-label="Đóng bài viết cẩm nang"
                onClick={onCloseArticle}
                className="w-9 h-9 rounded-full border border-[#E4D9C8] bg-[#FAF7F2] text-[#2A1E17] flex items-center justify-center hover:bg-[#F2EBE0] transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7">
              {loadingArticle && !loadedArticle ? (
                <div className="py-12 text-center text-sm text-[#7A6A5F]">
                  Đang tải nội dung tư liệu...
                </div>
              ) : loadedArticle ? (
                <div>
                  <h3
                    id="article-modal-title"
                    className="font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17] leading-tight"
                  >
                    {loadedArticle.title}
                  </h3>

                  {modalVideo && (
                    <div className="mt-5">
                      <YouTubeChapterPlayer
                        video={modalVideo}
                        thumbnailUrl={loadedArticle.thumbnail_url}
                        figureLabel={modalMeta?.figureLabel}
                        figureCaption={modalMeta?.figureCaption}
                        compact
                      />
                    </div>
                  )}

                  <EditorialMarkdown markdown={loadedArticle.content_markdown} className="mt-6" />

                  <SocialShareBar
                    payload={buildArticleSharePayload(loadedArticle)}
                    heading="Chia sẻ bài viết này"
                    subtitle="Gửi nhanh tư liệu cẩm nang cho người thân, nhóm Zalo hoặc bạn đạo."
                    className="mt-6"
                  />

                  {(linkedSite || loadedArticle.linked_day_numbers.length > 0) && (
                    <div className="mt-7 pt-5 border-t border-[#E4D9C8] space-y-3">
                      <p className="text-xs font-medium text-[#965310] tracking-wide">
                        Liên kết trực tiếp trong hành trình 12 ngày
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {linkedSite && (
                          <button
                            type="button"
                            onClick={() => {
                              onCloseArticle();
                              onJumpToSite(linkedSite.code);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#C9963B]/70 bg-[#F2EBE0]/65 text-xs sm:text-sm font-medium text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#6E2220]" />
                            <span>Thánh tích: {linkedSite.name}</span>
                          </button>
                        )}

                        {loadedArticle.linked_day_numbers.map((dayNum) => (
                          <button
                            key={dayNum}
                            type="button"
                            onClick={() => {
                              onCloseArticle();
                              onJumpToDay(dayNum);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-xs sm:text-sm font-medium text-[#6E2220] hover:bg-[#F2EBE0] transition-colors tabular-nums"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Xem lịch trình {getDayLabelFromDayNumber(dayNum)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-10 text-center text-sm text-[#57473D]">
                  Không tìm thấy nội dung bài viết cẩm nang này.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
