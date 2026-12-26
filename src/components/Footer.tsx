import type { TourEntity } from '../domain/entities';
import { LotusMark } from './BuddhistMotifs';
import { SITE_INFO } from '../data/pilgrimageData';

interface FooterProps {
  tour?: TourEntity;
  onNavigate: (path: string, hash?: string) => void;
}

export function Footer({ tour, onNavigate }: FooterProps) {
  const coordinatorName = tour?.coordinator_name || SITE_INFO.coordinatorName;
  const coordinatorPhoneDisplay = tour?.coordinator_phone || SITE_INFO.coordinatorPhoneDisplay;
  const coordinatorPhoneRaw =
    coordinatorPhoneDisplay.replace(/[^\d+]/g, '') || SITE_INFO.coordinatorPhoneRaw;
  const solarDates = tour?.solar_dates_label || SITE_INFO.solarDates;

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, path: string, hash?: string) => {
    e.preventDefault();
    onNavigate(path, hash);
  };

  return (
    <footer className="bg-[#4A1715] text-[#F2EBE0] border-t border-[#6E2220] pb-20 md:pb-0">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#FAF7F2]/15">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/', '#top')}
              className="inline-flex items-center gap-2.5 font-serif text-2xl font-semibold text-[#FAF7F2]"
            >
              <LotusMark className="w-6 h-6 text-[#DFB262]" />
              <span>{SITE_INFO.brandName}</span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-[#E7DAC9] max-w-md">
              Cổng thông tin chính thức hành trình tâm linh trở về Đất Phật Ấn Độ – Nepal,
              chiêm bái Tứ Động Tâm ({solarDates}).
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
                <a
                  href="/#tu-dong-tam"
                  onClick={(e) => handleLink(e, '/', '#tu-dong-tam')}
                  className="hover:text-white transition-colors"
                >
                  Tứ Động Tâm
                </a>
              </li>
              <li>
                <a
                  href="/#lich-trinh"
                  onClick={(e) => handleLink(e, '/', '#lich-trinh')}
                  className="hover:text-white transition-colors"
                >
                  Lịch trình 12 ngày
                </a>
              </li>
              <li>
                <a
                  href="/#chi-phi"
                  onClick={(e) => handleLink(e, '/', '#chi-phi')}
                  className="hover:text-white transition-colors"
                >
                  Chi phí &amp; chính sách
                </a>
              </li>
              <li>
                <a
                  href="/#cam-nang"
                  onClick={(e) => handleLink(e, '/', '#cam-nang')}
                  className="hover:text-white transition-colors"
                >
                  Cẩm nang &amp; video
                </a>
              </li>
              <li>
                <a
                  href="/#hoi-dap"
                  onClick={(e) => handleLink(e, '/', '#hoi-dap')}
                  className="hover:text-white transition-colors"
                >
                  Hỏi đáp thường gặp
                </a>
              </li>
              <li>
                <a
                  href="/tra-cuu"
                  onClick={(e) => handleLink(e, '/tra-cuu')}
                  className="hover:text-white transition-colors"
                >
                  Tra cứu hồ sơ giữ chỗ
                </a>
              </li>
              <li>
                <a
                  href="/#nhan-lich-trinh"
                  onClick={(e) => handleLink(e, '/', '#nhan-lich-trinh')}
                  className="hover:text-white transition-colors"
                >
                  Nhận lịch trình qua email
                </a>
              </li>
              <li>
                <a
                  href="/lich-trinh-pdf"
                  onClick={(e) => handleLink(e, '/lich-trinh-pdf')}
                  className="hover:text-white transition-colors"
                >
                  Tải lịch trình (PDF)
                </a>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold tracking-wider text-[#DFB262]">
              Chỉ dẫn &amp; hỗ trợ đồng đạo
            </h3>
            <p className="mt-3 text-sm text-[#FAF7F2] font-medium">
              Phụ trách: {coordinatorName}
            </p>
            <p className="mt-1 text-base font-semibold text-[#DFB262] tabular-nums">
              <a href={`tel:${coordinatorPhoneRaw}`} className="hover:underline">
                {coordinatorPhoneDisplay}
              </a>
            </p>
            <p className="mt-1.5 text-xs text-[#E7DAC9]/85 leading-relaxed">
              Điện thoại · Zalo hỗ trợ tư vấn chương trình, thủ tục visa Ấn Độ (1 năm) &amp; Nepal.
            </p>
            <div className="mt-5 pt-4 border-t border-[#FAF7F2]/15">
              <p className="text-[11px] font-semibold tracking-wider text-[#DFB262]">
                Trang Tứ Động Tâm
              </p>
              <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-[#E7DAC9]">
                <li>
                  <a
                    href="/thanh-tich/bo-de-dao-trang"
                    onClick={(e) => handleLink(e, '/thanh-tich/bo-de-dao-trang')}
                    className="hover:text-white transition-colors"
                  >
                    Bồ Đề Đạo Tràng
                  </a>
                </li>
                <li>
                  <a
                    href="/thanh-tich/vuon-loc-uyen"
                    onClick={(e) => handleLink(e, '/thanh-tich/vuon-loc-uyen')}
                    className="hover:text-white transition-colors"
                  >
                    Vườn Lộc Uyển
                  </a>
                </li>
                <li>
                  <a
                    href="/thanh-tich/cau-thi-na"
                    onClick={(e) => handleLink(e, '/thanh-tich/cau-thi-na')}
                    className="hover:text-white transition-colors"
                  >
                    Câu Thi Na
                  </a>
                </li>
                <li>
                  <a
                    href="/thanh-tich/lam-ty-ni"
                    onClick={(e) => handleLink(e, '/thanh-tich/lam-ty-ni')}
                    className="hover:text-white transition-colors"
                  >
                    Lâm Tỳ Ni
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-6 space-y-3 text-xs text-[#E7DAC9]/75">
          <p className="text-center text-[11px] sm:text-xs font-medium tracking-[0.14em] text-[#DFB262]">
            NAM MÔ BỔN SƯ THÍCH CA MÂU NI PHẬT · NAM MÔ A DI ĐÀ PHẬT
          </p>
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-[#FAF7F2]/10">
            <p>© 2027 {SITE_INFO.brandName} · {SITE_INFO.domain}</p>
            <span className="tabular-nums">
              Hành trình Đầu Xuân Ấn Độ – Nepal ({solarDates})
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
