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
  programTitle: 'Đầu Xuân Đinh Mùi 2027 · 12 Ngày Hành Hương',
  heroHeadline: 'Hành Trình Trở Về Đất Phật Ấn Độ – Nepal',
  heroSubtitle: '12 Ngày Hành Hương Đầu Xuân Đinh Mùi 2027 · Chiêm Bái Tứ Động Tâm',
  solarDates: '02/03 – 14/03/2027 (DL)',
  lunarDates: '25/01 – 07/02 Đinh Mùi (ÂL)',
  departureNote: 'Tập trung 17h00 ngày 02/03/2027 tại sân bay Tân Sơn Nhất',
  flightOutbound: 'SGN → DEL → GAY',
  flightReturn: 'GAY → BKK → SGN',
  priceFormatted: '28.000.000 VNĐ',
  priceUnit: '/ người',
  openingVow:
    '“Không đơn thuần là chuyến tham quan, đây là hành trình trở về cội nguồn tâm linh — nơi Đức Thế Tôn thị hiện, chứng ngộ chân lý và hoằng truyền Chánh pháp. Mỗi bước chân trên đất Phật là cơ hội nhìn lại chính mình, nuôi dưỡng lòng từ bi và thực hành tinh thần Học Phật – Tu Nhân.”',
  closingVow:
    '“Nguyện đem chút công đức phụng sự Tam Bảo, thành tâm kết nối những tấm lòng đồng đạo, góp một chút duyên lành cho đạo và đời. Nguyện cho tất cả chúng sanh đều được an vui, lợi lạc và cùng hướng về con đường giác ngộ.”',
  coordinatorName: 'Tịnh Thanh',
  coordinatorPhoneDisplay: '0388 770 353',
  coordinatorPhoneRaw: '0388770353',
  zaloUrl: 'https://zalo.me/0388770353',
  pdfUrl: '/assets/aistudio/Hanh_Huong_An_Do_Nepal_2027_Infographic_920f9e77.pdf',
  heroImage: '/api/v1/public/media/images/hero_bodh_gaya_sunrise_1798019419353.jpg',
  gangesImage: '/api/v1/public/media/images/journey_ganges_dawn_1798019421781.jpg',
};

export const RETURN_FLIGHT_INFO = {
  dateLabel: 'Chủ Nhật, 14/03/2027',
  departTime: '13h15',
  departAirport: 'Gaya (GAY)',
  transitTime: '17h40 → 19h20',
  transitAirport: 'Bangkok (nối chuyến 1h40’)',
  arriveTime: '21h05',
  arriveAirport: 'TP.HCM (SGN)',
  baggageNote: 'Theo thông tin vé: Không cần lấy và ký gửi lại hành lý tại Bangkok.',
};

export const OVERVIEW_PILLARS = [
  {
    value: '12 Ngày',
    title: 'Đầu Xuân Đinh Mùi 2027',
    detail: 'Khởi hành 02/03 – 14/03/2027 (25/01 – 07/02 ÂL), tập trung 17h00 tại Tân Sơn Nhất.',
  },
  {
    value: '4 Thánh Tích',
    title: 'Chiêm bái Tứ Động Tâm',
    detail: 'Bồ Đề Đạo Tràng, Câu Thi Na, Lâm Tỳ Ni và Vườn Lộc Uyển.',
  },
  {
    value: '2 Đường Bay',
    title: 'Đi New Delhi · Về Bangkok',
    detail: 'Đi: SGN → DEL → GAY. Về: GAY → BKK → SGN (không cần lấy lại hành lý tại Bangkok).',
  },
  {
    value: 'Chay Việt Nam',
    title: 'Thanh tịnh & ấm áp',
    detail: 'Cơm chay Việt Nam do đoàn tự nấu mỗi ngày, lưu trú trang nghiêm tại chùa và khách sạn.',
  },
];

