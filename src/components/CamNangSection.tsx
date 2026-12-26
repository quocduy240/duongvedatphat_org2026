import { useState, useEffect, Fragment } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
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
  fetchPublicArticleBySlug,
  getArticleCategoryLabel,
  type PublicArticleSummary,
} from '../lib/publicApi';
import { buildArticleSharePayload } from '../lib/socialShare';
import { LotusMark } from './BuddhistMotifs';
import { QuickShareButton, SocialShareBar } from './SocialShareBar';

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
  { id: 'cam_nang', label: 'Cẩm nang' },
  { id: 'lich_su', label: 'Lịch sử Thánh tích' },
  { id: 'tu_tap', label: 'Tu tập' },
];

function VideoThumbnail({
  videoId,
  title,
  compact = false,
}: {
  videoId: string | null;
  title: string;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!videoId || imgFailed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#4A1715] via-[#6E2220] to-[#8C4D17] text-[#FAF7F2] p-5 text-center">
        <LotusMark className="w-9 h-9 text-[#DFB262] mb-2 opacity-90" />
        <p className="font-serif text-base sm:text-lg font-medium line-clamp-2 max-w-xs">
          {title}
        </p>
      </div>
    );
  }

  return (
    <img
      src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
      alt={`Ảnh tư liệu video: ${title}`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`w-full h-full object-cover transition-transform duration-500 ease-out ${
        compact ? 'group-hover:scale-[1.03]' : ''
      }`}
    />
  );
}

/**
 * Safely renders simple markdown paragraphs (**bold** and [label](https://...))
 * using React nodes only — zero raw HTML injection.
 */
