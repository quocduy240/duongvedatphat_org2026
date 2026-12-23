export interface SacredSite {
  id: string;
  order: string;
  meaning: string;
  name: string;
  location: string;
  country: 'Ấn Độ' | 'Nepal';
  shortDesc: string;
  spiritualNote: string;
  practiceHighlights: string[];
  itineraryDays: string;
  image: string;
  imageAlt: string;
}

export interface TimelineEvent {
  time: string;
  activity: string;
}

export type ItineraryRegion = 'all' | 'an-do' | 'nepal' | 'chuyen-bay';

export interface ItineraryDay {
  id: string;
  dayLabel: string;
  dateLabel: string;
  weekday: string;
  title: string;
  locationTag: string;
  distanceOrRoute?: string;
  region: Exclude<ItineraryRegion, 'all'>;
  accommodation?: string;
  mealNote?: string;
  summary: string;
  events: TimelineEvent[];
  footnote?: string;
  highlightSiteId?: string;
}

export interface ChecklistItem {
  id: string;
  category: string;
  label: string;
  detail: string;
}

export const SITE_INFO = {
  brandName: 'Đường Về Đất Phật',
  domain: 'duongvedatphat.org',
  programTitle: 'Chương Trình Hành Hương Tâm Linh 2026',
  heroHeadline: 'Hành Trình 12 Ngày Trở Về Đất Phật',
  heroSubtitle: 'Ấn Độ – Nepal · Chiêm Bái Tứ Động Tâm',
  solarDates: '20/10 – 31/10/2026 (DL)',
  lunarDates: '11/09 – 22/09 (ÂL)',
  departureNote: 'Tập trung tối 19/10 tại Tân Sơn Nhất',
  priceFormatted: '25.000.000 VNĐ',
  priceUnit: '/ người',
  openingVow:
    '“Trở về nguồn cội đạo mầu để mở lòng từ bi, gạn lọc tâm ý và vun bồi đức hạnh — gieo hạt giống an lạc cho bản thân, gia đình và hộ trì Phật pháp.”',
  closingVow:
    '“Nguyện đem chút công đức phụng sự Tam Bảo, thành tâm phục vụ, góp chút duyên lành cho đạo và đời — kính chúc quý đồng đạo chuyến hành hương trọn vẹn, trang nghiêm và đầy đủ thiện duyên.”',
  coordinatorName: 'Tịnh Thanh',
  coordinatorPhoneDisplay: '0388 770 353',
  coordinatorPhoneRaw: '0388770353',
  zaloUrl: 'https://zalo.me/0388770353',
  pdfUrl: '/api/v1/public/media/brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf',
  heroImage: '/api/v1/public/media/images/hero_bodh_gaya_sunrise_1798019419353.jpg',
  gangesImage: '/api/v1/public/media/images/journey_ganges_dawn_1798019421781.jpg',
};

export const OVERVIEW_PILLARS = [
  {
    value: '12 Ngày',
    title: 'Trọn vẹn thảnh thơi',
    detail: 'Khởi hành rạng sáng 20/10 (tập trung tối 19/10 tại sân bay Tân Sơn Nhất).',
  },
  {
    value: '4 Thánh Tích',
    title: 'Chiêm bái Tứ Động Tâm',
    detail: 'Bồ Đề Đạo Tràng, Vườn Lộc Uyển, Câu Thi Na và Lâm Tỳ Ni.',
  },
  {
    value: '2 Quốc Gia',
    title: 'Xuyên biên giới Ấn – Nepal',
    detail: 'Trải nghiệm trọn vẹn cung đường hành hương từ Bihar, Uttar Pradesh sang Lumbini.',
  },
  {
    value: 'Chay Việt Nam',
    title: 'Thanh tịnh & ấm áp',
    detail: 'Đoàn tự nấu đồ chay thuần Việt mỗi ngày, nghỉ ngơi trang nghiêm tại chùa và khách sạn.',
  },
];

