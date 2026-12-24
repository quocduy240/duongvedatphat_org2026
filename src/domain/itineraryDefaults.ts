import type {
  ItineraryDayPhotoItem,
  ItineraryMetaEntity,
  ItineraryPillarItem,
  ItineraryPrepNoteItem,
} from './entities';

export const DEFAULT_ITINERARY_PROGRAM_BADGE = 'CHƯƠNG TRÌNH HÀNH HƯƠNG TÂM LINH 2026';

export const DEFAULT_ITINERARY_ROUTE_SUMMARY =
  'TP.HCM → Kolkata → Bodh Gaya → Vương Xá → Nalanda → Vaishali → Kushinagar → Lumbini (Nepal) → Shravasti → Varanasi → TP.HCM';

export const DEFAULT_OPENING_VOW =
  '“Trở về nguồn cội đạo mầu để mở lòng từ bi, gạn lọc tâm ý và vun bồi đức hạnh — gieo hạt giống an lạc cho bản thân, gia đình và hộ trì Phật pháp.”';

export const DEFAULT_CLOSING_VOW =
  '“Nguyện đem chút công đức phụng sự Tam Bảo, thành tâm phục vụ, góp chút duyên lành cho đạo và đời — kính chúc quý đồng đạo chuyến hành hương trọn vẹn, trang nghiêm và đầy đủ thiện duyên.”';

export const DEFAULT_ITINERARY_PILLARS: ItineraryPillarItem[] = [
  {
    value: '12 Ngày',
    title: 'Trọn vẹn thảnh thơi',
    detail: 'Khởi hành rạng sáng 20/10 (Tập trung tối 19/10 tại TSN)',
  },
  {
    value: '4 Thánh Tích',
    title: 'Chiêm bái Tứ Động Tâm',
    detail: 'Bồ Đề Đạo Tràng • Lộc Uyển • Câu Thi Na • Lâm Tỳ Ni',
  },
  {
    value: '2 Quốc Gia',
    title: 'Xuyên biên giới Ấn – Nepal',
    detail: 'Hành trình xuyên biên giới Ấn Độ & Nepal',
  },
  {
    value: 'Chay Việt Nam',
    title: 'Thanh tịnh & ấm áp',
    detail: 'Đoàn tự nấu thanh tịnh, nghỉ chùa & khách sạn',
  },
];

export const DEFAULT_ITINERARY_PREP_NOTES: ItineraryPrepNoteItem[] = [
  {
    title: 'Hộ chiếu & ảnh',
    detail: 'Hộ chiếu gốc còn hạn tối thiểu 6 tháng; chuẩn bị 2–4 ảnh thẻ 4x6.',
  },
  {
    title: 'Hành lý bay',
    detail: 'Ký gửi 30kg & xách tay 7kg; không để chất lỏng >100ml trong hành lý xách tay.',
  },
  {
    title: 'Tư trang cá nhân',
    detail: 'Mang thuốc cá nhân, áo dài tay, giày dép dễ tháo khi vào chùa.',
  },
  {
    title: 'Nề nếp đoàn',
    detail: 'Đúng giờ giấc, không đi riêng lẻ để đảm bảo an toàn, hòa hợp và trang nghiêm.',
  },
];

export const DEFAULT_DAY_PHOTOS: Record<string, ItineraryDayPhotoItem[]> = {
  'day-2': [
    {
      image_url: '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
      caption: 'Đại Tượng Phật & Bồ Đề Đạo Tràng tại Bodh Gaya',
    },
  ],
  'day-6': [
    {
      image_url: '/api/v1/public/media/images/site_kushinagar_nirvana_1798019418979.jpg',
      caption: 'Nơi Phật nhập Niết bàn (Kushinagar)',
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
      caption: 'Sông Hằng lúc bình minh',
    },
    {
      image_url: '/api/v1/public/media/images/site_sarnath_stupa_1798019418380.jpg',
      caption: 'Vườn Lộc Uyển (Sarnath)',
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
    caption: 'Thánh tích Câu Thi Na — Nơi Phật nhập Niết bàn',
  },
  {
    image_url: '/api/v1/public/media/images/site_lumbini_mayadevi_1798019418626.jpg',
    caption: 'Đền Maya Devi — Lâm Tỳ Ni (Nepal)',
  },
  {
    image_url: '/api/v1/public/media/images/journey_ganges_dawn_1798019421781.jpg',
    caption: 'Bình minh trên dòng sông Hằng (Varanasi)',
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
    updated_at: '2026-04-01T09:00:00Z',
  };
}