export const SACRED_SITES: SacredSite[] = [
  {
    id: 'bodh-gaya',
    order: '01',
    meaning: 'Nơi Thành Đạo',
    name: 'Bồ Đề Đạo Tràng',
    location: 'Bodh Gaya · Bang Bihar, Ấn Độ',
    country: 'Ấn Độ',
    shortDesc:
      'Đại tháp Mahabodhi, cội Bồ Đề thiêng, Kim Cang Tòa và hồ Muchalinda — trái tim tâm linh nơi Đức Phật thành đạo.',
    spiritualNote:
      'Tại Kim Cang Tòa dưới tán cội Bồ Đề bên dòng sông Ni Liên Thiền, Thái tử Tất Đạt Đa sau 49 ngày thiền định đã giác ngộ hoàn toàn, khai mở con đường giải thoát cho muôn loài. Đây là trái tim tâm linh của toàn bộ hành trình 12 ngày đầu xuân.',
    practiceHighlights: [
      'Đảnh lễ Đại tháp Mahabodhi, cội Bồ Đề, Kim Cang Tòa và hồ Muchalinda.',
      'Chiêm bái Khổ Hạnh Lâm (Dungeshwari), tháp Sujata và dòng sông Ni Liên Thiền.',
      'Tham quan cụm chùa quốc tế và Chùa Việt Nam Phật Quốc Tự tại Bồ Đề Đạo Tràng.',
      'Trọn Ngày 11 tu tập, tụng kinh, thiền tọa, tổng kết và hồi hướng công đức dưới cội Bồ Đề.',
    ],
    itineraryDays: 'Ngày 01, 02, 03 & 11',
    image: '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
    imageAlt: 'Đại tháp Mahabodhi và cội Bồ Đề thiêng tại Bồ Đề Đạo Tràng, Ấn Độ',
  },
  {
    id: 'kushinagar',
    order: '02',
    meaning: 'Nơi Nhập Niết Bàn',
    name: 'Câu Thi Na',
    location: 'Kushinagar · Bang Uttar Pradesh, Ấn Độ',
    country: 'Ấn Độ',
    shortDesc:
      'Làm lễ dâng y áo trang nghiêm tại nơi Đức Phật nhập Đại Bát Niết Bàn và viếng tháp Trà Tỳ.',
    spiritualNote:
      'Trong dáng nằm an nhiên tự tại của tôn tượng Phật nhập Niết Bàn, mỗi hành giả lắng lòng quán chiếu lời di huấn cuối cùng của Đức Phật: “Các pháp hữu vi đều vô thường, hãy tinh tấn chớ phóng dật.”',
    practiceHighlights: [
      'Đảnh lễ tôn tượng Đức Phật nhập Niết Bàn và làm lễ dâng y áo cúng dường (1h30’).',
      'Viếng Đại tháp Ramabhar — nơi làm lễ Trà Tỳ kim thân Đức Thế Tôn.',
      'Nghỉ đêm an tịnh tại chùa ở Kushinagar trước khi xuất cảnh sang Nepal.',
    ],
    itineraryDays: 'Ngày 05 & 06',
    image: '/api/v1/public/media/images/site_kushinagar_nirvana_1798019421114.jpg',
    imageAlt: 'Tôn tượng Đức Phật nhập Niết Bàn tại Câu Thi Na, Ấn Độ',
  },
  {
    id: 'lumbini',
    order: '03',
    meaning: 'Nơi Đản Sinh',
    name: 'Lâm Tỳ Ni',
    location: 'Lumbini · Nepal',
    country: 'Nepal',
    shortDesc:
      'Đền Maya Devi bên hồ thiêng Puskarini, Trụ đá vua A-dục và dấu tích cố đô thành Ca Tỳ La Vệ.',
    spiritualNote:
      'Nằm dưới chân dãy Hy Mã Lạp Sơn yên bình tại Nepal, vườn Lâm Tỳ Ni mang nguồn năng lượng thanh lương, tinh khôi. Bên hồ thiêng Puskarini và đền Maya Devi, người hành hương như được trở về thuở ban sơ đầy hân hoan.',
    practiceHighlights: [
      'Chiêm bái Đền Maya Devi — nơi Đức Phật Thích Ca Mâu Ni đản sinh và Trụ đá vua A-dục.',
      'Tham quan thành cổ Ca Tỳ La Vệ (Kapilavastu) và khu tưởng niệm Vua Tịnh Phạn.',
      'Nghỉ đêm an lạc tại tự viện vùng Lâm Tỳ Ni (Nepal).',
    ],
    itineraryDays: 'Ngày 06 & 07',
    image: '/api/v1/public/media/images/site_lumbini_mayadevi_1798019420477.jpg',
    imageAlt: 'Đền Maya Devi soi bóng xuống hồ Puskarini tại Lâm Tỳ Ni, Nepal',
  },
  {
    id: 'sarnath',
    order: '04',
    meaning: 'Nơi Chuyển Pháp Luân',
    name: 'Vườn Lộc Uyển',
    location: 'Sarnath · Varanasi, Ấn Độ',
    country: 'Ấn Độ',
    shortDesc:
      'Đón bình minh trên dòng Sông Hằng, chiêm bái Đại tháp Dhamek và di tích tịnh xá nơi bài pháp đầu tiên được tuyên thuyết.',
    spiritualNote:
      'Tại tháp Dhamek uy nghi giữa công viên Lộc Uyển tĩnh lặng gần Varanasi, bài pháp Tứ Diệu Đế và Bát Chánh Đạo lần đầu tiên được tuyên thuyết cho năm anh em tôn giả Kiều Trần Như, chính thức hình thành ngôi Tam Bảo giữa thế gian.',
    practiceHighlights: [
      'Đi tàu ngắm bình minh thanh tịnh trên dòng Sông Hằng vào sáng Ngày 10.',
      'Chiêm bái Đại tháp Dhamek — nơi Đức Phật thuyết bài pháp đầu tiên.',
      'Viếng di tích tịnh xá và các công trình Phật giáo cổ đại tại Lộc Uyển.',
    ],
    itineraryDays: 'Ngày 10',
    image: '/api/v1/public/media/images/site_sarnath_stupa_1798019418380.jpg',
    imageAlt: 'Đại tháp Dhamek tại Vườn Lộc Uyển, Sarnath, Ấn Độ',
  },
];

