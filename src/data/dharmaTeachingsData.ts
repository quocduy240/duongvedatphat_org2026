export interface DharmaSecretPillar {
  order: string;
  label: string;
  title: string;
  summary: string;
  practiceCue: string;
  articleSlug: string;
}

export interface ArticleEditorialMeta {
  figureLabel: string;
  figureCaption: string;
  readingMinutes: number;
  keyTakeaways: string[];
}

/**
 * 4 cốt lõi thực hành ("Mật pháp") được chắt lọc từ các bài pháp thoại & video tư liệu
 * của Hòa thượng Thích Huyền Diệu (kênh Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official).
 */
export const THAY_HUYEN_DIEU_FOUR_SECRETS: DharmaSecretPillar[] = [
  {
    order: '01',
    label: 'Mật pháp chuyển hóa',
    title: 'Hai câu "Cảm ơn – Xin lỗi" & Gieo phước từ việc nhỏ',
    summary:
      'Gốc rễ an lạc nằm ngay trong luật Nhân Quả: biết tri ân tứ ân, thành tâm nhận lỗi để tháo gỡ oán kết và khởi tâm thiện từ những việc rất nhỏ như nhặt mảnh ván có đinh rỉ trên đường.',
    practiceCue: 'Mỗi ngày mở lời cảm ơn chân thành và buông bỏ tâm trách móc.',
    articleSlug: 'mat-phap-thanh-cong-an-lac-thay-huyen-dieu',
  },
  {
    order: '02',
    label: 'Pháp môn hành trì',
    title: 'Lạy Kinh Diệu Pháp Liên Hoa — Mỗi chữ một lạy',
    summary:
      'Chí tâm đảnh lễ từng chữ kinh Pháp Hoa giúp thân–khẩu–ý quy về một mối, hàng phục ngã mạn, làm dịu phiền não và khai mở trí tuệ ngay dưới cội Bồ Đề.',
    practiceCue: 'Giữ hơi thở chậm rãi, lạy bằng lòng kính tin chứ không cầu nhanh.',
    articleSlug: 'huong-dan-lay-kinh-phap-hoa',
  },
  {
    order: '03',
    label: 'Hạnh Thường Bất Khinh',
    title: 'Tôn trọng – Hòa hợp – Tri ân giữa đời thường',
    summary:
      'Noi theo phẩm Bồ Tát Thường Bất Khinh, nhìn thấy Phật tính nơi mỗi người và nuôi dưỡng tâm từ bi không phân biệt — như câu chuyện Cầu Từ Bi và đàn Hồng Hạc bay về Lâm Tỳ Ni.',
    practiceCue: 'Trong đoàn 12 ngày, nâng đỡ cô bác lớn tuổi và giữ nếp hòa hợp.',
    articleSlug: 'ton-trong-hoa-hop-tri-an',
  },
  {
    order: '04',
    label: 'Tỉnh thức trên Tứ Động Tâm',
    title: 'Chiêm bái để quay về nương tựa tự tâm',
    summary:
      'Từ Đản Sinh, Thành Đạo, Chuyển Pháp Luân đến Nhập Niết Bàn, mỗi thánh tích là tấm gương phản chiếu bài học Trung Đạo, vô thường và nguyện lực hồi hướng cho muôn loài.',
    practiceCue: 'Đặt điện thoại xuống vài phút tại mỗi thánh tích để thở và quán niệm.',
    articleSlug: 'ket-noi-bo-de-dao-trang-lumbini',
  },
];