export const SACRED_SITES: SacredSite[] = [
  {
    id: 'bodh-gaya',
    order: '01',
    meaning: 'Thành Đạo',
    name: 'Bồ Đề Đạo Tràng',
    location: 'Bodh Gaya · Ấn Độ',
    country: 'Ấn Độ',
    shortDesc: 'Đại tháp Mahabodhi & cội Bồ Đề thiêng nơi Đức Phật chứng đắc Vô Thượng Chánh Đẳng Chánh Giác.',
    spiritualNote:
      'Tại Kim Cang Tòa dưới tán cội Bồ Đề bên dòng sông Ni Liên Thuyền, Thái tử Tất Đạt Đa sau 49 ngày thiền định đã giác ngộ hoàn toàn, khai mở con đường giải thoát cho muôn loài. Đây là trái tim tâm linh của toàn bộ hành trình.',
    practiceHighlights: [
      'Đảnh lễ dưới cội Bồ Đề, Kim Cang Tòa và hồ Muchalinda.',
      'Tụng kinh, tọa thiền và kinh hành trang nghiêm quanh Đại tháp Mahabodhi vào buổi tối.',
      'Chiêm bái Khổ Hạnh Lâm (Dungeshwari), tháp Sujata và sông Ni Liên Thuyền.',
      'Trọn Ngày 11 tự do tu tập, tĩnh tâm chiêm bái tại Bồ Đề Đạo Tràng.',
    ],
    itineraryDays: 'Ngày 1, Ngày 2, Ngày 3 & Ngày 11',
    image: '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
    imageAlt: 'Đại tháp Mahabodhi và cội Bồ Đề thiêng tại Bồ Đề Đạo Tràng, Ấn Độ',
  },
  {
    id: 'sarnath',
    order: '02',
    meaning: 'Chuyển Pháp',
    name: 'Vườn Lộc Uyển',
    location: 'Sarnath · Ấn Độ',
    country: 'Ấn Độ',
    shortDesc: 'Nơi Đức Phật chuyển bánh xe Chánh Pháp đầu tiên cho năm anh em tôn giả Kiều Trần Như.',
    spiritualNote:
      'Tại tháp Dhamek uy nghi giữa công viên Lộc Uyển tĩnh lặng gần Varanasi, bài pháp Tứ Diệu Đế và Bát Chánh Đạo lần đầu tiên được tuyên thuyết, chính thức hình thành ngôi Tam Bảo (Phật – Pháp – Tăng) giữa thế gian.',
    practiceHighlights: [
      'Chiêm bái Đại tháp Dhamek và khu di tích Vườn Lộc Uyển thanh bình.',
      'Kinh hành và ôn niệm bài kinh Chuyển Pháp Luân.',
      'Kết hợp đi thuyền ngắm bình minh thanh tịnh trên dòng sông Hằng vào rạng sáng Ngày 10.',
    ],
    itineraryDays: 'Ngày 9 & Ngày 10',
    image: '/api/v1/public/media/images/site_sarnath_stupa_1798019418380.jpg',
    imageAlt: 'Đại tháp Dhamek tại Vườn Lộc Uyển, Sarnath, Ấn Độ',
  },
  {
    id: 'kushinagar',
    order: '03',
    meaning: 'Niết Bàn',
    name: 'Câu Thi Na',
    location: 'Kushinagar · Ấn Độ',
    country: 'Ấn Độ',
    shortDesc: 'Thánh địa thiêng liêng nơi Đức Thế Tôn nhập Đại Bát Niết Bàn giữa rừng cây Sa-la song thọ.',
    spiritualNote:
      'Trong dáng nằm an nhiên tự tại của tôn tượng Phật nhập Niết Bàn, mỗi hành giả lắng lòng quán chiếu lời di huấn cuối cùng của Đức Phật: “Các pháp hữu vi đều vô thường, hãy tinh tấn chớ phóng dật.”',
    practiceHighlights: [
      'Đảnh lễ tôn tượng Đức Phật nhập Niết Bàn và trang nghiêm làm lễ dâng y áo cúng dường.',
      'Viếng Đại tháp Ramabhar — nơi làm lễ trà tỳ kim thân Đức Phật.',
      'Nghỉ đêm an tịnh tại chùa Linh Sơn Kushinagar.',
    ],
    itineraryDays: 'Ngày 5 & Ngày 6',
    image: '/api/v1/public/media/images/site_kushinagar_nirvana_1798019421114.jpg',
    imageAlt: 'Tôn tượng Đức Phật nhập Niết Bàn tại Câu Thi Na, Ấn Độ',
  },
  {
    id: 'lumbini',
    order: '04',
    meaning: 'Đản Sinh',
    name: 'Lâm Tỳ Ni',
    location: 'Lumbini · Nepal',
    country: 'Nepal',
    shortDesc: 'Đền Maya Devi bên hồ Puskarini và trụ đá vua A-dục — nơi Đức Phật đản sinh xuống cõi ta-bà.',
    spiritualNote:
      'Nằm dưới chân dãy Hy Mã Lạp Sơn yên bình tại Nepal, vườn Lâm Tỳ Ni mang nguồn năng lượng thanh lương, tinh khôi. Bên hồ thiêng Puskarini và đền Maya Devi, người hành hương như được trở về thuở ban sơ đầy hân hoan.',
    practiceHighlights: [
      'Đi bộ chiêm bái 3 giờ trong khu Thánh tích Đản Sinh và đền Maya Devi.',
      'Tham quan thành cổ Ca Tỳ La Vệ (Kapilavastu) và phần mộ vua Tịnh Phạn Vương.',
      'Chiêm bái Tháp thờ Xá Lợi Phật tại Nepal trước khi xuất cảnh trở lại Ấn Độ.',
    ],
    itineraryDays: 'Ngày 6, Ngày 7 & Ngày 8',
    image: '/api/v1/public/media/images/site_lumbini_mayadevi_1798019420477.jpg',
    imageAlt: 'Đền Maya Devi soi bóng xuống hồ Puskarini tại Lâm Tỳ Ni, Nepal',
  },
];

