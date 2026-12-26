INSERT OR REPLACE INTO tours (
  id, slug, title, subtitle, departure_date, return_date, solar_dates_label, lunar_dates_label,
  gathering_note, price_vnd, deposit_phase1_vnd, deposit_phase2_vnd, phase2_deadline_days_before,
  max_seats, coordinator_name, coordinator_phone, inclusions_json, exclusions_json,
  deposit_policy_markdown, pdf_url, status, updated_at
) VALUES (
  'tour-dp26',
  'hanh-trinh-12-ngay-tro-ve-dat-phat-2027',
  'Hành Trình Trở Về Đất Phật Ấn Độ – Nepal',
  '12 Ngày Hành Hương · Chiêm Bái Tứ Động Tâm',
  '2027-03-02',
  '2027-03-14',
  '02/03 – 14/03/2027 (DL)',
  '25/01 – 07/02 Đinh Mùi (ÂL)',
  'Tập trung 17h00 ngày 02/03/2027 tại sân bay Tân Sơn Nhất',
  28000000,
  15000000,
  13000000,
  15,
  30,
  'Tịnh Thanh',
  '0388 770 353',
  '["Vé máy bay quốc tế & nội địa khứ hồi (đi SGN – DEL – GAY · về GAY – BKK – SGN)","Visa Ấn Độ 1 năm & thủ tục visa Nepal","Xe đưa đón suốt tuyến Ấn Độ – Nepal","Cơm chay Việt Nam thanh tịnh do đoàn tự nấu","Khách sạn / lưu trú chùa trang nghiêm & vé tham quan","Hướng dẫn viên theo đoàn xuyên suốt 12 ngày"]',
  '["Phụ thu phòng đơn nếu quý đồng đạo có nhu cầu ở riêng tại khách sạn","Bảo hiểm du lịch cá nhân mở rộng ngoài phạm vi gói đoàn","Chi tiêu mua sắm kỷ niệm, sim điện thoại và tịnh tài cúng dường cá nhân","Tiền bồi dưỡng tùy tâm cho tài xế và nhân sự hỗ trợ địa phương (nếu có)"]',
  'Đợt 1 đặt cọc 15.000.000 VNĐ ngay khi xác nhận giữ chỗ để đoàn xuất vé máy bay và tiến hành hồ sơ Visa Ấn Độ. Đợt 2 hoàn tất 13.000.000 VNĐ chậm nhất trước ngày khởi hành 15 ngày (trước 15/02/2027). Trường hợp cần đổi ngày hoặc hủy vì lý do bất khả kháng, đoàn sẽ hoàn trả tối đa phần chi phí chưa phát sinh thực tế sau khi trừ lệ phí vé máy bay và visa đã xuất theo quy định hãng hàng không và lãnh sự quán.',
  '/assets/aistudio/Hanh_Huong_An_Do_Nepal_2027_Infographic_920f9e77.pdf',
  'open',
  '2026-12-25T09:00:00Z'
);