export const ROUTE_STOPS = [
  { name: 'TP.HCM', country: 'Việt Nam' },
  { name: 'New Delhi', country: 'Ấn Độ' },
  { name: 'Bodh Gaya', country: 'Ấn Độ', sacred: true },
  { name: 'Nalanda', country: 'Ấn Độ' },
  { name: 'Vaishali', country: 'Ấn Độ' },
  { name: 'Kushinagar', country: 'Ấn Độ', sacred: true },
  { name: 'Lumbini', country: 'Nepal', sacred: true },
  { name: 'Shravasti', country: 'Ấn Độ' },
  { name: 'Varanasi · Sarnath', country: 'Ấn Độ', sacred: true },
  { name: 'Gaya', country: 'Ấn Độ' },
  { name: 'Bangkok', country: 'Thái Lan' },
  { name: 'TP.HCM', country: 'Việt Nam' },
];

export const ITINERARY_DAYS: ItineraryDay[] = [
  {
    id: 'day-1',
    dayLabel: 'Ngày 01',
    dateLabel: '02–03/03',
    weekday: 'Thứ Ba – Tư',
    title: 'TP.HCM – New Delhi – Gaya (Bồ Đề Đạo Tràng)',
    locationTag: 'CHUYẾN BAY ĐI',
    distanceOrRoute: 'SGN → DEL → GAY',
    region: 'chuyen-bay',
    accommodation: 'Chùa / Khách sạn tại Bodh Gaya',
    highlightSiteId: 'bodh-gaya',
    summary:
      'Tập trung tại Tân Sơn Nhất, bay quá cảnh New Delhi đến Gaya và có buổi đảnh lễ đầu tiên tại Đại tháp Mahabodhi.',
    events: [
      {
        time: '17h00',
        activity: 'Tập trung tại sân bay quốc tế Tân Sơn Nhất.',
      },
      {
        time: '18h00',
        activity: 'Kiểm tra hộ chiếu, hành lý & làm thủ tục xuất cảnh.',
      },
      {
        time: '20h55',
        activity: 'Bay đi Gaya, quá cảnh tại New Delhi.',
      },
      {
        time: '00h55',
        activity: '(03/03) Đến New Delhi, nhận & ký gửi lại hành lý.',
      },
      {
        time: '09h15',
        activity: 'Bay tiếp đi Gaya · 11h00 đến sân bay Gaya, về chùa/khách sạn ăn nghỉ.',
      },
      {
        time: '16h00',
        activity: 'Viếng Đại tháp Mahabodhi, cội Bồ Đề, Kim Cang Tòa, hồ Muchalinda.',
      },
      {
        time: '17h00',
        activity: 'Tìm hiểu lịch sử Bồ Đề Đạo Tràng · 18h00 ăn tối & nghỉ ngơi.',
      },
    ],
    footnote:
      'Hộ chiếu gốc còn hạn tối thiểu 06 tháng (đến 02/09/2027) · Chiều đi quá cảnh New Delhi cần nhận & ký gửi lại hành lý · Giữ kỹ tiền bạc và giấy tờ cá nhân.',
  },
  {
    id: 'day-2',
    dayLabel: 'Ngày 02',
    dateLabel: '04/03',
    weekday: 'Thứ Năm',
    title: 'Khổ Hạnh Lâm – Tháp Sujata – Sông Ni Liên Thiền',
    locationTag: 'BODH GAYA',
    region: 'an-do',
    accommodation: 'Nghỉ đêm tại chùa (Bodh Gaya)',
    highlightSiteId: 'bodh-gaya',
    summary:
      'Chiêm bái dấu tích 6 năm tu khổ hạnh tại núi Dungeshwari, tháp Sujata, dòng sông Ni Liên Thiền và thời khóa buổi tối quanh Đại tháp.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng.',
      },
      {
        time: '07h00',
        activity: 'Viếng Khổ Hạnh Lâm (Dungeshwari) — nơi Đức Phật tu khổ hạnh 6 năm.',
      },
      {
        time: '09h30',
        activity: 'Viếng tháp Sujata — nơi nàng Sujata dâng bát sữa cúng dường.',
      },
      {
        time: '10h30',
        activity: 'Thăm dòng sông Ni Liên Thiền.',
      },
      {
        time: '17h00',
        activity: 'Trở lại Đại tháp Mahabodhi: tụng kinh, thiền, kinh hành quanh tháp.',
      },
      {
        time: '19h00',
        activity: 'Ăn tối và nghỉ đêm tại chùa.',
      },
    ],
  },
  {
    id: 'day-3',
    dayLabel: 'Ngày 03',
    dateLabel: '05/03',
    weekday: 'Thứ Sáu',
    title: 'Bồ Đề Đạo Tràng – Chùa Quốc Tế & Việt Nam Phật Quốc Tự',
    locationTag: 'THÀNH ĐẠO',
    region: 'an-do',
    accommodation: 'Nghỉ đêm tại khách sạn (Bodh Gaya)',
    highlightSiteId: 'bodh-gaya',
    summary:
      'Tham quan cụm tự viện quốc tế quanh Bồ Đề Đạo Tràng, đảnh lễ Chùa Việt Nam Phật Quốc Tự và tu tập trang nghiêm buổi chiều tối.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng.',
      },
      {
        time: '07h00',
        activity: 'Tham quan cụm chùa quốc tế (Đài Loan, Tây Tạng, Bhutan, Nhật Bản…).',
      },
      {
        time: '11h30',
        activity: 'Ăn cơm trưa và nghỉ ngơi.',
      },
      {
        time: '15h00',
        activity: 'Tham quan Chùa Việt Nam Phật Quốc Tự.',
      },
      {
        time: '17h00',
        activity: 'Tu tập tại Đại tháp Mahabodhi: tụng kinh, hành thiền, kinh hành.',
      },
      {
        time: '19h00',
        activity: 'Ăn tối và nghỉ đêm tại khách sạn.',
      },
    ],
  },
  {
    id: 'day-4',
    dayLabel: 'Ngày 04',
    dateLabel: '06/03',
    weekday: 'Thứ Bảy',
    title: 'Núi Linh Thứu – Trúc Lâm Tịnh Xá – Đại Học Nalanda – Vaishali',
    locationTag: 'VƯƠNG XÁ',
    distanceOrRoute: '73 km + 137 km',
    region: 'an-do',
    accommodation: 'Chùa Kiều Đàm Di (Vaishali)',
    summary:
      'Lên đỉnh núi Linh Thứu, dùng trưa tại Trúc Lâm Tịnh Xá, viếng phế tích Đại học Phật học cổ đại Nalanda và về Chùa Kiều Đàm Di.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, đi núi Linh Thứu (73 km, ~2 giờ).',
      },
      {
        time: '08h00',
        activity: 'Viếng núi Linh Thứu (2 giờ) · 10h00 viếng & ăn trưa tại Trúc Lâm Tịnh Xá.',
      },
      {
        time: '13h00',
        activity: 'Viếng di tích Đại học cổ Nalanda (trung tâm Phật học cổ đại Ấn Độ).',
      },
      {
        time: '14h00',
        activity: 'Khởi hành đi Vaishali (137 km) về Chùa Kiều Đàm Di.',
      },
      {
        time: '18h00',
        activity: 'Đến chùa dùng cơm, nhận phòng và nghỉ đêm.',
      },
    ],
  },
  {
    id: 'day-5',
    dayLabel: 'Ngày 05',
    dateLabel: '07/03',
    weekday: 'Chủ Nhật',
    title: 'Vaishali – Câu Thi Na (Kushinagar)',
    locationTag: 'CÂU THI NA',
    distanceOrRoute: '178 km · ~5 giờ',
    region: 'an-do',
    accommodation: 'Chùa Kushinagar',
    mealNote: 'Đoàn chuẩn bị cơm chay Việt mang theo dùng trưa',
    highlightSiteId: 'kushinagar',
    summary:
      'Viếng Vaishali Stupa, trường học Kiều Đàm Di, tháp tưởng niệm Ngài A-nan, đảnh lễ Xá lợi Phật và di chuyển về Câu Thi Na.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, chuẩn bị cơm chay mang theo dùng trưa.',
      },
      {
        time: '07h00',
        activity: 'Viếng Vaishali Stupa (2 giờ) · 08h00 thăm trường học Kiều Đàm Di.',
      },
      {
        time: '09h00',
        activity: 'Viếng tháp tưởng niệm Ngài A-nan (nơi xin lập Ni đoàn đầu tiên).',
      },
      {
        time: '10h00',
        activity: 'Đảnh lễ Xá lợi Phật tại Vaishali.',
      },
      {
        time: '11h00',
        activity: 'Dùng cơm & di chuyển về Kushinagar (178 km, ~5 giờ).',
      },
      {
        time: '16h00',
        activity: 'Nhận phòng, ăn cơm và nghỉ đêm tại chùa Kushinagar.',
      },
    ],
  },
  {
    id: 'day-6',
    dayLabel: 'Ngày 06',
    dateLabel: '08/03',
    weekday: 'Thứ Hai',
    title: 'Câu Thi Na – Biên Giới – Lâm Tỳ Ni (Nepal)',
    locationTag: 'NHẬP CẢNH NEPAL',
    distanceOrRoute: '135 km · ~3h30’',
    region: 'nepal',
    accommodation: 'Chùa tại Lumbini (Nepal)',
    highlightSiteId: 'kushinagar',
    summary:
      'Trang nghiêm làm lễ dâng y áo tại nơi Đức Phật nhập Niết Bàn, viếng tháp Trà Tỳ rồi xuất cảnh sang đất Phật Lâm Tỳ Ni (Nepal).',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, viếng cụm thánh tích Kushinagar.',
      },
      {
        time: '07h00',
        activity: 'Viếng nơi Đức Phật nhập Niết Bàn, làm lễ dâng y áo (1h30’).',
      },
      {
        time: '08h30',
        activity: 'Viếng nơi làm lễ Trà Tỳ Đức Phật.',
      },
      {
        time: '09h00',
        activity: 'Khởi hành đi Lumbini – Nepal (135 km, ~3h30’).',
      },
      {
        time: '12h30',
        activity: 'Ăn trưa & làm thủ tục nhập cảnh Nepal (~3 giờ).',
      },
      {
        time: '15h30',
        activity: 'Về chùa tại Lumbini · 18h00 nhận phòng, ăn tối & nghỉ đêm.',
      },
    ],
  },
  {
    id: 'day-7',
    dayLabel: 'Ngày 07',
    dateLabel: '09/03',
    weekday: 'Thứ Ba',
    title: 'Lâm Tỳ Ni – Đền Maya Devi – Thành Ca Tỳ La Vệ',
    locationTag: 'ĐẢN SINH',
    region: 'nepal',
    accommodation: 'Chùa tại Lâm Tỳ Ni (Nepal)',
    highlightSiteId: 'lumbini',
    summary:
      'Chiêm bái Đền Maya Devi nơi Đức Phật Thích Ca Mâu Ni đản sinh và thăm cố đô thành Ca Tỳ La Vệ cùng khu tưởng niệm Vua Tịnh Phạn.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng.',
      },
      {
        time: '07h00',
        activity: 'Viếng đền Maya Devi — nơi Đức Phật Thích Ca Mâu Ni đản sinh.',
      },
      {
        time: '11h00',
        activity: 'Về chùa dùng cơm trưa và nghỉ ngơi.',
      },
      {
        time: '13h00',
        activity: 'Tham quan thành Ca Tỳ La Vệ & khu tưởng niệm Vua Tịnh Phạn.',
      },
      {
        time: '17h00',
        activity: 'Dùng cơm chiều · 18h00 nghỉ đêm tại Lâm Tỳ Ni.',
      },
    ],
  },
  {
    id: 'day-8',
    dayLabel: 'Ngày 08',
    dateLabel: '10/03',
    weekday: 'Thứ Tư',
    title: 'Kapilavastu – Nhập Cảnh Lại Ấn Độ – Shravasti',
    locationTag: 'VỀ ẤN ĐỘ',
    distanceOrRoute: '186 km',
    region: 'nepal',
    accommodation: 'Chùa Myanmar tại Shravasti',
    summary:
      'Hoàn tất thủ tục cửa khẩu trở lại Ấn Độ và di chuyển về vùng đất cổ Thành Xá Vệ (Shravasti).',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng.',
      },
      {
        time: '08h00',
        activity: 'Di chuyển ra cửa khẩu làm thủ tục nhập cảnh lại Ấn Độ.',
      },
      {
        time: '11h00',
        activity: 'Ăn trưa, khởi hành đi Shravasti (186 km).',
      },
      {
        time: '17h30',
        activity: 'Về chùa Myanmar dùng cơm tối & nghỉ đêm tại Shravasti.',
      },
    ],
  },
  {
    id: 'day-9',
    dayLabel: 'Ngày 09',
    dateLabel: '11/03',
    weekday: 'Thứ Năm',
    title: 'Thành Xá Vệ – Kỳ Viên Tịnh Xá – Varanasi',
    locationTag: 'SHRAVASTI',
    distanceOrRoute: '326 km',
    region: 'an-do',
    accommodation: 'Khách sạn tại Varanasi',
    mealNote: 'Dùng bữa trưa tại nhà hàng chay Ấn Độ chọn lọc',
    summary:
      'Viếng nhà Ngài Cấp Cô Độc, Ngài Vô Não và Kỳ Viên Tịnh Xá (Jetavana) nơi Đức Phật an cư thuyết pháp, sau đó di chuyển về Varanasi.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng.',
      },
      {
        time: '06h30',
        activity: 'Viếng di tích nhà Ngài Cấp Cô Độc & Ngài Vô Não.',
      },
      {
        time: '08h00',
        activity: 'Viếng Kỳ Viên Tịnh Xá (Jetavana) — nơi Đức Phật an cư & thuyết pháp.',
      },
      {
        time: '11h00',
        activity: 'Di chuyển về Varanasi – Sarnath (326 km).',
      },
      {
        time: '12h00',
        activity: 'Ăn cơm nhà hàng chay Ấn Độ · 16h00 nhận phòng nghỉ đêm Varanasi.',
      },
    ],
  },
  {
    id: 'day-10',
    dayLabel: 'Ngày 10',
    dateLabel: '12/03',
    weekday: 'Thứ Sáu',
    title: 'Sông Hằng – Vườn Lộc Uyển (Sarnath) – Bodh Gaya',
    locationTag: 'CHUYỂN PHÁP LUÂN',
    distanceOrRoute: '256 km · ~6h30’',
    region: 'an-do',
    accommodation: 'Chùa gần Bồ Đề Đạo Tràng',
    highlightSiteId: 'sarnath',
    summary:
      'Đi tàu ngắm bình minh trên dòng Sông Hằng, chiêm bái Vườn Lộc Uyển & Đại tháp Dhamek rồi trở lại Bồ Đề Đạo Tràng.',
    events: [
      {
        time: '05h00',
        activity: 'Ăn sáng & đi tàu ngắm bình minh trên Sông Hằng.',
      },
      {
        time: '08h00',
        activity: 'Viếng Vườn Lộc Uyển (Sarnath).',
      },
      {
        time: '09h00',
        activity: 'Chiêm bái tháp Dhamek (bài pháp đầu tiên của Đức Phật).',
      },
      {
        time: '10h00',
        activity: 'Viếng di tích tịnh xá & công trình Phật giáo tại Lộc Uyển.',
      },
      {
        time: '11h00',
        activity: 'Ăn trưa, khởi hành về Gaya (256 km, ~6h30’).',
      },
      {
        time: '18h00',
        activity: 'Về chùa nhận phòng nghỉ ngơi gần Bồ Đề Đạo Tràng.',
      },
    ],
  },
  {
    id: 'day-11',
    dayLabel: 'Ngày 11',
    dateLabel: '13/03',
    weekday: 'Thứ Bảy',
    title: 'Bồ Đề Đạo Tràng – Ngày Tu Tập & Tri Ân',
    locationTag: 'HỒI HƯỚNG',
    region: 'an-do',
    accommodation: 'Nghỉ đêm tại Gaya',
    highlightSiteId: 'bodh-gaya',
    summary:
      'Trọn ngày lễ Phật, tụng kinh, thiền tọa dưới cội Bồ Đề, mua sắm vật phẩm Phật giáo và tổng kết hồi hướng công đức.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng · 07h00 tập trung về Đại tháp Mahabodhi.',
      },
      {
        time: '08h00',
        activity: 'Lễ Phật, tụng kinh, thiền tọa và đảnh lễ cội Bồ Đề.',
      },
      {
        time: '11h00',
        activity: 'Ăn trưa · 13h00 tự do mua quà lưu niệm, vật phẩm Phật giáo.',
      },
      {
        time: '16h00',
        activity: 'Tổng kết hành trình, chia sẻ cảm nhận & hồi hướng công đức.',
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
    dateLabel: '14/03',
    weekday: 'Chủ Nhật',
    title: 'Gaya – Bangkok – TP.HCM (Kết thúc hành trình)',
    locationTag: 'CHUYẾN BAY VỀ',
    distanceOrRoute: 'GAY → BKK → SGN',
    region: 'chuyen-bay',
    summary:
      'Bay từ Gaya quá cảnh Bangkok (nối chuyến 1h40’, không cần lấy lại hành lý) về Tân Sơn Nhất lúc 21h05, hoàn mãn hành trình Đầu Xuân 2027.',
    events: [
      {
        time: '06h00',
        activity: 'Ăn sáng, kiểm tra hành lý & giấy tờ · 10h00 trả phòng ra sân bay.',
      },
      {
        time: '13h15',
        activity: 'Khởi hành từ Gaya (GAY) quá cảnh tại Bangkok.',
      },
      {
        time: '17h40',
        activity: 'Đến Bangkok · 19h20 tiếp tục bay về TP.HCM (nối chuyến 1h40’).',
      },
      {
        time: '21h05',
        activity: 'Về đến sân bay quốc tế Tân Sơn Nhất. Hoàn mãn hành trình.',
      },
    ],
    footnote:
      'Theo thông tin vé chuyến bay về (14/03/2027): Không cần lấy và ký gửi lại hành lý tại Bangkok.',
  },
];

