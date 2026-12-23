import { ArrowDownRight, FileText, Phone } from 'lucide-react';
import { OVERVIEW_PILLARS, SITE_INFO } from '../data/pilgrimageData';
import { ResilientImage } from './BuddhistMotifs';

export function HeroSection() {
  return (
    <section id="top" className="pt-8 pb-14 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Intro Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Column: Sacred Typography & Primary Action */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs sm:text-sm font-medium tracking-wide text-[#965310] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{SITE_INFO.programTitle}</span>
                <span aria-hidden="true" className="text-[#C9963B]">·</span>
                <span className="text-[#7A6A5F]">{SITE_INFO.domain}</span>
              </p>

              <h1
                className="mt-4 font-serif font-semibold text-[#2A1E17] tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.35rem, 4.4vw, 3.85rem)' }}
              >
                {SITE_INFO.heroHeadline}
              </h1>

              {/* Quiet Unboxed Key Trip Metadata */}
              <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm sm:text-base text-[#57473D] tabular-nums">
                <span className="font-semibold text-[#6E2220]">{SITE_INFO.solarDates}</span>
                <span aria-hidden="true" className="text-[#C9963B]">·</span>
                <span>{SITE_INFO.lunarDates}</span>
                <span aria-hidden="true" className="text-[#C9963B]">·</span>
                <span className="font-semibold text-[#2A1E17]">
                  Trọn gói {SITE_INFO.priceFormatted}
                </span>
              </div>

              {/* Opening Vow Pull Quote */}
              <blockquote className="mt-7 py-5 border-y border-[#E4D9C8] font-serif italic text-lg sm:text-xl leading-relaxed text-[#3F2F26]">
                {SITE_INFO.openingVow}
              </blockquote>
            </div>

            {/* Action Area: One primary CTA + quiet utility links */}
            <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-4">
              <a
                href="#dang-ky"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-md bg-[#6E2220] text-[#FAF7F2] text-sm sm:text-base font-medium hover:bg-[#551917] transition-colors duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86B1A]"
              >
                <span>Đăng ký hành hương</span>
                <ArrowDownRight className="w-4 h-4 shrink-0" />
              </a>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <a
                  href={SITE_INFO.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 py-2.5 min-h-[44px] text-sm font-medium text-[#6E2220] hover:text-[#965310] underline underline-offset-4 decoration-[#C9963B]/70 transition-colors whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Xem bản in PDF</span>
                </a>

                <a
                  href={`tel:${SITE_INFO.coordinatorPhoneRaw}`}
                  className="inline-flex items-center gap-2 py-2.5 min-h-[44px] text-sm font-medium text-[#57473D] hover:text-[#2A1E17] transition-colors whitespace-nowrap tabular-nums"
                >
                  <Phone className="w-4 h-4 text-[#B86B1A] shrink-0" />
                  <span>
                    {SITE_INFO.coordinatorName}: {SITE_INFO.coordinatorPhoneDisplay}
                  </span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Dominant Sacred Focal Visual */}
          <div className="lg:col-span-6 flex flex-col">
            <figure className="flex-1 flex flex-col">
              <div className="relative flex-1 overflow-hidden rounded-lg border border-[#E4D9C8] bg-[#F2EBE0] aspect-[16/10] lg:aspect-auto lg:min-h-[390px]">
                <ResilientImage
                  src={SITE_INFO.heroImage}
                  alt="Đại tháp Mahabodhi và cội Bồ Đề trong ánh bình minh tại Bodh Gaya, Ấn Độ"
                  fallbackTitle="Đại Tháp Mahabodhi · Bồ Đề Đạo Tràng"
                  priority
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2A1E17]/75 via-[#2A1E17]/25 to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-4 text-[#FAF7F2]">
                  <div>
                    <p className="font-serif text-lg sm:text-xl font-medium leading-tight">
                      Bồ Đề Đạo Tràng · Bodh Gaya
                    </p>
                    <p className="text-xs text-[#FAF7F2]/85 mt-0.5">
                      Ấn Độ – Nepal · Chiêm bái Tứ Động Tâm
                    </p>
                  </div>
                </div>
              </div>
              <figcaption className="mt-2.5 text-xs font-serif italic text-[#7A6A5F] flex items-center justify-between gap-4">
                <span>Ánh bình minh tại Đại tháp Mahabodhi và cội Bồ Đề thiêng.</span>
                <span className="shrink-0 not-italic font-sans tabular-nums">
                  {SITE_INFO.departureNote}
                </span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Full-Width 4-Column Operational Summary Strip */}
        <div className="mt-12 sm:mt-16 pt-8 border-t border-[#E4D9C8]">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {OVERVIEW_PILLARS.map((pillar, idx) => (
              <div
                key={pillar.value}
                className={`${
                  idx > 0 ? 'lg:border-l lg:border-[#E4D9C8] lg:pl-7' : ''
                } flex flex-col`}
              >
                <dt className="text-xs font-medium text-[#965310] tracking-wide">
                  0{idx + 1}. {pillar.title}
                </dt>
                <dd className="mt-1.5 font-serif text-2xl sm:text-3xl font-semibold text-[#2A1E17] tabular-nums">
                  {pillar.value}
                </dd>
                <p className="mt-2 text-sm leading-relaxed text-[#57473D]">{pillar.detail}</p>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