INSERT OR REPLACE INTO holy_sites (
  id, tour_id, code, sort_order, meaning, name, location, country, short_desc,
  spiritual_note, practice_highlights_json, itinerary_days_label, image_url, image_alt
) VALUES
(
  'site-bodh-gaya', 'tour-dp26', 'bodh-gaya', 1, 'Nơi Thành Đạo', 'Bồ Đề Đạo Tràng',
  'Bang Bihar, Ấn Độ', 'Ấn Độ',
  'Đại tháp Mahabodhi, cội Bồ Đề, Kim Cang Tòa và hồ Muchalinda.',
  'Tại Kim Cang Tòa dưới tán cội Bồ Đề bên dòng sông Ni Liên Thiền, Thái tử Tất Đạt Đa sau 49 ngày thiền định đã giác ngộ hoàn toàn, khai mở con đường giải thoát cho muôn loài.',
  '["Viếng Đại tháp Mahabodhi, cội Bồ Đề, Kim Cang Tòa và hồ Muchalinda ngay chiều Ngày 01.","Chiêm bái Khổ Hạnh Lâm (Dungeshwari), tháp Sujata và dòng sông Ni Liên Thiền trong Ngày 02.","Tham quan cụm chùa quốc tế (Đài Loan, Tây Tạng, Bhutan, Nhật Bản…) và Chùa Việt Nam Phật Quốc Tự vào Ngày 03.","Dành trọn Ngày 11 tu tập, tụng kinh, thiền tọa, tổng kết và hồi hướng công đức dưới cội Bồ Đề."]',
  'Ngày 01, 02, 03 & 11',
  '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
  'Đại tháp Mahabodhi và cội Bồ Đề thiêng tại Bồ Đề Đạo Tràng, Ấn Độ'
),
(
  'site-kushinagar', 'tour-dp26', 'kushinagar', 2, 'Nơi Nhập Niết Bàn', 'Câu Thi Na',
  'Bang Uttar Pradesh, Ấn Độ', 'Ấn Độ',
  'Làm lễ dâng y áo tại nơi Đức Phật nhập Niết Bàn & viếng tháp Trà Tỳ.',
  'Trong dáng nằm an nhiên tự tại của tôn tượng Phật nhập Niết Bàn giữa rừng cây Sa-la song thọ, mỗi hành giả lắng lòng quán chiếu lời di huấn cuối cùng của Đức Thế Tôn: Các pháp hữu vi đều vô thường, hãy tinh tấn chớ phóng dật.',
  '["Nghỉ đêm an tịnh tại chùa Kushinagar sau chặng di chuyển từ Vaishali (Ngày 05).","Sáng Ngày 06 đảnh lễ tôn tượng Đức Phật nhập Niết Bàn và trang nghiêm làm lễ dâng y áo cúng dường (1h30).","Viếng Đại tháp Ramabhar — nơi làm lễ Trà Tỳ kim thân Đức Phật trước khi khởi hành sang Nepal."]',
  'Ngày 05 & 06',
  '/api/v1/public/media/images/site_kushinagar_nirvana_1798019421114.jpg',
  'Tôn tượng Đức Phật nhập Niết Bàn tại Câu Thi Na, Ấn Độ'
),
(
  'site-lumbini', 'tour-dp26', 'lumbini', 3, 'Nơi Đản Sinh', 'Lâm Tỳ Ni',
  'Lumbini, Nepal', 'Nepal',
  'Đền Maya Devi, Trụ đá A-dục và dấu tích thành Ca Tỳ La Vệ.',
  'Nằm dưới chân dãy Hy Mã Lạp Sơn yên bình tại Nepal, vườn Lâm Tỳ Ni mang nguồn năng lượng thanh lương, tinh khôi. Bên hồ thiêng Puskarini và đền Maya Devi, người hành hương như được trở về thuở ban sơ đầy hân hoan.',
  '["Xuất cảnh sang Nepal chiều Ngày 06, nghỉ đêm trang nghiêm tại chùa ở Lâm Tỳ Ni.","Sáng Ngày 07 chiêm bái đền Maya Devi — nơi Đức Phật Thích Ca Mâu Ni đản sinh và trụ đá vua A-dục.","Chiều Ngày 07 tham quan thành cổ Ca Tỳ La Vệ (Kapilavastu) và khu tưởng niệm Vua Tịnh Phạn."]',
  'Ngày 06 & 07',
  '/api/v1/public/media/images/site_lumbini_mayadevi_1798019420477.jpg',
  'Đền Maya Devi soi bóng xuống hồ Puskarini tại Lâm Tỳ Ni, Nepal'
),
(
  'site-sarnath', 'tour-dp26', 'sarnath', 4, 'Nơi Chuyển Pháp Luân', 'Vườn Lộc Uyển',
  'Varanasi, Ấn Độ', 'Ấn Độ',
  'Ngắm bình minh Sông Hằng, chiêm bái tháp Dhamek & di tích tịnh xá.',
  'Tại tháp Dhamek uy nghi giữa công viên Lộc Uyển tĩnh lặng gần Varanasi, bài pháp Tứ Diệu Đế và Bát Chánh Đạo lần đầu tiên được tuyên thuyết cho năm anh em tôn giả Kiều Trần Như, chính thức hình thành ngôi Tam Bảo giữa thế gian.',
  '["05h00 sáng Ngày 10 lên thuyền ngắm bình minh thanh tịnh trên dòng Sông Hằng.","08h00 – 10h00 viếng Vườn Lộc Uyển (Sarnath), chiêm bái tháp Dhamek và các di tích tịnh xá Phật giáo cổ.","Ôn niệm bài kinh Chuyển Pháp Luân trước khi khởi hành trở về Bồ Đề Đạo Tràng."]',
  'Ngày 10',
  '/api/v1/public/media/images/site_sarnath_stupa_1798019418380.jpg',
  'Đại tháp Dhamek tại Vườn Lộc Uyển, Sarnath, Ấn Độ'
);

DELETE FROM itinerary_days WHERE id = 'day-0' AND tour_id = 'tour-dp26';

