import { CalendarCheck, MessageCircle, Phone } from 'lucide-react';
import { SITE_INFO } from '../data/pilgrimageData';

interface MobileStickyBarProps {
  onClickRegister: () => void;
}

export function MobileStickyBar({ onClickRegister }: MobileStickyBarProps) {
  return (
    <div
      role="region"
      aria-label="Hỗ trợ nhanh hành hương"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-t border-[#E4D9C8] px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-3 gap-2">
        <a
          href={`tel:${SITE_INFO.coordinatorPhoneRaw}`}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-md border border-[#E4D9C8] bg-[#F2EBE0]/75 text-xs font-semibold text-[#2A1E17] active:bg-[#E4D9C8]"
        >
          <Phone className="w-4 h-4 text-[#6E2220] shrink-0" />
          <span>Gọi ngay</span>
        </a>

        <a
          href={SITE_INFO.zaloUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-md border border-[#6E2220]/40 bg-[#FAF7F2] text-xs font-semibold text-[#6E2220] active:bg-[#6E2220]/10"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span>Nhắn Zalo</span>
        </a>

        <button
          type="button"
          onClick={onClickRegister}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] rounded-md bg-[#6E2220] text-xs font-semibold text-[#FAF7F2] active:bg-[#551917]"
        >
          <CalendarCheck className="w-4 h-4 shrink-0" />
          <span>Giữ chỗ</span>
        </button>
      </div>
    </div>
  );
}
