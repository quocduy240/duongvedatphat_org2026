import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  MapPin,
} from 'lucide-react';
import type { ArticleEntity, HolySiteEntity } from '../domain/entities';
import { getSacredSitePathByCode } from '../domain/seo';
import { resolveArticleVideoSeo } from '../domain/videoChapters';
import {
  getDayLabelFromDayNumber,
  getFallbackArticleBySlug,
} from '../data/publicContentFallback';
import { getArticleEditorialMeta } from '../data/dharmaTeachingsData';
import {
  fetchPublicArticleBySlug,
  getArticleCategoryLabel,
  type PublicArticleSummary,
} from '../lib/publicApi';
import { buildArticleSharePayload } from '../lib/socialShare';
import { DharmaDivider } from './BuddhistMotifs';
import { EditorialCoverImage } from './EditorialCoverImage';
import { EditorialMarkdown } from './EditorialMarkdown';
import { SocialShareBar } from './SocialShareBar';
import { YouTubeChapterPlayer } from './YouTubeChapterPlayer';

interface ArticleDetailPageProps {
  slug: string;
  holySites: HolySiteEntity[];
  allArticles: PublicArticleSummary[];
  onNavigate: (path: string, hash?: string) => void;
  onJumpToDay: (dayNumber: number) => void;
  onArticleLoaded?: (article: ArticleEntity | null) => void;
}

