import type {
  AnnouncementEntity,
  ArticleEntity,
  FaqEntity,
  TourEntity,
} from '../domain/entities';
import { buildDefaultItineraryMeta } from '../domain/itineraryDefaults';
import {
  ITINERARY_DAYS,
  PACKAGE_INCLUSIONS,
  SACRED_SITES,
  SITE_INFO,
} from './pilgrimageData';
import { FALLBACK_ARTICLES } from './articlesData';

export const PACKAGE_EXCLUSIONS: string[] = [
  'Phụ thu phòng đơn nếu quý đồng đạo có nhu cầu ở riêng tại khách sạn',
  'Bảo hiểm du lịch cá nhân mở rộng ngoài phạm vi gói đoàn',
  'Chi tiêu mua sắm kỷ niệm, sim điện thoại và tịnh tài cúng dường cá nhân',
  'Tiền bồi dưỡng tùy tâm cho tài xế và nhân sự hỗ trợ địa phương (nếu có)',
];

export const DEPOSIT_POLICY_FALLBACK =
  'Đợt 1 đặt cọc 15.000.000 VNĐ ngay khi xác nhận giữ chỗ để đoàn mua vé máy bay và tiến hành hồ sơ Visa Ấn Độ. Đợt 2 hoàn tất 13.000.000 VNĐ chậm nhất trước ngày khởi hành 15 ngày (trước 15/02/2027). Trường hợp cần đổi ngày hoặc hủy vì lý do bất khả kháng, đoàn sẽ hoàn trả tối đa phần chi phí chưa phát sinh thực tế sau khi trừ lệ phí vé máy bay và visa đã xuất theo quy định hãng hàng không và lãnh sự quán.';

export const FALLBACK_TOUR: TourEntity = {
  id: 'tour-dp26',
  slug: 'hanh-trinh-12-ngay-tro-ve-dat-phat-xuan-2027',
  title: SITE_INFO.heroHeadline,
  subtitle: SITE_INFO.heroSubtitle,
  departure_date: '2027-03-02',
  return_date: '2027-03-14',
  solar_dates_label: SITE_INFO.solarDates,
  lunar_dates_label: SITE_INFO.lunarDates,
  gathering_note: SITE_INFO.departureNote,
  price_vnd: 28_000_000,
  deposit_phase1_vnd: 15_000_000,
  deposit_phase2_vnd: 13_000_000,
  phase2_deadline_days_before: 15,
  max_seats: 30,
  coordinator_name: SITE_INFO.coordinatorName,
  coordinator_phone: SITE_INFO.coordinatorPhoneDisplay,
  inclusions: PACKAGE_INCLUSIONS,
  exclusions: PACKAGE_EXCLUSIONS,
  deposit_policy_markdown: DEPOSIT_POLICY_FALLBACK,
  pdf_url: SITE_INFO.pdfUrl,
  status: 'open',
  updated_at: '2026-12-25T09:00:00Z',
};

export const FALLBACK_ANNOUNCEMENTS: AnnouncementEntity[] = [
  {
    id: 'ann-1',
    title: 'Mở ghi danh đoàn Hành Hương Đầu Xuân Đinh Mùi 2027 (02/03 – 14/03/2027)',
    body: 'Đoàn khởi hành 02/03 – 14/03/2027 (Âm lịch 25/01 – 07/02 Đinh Mùi), tập trung 17h00 ngày 02/03 tại sân bay Tân Sơn Nhất. Chi phí trọn gói 28.000.000 VNĐ (Đợt 1 cọc 15 triệu, Đợt 2 hoàn tất 13 triệu trước 15/02/2027). Quý đồng đạo vui lòng kiểm tra hộ chiếu còn hạn ít nhất đến 02/09/2027.',
    severity: 'info',
    is_pinned: true,
    is_published: true,
    created_at: '2026-12-25T09:00:00Z',
    updated_at: '2026-12-25T09:00:00Z',
  },
];

