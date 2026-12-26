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

export const FALLBACK_ARTICLES: ArticleEntity[] = [
  {
    id: 'art-6',
    slug: 'ket-noi-bo-de-dao-trang-lumbini',
    title: 'Kết nối hai Thánh địa: Bồ Đề Đạo Tràng & Lâm Tỳ Ni',
    excerpt:
      'Buổi chia sẻ trực tuyến kết nối hai ngôi An Việt Nam Phật Quốc Tự tại Ấn Độ và Nepal — tư liệu nhập môn ấm áp cho người lần đầu về đất Phật.',
    content_markdown:
      'Đối với nhiều quý đồng đạo lần đầu đặt chân đến Ấn Độ và Nepal, việc hình dung sự kết nối giữa nơi Đức Phật Đản Sinh (Lâm Tỳ Ni) và nơi Đức Phật Thành Đạo (Bồ Đề Đạo Tràng) giúp hành trình trở nên gần gũi và sâu sắc hơn.\n\nQua buổi chia sẻ từ hai ngôi An Việt Nam Phật Quốc Tự, người hành hương cảm nhận rõ tấm lòng tiếp đón ấm áp của chư Tăng và nét văn hóa Việt thanh tịnh giữa lòng xứ Phật.\n\n**Video tư liệu:** Kết nối trực tuyến hai Thánh địa (nguồn: Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official).',
    category: 'cam_nang',
    youtube_video_id: 'SFBKwcWLpoA',
    source_channel: 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
    source_url: 'https://www.youtube.com/watch?v=SFBKwcWLpoA',
    thumbnail_url: 'https://i.ytimg.com/vi/SFBKwcWLpoA/hqdefault.jpg',
    linked_day_numbers: [1, 3, 7],
    linked_holy_site_code: 'bodh-gaya',
    is_featured: true,
    status: 'published',
    sort_order: 1,
    published_at: '2026-04-01T08:00:00Z',
    updated_at: '2026-12-25T08:00:00Z',
  },
  {
    id: 'art-1',
    slug: 'an-viet-nam-phat-quoc-tu-an-do',
    title: 'Từ 450 m² đến hai ngôi An Việt Nam Phật Quốc Tự trên Đất Phật',
    excerpt:
      'Cơ duyên từ năm 1969 khi Thầy Thích Huyền Diệu lần đầu đến Bồ Đề Đạo Tràng, phát nguyện dựng ngôi chùa Việt đầu tiên từ 450 m² vươn lên 30.000 m².',
    content_markdown:
      'Năm 1969, khi đang theo học tại Pháp, Thầy Thích Huyền Diệu lần đầu tìm về Bồ Đề Đạo Tràng chiêm bái cội Bồ Đề thiêng. Từ nỗi niềm mong mỏi có một mái chùa mang hồn cốt Việt Nam cho chư Tăng và Phật tử xa quê nương tựa, Thầy đã phát đại nguyện xây dựng An Việt Nam Phật Quốc Tự.\n\nKhởi đầu chỉ từ mảnh đất khiêm tốn 450 m², trải qua bao nhọc nhằn bền bỉ với hạnh nguyện phụng sự, ngôi chùa đã mở rộng lên đến 30.000 m² tại Bồ Đề Đạo Tràng — trở thành điểm dừng chân quen thuộc của đoàn trong Ngày 03 hành trình.\n\n**Video bổ sung liên quan:** Xem thêm phần chia sẻ tại [YouTube Official](https://www.youtube.com/watch?v=6iB1n65RtWc).',
    category: 'lich_su',
    youtube_video_id: 'XKAIyiT4uMU',
    source_channel: 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
    source_url: 'https://www.youtube.com/watch?v=XKAIyiT4uMU',
    thumbnail_url: 'https://i.ytimg.com/vi/XKAIyiT4uMU/hqdefault.jpg',
    linked_day_numbers: [3],
    linked_holy_site_code: 'bodh-gaya',
    is_featured: true,
    status: 'published',
    sort_order: 2,
    published_at: '2026-04-01T08:10:00Z',
    updated_at: '2026-12-25T08:10:00Z',
  },
  {
    id: 'art-2',
    slug: 'ky-tich-lam-ty-ni-hong-hac',
    title: 'Kỳ tích Lâm Tỳ Ni & Câu chuyện đàn Hồng Hạc bay về',
    excerpt:
      'Hành trình dựng lều từ đầm lầy chỉ với 60 USD, xây dựng Chùa Một Cột lớn gấp 2,5 lần cùng KTS Nguyễn Bá Lăng và kỳ tích bảo tồn khoảng 380 cá thể Hồng Hạc.',
    content_markdown:
      'Tại Lâm Tỳ Ni (Nepal), Quốc vương Birendra đã dành cơ duyên đặc biệt cấp đất cho người nước ngoài đầu tiên xây dựng tự viện Việt Nam. Bắt đầu từ túp lều đơn sơ giữa vùng đầm lầy chỉ với 60 USD trong tay, Thầy Huyền Diệu cùng kiến trúc sư Nguyễn Bá Lăng đã kiến tạo nên ngôi Chùa Một Cột uy nghiêm lớn gấp 2,5 lần bản gốc.\n\nSong hành với việc xây chùa là công hạnh bảo vệ thiên nhiên và muôn loài: loài chim Hồng Hạc quý hiếm (Sarus Crane) từng có nguy cơ vắng bóng nay đã quay trở về sinh sôi lên khoảng 380 cá thể, làm nên bức tranh thanh bình kỳ diệu nơi đất Phật Đản Sinh.',
    category: 'lich_su',
    youtube_video_id: '6iB1n65RtWc',
    source_channel: 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
    source_url: 'https://www.youtube.com/watch?v=6iB1n65RtWc',
    thumbnail_url: 'https://i.ytimg.com/vi/6iB1n65RtWc/hqdefault.jpg',
    linked_day_numbers: [7],
    linked_holy_site_code: 'lumbini',
    is_featured: true,
    status: 'published',
    sort_order: 3,
    published_at: '2026-04-01T08:20:00Z',
    updated_at: '2026-12-25T08:20:00Z',
  },
  {
    id: 'art-3',
    slug: 'ton-trong-hoa-hop-tri-an',
    title: 'Tinh thần "Tôn trọng – Hòa hợp – Tri ân" khi hành hương',
    excerpt:
      'Từ câu chuyện xây cầu Từ Bi giúp dân qua sông, khuyến học trẻ em Nepal đến bài học giữ tâm biết ơn tứ ân và sống hòa hợp trong suốt 12 ngày.',
    content_markdown:
      'Hành hương về đất Phật không chỉ là chuyến đi chiêm bái di tích xưa, mà còn là cơ hội thực tập lòng từ bi trong từng bước chân và ứng xử hằng ngày. Câu chuyện xây cầu Từ Bi giúp bà con địa phương qua sông an toàn, trao học bổng khuyến học cho trẻ em vùng Lâm Tỳ Ni và góp phần đối thoại hòa bình nhắc nhớ mỗi hành giả về ba chữ vàng: Tôn trọng – Hòa hợp – Tri ân.\n\nTrước ngày lên đường, mỗi thành viên trong đoàn cùng phát tâm giữ gìn giờ giấc, nâng đỡ các cô bác lớn tuổi và tri ân mảnh đất hiền hòa đã nuôi dưỡng đạo pháp suốt hơn 2.600 năm.',
    category: 'tu_tap',
    youtube_video_id: '6iB1n65RtWc',
    source_channel: 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
    source_url: 'https://www.youtube.com/watch?v=6iB1n65RtWc',
    thumbnail_url: 'https://i.ytimg.com/vi/6iB1n65RtWc/hqdefault.jpg',
    linked_day_numbers: [1, 7],
    linked_holy_site_code: 'lumbini',
    is_featured: false,
    status: 'published',
    sort_order: 4,
    published_at: '2026-04-01T08:30:00Z',
    updated_at: '2026-12-25T08:30:00Z',
  },
  {
    id: 'art-4',
    slug: 'dau-tich-ca-ty-la-ve',
    title: 'Dấu tích cung điện thành Ca Tỳ La Vệ trước giờ xuất gia',
    excerpt:
      'Tìm hiểu bối cảnh cố đô Ca Tỳ La Vệ và khu tưởng niệm Vua Tịnh Phạn để lắng lòng trước buổi chiêm bái chiều Ngày 07 tại Nepal.',
    content_markdown:
      'Chiều Ngày 07, sau khi đảnh lễ vườn Lâm Tỳ Ni, đoàn sẽ dừng chân tại cố đô Ca Tỳ La Vệ (Kapilavastu) và khu tưởng niệm Vua Tịnh Phạn. Đây là nơi Thái tử Tất Đạt Đa đã lớn lên trong nhung lụa suốt 29 năm trước khi dứt khoát rời bỏ ngai vàng, vượt thành xuất gia tìm phương thuốc cứu khổ cho nhân loại.\n\nĐứng giữa những nền gạch cổ tĩnh lặng của cung điện xưa, hành giả dễ dàng cảm nhận sâu sắc ý chí xuất trần và tình thương vô lượng của bậc Đạo Sư.',
    category: 'lich_su',
    youtube_video_id: 'Slf5TYHtSi0',
    source_channel: 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
    source_url: 'https://www.youtube.com/watch?v=Slf5TYHtSi0',
    thumbnail_url: 'https://i.ytimg.com/vi/Slf5TYHtSi0/hqdefault.jpg',
    linked_day_numbers: [7],
    linked_holy_site_code: 'lumbini',
    is_featured: false,
    status: 'published',
    sort_order: 5,
    published_at: '2026-04-01T08:40:00Z',
    updated_at: '2026-12-25T08:40:00Z',
  },
  {
    id: 'art-5',
    slug: 'huong-dan-lay-kinh-phap-hoa',
    title: 'Thực hành chiêm bái: Hướng dẫn lạy kinh Diệu Pháp Liên Hoa',
    excerpt:
      'Hướng dẫn thực hành lạy kinh Pháp Hoa và lắng tâm tọa thiền dưới cội Bồ Đề trong Ngày 02 và Ngày 11 để chuyến đi thực sự chuyển hóa nội tâm.',
    content_markdown:
      'Trong lịch trình 12 ngày, đoàn dành thời gian trọn vẹn tại Bồ Đề Đạo Tràng (đặc biệt là buổi tối Ngày 02, Ngày 03 và trọn Ngày 11 tu tập & tri ân) để quý đồng đạo có thể lễ Phật, tụng kinh, kinh hành và hành trì theo sở nguyện.\n\nThực hành lạy kinh Diệu Pháp Liên Hoa với thân tâm thư thái, nhịp thở đều đặn và tâm thành kính giúp lắng dịu phiền não, khơi mở hạt giống Bồ Đề ngay dưới tán cây thiêng nơi Đức Thế Tôn thành đạo.\n\n**Video thực hành bổ sung:** Xem thêm bài chia sẻ [hành trì kinh Pháp Hoa](https://www.youtube.com/watch?v=W1gRuQi2rUs).',
    category: 'tu_tap',
    youtube_video_id: 'WpRdYwlOWNI',
    source_channel: 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
    source_url: 'https://www.youtube.com/watch?v=WpRdYwlOWNI',
    thumbnail_url: 'https://i.ytimg.com/vi/WpRdYwlOWNI/hqdefault.jpg',
    linked_day_numbers: [2, 11],
    linked_holy_site_code: 'bodh-gaya',
    is_featured: false,
    status: 'published',
    sort_order: 6,
    published_at: '2026-04-01T08:50:00Z',
    updated_at: '2026-12-25T08:50:00Z',
  },
];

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