export const ROUTE_STOPS = [
  { name: 'TP.HCM', country: 'Việt Nam' },
  { name: 'Kolkata', country: 'Ấn Độ' },
  { name: 'Bodh Gaya', country: 'Ấn Độ', sacred: true },
  { name: 'Vương Xá', country: 'Ấn Độ' },
  { name: 'Nalanda', country: 'Ấn Độ' },
  { name: 'Vaishali', country: 'Ấn Độ' },
  { name: 'Kushinagar', country: 'Ấn Độ', sacred: true },
  { name: 'Lumbini', country: 'Nepal', sacred: true },
  { name: 'Shravasti', country: 'Ấn Độ' },
  { name: 'Varanasi · Sarnath', country: 'Ấn Độ', sacred: true },
  { name: 'TP.HCM', country: 'Việt Nam' },
];

export const ITINERARY_DAYS: ItineraryDay[] = [
  {
    id: 'pre-departure',
    dayLabel: 'Tối 19/10',
    dateLabel: '19/10/2026',
    weekday: 'Thứ 2',
    title: 'Tập Trung & Phổ Biến Đoàn Tại Tân Sơn Nhất',
    locationTag: 'Khởi hành · TP.HCM',
    region: 'chuyen-bay',
    summary: 'Hội tụ đoàn hành hương, phổ biến nội quy và chuẩn bị thủ tục xuất cảnh rạng sáng.',
    events: [
      {
        time: '20h00',
        activity: 'Tập trung gần sân bay Tân Sơn Nhất, phổ biến chương trình & lưu ý làm thủ tục xuất cảnh.',
      },
      {
        time: '23h30',
        activity: 'Có mặt tại khu vực sân bay, ổn định hành lý, chuẩn bị check-in chuyến bay rạng sáng hôm sau.',
      },
    ],
    footnote:
      'Hộ chiếu gốc còn hạn ít nhất 6 tháng · Ký gửi 30kg & xách tay 7kg (chất lỏng ≤ 100ml) · Giữ kỹ tiền bạc, tư trang cá nhân.',
  },
  {
    id: 'day-1',
    dayLabel: 'Ngày 1',
    dateLabel: '20/10',
    weekday: 'Thứ 3',
    title: 'TP.HCM → Kolkata → Gaya · Viếng Bồ Đề Đạo Tràng',
    locationTag: 'Ấn Độ',
    distanceOrRoute: 'SGN → CCU → GAY',
    region: 'chuyen-bay',
    accommodation: 'Chùa Đài Loan (Bodh Gaya)',
    highlightSiteId: 'bodh-gaya',
    summary: 'Đặt chân đến miền đất Phật và có buổi tu tập đầu tiên đầy xúc động dưới ánh đèn Bồ Đề Đạo Tràng.',
    events: [
      {
        time: '03h40',
        activity: 'Bay TP.HCM (SGN) → Kolkata (CCU) (3h25m). 05h35 đến Kolkata, transit 9h55’.',
      },
      {
        time: '15h30',
        activity: 'Bay nối chuyến Kolkata → Gaya (1h15’). 16h30 đến Gaya, nhận hành lý, dùng bữa & về chùa Đài Loan nghỉ ngơi.',
      },
      {
        time: '18h30',
        activity: 'Đến Bồ Đề Đạo Tràng tu tập, tham quan buổi tối (1h30’).',
      },
      {
        time: '19h30',
        activity: 'Trở về chùa Đài Loan nghỉ đêm.',
      },
    ],
  },
  {
    id: 'day-2',
    dayLabel: 'Ngày 2',
    dateLabel: '21/10',
    weekday: 'Thứ 4',
    title: 'Bodh Gaya · Khổ Hạnh Lâm & Đại Tháp Mahabodhi',
    locationTag: 'Ấn Độ · Bodh Gaya',
    region: 'an-do',
    accommodation: 'Nghỉ tại chùa ở Bodh Gaya',
    highlightSiteId: 'bodh-gaya',
    summary: 'Trọn ngày chiêm bái dấu tích 6 năm khổ hạnh, sông Ni Liên Thuyền và cội Bồ Đề thiêng.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng. 07h00 đi Khổ Hạnh Lâm (Dungeshwari) — lễ bái tượng Phật khổ hạnh (6 năm tu tập).',
      },
      {
        time: '08h00',
        activity: 'Thăm tháp Sujata (nơi cô Sujata dâng sữa) & 09h00 viếng sông Ni Liên Thuyền.',
      },
      {
        time: '10h00',
        activity: 'Trở về Đại tháp Mahabodhi — lễ Phật dưới cội Bồ Đề, Kim Cang Tòa, hồ Muchalinda.',
      },
      {
        time: '11h30',
        activity: 'Ăn cơm trưa & nghỉ ngơi.',
      },
      {
        time: '15h00',
        activity: 'Tham quan Đại Tượng Phật & chùa Việt Ấn (hoặc chùa Thái).',
      },
      {
        time: '17h00',
        activity: 'Quay lại Đại tháp Mahabodhi: tụng kinh, thiền, kinh hành quanh tháp. 19h00 ăn tối, nghỉ tại chùa.',
      },
    ],
  },
  {
    id: 'day-3',
    dayLabel: 'Ngày 3',
    dateLabel: '22/10',
    weekday: 'Thứ 5',
    title: 'Kính Viếng Các Tự Viện Quanh Bồ Đề Đạo Tràng',
    locationTag: 'Ấn Độ · Bodh Gaya',
    region: 'an-do',
    accommodation: 'Nghỉ tại chùa ở Bodh Gaya',
    highlightSiteId: 'bodh-gaya',
    summary: 'Đảnh lễ Việt Nam Phật Quốc Tự và các ngôi tự viện quốc tế quy tụ quanh Thánh địa.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng và thời khóa tu tập.',
      },
      {
        time: '08h00',
        activity: 'Đoàn đến chùa An Việt Nam Phật Quốc Tự tại Bồ Đề Đạo Tràng.',
      },
      {
        time: '11h30',
        activity: 'Dùng cơm trưa tại chùa. 13h00 kính viếng các chùa xung quanh Bồ Đề Đạo Tràng.',
      },
      {
        time: '17h00',
        activity: 'Ăn cơm chiều tại chùa, tự do tu tập tại Bồ Đề Đạo Tràng.',
      },
    ],
  },
  {
    id: 'day-4',
    dayLabel: 'Ngày 4',
    dateLabel: '23/10',
    weekday: 'Thứ 6',
    title: 'Núi Linh Thứu · Trúc Lâm Tịnh Xá · Đại Học Nalanda',
    locationTag: 'Ấn Độ · Vương Xá & Nalanda',
    distanceOrRoute: '73km + 137km',
    region: 'an-do',
    accommodation: 'Chùa Kiều Đàm Di (chùa Việt Nam)',
    summary: 'Lên đỉnh Linh Thứu nơi thuyết kinh Pháp Hoa, thăm Trúc Lâm Tịnh Xá và phế tích Đại học Nalanda.',
    events: [
      {
        time: '07h00',
        activity: 'Ăn sáng, khởi hành đi núi Linh Thứu (73km ~ 2 tiếng). 08h00 viếng núi Linh Thứu (2 tiếng).',
      },
      {
        time: '10h00',
        activity: 'Viếng Trúc Lâm Tịnh Xá và dùng cơm trưa tại đây.',
      },
      {
        time: '13h00',
        activity: 'Tham quan trường đại học cổ Nalanda (2 tiếng).',
      },
      {
        time: '14h00',
        activity: 'Lên xe về chùa Kiều Đàm Di (chùa Việt Nam, 137km). 18h00 dùng cơm, nhận phòng nghỉ đêm.',
      },
    ],
  },
  {
    id: 'day-5',
    dayLabel: 'Ngày 5',
    dateLabel: '24/10',
    weekday: 'Thứ 7',
    title: 'Vaishali · Đại Tháp Kesariya · Về Kushinagar',
    locationTag: 'Ấn Độ · Vaishali → Kushinagar',
    distanceOrRoute: '178km · 5 giờ',
    region: 'an-do',
    accommodation: 'Chùa Linh Sơn Kushinagar',
    mealNote: 'Đoàn nấu cơm chay đem theo dùng trưa',
    highlightSiteId: 'kushinagar',
    summary: 'Chiêm bái xá lợi Phật tại Vaishali, Đại tháp Kesariya và di chuyển về Thánh địa Câu Thi Na.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, nấu cơm đem theo dùng trưa. 07h00 đi Vaishali – Stupa (viếng 2 tiếng).',
      },
      {
        time: '09h00',
        activity: 'Viếng đại tháp Kesariya Stupa — nơi ngài A-nan thỉnh Phật cho phép Ni đoàn xuất gia đầu tiên.',
      },
      {
        time: '10h00',
        activity: 'Đảnh lễ xá lợi Phật tại Vaishali.',
      },
      {
        time: '11h00',
        activity: 'Dùng cơm, di chuyển về Kushinagar (178km ~ 5 tiếng). 16h00 nhận phòng, ăn cơm, nghỉ tại chùa Linh Sơn Kushinagar.',
      },
    ],
  },
  {
    id: 'day-6',
    dayLabel: 'Ngày 6',
    dateLabel: '25/10',
    weekday: 'Chủ Nhật',
    title: 'Thánh Tích Kushinagar → Xuất Cảnh Sang Nepal',
    locationTag: 'Ấn Độ → Nepal',
    distanceOrRoute: '135km · 3h30’',
    region: 'nepal',
    accommodation: 'Chùa tại Lumbini (Nepal)',
    highlightSiteId: 'kushinagar',
    summary: 'Trang nghiêm lễ dâng y áo tại nơi Đức Phật nhập Niết Bàn, sau đó xuất cảnh sang đất Phật Nepal.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng. 07h00 viếng nơi Đức Phật nhập Niết bàn, làm lễ dâng y áo cho Đức Phật (1h30’).',
      },
      {
        time: '08h30',
        activity: 'Viếng nơi làm lễ trà tỳ Đức Phật. 09h00 khởi hành đi Lumbini – Nepal (135km ~ 3h30’).',
      },
      {
        time: '12h30',
        activity: 'Đến biên giới Nepal: ăn trưa & làm thủ tục nhập cảnh (~3 tiếng).',
      },
      {
        time: '15h30',
        activity: 'Về chùa tại Lumbini (Nepal). 17h00 nhận phòng, nghỉ ngơi, ăn tối tại Nepal.',
      },
    ],
  },
  {
    id: 'day-7',
    dayLabel: 'Ngày 7',
    dateLabel: '26/10',
    weekday: 'Thứ 2',
    title: 'Lâm Tỳ Ni (Nơi Đản Sinh) & Thành Ca Tỳ La Vệ',
    locationTag: 'Nepal · Lumbini',
    region: 'nepal',
    accommodation: 'Chùa tại Lumbini (Nepal)',
    highlightSiteId: 'lumbini',
    summary: 'Trọn ngày chiêm bái vườn Lâm Tỳ Ni thanh tịnh và thăm cố hương Ca Tỳ La Vệ của Thái tử Tất Đạt Đa.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, tham quan Lâm Tỳ Ni — nơi Đức Phật đản sinh.',
      },
      {
        time: '07h00',
        activity: 'Đi bộ vào Thánh tích Đản sinh (viếng 3 tiếng).',
      },
      {
        time: '11h00',
        activity: 'Về chùa dùng cơm trưa và nghỉ ngơi.',
      },
      {
        time: '13h00',
        activity: 'Tham quan thành Ca Tỳ La Vệ & phần mộ vua Tịnh Phạn Vương. 17h00 ăn cơm, nghỉ ngơi.',
      },
    ],
  },
  {
    id: 'day-8',
    dayLabel: 'Ngày 8',
    dateLabel: '27/10',
    weekday: 'Thứ 3',
    title: 'Tháp Thờ Xá Lợi Phật → Nhập Cảnh Ấn Độ → Shravasti',
    locationTag: 'Nepal → Ấn Độ',
    distanceOrRoute: '186km',
    region: 'nepal',
    accommodation: 'Nghỉ tại chùa ở Shravasti',
    summary: 'Chiêm bái Tháp Xá Lợi Phật tại Nepal rồi hoàn tất thủ tục trở về Ấn Độ, hướng về Xá Vệ.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng. 07h00 tham quan tháp thờ xá lợi Phật tại Nepal.',
      },
      {
        time: '08h00',
        activity: 'Di chuyển về cửa khẩu Nepal làm thủ tục xuất/nhập cảnh lại Ấn Độ.',
      },
      {
        time: '13h30',
        activity: 'Di chuyển về Shravasti (186km). 16h00 về lại chùa nghỉ ngơi, ăn tối.',
      },
    ],
  },
  {
    id: 'day-9',
    dayLabel: 'Ngày 9',
    dateLabel: '28/10',
    weekday: 'Thứ 4',
    title: 'Tịnh Xá Kỳ Viên (Shravasti) → Varanasi',
    locationTag: 'Ấn Độ · Shravasti → Varanasi',
    distanceOrRoute: '326km',
    region: 'an-do',
    accommodation: 'Khách sạn tại Varanasi',
    mealNote: 'Đoàn nấu cơm sáng mang theo & dùng trưa nhà hàng chay Ấn Độ',
    summary: 'Viếng Tịnh xá Kỳ Viên nơi Đức Phật an cư 25 mùa mưa, sau đó hành trình về thành cổ Varanasi.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, nấu cơm đem theo khởi hành đi. 06h30 viếng nhà ông Cấp Cô Độc & ngài Vô Não.',
      },
      {
        time: '07h30',
        activity: 'Viếng Tịnh xá Kỳ Viên Cấp Cô Độc (2 tiếng).',
      },
      {
        time: '11h00',
        activity: 'Di chuyển về Varanasi – Sarnath (Vườn Lộc Uyển, 326km). 12h00 ăn cơm nhà hàng chay Ấn Độ.',
      },
      {
        time: '16h00',
        activity: 'Đến Varanasi, nhận phòng nghỉ đêm.',
      },
    ],
  },
  {
    id: 'day-10',
    dayLabel: 'Ngày 10',
    dateLabel: '29/10',
    weekday: 'Thứ 5',
    title: 'Bình Minh Sông Hằng · Vườn Lộc Uyển → Bodh Gaya',
    locationTag: 'Ấn Độ · Varanasi → Bodh Gaya',
    distanceOrRoute: '256km · 6h30’',
    region: 'an-do',
    accommodation: 'Nghỉ tại chùa gần Bồ Đề Đạo Tràng',
    highlightSiteId: 'sarnath',
    summary: 'Đón bình minh thanh tịnh trên dòng sông Hằng và đảnh lễ Vườn Lộc Uyển — Thánh tích Chuyển Pháp Luân.',
    events: [
      {
        time: '05h00',
        activity: 'Ăn sáng, đoàn đi tàu ngắm bình minh trên sông Hằng.',
      },
      {
        time: '08h00',
        activity: 'Viếng Vườn Lộc Uyển (Sarnath) — nơi Đức Phật chuyển bánh xe Chánh pháp đầu tiên.',
      },
      {
        time: '11h00',
        activity: 'Ăn cơm trưa, trở lại Bodh Gaya (256km ~ 6h30’). 18h00 về chùa nghỉ ngơi gần Bồ Đề Đạo Tràng.',
      },
    ],
  },
  {
    id: 'day-11',
    dayLabel: 'Ngày 11',
    dateLabel: '30/10',
    weekday: 'Thứ 6',
    title: 'Tự Do Tu Tập Tại Bồ Đề Đạo Tràng & Mua Sắm Kỷ Niệm',
    locationTag: 'Ấn Độ · Bodh Gaya',
    region: 'an-do',
    accommodation: 'Nghỉ đêm tại Gaya',
    highlightSiteId: 'bodh-gaya',
    summary: 'Một ngày thảnh thơi hoàn toàn để hành giả tĩnh tọa, hồi hướng công đức dưới cội Bồ Đề trước ngày về.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng. Cả ngày tự do tu tập, chiêm bái tại Bồ Đề Đạo Tràng & mua sắm đồ lưu niệm.',
      },
      {
        time: '18h00',
        activity: 'Ăn tối, nghỉ đêm tại Gaya.',
      },
    ],
  },
  {
    id: 'day-12',
    dayLabel: 'Ngày 12',
    dateLabel: '31/10',
    weekday: 'Thứ 7',
    title: 'Gaya → Kolkata → Về Lại TP.HCM',
    locationTag: 'Hoàn mãn · Về Việt Nam',
    distanceOrRoute: 'GAY → CCU → SGN',
    region: 'chuyen-bay',
    summary: 'Khép lại 12 ngày hành hương viên mãn, mang theo sự an lạc trở về quê hương.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, chuẩn bị đồ đạc, kiểm tra giấy tờ. 14h00 ra sân bay Bodh Gaya, 15h50 làm thủ tục.',
      },
      {
        time: '16h50',
        activity: 'Bay Gaya → Kolkata (18h00 đến nơi, 1h00’). Transit 3h45’.',
      },
      {
        time: '21h45',
        activity: 'Bay Kolkata → TP.HCM (3h50m). 03h00 sáng 01/11/2026 về đến TP.HCM.',
      },
    ],
  },
];