INSERT OR REPLACE INTO itinerary_days (
  id, tour_id, day_number, day_label, date_label, weekday, title, location_tag,
  distance_or_route, region, accommodation, meal_note, summary, events_json, footnote, highlight_site_code
) VALUES
(
  'day-1', 'tour-dp26', 1, 'Ngày 01', '02–03/03', 'Thứ Ba – Tư',
  'TP.HCM – New Delhi – Gaya (Bồ Đề Đạo Tràng)', 'Chuyến Bay Đi', 'SGN → DEL → GAY', 'chuyen-bay',
  'Chùa / Khách sạn tại Bodh Gaya', NULL,
  'Tập trung tại Tân Sơn Nhất, quá cảnh New Delhi đến Gaya và có buổi đảnh lễ Bồ Đề Đạo Tràng đầu tiên đầy xúc động.',
  '[{"time":"17h00","activity":"Tập trung tại sân bay quốc tế Tân Sơn Nhất (02/03/2027)."},{"time":"18h00","activity":"Kiểm tra hộ chiếu, hành lý & làm thủ tục xuất cảnh."},{"time":"20h55","activity":"Bay đi Gaya, quá cảnh tại sân bay New Delhi."},{"time":"00h55","activity":"(03/03) Đến New Delhi, nhận & ký gửi lại hành lý cho chặng nội địa."},{"time":"09h15","activity":"Bay tiếp đi Gaya · 11h00 đến sân bay Gaya, về chùa/khách sạn ăn nghỉ."},{"time":"16h00","activity":"Viếng Đại tháp Mahabodhi, cội Bồ Đề, Kim Cang Tòa và hồ Muchalinda."},{"time":"17h00","activity":"Tìm hiểu lịch sử Bồ Đề Đạo Tràng · 18h00 ăn tối & nghỉ ngơi."}]',
  'Chặng đi quá cảnh tại New Delhi cần nhận và ký gửi lại hành lý theo hướng dẫn trưởng đoàn. Hộ chiếu gốc còn hạn tối thiểu 06 tháng (đến 02/09/2027).',
  'bodh-gaya'
),
(
  'day-2', 'tour-dp26', 2, 'Ngày 02', '04/03', 'Thứ Năm',
  'Khổ Hạnh Lâm – Tháp Sujata – Sông Ni Liên Thiền', 'Bodh Gaya', NULL, 'an-do',
  'Nghỉ đêm tại chùa ở Bodh Gaya', NULL,
  'Trọn ngày chiêm bái dấu tích 6 năm tu khổ hạnh, tháp nàng Sujata dâng bát sữa và dòng sông Ni Liên Thiền.',
  '[{"time":"06h00","activity":"Ăn sáng thanh tịnh tại chùa."},{"time":"07h00","activity":"Viếng Khổ Hạnh Lâm (Dungeshwari) — nơi Đức Phật tu khổ hạnh 6 năm."},{"time":"09h30","activity":"Viếng tháp Sujata — nơi nàng Sujata dâng bát sữa cúng dường."},{"time":"10h30","activity":"Thăm dòng sông Ni Liên Thiền thanh bình."},{"time":"17h00","activity":"Trở lại Đại tháp Mahabodhi: tụng kinh, thiền, kinh hành quanh tháp."},{"time":"19h00","activity":"Ăn tối và nghỉ đêm tại chùa."}]',
  NULL, 'bodh-gaya'
),
(
  'day-3', 'tour-dp26', 3, 'Ngày 03', '05/03', 'Thứ Sáu',
  'Bồ Đề Đạo Tràng – Chùa Quốc Tế & Việt Nam Phật Quốc Tự', 'Thành Đạo', NULL, 'an-do',
  'Nghỉ đêm tại khách sạn ở Bodh Gaya', NULL,
  'Chiêm bái cụm chùa Phật giáo các nước và đảnh lễ Chùa Việt Nam Phật Quốc Tự giữa lòng Thánh địa.',
  '[{"time":"06h00","activity":"Ăn sáng và thời khóa đầu ngày."},{"time":"07h00","activity":"Tham quan cụm chùa quốc tế (Đài Loan, Tây Tạng, Bhutan, Nhật Bản…)."},{"time":"11h30","activity":"Ăn cơm trưa và nghỉ ngơi."},{"time":"15h00","activity":"Tham quan Chùa Việt Nam Phật Quốc Tự tại Bồ Đề Đạo Tràng."},{"time":"17h00","activity":"Tu tập tại Đại tháp Mahabodhi: tụng kinh, hành thiền, kinh hành."},{"time":"19h00","activity":"Ăn tối và nghỉ đêm tại khách sạn."}]',
  NULL, 'bodh-gaya'
),
(
  'day-4', 'tour-dp26', 4, 'Ngày 04', '06/03', 'Thứ Bảy',
  'Núi Linh Thứu – Trúc Lâm Tịnh Xá – Đại Học Nalanda – Vaishali', 'Vương Xá', '73 km + 137 km', 'an-do',
  'Chùa Kiều Đàm Di (Vaishali)', NULL,
  'Lên đỉnh Linh Thứu nơi thuyết kinh Pháp Hoa, thăm Trúc Lâm Tịnh Xá, phế tích Đại học Nalanda và về Chùa Kiều Đàm Di.',
  '[{"time":"06h00","activity":"Ăn sáng, khởi hành đi núi Linh Thứu (73 km, ~2 giờ)."},{"time":"08h00","activity":"Viếng núi Linh Thứu (2 giờ) · 10h00 viếng & ăn trưa tại Trúc Lâm Tịnh Xá."},{"time":"13h00","activity":"Viếng di tích Đại học cổ Nalanda (trung tâm Phật học cổ đại Ấn Độ)."},{"time":"14h00","activity":"Khởi hành đi Vaishali (137 km) về Chùa Kiều Đàm Di."},{"time":"18h00","activity":"Đến chùa dùng cơm, nhận phòng và nghỉ đêm."}]',
  NULL, NULL
),
(
  'day-5', 'tour-dp26', 5, 'Ngày 05', '07/03', 'Chủ Nhật',
  'Vaishali – Câu Thi Na (Kushinagar)', 'Ấn Độ · 178 km', '178 km · ~5 giờ', 'an-do',
  'Chùa Kushinagar', 'Đoàn nấu cơm chay mang theo dùng trưa',
  'Viếng Vaishali Stupa, tháp tưởng niệm Ngài A-nan, đảnh lễ Xá lợi Phật rồi di chuyển về Thánh địa Câu Thi Na.',
  '[{"time":"06h00","activity":"Ăn sáng, chuẩn bị cơm chay mang theo dùng trưa."},{"time":"07h00","activity":"Viếng Vaishali Stupa (2 giờ) · 08h00 thăm trường học Kiều Đàm Di."},{"time":"09h00","activity":"Viếng tháp tưởng niệm Ngài A-nan (nơi xin lập Ni đoàn đầu tiên)."},{"time":"10h00","activity":"Đảnh lễ Xá lợi Phật tại Vaishali."},{"time":"11h00","activity":"Dùng cơm & di chuyển về Kushinagar (178 km, ~5 giờ)."},{"time":"16h00","activity":"Nhận phòng, ăn cơm và nghỉ đêm tại chùa Kushinagar."}]',
  NULL, 'kushinagar'
),
(
  'day-6', 'tour-dp26', 6, 'Ngày 06', '08/03', 'Thứ Hai',
  'Câu Thi Na – Biên Giới – Lâm Tỳ Ni (Nepal)', 'Nhập Cảnh Nepal', '135 km · ~3h30’', 'nepal',
  'Chùa tại Lâm Tỳ Ni (Nepal)', NULL,
  'Trang nghiêm lễ dâng y áo tại nơi Đức Phật nhập Niết Bàn, viếng tháp Trà Tỳ và xuất cảnh sang đất Phật Nepal.',
  '[{"time":"06h00","activity":"Ăn sáng, viếng cụm thánh tích Kushinagar."},{"time":"07h00","activity":"Viếng nơi Đức Phật nhập Niết Bàn, làm lễ dâng y áo cúng dường (1h30)."},{"time":"08h30","activity":"Viếng nơi làm lễ Trà Tỳ Đức Phật (tháp Ramabhar)."},{"time":"09h00","activity":"Khởi hành đi Lumbini – Nepal (135 km, ~3h30’)."},{"time":"12h30","activity":"Ăn trưa & làm thủ tục nhập cảnh Nepal (~3 giờ)."},{"time":"15h30","activity":"Về chùa tại Lumbini · 18h00 nhận phòng, ăn tối & nghỉ đêm."}]',
  NULL, 'kushinagar'
),
(
  'day-7', 'tour-dp26', 7, 'Ngày 07', '09/03', 'Thứ Ba',
  'Lâm Tỳ Ni – Đền Maya Devi – Thành Ca Tỳ La Vệ', 'Đản Sinh · Nepal', NULL, 'nepal',
  'Chùa tại Lâm Tỳ Ni (Nepal)', NULL,
  'Trọn ngày chiêm bái đền Maya Devi nơi Đức Phật đản sinh và thăm cố đô Ca Tỳ La Vệ cùng khu tưởng niệm Vua Tịnh Phạn.',
  '[{"time":"06h00","activity":"Ăn sáng tại chùa."},{"time":"07h00","activity":"Viếng đền Maya Devi — nơi Đức Phật Thích Ca Mâu Ni đản sinh."},{"time":"11h00","activity":"Về chùa dùng cơm trưa và nghỉ ngơi."},{"time":"13h00","activity":"Tham quan thành Ca Tỳ La Vệ & khu tưởng niệm Vua Tịnh Phạn."},{"time":"17h00","activity":"Dùng cơm chiều · 18h00 nghỉ đêm tại Lâm Tỳ Ni."}]',
  NULL, 'lumbini'
),
(
  'day-8', 'tour-dp26', 8, 'Ngày 08', '10/03', 'Thứ Tư',
  'Kapilavastu – Nhập Cảnh Lại Ấn Độ – Shravasti', 'Nepal → Ấn Độ', '186 km', 'nepal',
  'Chùa Myanmar tại Shravasti', NULL,
  'Làm thủ tục nhập cảnh trở lại Ấn Độ và hành trình về thành Xá Vệ (Shravasti), nghỉ đêm tại chùa Myanmar.',
  '[{"time":"06h00","activity":"Ăn sáng tại chùa ở Lâm Tỳ Ni."},{"time":"08h00","activity":"Di chuyển ra cửa khẩu làm thủ tục xuất cảnh Nepal & nhập cảnh lại Ấn Độ."},{"time":"11h00","activity":"Ăn trưa, khởi hành đi Shravasti (186 km)."},{"time":"17h30","activity":"Về chùa Myanmar dùng cơm tối & nghỉ đêm tại Shravasti."}]',
  NULL, NULL
),
(
  'day-9', 'tour-dp26', 9, 'Ngày 09', '11/03', 'Thứ Năm',
  'Thành Xá Vệ – Kỳ Viên Tịnh Xá – Varanasi', 'Ấn Độ · 326 km', '326 km', 'an-do',
  'Khách sạn tại Varanasi', 'Ăn trưa tại nhà hàng chay Ấn Độ chọn lọc',
  'Chiêm bái di tích nhà Ngài Cấp Cô Độc, Ngài Vô Não và Kỳ Viên Tịnh Xá trước khi xuôi về thành cổ Varanasi.',
  '[{"time":"06h00","activity":"Ăn sáng tại chùa."},{"time":"06h30","activity":"Viếng di tích nhà Ngài Cấp Cô Độc & Ngài Vô Não."},{"time":"08h00","activity":"Viếng Kỳ Viên Tịnh Xá (Jetavana) — nơi Đức Phật an cư & thuyết pháp."},{"time":"11h00","activity":"Di chuyển về Varanasi – Sarnath (326 km)."},{"time":"12h00","activity":"Ăn cơm nhà hàng chay Ấn Độ · 16h00 nhận phòng nghỉ đêm Varanasi."}]',
  NULL, NULL
),
(
  'day-10', 'tour-dp26', 10, 'Ngày 10', '12/03', 'Thứ Sáu',
  'Sông Hằng – Vườn Lộc Uyển (Sarnath) – Bodh Gaya', 'Chuyển Pháp Luân', '256 km · ~6h30’', 'an-do',
  'Chùa gần Bồ Đề Đạo Tràng', NULL,
  'Ngắm bình minh trên Sông Hằng, chiêm bái Vườn Lộc Uyển và Đại tháp Dhamek rồi trở về Bồ Đề Đạo Tràng.',
  '[{"time":"05h00","activity":"Ăn sáng & đi tàu ngắm bình minh trên Sông Hằng."},{"time":"08h00","activity":"Viếng Vườn Lộc Uyển (Sarnath)."},{"time":"09h00","activity":"Chiêm bái tháp Dhamek (nơi thuyết bài pháp đầu tiên của Đức Phật)."},{"time":"10h00","activity":"Viếng di tích tịnh xá & công trình Phật giáo tại Lộc Uyển."},{"time":"11h00","activity":"Ăn trưa, khởi hành về Gaya (256 km, ~6h30’)."},{"time":"18h00","activity":"Về chùa nhận phòng nghỉ ngơi gần Bồ Đề Đạo Tràng."}]',
  NULL, 'sarnath'
),
(
  'day-11', 'tour-dp26', 11, 'Ngày 11', '13/03', 'Thứ Bảy',
  'Bồ Đề Đạo Tràng – Ngày Tu Tập & Tri Ân', 'Hồi Hướng', NULL, 'an-do',
  'Nghỉ đêm tại Gaya', NULL,
  'Trọn ngày lễ Phật, tụng kinh, thiền tọa dưới cội Bồ Đề, mua sắm vật phẩm Phật giáo và tổng kết hồi hướng công đức.',
  '[{"time":"06h00","activity":"Ăn sáng · 07h00 tập trung về Đại tháp Mahabodhi."},{"time":"08h00","activity":"Lễ Phật, tụng kinh, thiền tọa và đảnh lễ cội Bồ Đề."},{"time":"11h00","activity":"Ăn trưa · 13h00 tự do mua quà lưu niệm, vật phẩm Phật giáo."},{"time":"16h00","activity":"Tổng kết hành trình, chia sẻ cảm nhận & hồi hướng công đức."},{"time":"18h00","activity":"Ăn tối, nghỉ đêm tại Gaya."}]',
  NULL, 'bodh-gaya'
),
(
  'day-12', 'tour-dp26', 12, 'Ngày 12', '14/03', 'Chủ Nhật',
  'Gaya – Bangkok – TP.HCM (Kết thúc hành trình)', 'Chuyến Bay Về', 'GAY → BKK → SGN', 'chuyen-bay',
  NULL, NULL,
  'Khởi hành từ Gaya nối chuyến nhẹ nhàng qua Bangkok (1h40’, không cần lấy lại hành lý) về TP.HCM lúc 21h05.',
  '[{"time":"06h00","activity":"Ăn sáng, kiểm tra hành lý & giấy tờ · 10h00 trả phòng ra sân bay."},{"time":"13h15","activity":"Khởi hành từ sân bay Gaya (GAY) quá cảnh tại Bangkok."},{"time":"17h40","activity":"Đến Bangkok (nối chuyến 1h40’) · 19h20 tiếp tục bay về TP.HCM."},{"time":"21h05","activity":"Về đến sân bay quốc tế Tân Sơn Nhất. Hoàn mãn hành trình."}]',
  'Theo thông tin vé chặng về: Không cần lấy và ký gửi lại hành lý tại sân bay Bangkok.',
  NULL
);