export function ArticleDetailPage({
  slug,
  holySites,
  allArticles,
  onNavigate,
  onJumpToDay,
  onArticleLoaded,
}: ArticleDetailPageProps) {
  const [article, setArticle] = useState<ArticleEntity | null>(() => getFallbackArticleBySlug(slug));
  const [loading, setLoading] = useState<boolean>(!getFallbackArticleBySlug(slug));

  useEffect(() => {
    let cancelled = false;
    const fallback = getFallbackArticleBySlug(slug);
    setArticle(fallback);
    setLoading(!fallback);

    fetchPublicArticleBySlug(slug)
      .then((loaded) => {
        if (cancelled) return;
        setArticle(loaded);
        onArticleLoaded?.(loaded);
      })
      .catch(() => {
        if (cancelled) return;
        onArticleLoaded?.(fallback);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, onArticleLoaded]);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string, hash?: string) => {
    e.preventDefault();
    onNavigate(path, hash);
  };

  if (loading && !article) {
    return (
      <section className="py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center text-sm text-[#7A6A5F]">
          Đang tải nội dung bài viết cẩm nang...
        </div>
      </section>
    );
  }

  if (!article) {
    return (
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#2A1E17]">
            Không tìm thấy bài viết cẩm nang
          </h1>
          <p className="mt-3 text-sm text-[#57473D]">
            Bài viết có thể đã được cập nhật hoặc thay đổi đường dẫn.
          </p>
          <a
            href="/#cam-nang"
            onClick={(e) => handleLink(e, '/', '#cam-nang')}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay về mục Cẩm nang</span>
          </a>
        </div>
      </section>
    );
  }

  const linkedSite = article.linked_holy_site_code
    ? holySites.find((s) => s.code === article.linked_holy_site_code) ?? null
    : null;
  const relatedArticles = allArticles.filter((a) => a.slug !== article.slug).slice(0, 3);
  const sourceChannel =
    article.source_channel?.trim() || 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official';
  const editorialMeta = getArticleEditorialMeta(article.slug, article.content_markdown);
  const standardizedVideo = resolveArticleVideoSeo(article);

  return (
    <article className="py-10 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Đường dẫn bài viết" className="text-xs sm:text-sm text-[#7A6A5F]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <a
                href="/"
                onClick={(e) => handleLink(e, '/', '#top')}
                className="hover:text-[#6E2220] transition-colors"
              >
                Trang chủ
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <a
                href="/#cam-nang"
                onClick={(e) => handleLink(e, '/', '#cam-nang')}
                className="hover:text-[#6E2220] transition-colors"
              >
                Cẩm nang hành hương
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[#2A1E17] font-medium truncate max-w-[260px] sm:max-w-md" aria-current="page">
              {article.title}
            </li>
          </ol>
        </nav>

        {/* Article Header */}
        <header className="mt-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
            <span>{getArticleCategoryLabel(article.category)}</span>
            <span aria-hidden="true" className="text-[#C9963B]">·</span>
            <span className="inline-flex items-center gap-1 text-[#57473D] tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#965310]" />
              <span>{editorialMeta.readingMinutes} phút đọc</span>
            </span>
            <span aria-hidden="true" className="text-[#C9963B]">·</span>
            <span className="text-[#7A6A5F] font-normal">{sourceChannel}</span>
          </div>

          <h1 className="mt-2.5 font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#2A1E17] leading-tight">
            {article.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#57473D] max-w-[65ch]">
            {article.excerpt}
          </p>
          <div className="mt-5 pt-4 border-t border-[#E4D9C8]">
            <SocialShareBar
              payload={buildArticleSharePayload(article)}
              variant="inline"
              heading="Chia sẻ nhanh"
            />
          </div>
        </header>

        {/* Standardized Video Player + Interactive Timeline Chapters (or Branded Editorial Artwork) */}
        <div className="mt-8">
          {standardizedVideo ? (
            <YouTubeChapterPlayer
              video={standardizedVideo}
              thumbnailUrl={article.thumbnail_url}
              figureLabel={editorialMeta.figureLabel}
              figureCaption={editorialMeta.figureCaption}
            />
          ) : (
            <figure className="space-y-2.5">
              <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#C9963B]/45 bg-[#2A1E17]">
                <EditorialCoverImage
                  thumbnailUrl={article.thumbnail_url}
                  youtubeVideoId={article.youtube_video_id}
                  title={article.title}
                  priority
                />
              </div>
              <figcaption className="text-xs italic text-[#7A6A5F] leading-relaxed">
                {editorialMeta.figureLabel} — {editorialMeta.figureCaption}
              </figcaption>
            </figure>
          )}
        </div>

        {/* Key Practice Takeaways Summary Band */}
        {editorialMeta.keyTakeaways.length > 0 && (
          <aside
            aria-label="Điểm cốt lõi cần nhớ"
            className="mt-8 p-5 sm:p-6 rounded-lg border border-[#E4D9C8] bg-[#F6F0E6]/75"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#965310]">
              Điểm cốt lõi cần ghi nhớ trước khi lên đường
            </p>
            <ul className="mt-3 space-y-2.5 text-sm text-[#2A1E17] leading-relaxed">
              {editorialMeta.keyTakeaways.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-serif text-base font-semibold text-[#B86B1A] tabular-nums shrink-0 leading-snug">
                    0{idx + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </aside>
        )}

        {/* 65ch Museum Editorial Reading Column */}
        <EditorialMarkdown markdown={article.content_markdown} dropCap className="mt-9" />

        {/* Cross-Links to Sacred Site & Itinerary Days */}
        {(linkedSite || article.linked_day_numbers.length > 0) && (
          <div className="mt-10 pt-6 border-t border-[#E4D9C8] space-y-3">
            <p className="text-xs font-medium text-[#965310] tracking-wide">
              Liên kết trực tiếp trong hành trình 12 ngày Đầu Xuân 2027
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {linkedSite && (
                <a
                  href={getSacredSitePathByCode(linkedSite.code)}
                  onClick={(e) => handleLink(e, getSacredSitePathByCode(linkedSite.code))}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-md border border-[#C9963B]/70 bg-[#F2EBE0]/65 text-sm font-medium text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4 text-[#6E2220]" />
                  <span>Trang Thánh tích: {linkedSite.name}</span>
                </a>
              )}

              {article.linked_day_numbers.map((dayNum) => (
                <button
                  key={dayNum}
                  type="button"
                  onClick={() => onJumpToDay(dayNum)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-sm font-medium text-[#6E2220] hover:bg-[#F2EBE0] transition-colors tabular-nums whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Xem lịch trình {getDayLabelFromDayNumber(dayNum)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Bottom 1-Tap Social Share Card */}
        <SocialShareBar
          payload={buildArticleSharePayload(article)}
          heading="Lan tỏa bài viết thiện duyên này"
          subtitle="Chia sẻ nhanh bài viết & video có mốc thời gian đến bạn đạo qua Zalo, Facebook, Messenger hoặc Telegram."
          className="mt-8"
        />

        {/* CTA Banner */}
        <div className="mt-8 p-6 rounded-lg bg-[#F2EBE0]/75 border border-[#E4D9C8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#965310]">
              Đầu Xuân Đinh Mùi 2027 · Đường Về Đất Phật
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#2A1E17]">
              Đăng ký hành hương Ấn Độ – Nepal 12 ngày (02/03 – 14/03/2027)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/#dang-ky"
              onClick={(e) => handleLink(e, '/', '#dang-ky')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
            >
              <span>Ghi danh giữ chỗ</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/#cam-nang"
              onClick={(e) => handleLink(e, '/', '#cam-nang')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] bg-[#FAF7F2] text-sm font-medium text-[#57473D] hover:text-[#2A1E17] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Tất cả cẩm nang</span>
            </a>
          </div>
        </div>

        <DharmaDivider className="my-12" />

        {/* Related Articles with Branded Covers */}
        {relatedArticles.length > 0 && (
          <section>
            <h2 className="font-serif text-2xl font-semibold text-[#2A1E17]">
              Tư liệu cẩm nang liên quan
            </h2>
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((other) => {
                const otherPath = `/cam-nang/${encodeURIComponent(other.slug)}`;
                return (
                  <a
                    key={other.id}
                    href={otherPath}
                    onClick={(e) => handleLink(e, otherPath)}
                    className="group rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] hover:border-[#C9963B] overflow-hidden transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-[16/9] overflow-hidden bg-[#2A1E17]">
                        <EditorialCoverImage
                          thumbnailUrl={other.thumbnail_url}
                          youtubeVideoId={other.youtube_video_id}
                          title={other.title}
                          brandStamp={false}
                          hoverZoom
                        />
                      </div>
                      <div className="p-4">
                        <p className="text-xs font-medium text-[#965310]">
                          {getArticleCategoryLabel(other.category)}
                        </p>
                        <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#2A1E17] group-hover:text-[#6E2220] leading-snug transition-colors">
                          {other.title}
                        </h3>
                        <p className="mt-2 text-xs text-[#57473D] line-clamp-2 leading-relaxed">
                          {other.excerpt}
                        </p>
                      </div>
                    </div>
                    <span className="px-4 pb-4 inline-flex items-center gap-1 text-xs font-medium text-[#6E2220]">
                      <span>Đọc tư liệu</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