export const PACKAGE_INCLUSIONS = [
  'Vé máy bay quốc tế & nội địa trọn chặng (SGN – CCU – GAY khứ hồi)',
  'Visa Ấn Độ (thời hạn 1 năm) & Visa Nepal',
  'Xe du lịch đưa đón suốt hành trình Ấn Độ & Nepal',
  'Đồ chay Việt Nam thanh tịnh do đoàn tự nấu suốt chuyến đi',
  'Khách sạn & chỗ nghỉ trang nghiêm tại các tự viện',
  'Vé tham quan các Thánh tích & Hướng dẫn viên đồng hành',
];

export const PAYMENT_STEPS = [
  {
    phase: 'Đợt 1 · Đặt cọc',
    amount: '15.000.000 VNĐ',
    description: 'Xuất vé máy bay và tiến hành làm visa Ấn Độ.',
  },
  {
    phase: 'Đợt 2 · Hoàn tất',
    amount: '10.000.000 VNĐ',
    description: 'Đóng trước ngày khởi hành 15 ngày để hoàn tất thủ tục đoàn.',
  },
];

export const PREPARATION_GUIDES = [
  {
    number: '01',
    title: 'Hộ chiếu & ảnh thẻ',
    description: 'Hộ chiếu gốc còn hạn tối thiểu 6 tháng tính đến ngày khởi hành; chuẩn bị 2–4 ảnh thẻ 4x6 nền trắng.',
  },
  {
    number: '02',
    title: 'Quy định hành lý bay',
    description: 'Hành lý ký gửi 30kg và xách tay 7kg; không để chất lỏng vượt quá 100ml trong hành lý xách tay.',
  },
  {
    number: '03',
    title: 'Tư trang cá nhân',
    description: 'Chuẩn bị thuốc cá nhân cần thiết, trang phục kín đáo áo dài tay và giày dép dễ tháo khi vào chùa.',
  },
  {
    number: '04',
    title: 'Nề nếp đoàn hành hương',
    description: 'Giữ đúng giờ giấc, không tách đoàn đi riêng lẻ để bảo đảm an toàn, hòa hợp và trang nghiêm.',
  },
];

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  {
    id: 'passport',
    category: 'Giấy tờ',
    label: 'Hộ chiếu gốc còn hạn ≥ 6 tháng',
    detail: 'Kiểm tra kỹ ngày hết hạn và trang trống đóng dấu xuất nhập cảnh Ấn Độ – Nepal.',
  },
  {
    id: 'photos',
    category: 'Giấy tờ',
    label: '2–4 ảnh thẻ 4x6 nền trắng',
    detail: 'Dùng cho thủ tục visa Nepal tại cửa khẩu và hồ sơ dự phòng.',
  },
  {
    id: 'luggage-weight',
    category: 'Hành lý',
    label: 'Cân hành lý ký gửi ≤ 30kg & xách tay ≤ 7kg',
    detail: 'Không để chất lỏng trên 100ml, vật sắc nhọn trong hành lý xách tay.',
  },
  {
    id: 'modest-wear',
    category: 'Tư trang',
    label: 'Áo dài tay, trang phục thanh lịch & áo tràng',
    detail: 'Ưu tiên vải thoáng mát ban ngày và áo khoác nhẹ cho buổi sáng sớm.',
  },
  {
    id: 'slip-on-shoes',
    category: 'Tư trang',
    label: 'Giày dép êm, dễ tháo khi vào chùa & thánh tích',
    detail: 'Mang thêm vớ (tất) sạch khi đi kinh hành trên sân đá mát buổi sáng.',
  },
  {
    id: 'medicine',
    category: 'Sức khỏe',
    label: 'Thuốc cá nhân, dầu gió & men tiêu hóa',
    detail: 'Chuẩn bị đủ liều dùng cho 12 ngày và bình giữ nhiệt nhỏ đựng nước ấm.',
  },
];