INSERT OR REPLACE INTO articles (
  id, slug, title, excerpt, content_markdown, category, youtube_video_id,
  source_channel, source_url, thumbnail_url, linked_day_numbers_json,
  linked_holy_site_code, is_featured, status, sort_order, published_at, updated_at
) VALUES
(
  'art-6',
  'ket-noi-bo-de-dao-trang-lumbini',
  'Kết nối hai Thánh địa: Bồ Đề Đạo Tràng & Lâm Tỳ Ni',
  'Buổi chia sẻ trực tuyến kết nối hai ngôi An Việt Nam Phật Quốc Tự tại Ấn Độ và Nepal — tư liệu nhập môn ấm áp cho người lần đầu về đất Phật.',
  'Đối với nhiều quý đồng đạo lần đầu đặt chân đến Ấn Độ và Nepal, việc hình dung sự kết nối giữa nơi Đức Phật Đản Sinh (Lâm Tỳ Ni) và nơi Đức Phật Thành Đạo (Bồ Đề Đạo Tràng) giúp hành trình trở nên gần gũi và sâu sắc hơn.\n\nQua buổi chia sẻ từ hai ngôi An Việt Nam Phật Quốc Tự, người hành hương cảm nhận rõ tấm lòng tiếp đón ấm áp của chư Tăng và nét văn hóa Việt thanh tịnh giữa lòng xứ Phật.\n\n**Video tư liệu:** Kết nối trực tuyến hai Thánh địa (nguồn: Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official).',
  'cam_nang',
  'SFBKwcWLpoA',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=SFBKwcWLpoA',
  'https://i.ytimg.com/vi/SFBKwcWLpoA/hqdefault.jpg',
  '[1,3,7]',
  'bodh-gaya',
  1,
  'published',
  1,
  '2026-04-01T08:00:00Z',
  '2026-12-25T08:00:00Z'
),
(
  'art-1',
  'an-viet-nam-phat-quoc-tu-an-do',
  'Từ 450 m² đến hai ngôi An Việt Nam Phật Quốc Tự trên Đất Phật',
  'Cơ duyên từ năm 1969 khi Thầy Thích Huyền Diệu lần đầu đến Bồ Đề Đạo Tràng, phát nguyện dựng ngôi chùa Việt đầu tiên từ 450 m² vươn lên 30.000 m².',
  'Năm 1969, khi đang theo học tại Pháp, Thầy Thích Huyền Diệu lần đầu tìm về Bồ Đề Đạo Tràng chiêm bái cội Bồ Đề thiêng. Từ nỗi niềm mong mỏi có một mái chùa mang hồn cốt Việt Nam cho chư Tăng và Phật tử xa quê nương tựa, Thầy đã phát đại nguyện xây dựng An Việt Nam Phật Quốc Tự.\n\nKhởi đầu chỉ từ mảnh đất khiêm tốn 450 m², trải qua bao nhọc nhằn bền bỉ với hạnh nguyện phụng sự, ngôi chùa đã mở rộng lên đến 30.000 m² tại Bồ Đề Đạo Tràng — trở thành điểm dừng chân quen thuộc của đoàn trong Ngày 03 hành trình.\n\n**Video bổ sung liên quan:** Xem thêm phần chia sẻ tại [YouTube Official](https://www.youtube.com/watch?v=6iB1n65RtWc).',
  'lich_su',
  'XKAIyiT4uMU',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=XKAIyiT4uMU',
  'https://i.ytimg.com/vi/XKAIyiT4uMU/hqdefault.jpg',
  '[3]',
  'bodh-gaya',
  1,
  'published',
  2,
  '2026-04-01T08:10:00Z',
  '2026-12-25T08:10:00Z'
),
(
  'art-2',
  'ky-tich-lam-ty-ni-hong-hac',
  'Kỳ tích Lâm Tỳ Ni & Câu chuyện đàn Hồng Hạc bay về',
  'Hành trình dựng lều từ đầm lầy chỉ với 60 USD, xây dựng Chùa Một Cột lớn gấp 2,5 lần cùng KTS Nguyễn Bá Lăng và kỳ tích bảo tồn khoảng 380 cá thể Hồng Hạc.',
  'Tại Lâm Tỳ Ni (Nepal), Quốc vương Birendra đã dành cơ duyên đặc biệt cấp đất cho người nước ngoài đầu tiên xây dựng tự viện Việt Nam. Bắt đầu từ túp lều đơn sơ giữa vùng đầm lầy chỉ với 60 USD trong tay, Thầy Huyền Diệu cùng kiến trúc sư Nguyễn Bá Lăng đã kiến tạo nên ngôi Chùa Một Cột uy nghiêm lớn gấp 2,5 lần bản gốc.\n\nSong hành với việc xây chùa là công hạnh bảo vệ thiên nhiên và muôn loài: loài chim Hồng Hạc quý hiếm (Sarus Crane) từng có nguy cơ vắng bóng nay đã quay trở về sinh sôi lên khoảng 380 cá thể, làm nên bức tranh thanh bình kỳ diệu nơi đất Phật Đản Sinh.',
  'lich_su',
  '6iB1n65RtWc',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=6iB1n65RtWc',
  'https://i.ytimg.com/vi/6iB1n65RtWc/hqdefault.jpg',
  '[7]',
  'lumbini',
  1,
  'published',
  3,
  '2026-04-01T08:20:00Z',
  '2026-12-25T08:20:00Z'
),
(
  'art-3',
  'ton-trong-hoa-hop-tri-an',
  'Tinh thần "Tôn trọng – Hòa hợp – Tri ân" khi hành hương',
  'Từ câu chuyện xây cầu Từ Bi giúp dân qua sông, khuyến học trẻ em Nepal đến bài học giữ tâm biết ơn tứ ân và sống hòa hợp trong suốt 12 ngày.',
  'Hành hương về đất Phật không chỉ là chuyến đi chiêm bái di tích xưa, mà còn là cơ hội thực tập lòng từ bi trong từng bước chân và ứng xử hằng ngày. Câu chuyện xây cầu Từ Bi giúp bà con địa phương qua sông an toàn, trao học bổng khuyến học cho trẻ em vùng Lâm Tỳ Ni và góp phần đối thoại hòa bình nhắc nhớ mỗi hành giả về ba chữ vàng: Tôn trọng – Hòa hợp – Tri ân.\n\nTrước ngày lên đường, mỗi thành viên trong đoàn cùng phát tâm giữ gìn giờ giấc, nâng đỡ các cô bác lớn tuổi và tri ân mảnh đất hiền hòa đã nuôi dưỡng đạo pháp suốt hơn 2.600 năm.',
  'tu_tap',
  '6iB1n65RtWc',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=6iB1n65RtWc',
  'https://i.ytimg.com/vi/6iB1n65RtWc/hqdefault.jpg',
  '[1,7]',
  'lumbini',
  0,
  'published',
  4,
  '2026-04-01T08:30:00Z',
  '2026-12-25T08:30:00Z'
),
(
  'art-4',
  'dau-tich-ca-ty-la-ve',
  'Dấu tích cung điện thành Ca Tỳ La Vệ trước giờ xuất gia',
  'Tìm hiểu bối cảnh cố đô Ca Tỳ La Vệ và khu tưởng niệm Vua Tịnh Phạn để lắng lòng trước buổi chiêm bái chiều Ngày 07 tại Nepal.',
  'Chiều Ngày 07, sau khi đảnh lễ vườn Lâm Tỳ Ni, đoàn sẽ dừng chân tại cố đô Ca Tỳ La Vệ (Kapilavastu) và khu tưởng niệm Vua Tịnh Phạn. Đây là nơi Thái tử Tất Đạt Đa đã lớn lên trong nhung lụa suốt 29 năm trước khi dứt khoát rời bỏ ngai vàng, vượt thành xuất gia tìm phương thuốc cứu khổ cho nhân loại.\n\nĐứng giữa những nền gạch cổ tĩnh lặng của cung điện xưa, hành giả dễ dàng cảm nhận sâu sắc ý chí xuất trần và tình thương vô lượng của bậc Đạo Sư.',
  'lich_su',
  'Slf5TYHtSi0',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=Slf5TYHtSi0',
  'https://i.ytimg.com/vi/Slf5TYHtSi0/hqdefault.jpg',
  '[7]',
  'lumbini',
  0,
  'published',
  5,
  '2026-04-01T08:40:00Z',
  '2026-12-25T08:40:00Z'
),
(
  'art-5',
  'huong-dan-lay-kinh-phap-hoa',
  'Thực hành chiêm bái: Hướng dẫn lạy kinh Diệu Pháp Liên Hoa',
  'Hướng dẫn thực hành lạy kinh Pháp Hoa và lắng tâm tọa thiền dưới cội Bồ Đề trong Ngày 02 và Ngày 11 để chuyến đi thực sự chuyển hóa nội tâm.',
  'Trong lịch trình 12 ngày, đoàn dành thời gian trọn vẹn tại Bồ Đề Đạo Tràng (đặc biệt là buổi tối Ngày 02, Ngày 03 và trọn Ngày 11 tu tập & tri ân) để quý đồng đạo có thể lễ Phật, tụng kinh, kinh hành và hành trì theo sở nguyện.\n\nThực hành lạy kinh Diệu Pháp Liên Hoa với thân tâm thư thái, nhịp thở đều đặn và tâm thành kính giúp lắng dịu phiền não, khơi mở hạt giống Bồ Đề ngay dưới tán cây thiêng nơi Đức Thế Tôn thành đạo.\n\n**Video thực hành bổ sung:** Xem thêm bài chia sẻ [hành trì kinh Pháp Hoa](https://www.youtube.com/watch?v=W1gRuQi2rUs).',
  'tu_tap',
  'WpRdYwlOWNI',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=WpRdYwlOWNI',
  'https://i.ytimg.com/vi/WpRdYwlOWNI/hqdefault.jpg',
  '[2,11]',
  'bodh-gaya',
  0,
  'published',
  6,
  '2026-04-01T08:50:00Z',
  '2026-12-25T08:50:00Z'
);

