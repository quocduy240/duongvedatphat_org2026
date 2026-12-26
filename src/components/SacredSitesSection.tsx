import { useState, useEffect } from 'react';
import { ArrowRight, BookOpen, MapPin, PlayCircle, X } from 'lucide-react';
import type { HolySiteEntity } from '../domain/entities';
import { getSacredSitePathByCode } from '../domain/seo';
import { ROUTE_STOPS, SITE_INFO } from '../data/pilgrimageData';
import { FALLBACK_PUBLIC_BUNDLE } from '../data/publicContentFallback';
import type { PublicArticleSummary } from '../lib/publicApi';
import { DharmaDivider, ResilientImage } from './BuddhistMotifs';

interface SacredSitesSectionProps {
  holySites: HolySiteEntity[];
  articles: PublicArticleSummary[];
  onSelectSiteItinerary: (siteCode: string) => void;
  onOpenArticle: (slug: string) => void;
  onOpenSacredSitePage?: (path: string) => void;
}

export function SacredSitesSection({
  holySites,
  articles,
  onSelectSiteItinerary,
  onOpenArticle,
  onOpenSacredSitePage,
}: SacredSitesSectionProps) {
  const sites = holySites.length > 0 ? holySites : FALLBACK_PUBLIC_BUNDLE.holy_sites;
  const [activeSite, setActiveSite] = useState<HolySiteEntity | null>(null);

  useEffect(() => {
    if (!activeSite) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveSite(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeSite]);

  const relatedArticles = activeSite
    ? articles.filter((a) => a.linked_holy_site_code === activeSite.code)
    : [];

  return (
    <section
      id="tu-dong-tam"
      className="py-14 sm:py-20 lg:py-24 bg-[#F2EBE0]/65 border-y border-[#E4D9C8]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="max-w-2xl">
          <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
            Tứ Động Tâm · Bốn Thánh Tích Chính
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold text-[#2A1E17] leading-tight">
            Bốn miền đất thiêng lưu dấu chân Đức Thế Tôn
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#57473D]">
            Trong kinh Đại Bát Niết Bàn, Đức Phật dạy có bốn nơi người con Phật với tâm tín thành nên
            một lần tìm về chiêm bái: nơi Đản Sinh, Thành Đạo, Chuyển Pháp Luân và Nhập Niết Bàn.
          </p>
        </div>

        {/* 2x2 Curatorial Grid of the Four Sacred Sites — Compact 16:10 Framing */}
        <div className="mt-9 sm:mt-11 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {sites.map((site) => {
            const siteArticlesCount = articles.filter(
              (a) => a.linked_holy_site_code === site.code
            ).length;
            const orderLabel = String(site.sort_order).padStart(2, '0');

            return (
              <article
                key={site.id}
                className="group bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] overflow-hidden flex flex-col transition-colors duration-200 hover:border-[#C9963B]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#EBE2D3]">
                  <ResilientImage
                    src={site.image_url}
                    alt={site.image_alt}
                    fallbackTitle={site.name}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#2A1E17]/70 to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#FAF7F2]">
                    <span className="font-medium tracking-wide">
                      {orderLabel} · {site.meaning}
                    </span>
                    <span className="text-[#FAF7F2]/90">{site.location}</span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif text-2xl sm:text-[1.75rem] font-semibold text-[#2A1E17] leading-snug">
                      <a
                        href={getSacredSitePathByCode(site.code)}
                        onClick={(e) => {
                          if (onOpenSacredSitePage) {
                            e.preventDefault();
                            onOpenSacredSitePage(getSacredSitePathByCode(site.code));
                          }
                        }}
                        className="hover:text-[#6E2220] transition-colors"
                      >
                        {site.name}
                      </a>
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#57473D]">
                      {site.short_desc}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#E4D9C8] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#7A6A5F] tabular-nums">
                      Lịch viếng: {site.itinerary_days_label}
                      {siteArticlesCount > 0 ? ` · ${siteArticlesCount} tư liệu` : ''}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveSite(site)}
                        className="min-h-[40px] py-1.5 text-xs font-medium text-[#7A6A5F] hover:text-[#2A1E17] transition-colors whitespace-nowrap"
                      >
                        Xem nhanh
                      </button>
                      <a
                        href={getSacredSitePathByCode(site.code)}
                        onClick={(e) => {
                          if (onOpenSacredSitePage) {
                            e.preventDefault();
                            onOpenSacredSitePage(getSacredSitePathByCode(site.code));
                          }
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[40px] py-1.5 text-sm font-medium text-[#6E2220] hover:text-[#965310] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
                      >
                        <span>Chi tiết thánh tích</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </a>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <DharmaDivider className="my-12 sm:my-16" />

        {/* Cross-Border Route & Ganges Dawn Rest Band */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 overflow-hidden rounded-lg border border-[#E4D9C8] bg-[#EBE2D3] aspect-[16/9] lg:aspect-auto">
            <ResilientImage
              src={SITE_INFO.gangesImage}
              alt="Đoàn hành hương đi thuyền đón bình minh trên dòng sông Hằng tại Varanasi, Ấn Độ"
              fallbackTitle="Bình Minh Trên Dòng Sông Hằng"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] p-5 sm:p-7">
            <div>
              <p className="text-xs font-medium text-[#965310] tracking-wide">
                Cung đường xuyên biên giới Ấn Độ – Nepal
              </p>
              <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17] leading-snug">
                Lộ trình khép kín 11 điểm dừng tâm linh
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#57473D]">
                Hành trình nối liền các thánh tích cổ xưa vùng Bihar, Uttar Pradesh và thung lũng
                Lâm Tỳ Ni dưới chân dãy Hy Mã Lạp Sơn, kết hợp đón bình minh trên sông Hằng vào
                sáng Ngày 10.
              </p>

              {/* Structured route path — clean editorial list, zero pills */}
              <ol className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#2A1E17]">
                {ROUTE_STOPS.map((stop, index) => (
                  <li
                    key={`${stop.name}-${index}`}
                    className="flex items-baseline gap-2 py-1 border-b border-[#E4D9C8]/70"
                  >
                    <span className="text-xs text-[#965310] tabular-nums shrink-0">
                      {String(index + 1).padStart(2, '0')}.
                    </span>
                    <span className={stop.sacred ? 'font-semibold text-[#6E2220]' : 'text-[#57473D]'}>
                      {stop.name}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E4D9C8] flex items-center justify-between text-xs text-[#7A6A5F]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#B86B1A]" />
                Chữ đỏ đậm là 4 Thánh tích Tứ Động Tâm
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sacred Site Detail Modal — Fixed Inner Scroll Pane (Zero Corner Clipping) */}
      {activeSite && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sacred-site-modal-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2A1E17]/65 backdrop-blur-[2px] p-0 sm:p-6"
          onClick={() => setActiveSite(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden bg-[#FAF7F2] rounded-t-xl sm:rounded-xl border border-[#E4D9C8]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fixed Top Image Header */}
            <div className="relative aspect-[16/9] shrink-0 bg-[#EBE2D3]">
              <ResilientImage
                src={activeSite.image_url}
                alt={activeSite.image_alt}
                fallbackTitle={activeSite.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                aria-label="Đóng thông tin thánh tích"
                onClick={() => setActiveSite(null)}
                className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#2A1E17]/80 text-[#FAF7F2] flex items-center justify-center hover:bg-[#2A1E17] transition-colors focus-visible:outline-2 focus-visible:outline-[#FAF7F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Clean Scrollable Body Pane */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7">
              <p className="text-xs font-medium text-[#965310]">
                {String(activeSite.sort_order).padStart(2, '0')} · Thánh tích {activeSite.meaning} ·{' '}
                {activeSite.location}
              </p>
              <h3
                id="sacred-site-modal-title"
                className="mt-1.5 font-serif text-3xl font-semibold text-[#2A1E17]"
              >
                {activeSite.name}
              </h3>

              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#3F2F26]">
                {activeSite.spiritual_note}
              </p>

              <div className="mt-6 pt-5 border-t border-[#E4D9C8]">
                <h4 className="text-sm font-semibold text-[#2A1E17]">
                  Thời khóa chiêm bái trong hành trình ({activeSite.itinerary_days_label})
                </h4>
                <ul className="mt-3 space-y-2.5 text-sm text-[#57473D]">
                  {activeSite.practice_highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#B86B1A] shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* 2-way Cross-Links to Cẩm nang Articles & Videos */}
              {relatedArticles.length > 0 && (
                <div className="mt-6 pt-5 border-t border-[#E4D9C8]">
                  <h4 className="text-sm font-semibold text-[#2A1E17] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#965310]" />
                    <span>Tư liệu &amp; video liên quan về {activeSite.name}</span>
                  </h4>
                  <ul className="mt-3 divide-y divide-[#E4D9C8]/75 border-y border-[#E4D9C8]/75">
                    {relatedArticles.map((art) => (
                      <li key={art.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSite(null);
                            onOpenArticle(art.slug);
                          }}
                          className="w-full py-3 text-left flex items-center justify-between gap-3 group hover:bg-[#F2EBE0]/50 px-2 -mx-2 rounded transition-colors"
                        >
                          <span className="flex items-start gap-2.5 min-w-0">
                            <PlayCircle className="w-4 h-4 text-[#6E2220] shrink-0 mt-0.5" />
                            <span className="text-sm font-medium text-[#2A1E17] group-hover:text-[#6E2220] leading-snug">
                              {art.title}
                            </span>
                          </span>
                          <ArrowRight className="w-4 h-4 text-[#7A6A5F] group-hover:text-[#6E2220] shrink-0" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-7 pt-5 border-t border-[#E4D9C8] flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
                <a
                  href={getSacredSitePathByCode(activeSite.code)}
                  onClick={(e) => {
                    if (onOpenSacredSitePage) {
                      e.preventDefault();
                      const path = getSacredSitePathByCode(activeSite.code);
                      setActiveSite(null);
                      onOpenSacredSitePage(path);
                    }
                  }}
                  className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-md border border-[#E4D9C8] text-sm font-medium text-[#2A1E17] hover:bg-[#F2EBE0] transition-colors whitespace-nowrap"
                >
                  Mở trang riêng về {activeSite.name}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const siteCode = activeSite.code;
                    setActiveSite(null);
                    onSelectSiteItinerary(siteCode);
                  }}
                  className="px-5 py-2.5 min-h-[44px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm font-medium hover:bg-[#551917] transition-colors whitespace-nowrap"
                >
                  Xem lịch trình tại {activeSite.name}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