export const ARTICLE_EDITORIAL_META: Record<string, ArticleEditorialMeta> = {
  'mat-phap-thanh-cong-an-lac-thay-huyen-dieu': {
    figureLabel: 'Tư liệu 01 · Mật pháp Thầy Huyền Diệu',
    figureCaption:
      'Hình ảnh biên tập: Khoảnh khắc lắng tâm đảnh lễ dưới ánh bình minh Bồ Đề Đạo Tràng — biểu trưng cho con đường chuyển hóa thân tâm từ những hạt giống thiện lành nhỏ nhất.',
    readingMinutes: 5,
    keyTakeaways: [
      'Luật Nhân Quả vận hành công bằng: muốn gặt quả bình an và thành tựu, hãy bắt đầu gieo nhân tử tế từ việc nhỏ nhất mỗi ngày.',
      'Thực tập thường xuyên hai câu "Cảm ơn" (tri ân tứ ân) và "Xin lỗi" (sám hối chân thành) để hóa giải chướng duyên.',
      'Thực hành hạnh Bồ Tát Thường Bất Khinh: tôn trọng mọi người như những vị Phật tương lai.',
    ],
  },
  'huong-dan-lay-kinh-phap-hoa': {
    figureLabel: 'Tư liệu 02 · Hành trì Kinh Pháp Hoa',
    figureCaption:
      'Hình ảnh biên tập: Hành giả trang nghiêm mở trang kinh bên cội Bồ Đề vào sáng sớm — nơi đoàn dành trọn Ngày 02, Ngày 03 và Ngày 11 để tụng kinh, lễ lạy và thiền tọa.',
    readingMinutes: 5,
    keyTakeaways: [
      'Xướng niệm thành kính: "Chí tâm đảnh lễ Nam mô Đại thừa Diệu Pháp Liên Hoa Kinh, Nam mô Pháp Hoa Hội Thượng Phật Bồ Tát".',
      'Mỗi chữ một lạy giúp thân bớt phóng dật, khẩu thanh tịnh và ý lắng dịu ngã mạn.',
      'Cô bác lớn tuổi có thể linh hoạt xá sâu hoặc quán tưởng tùy sức khỏe, cốt ở lòng thành kính và tỉnh thức.',
    ],
  },
  'an-viet-nam-phat-quoc-tu-an-do': {
    figureLabel: 'Tư liệu 03 · Bồ Đề Đạo Tràng (Ngày 03)',
    figureCaption:
      'Hình ảnh biên tập: Mái chùa ngói cong mang hồn cốt Việt bên hồ sen sớm mai hài hòa cùng bóng Đại tháp Mahabodhi — dấu ấn hơn nửa thế kỷ hạnh nguyện phụng sự trên Đất Phật.',
    readingMinutes: 4,
    keyTakeaways: [
      'Khởi duyên từ chuyến chiêm bái đầu tiên năm 1969 của Hòa thượng Thích Huyền Diệu tại Bồ Đề Đạo Tràng.',
      'Từ mảnh đất 450 m² ban đầu vươn lên khuôn viên 30.000 m² — mái nhà tâm linh của người Việt giữa lòng Bihar.',
      'Đoàn ghé thăm và đảnh lễ vào chiều Ngày 03 (05/03/2027) trước thời khóa tụng kinh tại Đại tháp Mahabodhi.',
    ],
  },
  'ky-tich-lam-ty-ni-hong-hac': {
    figureLabel: 'Tư liệu 04 · Lâm Tỳ Ni, Nepal (Ngày 07)',
    figureCaption:
      'Hình ảnh biên tập: Đôi chim Hồng Hạc (Sarus Crane) bên vùng đầm sen sớm mai với bóng Chùa Một Cột trên đất Lâm Tỳ Ni — minh chứng sống động cho năng lượng từ bi đánh thức thiên nhiên.',
    readingMinutes: 5,
    keyTakeaways: [
      'Ngôi chùa quốc tế đầu tiên được Quốc vương Nepal Birendra cấp đất tại Lâm Tỳ Ni, khởi dựng từ túp lều đơn sơ với 60 USD.',
      'Chùa Một Cột tại Lâm Tỳ Ni lớn gấp 2,5 lần bản gốc, được thiết kế cùng cố kiến trúc sư Nguyễn Bá Lăng.',
      'Kỳ tích bảo tồn thiên nhiên: từ đôi chim quý hiếm ban đầu, đàn Sếu đầu đỏ (Hồng Hạc) hồi sinh mạnh mẽ giữa vùng đất Đản Sinh.',
    ],
  },
  'ton-trong-hoa-hop-tri-an': {
    figureLabel: 'Tư liệu 05 · Cầu Từ Bi & Hòa bình Nepal',
    figureCaption:
      'Hình ảnh biên tập: Nhịp cầu bình yên bắc qua dòng sông quê vùng Lâm Tỳ Ni trong sương sớm — nơi trẻ em đến trường an toàn và chư Tăng đồng hành cùng người dân bản địa.',
    readingMinutes: 4,
    keyTakeaways: [
      'Câu chuyện hy hữu về Cầu Từ Bi: dự toán 35.000 USD nhưng Phật tử phát tâm hơn 90.000 USD, sau khi hoàn thành Thầy gửi trả lại toàn bộ phần tịnh tài dư.',
      'Bệnh viện Tình Thương, học bổng khuyến học và những nhịp cầu đối thoại âm thầm góp phần mang lại hòa bình tại Nepal.',
      'Ứng dụng 3 chữ vàng "Tôn trọng – Hòa hợp – Tri ân" trong mọi tương tác suốt 12 ngày đồng hành.',
    ],
  },
  'kho-hanh-lam-va-trung-dao-bo-de-dao-trang': {
    figureLabel: 'Tư liệu 06 · Động Dungeshwari & Sông Ni Liên Thiền (Ngày 02)',
    figureCaption:
      'Hình ảnh biên tập: Sương sớm bảng lảng trên bãi cát rộng sông Ni Liên Thiền hướng về dãy núi Dungeshwari — nơi Đức Phật nhận ra chân lý Trung Đạo sau 6 năm khổ hạnh.',
    readingMinutes: 5,
    keyTakeaways: [
      '6 năm ép xác tại động Pragbodhi (Dungeshwari) để lại bài học lớn: cả hưởng thụ lẫn hành xác cực đoan đều không đưa đến giải thoát.',
      'Bát cháo sữa của nàng Sujata bên dòng Ni Liên Thiền là bước ngoặt khôi phục sức khỏe để bước vào 49 ngày thiền định dưới cội Bồ Đề.',
      'Thực tập Trung Đạo trong chuyến đi: biết điều hòa sức khỏe, ăn ngủ chừng mực và giữ tâm quân bình.',
    ],
  },
  'nui-linh-thuu-va-dai-hoc-co-nalanda': {
    figureLabel: 'Tư liệu 07 · Vương Xá & Đại học cổ Nalanda (Ngày 04)',
    figureCaption:
      'Hình ảnh biên tập: Bậc đá cổ dẫn lên đỉnh Linh Thứu (Gridhrakuta) giữa sương sớm và sắc gạch đỏ ấm của phế tích Đại học Phật giáo Nalanda — hai đỉnh cao của Pháp Hoa và Trí Tuệ.',
    readingMinutes: 5,
    keyTakeaways: [
      'Đỉnh Linh Thứu (Vương Xá) là nơi Đức Phật tuyên thuyết Kinh Diệu Pháp Liên Hoa, Đại Bát Nhã và Bát Nhã Tâm Kinh.',
      'Đại học cổ Nalanda (thế kỷ V–XII) từng quy tụ hàng vạn tăng sĩ khắp châu Á, gắn liền tên tuổi Bồ tát Long Thọ và Pháp sư Huyền Trang.',
      'Điểm dừng chân trọng tâm của Ngày 04 (06/03/2027) cùng Trúc Lâm Tịnh Xá trước khi về Chùa Kiều Đàm Di.',
    ],
  },
  'ket-noi-bo-de-dao-trang-lumbini': {
    figureLabel: 'Tư liệu 08 · Tổng quan Tứ Động Tâm & Kỳ Viên (Ngày 01–11)',
    figureCaption:
      'Tư liệu Thánh tích: Đại tháp Dhamek tại Vườn Lộc Uyển (Sarnath) — một trong bốn trụ cột của hành trình khép kín 12 ngày kết nối Ấn Độ và Nepal.',
    readingMinutes: 4,
    keyTakeaways: [
      'Hiểu mạch liên kết từ Lâm Tỳ Ni (Đản Sinh) → Bồ Đề Đạo Tràng (Thành Đạo) → Lộc Uyển (Chuyển Pháp Luân) → Câu Thi Na (Niết Bàn).',
      'Kết hợp chiêm bái Kỳ Viên Tịnh Xá (nơi Đức Phật an cư 24 mùa mưa) và bình minh trên dòng Sông Hằng.',
      'Chuẩn bị tâm thế tỉnh thức cho người lần đầu đặt chân đến xứ Phật.',
    ],
  },
  'dau-tich-ca-ty-la-ve': {
    figureLabel: 'Tư liệu 09 · Cố đô Ca Tỳ La Vệ (Ngày 07)',
    figureCaption:
      'Tư liệu Thánh tích: Không gian thanh tịnh tại đền Maya Devi và vùng đất cố đô Ca Tỳ La Vệ, Nepal — nơi lưu dấu 29 năm tuổi trẻ và bước chân vượt thành xuất gia của Thái tử Tất Đạt Đa.',
    readingMinutes: 4,
    keyTakeaways: [
      'Ca Tỳ La Vệ (Kapilavastu) lưu giữ nền móng cung điện hoàng tộc Thích Ca và khu tưởng niệm Vua Tịnh Phạn.',
      'Quán chiếu lý tưởng xuất trần: từ bỏ ngai vàng không phải trốn chạy, mà để tìm phương thuốc giải thoát khổ đau cho cả cha mẹ và muôn loài.',
      'Chiều Ngày 07 (09/03/2027) đoàn chiêm bái sau buổi sáng đảnh lễ đền Maya Devi.',
    ],
  },
};

export function getArticleEditorialMeta(slug: string, markdown?: string): ArticleEditorialMeta {
  const curated = ARTICLE_EDITORIAL_META[slug];
  if (curated) return curated;
  return {
    figureLabel: 'Tư liệu Đường Về Đất Phật',
    figureCaption: 'Tư liệu hành hương và thực hành chiêm bái trên đất Phật Ấn Độ – Nepal.',
    readingMinutes: estimateReadingMinutes(markdown || ''),
    keyTakeaways: [],
  };
}

export function estimateReadingMinutes(markdown: string): number {
  const words = markdown
    .replace(/[#>*_`[\]()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(2, Math.min(12, Math.ceil(words / 180)));
}