INSERT OR REPLACE INTO faqs (id, question, answer, sort_order, is_published, updated_at) VALUES
(
  'faq-1',
  'Cô bác lớn tuổi (60–75 tuổi) có tham gia hành trình 12 ngày Đầu Xuân 2027 được không?',
  'Hoàn toàn phù hợp. Lịch trình Đầu Xuân Đinh Mùi 2027 (02/03 – 14/03/2027) được thiết kế nhịp độ hài hòa, xen kẽ thời gian nghỉ trưa tại chùa và có trọn Ngày 11 tu tập, tri ân và hồi hướng tại Bồ Đề Đạo Tràng. Xe du lịch đưa đón sát các điểm thánh tích và trưởng đoàn luôn ưu tiên hỗ trợ cô bác lớn tuổi.',
  1, 1, '2026-12-25T09:00:00Z'
),
(
  'faq-2',
  'Đồ ăn chay trên suốt tuyến Ấn Độ – Nepal ra sao, có dễ ăn không?',
  'Đoàn tổ chức nấu cơm chay thuần Việt thanh tịnh mỗi ngày (kể cả chuẩn bị cơm chay mang theo vào chặng đường dài Ngày 05 từ Vaishali đi Kushinagar) để phù hợp khẩu vị, ấm bụng và bảo đảm vệ sinh cho quý đồng đạo, xen kẽ một bữa trải nghiệm nhà hàng chay Ấn Độ chọn lọc vào trưa Ngày 09.',
  2, 1, '2026-12-25T09:00:00Z'
),
(
  'faq-3',
  'Hộ chiếu còn hạn dưới 6 tháng thì xử lý như thế nào?',
  'Theo quy định xuất nhập cảnh Ấn Độ và Nepal cho đoàn khởi hành 02/03/2027, hộ chiếu gốc bắt buộc còn hạn tối thiểu 06 tháng (tức còn hạn ít nhất đến ngày 02/09/2027). Nếu hộ chiếu sắp hết hạn, quý đồng đạo vẫn có thể đăng ký giữ chỗ trước, đồng thời làm cấp đổi hộ chiếu online qua Cổng Dịch vụ công rồi bổ sung ảnh hộ chiếu mới để đoàn nộp Visa.',
  3, 1, '2026-12-25T09:00:00Z'
),
(
  'faq-4',
  'Thủ tục quá cảnh tại New Delhi (lượt đi) và Bangkok (lượt về) có cần lấy lại hành lý không?',
  'Lượt đi (SGN → DEL → GAY): khi đến New Delhi rạng sáng 03/03/2027 (00h55), đoàn nhận và ký gửi lại hành lý để nối chuyến nội địa đi Gaya lúc 09h15 cùng sự hướng dẫn sát sao của trưởng đoàn. Lượt về Chủ Nhật 14/03/2027 (GAY → BKK → SGN): quá cảnh Bangkok 1h40’ (17h40 → 19h20) và theo thông tin vé không cần lấy hay ký gửi lại hành lý tại Bangkok.',
  4, 1, '2026-12-25T09:00:00Z'
),
(
  'faq-5',
  'Thủ tục xuất nhập cảnh qua biên giới Ấn Độ – Nepal và phòng nghỉ sắp xếp ra sao?',
  'Vào trưa Ngày 06 (Kushinagar sang Lâm Tỳ Ni) và sáng Ngày 08 (Lâm Tỳ Ni về lại Ấn Độ), đoàn làm thủ tục biên giới khoảng 2–3 giờ với sự hỗ trợ trọn gói của trưởng đoàn. Tại các tự viện, phòng nghỉ sắp xếp trang nghiêm theo giới tính; ở đêm khách sạn, quý đồng đạo cần phòng đơn riêng có thể chọn khi đăng ký để Tịnh Thanh tư vấn trước.',
  5, 1, '2026-12-25T09:00:00Z'
);

