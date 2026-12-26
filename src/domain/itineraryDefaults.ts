import type {
  ItineraryDayPhotoItem,
  ItineraryMetaEntity,
  ItineraryPillarItem,
  ItineraryPrepNoteItem,
} from './entities';

export const DEFAULT_ITINERARY_PROGRAM_BADGE =
  'ĐẦU XUÂN ĐINH MÙI 2027 • 12 NGÀY HÀNH HƯƠNG';

export const DEFAULT_ITINERARY_ROUTE_SUMMARY =
  'TP.HCM → New Delhi → Bodh Gaya → Nalanda → Vaishali → Kushinagar → Lumbini (Nepal) → Shravasti → Varanasi → Gaya → Bangkok → TP.HCM';

export const DEFAULT_OPENING_VOW =
  '“Không đơn thuần là chuyến tham quan, đây là hành trình trở về cội nguồn tâm linh — nơi Đức Thế Tôn thị hiện, chứng ngộ chân lý và hoằng truyền Chánh pháp. Mỗi bước chân trên đất Phật là cơ hội nhìn lại chính mình, nuôi dưỡng lòng từ bi và thực hành tinh thần Học Phật – Tu Nhân.”';

export const DEFAULT_CLOSING_VOW =
  '“Nguyện đem chút công đức phụng sự Tam Bảo, thành tâm kết nối những tấm lòng đồng đạo, góp một chút duyên lành cho đạo và đời. Nguyện cho tất cả chúng sanh đều được an vui, lợi lạc và cùng hướng về con đường giác ngộ.”';

export const DEFAULT_ITINERARY_PILLARS: ItineraryPillarItem[] = [
  {
    value: '12 Ngày',
    title: 'Đầu Xuân Đinh Mùi 2027',
    detail: '02/03 – 14/03/2027 (ÂL: 25/01 – 07/02 Đinh Mùi)',
  },
  {
    value: '4 Thánh Tích',
    title: 'Chiêm bái Tứ Động Tâm',
    detail: 'Bồ Đề Đạo Tràng • Câu Thi Na • Lâm Tỳ Ni • Vườn Lộc Uyển',
  },
  {
    value: '2 Đường Bay',
    title: 'Đi New Delhi • Về Bangkok',
    detail: 'Đi SGN → DEL → GAY • Về GAY → BKK → SGN',
  },
  {
    value: 'Chay Việt Nam',
    title: 'Thanh tịnh & ấm áp',
    detail: 'Cơm chay Việt Nam do đoàn tự nấu, nghỉ chùa & khách sạn',
  },
];

export const DEFAULT_ITINERARY_PREP_NOTES: ItineraryPrepNoteItem[] = [
  {
    title: 'Hộ chiếu & hồ sơ Visa',
    detail:
      'Hộ chiếu gốc còn hạn tối thiểu 06 tháng (đến 02/09/2027); ảnh thẻ 4×6 để hoàn thiện Visa Ấn Độ 1 năm & giấy tờ nhập cảnh Nepal.',
  },
  {
    title: 'Lưu ý hành lý nối chuyến',
    detail:
      'Chiều đi (03/03) quá cảnh New Delhi cần nhận & ký gửi lại hành lý. Chiều về (14/03) quá cảnh Bangkok (1h40’) không cần lấy lại hành lý.',
  },
  {
    title: 'Tư trang cá nhân',
    detail:
      'Thuốc cá nhân, nón, áo dài tay, giày dép dễ tháo khi vào nơi thờ tự; giữ gìn tiền bạc, giấy tờ & tư trang.',
  },
  {
    title: 'Nề nếp & tinh thần đoàn',
    detail:
      'Đúng giờ giấc, đoàn kết, hòa hợp và không tự ý tách đoàn khi chưa có sự đồng ý của trưởng đoàn để đảm bảo an toàn và trang nghiêm.',
  },
];

export const DEFAULT_DAY_PHOTOS: Record<string, ItineraryDayPhotoItem[]> = {
  'day-2': [
    {
      image_url: '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
      caption: 'Đại tháp Mahabodhi & Bồ Đề Đạo Tràng tại Bodh Gaya',
    },
  ],
  'day-6': [
    {
      image_url: '/api/v1/public/media/images/site_kushinagar_nirvana_1798019418979.jpg',
      caption: 'Nơi Đức Phật nhập Niết Bàn (Kushinagar)',
    },
  ],
  'day-7': [
    {
      image_url: '/api/v1/public/media/images/site_lumbini_mayadevi_1798019418626.jpg',
      caption: 'Đền Maya Devi, Lâm Tỳ Ni (Nepal)',
    },
  ],
  'day-10': [
    {
      image_url: '/api/v1/public/media/images/journey_ganges_dawn_1798019421781.jpg',
      caption: 'Bình minh trên Sông Hằng (Varanasi)',
    },
    {
      image_url: '/api/v1/public/media/images/site_sarnath_stupa_1798019418380.jpg',
      caption: 'Đại tháp Dhamek — Vườn Lộc Uyển (Sarnath)',
    },
  ],
};

export const PRESET_ITINERARY_GALLERY: ItineraryDayPhotoItem[] = [
  {
    image_url: '/api/v1/public/media/images/hero_bodh_gaya_sunrise_1798019419353.jpg',
    caption: 'Bình minh tại Đại tháp Mahabodhi (Bodh Gaya)',
  },
  {
    image_url: '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
    caption: 'Bồ Đề Đạo Tràng — Đại tháp Mahabodhi',
  },
  {
    image_url: '/api/v1/public/media/images/site_sarnath_stupa_1798019418380.jpg',
    caption: 'Đại tháp Dhamek — Vườn Lộc Uyển (Sarnath)',
  },
  {
    image_url: '/api/v1/public/media/images/site_kushinagar_nirvana_1798019418979.jpg',
    caption: 'Thánh tích Câu Thi Na — Nơi Phật nhập Niết Bàn',
  },
  {
    image_url: '/api/v1/public/media/images/site_lumbini_mayadevi_1798019418626.jpg',
    caption: 'Đền Maya Devi — Lâm Tỳ Ni (Nepal)',
  },
  {
    image_url: '/api/v1/public/media/images/journey_ganges_dawn_1798019421781.jpg',
    caption: 'Bình minh trên dòng Sông Hằng (Varanasi)',
  },
];

export function buildDefaultItineraryMeta(tourId = 'tour-dp26'): ItineraryMetaEntity {
  return {
    tour_id: tourId,
    program_badge: DEFAULT_ITINERARY_PROGRAM_BADGE,
    route_summary: DEFAULT_ITINERARY_ROUTE_SUMMARY,
    opening_vow: DEFAULT_OPENING_VOW,
    closing_vow: DEFAULT_CLOSING_VOW,
    pillars: DEFAULT_ITINERARY_PILLARS.map((p) => ({ ...p })),
    prep_notes: DEFAULT_ITINERARY_PREP_NOTES.map((n) => ({ ...n })),
    day_photos: Object.fromEntries(
      Object.entries(DEFAULT_DAY_PHOTOS).map(([k, v]) => [k, v.map((img) => ({ ...img }))])
    ),
    updated_at: '2026-12-25T09:00:00Z',
  };
}
