import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, MessageCircle, Phone } from 'lucide-react';
import type { FaqEntity } from '../domain/entities';
import { SITE_INFO } from '../data/pilgrimageData';

interface FaqSectionProps {
  faqs: FaqEntity[];
}

export function FaqSection({ faqs }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  if (faqs.length === 0) return null;

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(SITE_INFO.coordinatorPhoneRaw);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 2200);
    } catch {
      setCopiedPhone(false);
    }
  };

  return (
    <section
      id="hoi-dap"
      className="py-14 sm:py-20 lg:py-24 bg-[#F2EBE0]/65 border-y border-[#E4D9C8]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left Column: Calm Editorial Intro & Direct Help */}
          <div className="lg:col-span-4">
            <p className="text-xs sm:text-sm font-medium text-[#965310] tracking-wide">
              Giải Đáp Thắc Mắc Thường Gặp
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#2A1E17] leading-tight">
              An tâm trước ngày lên đường về Đất Phật
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#57473D] leading-relaxed">
              Những câu hỏi thiết thực nhất từ các cô bác lớn tuổi và gia đình lần đầu hành hương
              Ấn Độ – Nepal.
            </p>

            <div className="mt-6 pt-5 border-t border-[#E4D9C8] space-y-2.5 text-sm">
              <p className="text-xs text-[#7A6A5F]">Còn băn khoăn riêng về sức khỏe hay hộ chiếu?</p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`tel:${SITE_INFO.coordinatorPhoneRaw}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-md bg-[#FAF7F2] border border-[#E4D9C8] text-xs sm:text-sm font-medium text-[#2A1E17] hover:border-[#B86B1A] transition-colors tabular-nums whitespace-nowrap"
                >
                  <Phone className="w-3.5 h-3.5 text-[#6E2220]" />
                  <span>{SITE_INFO.coordinatorPhoneDisplay}</span>
                </a>
                <a
                  href={SITE_INFO.zaloUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-md bg-[#FAF7F2] border border-[#E4D9C8] text-xs sm:text-sm font-medium text-[#6E2220] hover:border-[#6E2220] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Hỏi qua Zalo</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] rounded-md bg-[#FAF7F2] border border-[#E4D9C8] text-xs font-medium text-[#57473D] hover:text-[#2A1E17] hover:border-[#C9963B] transition-colors whitespace-nowrap"
                >
                  {copiedPhone ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#6E2220]" />
                      <span>Đã chép số</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Chép số Zalo</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Accessible 5-Question Accordion */}
          <div className="lg:col-span-8 bg-[#FAF7F2] rounded-lg border border-[#E4D9C8] divide-y divide-[#E4D9C8]">
            {faqs.map((faq, idx) => {
              const isOpen = openId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : faq.id)}
                    className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-start justify-between gap-4 hover:bg-[#F2EBE0]/45 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#B86B1A]"
                  >
                    <span className="flex items-baseline gap-3 min-w-0">
                      <span className="text-xs font-medium text-[#965310] tabular-nums shrink-0">
                        0{idx + 1}.
                      </span>
                      <span className="font-serif text-lg sm:text-xl font-semibold text-[#2A1E17] leading-snug">
                        {faq.question}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-0.5 w-8 h-8 rounded flex items-center justify-center text-[#7A6A5F] shrink-0"
                    >
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#6E2220]" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-5 sm:pb-6 pl-11 sm:pl-12 text-sm sm:text-[15px] text-[#57473D] leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