INSERT OR REPLACE INTO announcements (
  id, title, body, severity, is_pinned, is_published, created_at, updated_at
) VALUES (
  'ann-1',
  'Chính thức mở ghi danh đoàn Hành Hương Đầu Xuân Đinh Mùi 2027 (02/03 – 14/03/2027)',
  'Hành trình 12 ngày chiêm bái Tứ Động Tâm Ấn Độ – Nepal khởi hành 02/03 – 14/03/2027 (Âm lịch: 25/01 – 07/02 Đinh Mùi), trọn gói 28.000.000 VNĐ (cọc đợt 1: 15 triệu · hoàn tất đợt 2: 13 triệu trước 15/02/2027). Quý đồng đạo vui lòng kiểm tra hộ chiếu còn hạn ít nhất đến 02/09/2027.',
  'info',
  1,
  1,
  '2026-12-25T09:00:00Z',
  '2026-12-25T09:00:00Z'
);

INSERT OR IGNORE INTO admin_users (
  id, email, full_name, password_hash, role, must_change_password, email_verified, is_active, created_at, updated_at
) VALUES
(
  'adm-super-quocduy',
  'quocduy240@gmail.com',
  'SuperAdmin Quốc Duy',
  '',
  'super_admin',
  1,
  0,
  1,
  '2026-04-01T09:00:00Z',
  '2026-04-01T09:00:00Z'
),
(
  'adm-super-thanhthat',
  'thanhthatthanhphat@gmail.com',
  'SuperAdmin Thành Thật Thành Phật',
  '',
  'super_admin',
  1,
  0,
  1,
  '2026-04-01T09:00:00Z',
  '2026-04-01T09:00:00Z'
),
(
  'adm-thanhcusi',
  'nguyenthanh770353@gmail.com',
  'Thanh Cư Sĩ (Tịnh Thanh)',
  '',
  'admin',
  1,
  0,
  1,
  '2026-04-01T09:00:00Z',
  '2026-04-01T09:00:00Z'
);
