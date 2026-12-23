import { LotusMark } from './BuddhistMotifs';
import { SITE_INFO } from '../data/pilgrimageData';

interface FooterProps {
  onOpenAdminModal: () => void;
}

export function Footer({ onOpenAdminModal }: FooterProps) {
  return (
    <footer className="bg-[#4A1715] text-[#F2EBE0] border-t border-[#6E2220]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#FAF7F2]/15">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <a
              href="#top"
              className="inline-flex items-center gap-2.5 font-serif text-2xl font-semibold text-[#FAF7F2]"
            >
              <LotusMark className="w-6 h-6 text-[#DFB262]" />
              <span>{SITE_INFO.brandName}</span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-[#E7DAC9] max-w-md">
              Cổng thông tin chính thức hành trình tâm linh 12 ngày trở về Đất Phật Ấn Độ – Nepal,
              chiêm bái Tứ Động Tâm ({SITE_INFO.solarDates}).
            </p>
            <p className="mt-3 text-xs tracking-wide text-[#DFB262]">
              Tên miền chính thức: {SITE_INFO.domain}
            </p>
          </div>

          {/* Navigation Mirror */}
          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#DFB262]">
              Mục lục hành trình
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#E7DAC9]">
              <li>
                <a href="#tu-dong-tam" className="hover:text-white transition-colors">
                  Tứ Động Tâm
                </a>
              </li>
              <li>
                <a href="#lich-trinh" className="hover:text-white transition-colors">
                  Lịch trình 12 ngày
                </a>
              </li>
              <li>
                <a href="#chi-phi" className="hover:text-white transition-colors">
                  Chi phí trọn gói
                </a>
              </li>
              <li>
                <a href="#chuan-bi" className="hover:text-white transition-colors">
                  Lưu ý & hành trang
                </a>
              </li>
              <li>
                <a href="#nhat-ky-doan" className="hover:text-white transition-colors">
                  Nhật ký & thông báo đoàn
                </a>
              </li>
              <li>
                <a
                  href={SITE_INFO.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Tài liệu hành trình (PDF)
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#DFB262]">
              Chỉ dẫn & hỗ trợ đồng đạo
            </h3>
            <p className="mt-3 text-sm text-[#FAF7F2] font-medium">
              Phụ trách: {SITE_INFO.coordinatorName}
            </p>
            <p className="mt-1 text-base font-semibold text-[#DFB262] tabular-nums">
              <a href={`tel:${SITE_INFO.coordinatorPhoneRaw}`} className="hover:underline">
                {SITE_INFO.coordinatorPhoneDisplay}
              </a>
            </p>
            <p className="mt-1.5 text-xs text-[#E7DAC9]/85 leading-relaxed">
              Điện thoại · Zalo hỗ trợ tư vấn chương trình, thủ tục visa Ấn Độ (1 năm) & Nepal.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#E7DAC9]/75">
          <p>© 2026 {SITE_INFO.brandName} · {SITE_INFO.domain}</p>
          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              Hành trình Ấn Độ – Nepal ({SITE_INFO.solarDates})
            </span>
            <button
              type="button"
              onClick={onOpenAdminModal}
              className="text-[#DFB262] hover:text-white underline underline-offset-4 transition-colors"
            >
              Quản trị (Admin)
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