function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https:\/\/[^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`b-${match.index}`} className="font-semibold text-[#2A1E17]">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((https:\/\/[^)]+)\)$/.exec(token);
      if (linkMatch) {
        nodes.push(
          <a
            key={`a-${match.index}`}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#6E2220] underline underline-offset-4 decoration-[#C9963B] hover:text-[#965310] transition-colors"
          >
            {linkMatch[1]}
          </a>
        );
      }
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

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
  const [playVideoInModal, setPlayVideoInModal] = useState(false);

  const filteredArticles = articles.filter((art) =>
    activeCategory === 'all' ? true : art.category === activeCategory
  );

  useEffect(() => {
    if (!activeArticleSlug) {
      setLoadedArticle(null);
      setPlayVideoInModal(false);
      return;
    }

    let cancelled = false;
    setLoadingArticle(true);
    setPlayVideoInModal(false);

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

  return (
    <section id="cam-nang" className="py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
              Cẩm Nang Hành Hương &amp; Tư Liệu Video
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-[#2A1E17] leading-tight">
              Hiểu sâu Thánh tích để bước chân thêm tỉnh thức
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#57473D]">
              Tuyển chọn tư liệu lịch sử An Việt Nam Phật Quốc Tự, kỳ tích Lâm Tỳ Ni và hướng dẫn
              thực hành chiêm bái từ kênh{' '}
              <span className="font-medium text-[#2A1E17]">
                Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official
              </span>
              .
            </p>
          </div>

          {/* Category Filter Tabs — Strictly Single-Row on Desktop & Horizontal Scroll on Narrow Mobile */}
          <div
            role="tablist"
            aria-label="Lọc cẩm nang theo chuyên mục"
            className="inline-flex flex-nowrap overflow-x-auto no-scrollbar max-w-full items-center gap-1 p-1 rounded-lg bg-[#F2EBE0] border border-[#E4D9C8] self-start lg:self-auto shrink-0"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(tab.id)}
                  className={`px-3.5 py-2 min-h-[40px] rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FAF7F2] text-[#6E2220] shadow-xs'
                      : 'text-[#57473D] hover:text-[#2A1E17]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 6-Article Curatorial Grid with Privacy-First Video Facade & Equal-Height Cards */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8 items-stretch">
          {filteredArticles.map((art) => {
            const site = art.linked_holy_site_code
              ? sites.find((s) => s.code === art.linked_holy_site_code)
              : null;

            return (
              <article
                key={art.id}
                className="group h-full bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] overflow-hidden flex flex-col transition-colors duration-200 hover:border-[#C9963B]"
              >
                {/* Privacy-First Click-to-Load Thumbnail Facade */}
                <a
                  href={`/cam-nang/${encodeURIComponent(art.slug)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenArticle(art.slug);
                  }}
                  aria-label={`Đọc bài và xem video: ${art.title}`}
                  className="relative aspect-[16/9] overflow-hidden bg-[#2A1E17] text-left block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#B86B1A]"
                >
                  <VideoThumbnail videoId={art.youtube_video_id} title={art.title} compact />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2A1E17]/75 via-[#2A1E17]/15 to-transparent" />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center"
                  >
                    <span className="w-12 h-12 rounded-full bg-[#6E2220]/90 text-[#FAF7F2] flex items-center justify-center border border-[#FAF7F2]/30 group-hover:scale-105 group-hover:bg-[#551917] transition-transform duration-200">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </span>
                  </span>
                  <span className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11px] text-[#FAF7F2]/95">
                    <span className="font-medium">{getArticleCategoryLabel(art.category)}</span>
                    {art.linked_day_numbers.length > 0 && (
                      <span className="tabular-nums text-[#FAF7F2]/85">
                        {art.linked_day_numbers.map(getDayLabelFromDayNumber).join(' · ')}
                      </span>
                    )}
                  </span>
                </a>

                {/* Article Editorial Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs text-[#965310] font-medium">
                      {site ? site.name : 'Hành hương Ấn Độ – Nepal'}
                    </p>
                    <h3 className="mt-1.5 font-serif text-xl sm:text-[1.4rem] font-semibold text-[#2A1E17] leading-snug">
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

                  <div className="mt-auto pt-4 border-t border-[#E4D9C8] flex items-center justify-between gap-2.5">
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

      {/* Article & Privacy-First Video Reader Modal */}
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
            {/* Modal Top Bar */}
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

            {/* Inner Scrollable Content Pane (Zero Corner Clipping) */}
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

                  {/* Click-to-Load Privacy-First YouTube-NoCookie Player */}
                  {loadedArticle.youtube_video_id && (
                    <div className="mt-5">
                      <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#E4D9C8] bg-[#1C1410]">
                        {playVideoInModal ? (
                          <iframe
                            src={`https://www.youtube-nocookie.com/embed/${loadedArticle.youtube_video_id}?autoplay=1&rel=0`}
                            title={loadedArticle.title}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => setPlayVideoInModal(true)}
                            className="group relative w-full h-full block text-left focus-visible:outline-2 focus-visible:outline-[#B86B1A]"
                          >
                            <VideoThumbnail
                              videoId={loadedArticle.youtube_video_id}
                              title={loadedArticle.title}
                            />
                            <div className="absolute inset-0 bg-[#2A1E17]/40 group-hover:bg-[#2A1E17]/30 transition-colors flex flex-col items-center justify-center gap-3 p-4 text-center">
                              <span className="w-16 h-16 rounded-full bg-[#6E2220] text-[#FAF7F2] flex items-center justify-center border-2 border-[#FAF7F2]/50 group-hover:scale-105 transition-transform">
                                <Play className="w-7 h-7 fill-current ml-1" />
                              </span>
                              <span className="text-xs sm:text-sm font-medium text-[#FAF7F2] bg-[#2A1E17]/75 px-3.5 py-1.5 rounded">
                                Nhấn để phát video tư liệu
                              </span>
                            </div>
                          </button>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7A6A5F]">
                        <span>
                          Nguồn: {loadedArticle.source_channel || 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official'}
                        </span>
                        {loadedArticle.source_url && (
                          <a
                            href={loadedArticle.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#6E2220] hover:underline"
                          >
                            <span>Mở trên YouTube</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Editorial Prose Body */}
                  <div className="mt-6 space-y-4 text-sm sm:text-base leading-relaxed text-[#3F2F26] max-w-prose">
                    {loadedArticle.content_markdown
                      .split(/\n\n+/)
                      .map((paragraph, idx) => (
                        <Fragment key={idx}>
                          <p>{renderInlineMarkdown(paragraph.trim())}</p>
                        </Fragment>
                      ))}
                  </div>

                  {/* 1-Tap Social Share inside Modal */}
                  <SocialShareBar
                    payload={buildArticleSharePayload(loadedArticle)}
                    heading="Chia sẻ bài viết này"
                    subtitle="Gửi nhanh tư liệu cẩm nang cho người thân, nhóm Zalo hoặc bạn đạo."
                    className="mt-6"
                  />

                  {/* 2-Way Cross-Links Back to Sacred Site & Itinerary Days */}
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