export const PACKAGE_INCLUSIONS = [
  'Vé máy bay quốc tế & nội địa khứ hồi (SGN → DEL → GAY và GAY → BKK → SGN)',
  'Visa Ấn Độ 1 năm & thủ tục visa Nepal',
  'Xe đưa đón suốt tuyến Ấn Độ – Nepal',
  'Cơm chay Việt Nam thanh tịnh do đoàn tự nấu',
  'Khách sạn / lưu trú chùa & vé tham quan',
  'Hướng dẫn viên theo đoàn xuyên suốt hành trình',
];

export const PAYMENT_STEPS = [
  {
    phase: 'Đợt 1 · Đặt cọc',
    amount: '15.000.000 VNĐ',
    description: 'Mua vé máy bay & làm visa Ấn Độ.',
  },
  {
    phase: 'Đợt 2 · Hoàn tất',
    amount: '13.000.000 VNĐ',
    description: 'Đóng trước ngày khởi hành 15 ngày (trước 15/02/2027).',
  },
];

export const PREPARATION_GUIDES = [
  {
    number: '01',
    title: 'Hộ chiếu & hồ sơ Visa',
    description:
      'Hộ chiếu gốc còn hạn tối thiểu 06 tháng (đến 02/09/2027); chuẩn bị ảnh thẻ 4×6 để hoàn thiện Visa Ấn Độ & giấy tờ nhập cảnh Nepal.',
  },
  {
    number: '02',
    title: 'Lưu ý hành lý nối chuyến',
    description:
      'Chiều đi (03/03) quá cảnh New Delhi cần nhận & ký gửi lại hành lý. Chiều về (14/03) quá cảnh Bangkok (1h40’) không cần lấy lại hành lý.',
  },
  {
    number: '03',
    title: 'Tư trang & sức khỏe',
    description:
      'Mang thuốc cá nhân, nón, áo dài tay, giày dép dễ tháo khi vào nơi thờ tự; giữ gìn tiền bạc, giấy tờ & tư trang.',
  },
  {
    number: '04',
    title: 'Tinh thần đoàn kết & trang nghiêm',
    description:
      'Đúng giờ giấc, đoàn kết, hòa hợp và không tự ý tách đoàn khi chưa có sự đồng ý của trưởng đoàn để đảm bảo an toàn và trang nghiêm.',
  },
];

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  {
    id: 'passport',
    category: 'Giấy tờ',
    label: 'Hộ chiếu gốc còn hạn ≥ 6 tháng (đến 02/09/2027)',
    detail: 'Kiểm tra kỹ ngày hết hạn và trang trống đóng dấu xuất nhập cảnh Ấn Độ – Nepal.',
  },
  {
    id: 'photos',
    category: 'Giấy tờ',
    label: 'Ảnh thẻ 4×6 nền trắng hoàn thiện hồ sơ Visa',
    detail: 'Dùng cho thủ tục Visa Ấn Độ 1 năm, giấy tờ nhập cảnh Nepal và hồ sơ dự phòng.',
  },
  {
    id: 'transit-luggage',
    category: 'Hành lý',
    label: 'Sắp xếp hành lý gọn cho chặng nối chuyến New Delhi & Bangkok',
    detail: 'Chiều đi (New Delhi) cần nhận & ký gửi lại hành lý; chiều về (Bangkok) hành lý nối thẳng về TP.HCM.',
  },
  {
    id: 'modest-wear',
    category: 'Tư trang',
    label: 'Áo dài tay, nón, trang phục thanh lịch & áo tràng',
    detail: 'Tháng 3 đầu xuân Bắc Ấn nắng ấm ban ngày và dịu mát sáng sớm/tối.',
  },
  {
    id: 'slip-on-shoes',
    category: 'Tư trang',
    label: 'Giày dép êm, dễ tháo khi vào nơi thờ tự',
    detail: 'Mang thêm vớ (tất) sạch khi đi kinh hành trên sân đá tại các Thánh tích.',
  },
  {
    id: 'medicine',
    category: 'Sức khỏe',
    label: 'Thuốc cá nhân, dầu gió & giữ kỹ tiền bạc giấy tờ',
    detail: 'Chuẩn bị đủ liều dùng cho 12 ngày và túi đeo gọn sát người cho hộ chiếu, tiền mặt.',
  },
];