export const FALLBACK_FAQS: FaqEntity[] = [
  {
    id: 'faq-1',
    question: 'Cô bác lớn tuổi (60–75 tuổi) có tham gia hành trình 12 ngày được không?',
    answer:
      'Hoàn toàn phù hợp. Lịch trình Đầu Xuân Đinh Mùi 2027 được sắp xếp nhịp độ vừa phải, xen kẽ thời gian nghỉ trưa tại chùa và có trọn Ngày 11 tu tập, tri ân và hồi hướng tại Bồ Đề Đạo Tràng. Xe du lịch đưa đón suốt tuyến Ấn Độ – Nepal và trưởng đoàn luôn ưu tiên hỗ trợ cô bác lớn tuổi.',
    sort_order: 1,
    is_published: true,
    updated_at: '2026-12-25T09:00:00Z',
  },
  {
    id: 'faq-2',
    question: 'Đồ ăn chay trên suốt tuyến Ấn Độ – Nepal ra sao, có dễ ăn không?',
    answer:
      'Đoàn tự nấu cơm chay Việt Nam thanh tịnh mỗi ngày (kể cả chuẩn bị cơm chay mang theo dùng trưa vào chặng dài Ngày 05) để hợp khẩu vị, ấm bụng và bảo đảm vệ sinh cho quý đồng đạo, xen kẽ một bữa trải nghiệm nhà hàng chay Ấn Độ chọn lọc vào trưa Ngày 09 trên đường về Varanasi.',
    sort_order: 2,
    is_published: true,
    updated_at: '2026-12-25T09:00:00Z',
  },
  {
    id: 'faq-3',
    question: 'Hộ chiếu còn hạn dưới 6 tháng thì xử lý như thế nào?',
    answer:
      'Theo quy định xuất nhập cảnh Ấn Độ và Nepal, hộ chiếu gốc bắt buộc còn hạn tối thiểu 06 tháng tính từ ngày khởi hành 02/03/2027 (tức còn hạn ít nhất đến ngày 02/09/2027). Nếu hộ chiếu sắp hết hạn, quý đồng đạo vẫn có thể đăng ký giữ chỗ trước, đồng thời cấp đổi hộ chiếu online qua Cổng Dịch vụ công rồi bổ sung ảnh hộ chiếu mới để đoàn nộp Visa.',
    sort_order: 3,
    is_published: true,
    updated_at: '2026-12-25T09:00:00Z',
  },
  {
    id: 'faq-4',
    question: 'Chuyến bay nối chuyến đi New Delhi và về Bangkok có cần lấy lại hành lý không?',
    answer:
      'Chiều đi (02–03/03, SGN → DEL → GAY) khi quá cảnh tại New Delhi, đoàn cần nhận và ký gửi lại hành lý cho chặng nội địa đi Gaya (hướng dẫn viên hỗ trợ trọn vẹn). Chiều về (Chủ Nhật 14/03, GAY → BKK → SGN) nối chuyến 1h40’ tại Bangkok, theo thông tin vé KHÔNG cần lấy và ký gửi lại hành lý.',
    sort_order: 4,
    is_published: true,
    updated_at: '2026-12-25T09:00:00Z',
  },
  {
    id: 'faq-5',
    question: 'Đoàn có hỗ trợ sắp xếp phòng đơn riêng nếu đi một mình không?',
    answer:
      'Tại các tự viện, đoàn sắp xếp phòng nghỉ trang nghiêm theo giới tính (2–4 người/phòng tùy chùa). Tại các đêm nghỉ khách sạn, nếu quý đồng đạo đi một mình nhưng muốn ở phòng đơn riêng hoàn toàn, vui lòng chọn mục Phòng đơn khi đăng ký để Tịnh Thanh báo mức phụ thu thực tế trước khi chốt chỗ.',
    sort_order: 5,
    is_published: true,
    updated_at: '2026-12-25T09:00:00Z',
  },
];

export { FALLBACK_ARTICLES };


export const FALLBACK_PUBLIC_BUNDLE = {
  tour: FALLBACK_TOUR,
  booked_seats: 0,
  remaining_seats: 30,
  phase2_deadline_date: '2027-02-15',
  holy_sites: SACRED_SITES.map((s, idx) => ({
    id: `site-${s.id}`,
    tour_id: 'tour-dp26',
    code: s.id,
    sort_order: idx + 1,
    meaning: s.meaning,
    name: s.name,
    location: s.location,
    country: s.country,
    short_desc: s.shortDesc,
    spiritual_note: s.spiritualNote,
    practice_highlights: s.practiceHighlights,
    itinerary_days_label: s.itineraryDays,
    image_url: s.image,
    image_alt: s.imageAlt,
  })),
  itinerary_days: ITINERARY_DAYS.map((d, idx) => ({
    id: d.id,
    tour_id: 'tour-dp26',
    day_number: idx + 1,
    day_label: d.dayLabel,
    date_label: d.dateLabel,
    weekday: d.weekday,
    title: d.title,
    location_tag: d.locationTag,
    distance_or_route: d.distanceOrRoute ?? null,
    region: d.region,
    accommodation: d.accommodation ?? null,
    meal_note: d.mealNote ?? null,
    summary: d.summary,
    events: d.events,
    footnote: d.footnote ?? null,
    highlight_site_code: d.highlightSiteId ?? null,
  })),
  itinerary_meta: buildDefaultItineraryMeta('tour-dp26'),
  announcements: FALLBACK_ANNOUNCEMENTS,
  faqs: FALLBACK_FAQS,
  articles: FALLBACK_ARTICLES.map(({ content_markdown: _omitted, ...summary }) => summary),
  turnstile_site_key: '',
};

export function getFallbackArticleBySlug(slug: string): ArticleEntity | null {
  return FALLBACK_ARTICLES.find((a) => a.slug === slug) ?? null;
}

export function getDayIdFromDayNumber(dayNumber: number): string {
  return `day-${dayNumber}`;
}

export function getDayLabelFromDayNumber(dayNumber: number): string {
  return dayNumber === 0 ? 'Khởi hành' : `Ngày ${String(dayNumber).padStart(2, '0')}`;
}
