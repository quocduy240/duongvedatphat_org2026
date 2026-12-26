import { Fragment, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ExternalLink,
  MapPin,
  Play,
} from 'lucide-react';
import type { ArticleEntity, HolySiteEntity } from '../domain/entities';
import { getSacredSitePathByCode } from '../domain/seo';
import {
  getDayLabelFromDayNumber,
  getFallbackArticleBySlug,
} from '../data/publicContentFallback';
import {
  fetchPublicArticleBySlug,
  getArticleCategoryLabel,
  type PublicArticleSummary,
} from '../lib/publicApi';
import { buildArticleSharePayload } from '../lib/socialShare';
import { DharmaDivider, LotusMark } from './BuddhistMotifs';
import { SocialShareBar } from './SocialShareBar';

interface ArticleDetailPageProps {
  slug: string;
  holySites: HolySiteEntity[];
  allArticles: PublicArticleSummary[];
  onNavigate: (path: string, hash?: string) => void;
  onJumpToDay: (dayNumber: number) => void;
  onArticleLoaded?: (article: ArticleEntity | null) => void;
}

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
  const [playVideo, setPlayVideo] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setPlayVideo(false);
    setThumbFailed(false);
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
          <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
            {getArticleCategoryLabel(article.category)} · {sourceChannel}
          </p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold text-[#2A1E17] leading-tight">
            {article.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#57473D] max-w-prose">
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

        {/* Click-to-Load Privacy-First Video Player */}
        {article.youtube_video_id && (
          <div className="mt-8">
            <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-[#E4D9C8] bg-[#1C1410]">
              {playVideo ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${article.youtube_video_id}?autoplay=1&rel=0`}
                  title={article.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setPlayVideo(true)}
                  className="group relative w-full h-full block text-left focus-visible:outline-2 focus-visible:outline-[#B86B1A]"
                >
                  {thumbFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#4A1715] via-[#6E2220] to-[#8C4D17] text-[#FAF7F2] p-6 text-center">
                      <LotusMark className="w-10 h-10 text-[#DFB262] mb-2 opacity-90" />
                      <p className="font-serif text-lg font-medium max-w-md">{article.title}</p>
                    </div>
                  ) : (
                    <img
                      src={`https://i.ytimg.com/vi/${article.youtube_video_id}/hqdefault.jpg`}
                      alt={`Ảnh video tư liệu: ${article.title}`}
                      referrerPolicy="no-referrer"
                      onError={() => setThumbFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-[#2A1E17]/40 group-hover:bg-[#2A1E17]/30 transition-colors flex flex-col items-center justify-center gap-3 p-4 text-center">
                    <span className="w-16 h-16 rounded-full bg-[#6E2220] text-[#FAF7F2] flex items-center justify-center border-2 border-[#FAF7F2]/50 group-hover:scale-105 transition-transform">
                      <Play className="w-7 h-7 fill-current ml-1" />
                    </span>
                    <span className="text-xs sm:text-sm font-medium text-[#FAF7F2] bg-[#2A1E17]/75 px-4 py-1.5 rounded">
                      Nhấn để phát video tư liệu
                    </span>
                  </div>
                </button>
              )}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#7A6A5F]">
              <span>Nguồn trích dẫn: {sourceChannel}</span>
              {article.source_url && (
                <a
                  href={article.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#6E2220] hover:underline font-medium"
                >
                  <span>Xem bản gốc trên YouTube</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* 65ch Editorial Reading Column */}
        <div className="mt-8 space-y-5 text-base leading-relaxed text-[#3F2F26] max-w-prose">
          {article.content_markdown.split(/\n\n+/).map((paragraph, idx) => (
            <Fragment key={idx}>
              <p>{renderInlineMarkdown(paragraph.trim())}</p>
            </Fragment>
          ))}
        </div>

        {/* Cross-Links to Sacred Site & Itinerary Days */}
        {(linkedSite || article.linked_day_numbers.length > 0) && (
          <div className="mt-10 pt-6 border-t border-[#E4D9C8] space-y-3">
            <p className="text-xs font-medium text-[#965310] tracking-wide">
              Liên kết trực tiếp trong hành trình 12 ngày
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
          subtitle="Chia sẻ nhanh bài viết & video tư liệu đến bạn đạo qua Zalo, Facebook, Messenger hoặc Telegram."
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

        {/* Related Articles */}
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
                    className="group p-4 rounded-lg bg-[#FAF7F2] border border-[#E4D9C8] hover:border-[#C9963B] transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-xs font-medium text-[#965310]">
                        {getArticleCategoryLabel(other.category)}
                      </p>
                      <h3 className="mt-1.5 font-serif text-lg font-semibold text-[#2A1E17] group-hover:text-[#6E2220] leading-snug transition-colors">
                        {other.title}
                      </h3>
                      <p className="mt-2 text-xs text-[#57473D] line-clamp-3 leading-relaxed">
                        {other.excerpt}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#6E2220]">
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
