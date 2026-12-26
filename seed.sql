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
  'art-7',
  'mat-phap-thanh-cong-an-lac-thay-huyen-dieu',
  'Mật pháp chuyển hóa vận mệnh & bí quyết an lạc từ Thầy Thích Huyền Diệu',
  'Tổng hợp những "mật pháp giữa đời thường" được Hòa thượng Thích Huyền Diệu chia sẻ xuyên suốt các bài pháp thoại: luật Nhân Quả, hai câu "Cảm ơn – Xin lỗi", hạnh Bồ Tát Thường Bất Khinh và gieo phước từ việc thiện nhỏ nhất.',
  'Nhiều quý đồng đạo trước khi đặt chân về Bồ Đề Đạo Tràng hay Lâm Tỳ Ni thường tự hỏi: vì sao giữa bao thử thách khắc nghiệt nơi đất khách quê người, Hòa thượng Thích Huyền Diệu vẫn có thể kiến tạo nên hai ngôi An Việt Nam Phật Quốc Tự trang nghiêm, gọi được đàn Hồng Hạc quý hiếm trở về và lan tỏa năng lượng bình an đến hàng vạn người? Trong những buổi chia sẻ trên kênh **Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official**, Thầy thường mỉm cười gọi đó là những **"mật pháp rất giản dị mà ai cũng có thể thực hành ngay hôm nay"**.

### 1. Mật pháp Nhân Quả: Bắt đầu từ việc thiện nhỏ nhất

Theo lời dạy của Thầy, không có phép màu nào đứng ngoài luật Nhân Quả. Phước đức bền vững không chỉ đến từ những công trình lớn lao mà khởi sinh từ chính sự tỉnh thức trong từng hành vi hằng ngày. Thầy thường kể câu chuyện giản dị về việc cúi xuống nhặt một mảnh ván có chiếc đinh rỉ nằm giữa lối đi để người qua đường không dẫm phải, giữ gìn môi trường sạch đẹp, hay bảo vệ một sinh linh bé nhỏ.

> "Muốn có quả ngọt của thành công và hạnh phúc, đừng tìm đâu xa xôi. Hãy gieo từng hạt giống tử tế ngay dưới chân mình — từ một ánh mắt hiền hòa, một lời nói nâng đỡ đến một việc thiện lặng lẽ không cần ai hay biết."

### 2. Hai câu thần chú chuyển hóa: "Cảm ơn" và "Xin lỗi"

Trong các bài pháp về **bí quyết thành công và hóa giải khổ đau**, Thầy Huyền Diệu đặc biệt nhấn mạnh năng lực kỳ diệu của hai lời nói tưởng chừng rất đỗi quen thuộc:

- **Nói lời "Cảm ơn" để mở kho báu tri ân:** Tri ân cha mẹ sinh thành, tri ân Tam Bảo soi đường, tri ân mảnh đất và sự bình yên mình đang thừa hưởng, tri ân cả những người xung quanh âm thầm giúp đỡ mình trong từng bữa cơm, chuyến xe. Khi tâm tràn đầy lòng biết ơn, nỗi bất mãn và oán trách tự khắc tan biến.
- **Nói lời "Xin lỗi" để tháo gỡ oán kết:** Nhiều đổ vỡ trong gia đình và công việc kéo dài chỉ vì cái tôi quá lớn, ngại nhận sai. Một lời xin lỗi chân thành, xuất phát từ tâm sám hối biết sửa mình, có sức mạnh chuyển hóa chướng duyên thành thiện duyên ngay trong hiện tại.

### 3. Hạnh Bồ Tát Thường Bất Khinh trong Kinh Pháp Hoa

Xuyên suốt nhiều thập kỷ hoằng pháp tại Ấn Độ và Nepal, Thầy luôn lấy phẩm **Bồ Tát Thường Bất Khinh** (phẩm thứ 20 Kinh Diệu Pháp Liên Hoa) làm kim chỉ nam ứng xử: *"Tôi không dám khinh quý ngài, vì quý ngài rồi đây đều sẽ thành Phật"*. Nhìn thấy hạt giống Phật tính trong mọi người — bất kể địa vị, quốc tịch hay tôn giáo — giúp người hành hương buông xuống định kiến, nuôi dưỡng tâm khiêm hạ và dễ dàng kết nối với muôn người.

### 4. Đem mật pháp vào 12 ngày hành hương Đầu Xuân 2027

Khi đồng hành trong chuyến đi **02/03 – 14/03/2027**, quý đồng đạo có thể biến mỗi ngày thành một thời khóa thực tập sống động: mở đầu buổi sáng bằng tâm tri ân, hành trì lạy Kinh Pháp Hoa và thiền tọa dưới cội Bồ Đề (Ngày 01, 02, 03 & 11), đối đãi nhã nhặn với người dân địa phương và hồi hướng trọn vẹn công đức về gia đình cùng muôn loài.

**Video tư liệu tham khảo:** Xem thêm các bài pháp thoại thực hành tại [Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official](https://www.youtube.com/watch?v=WpRdYwlOWNI).',
  'tu_tap',
  'WpRdYwlOWNI',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=WpRdYwlOWNI',
  '/assets/editorial/bodh_gaya_mahabodhi.jpg',
  '[1,3,11]',
  'bodh-gaya',
  1,
  'published',
  1,
  '2026-12-25T08:00:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-5',
  'huong-dan-lay-kinh-phap-hoa',
  'Mật pháp Lạy Kinh Diệu Pháp Liên Hoa: Mỗi chữ một lạy chuyển hóa thân tâm',
  'Hướng dẫn chi tiết pháp môn "nhất tự nhất bái" (mỗi chữ một lạy) theo tinh thần Hòa thượng Thích Huyền Diệu — cách nhiếp thân–khẩu–ý, hàng phục ngã mạn và thực hành dưới cội Bồ Đề vào Ngày 02 & Ngày 11.',
  'Trong tất cả những pháp môn tu tập được Hòa thượng Thích Huyền Diệu tận tâm khuyến tấn Phật tử thực hành tại Bồ Đề Đạo Tràng và ngay tại tư gia, **Lạy Kinh Diệu Pháp Liên Hoa (nhất tự nhất bái — mỗi chữ một lạy)** được xem là một trong những "mật pháp" mang lại sự chuyển hóa sâu sắc và thiết thực nhất.

### 1. Vì sao Thầy Huyền Diệu nhấn mạnh pháp môn Lạy Kinh Pháp Hoa?

Kinh Diệu Pháp Liên Hoa là bộ kinh tôn quý khai thị tri kiến Phật, khẳng định mọi chúng sinh đều có khả năng giác ngộ. Tuy nhiên, nếu chỉ đọc lướt qua bằng mắt hoặc hiểu suông trên chữ nghĩa, tâm vẫn dễ tán loạn và ngã mạn vẫn còn nguyên vẹn. Khi cúi mình đảnh lễ từng chữ kinh, cả ba nghiệp **Thân – Khẩu – Ý** được thu nhiếp trọn vẹn về một điểm:

- **Thân nghiệp thanh tịnh:** Khi năm vóc gieo xuống đất một cách chậm rãi, uyển chuyển, thân thể được vận động điều hòa, buông xả căng thẳng và hạ thấp bản ngã kiêu căng.
- **Khẩu nghiệp thanh tịnh:** Miệng xướng niệm danh hiệu kinh và chư Phật, Bồ Tát trong sự rõ ràng, trang nghiêm, dứt bặt những lời thị phi vọng ngữ.
- **Ý nghiệp thanh tịnh:** Tâm đặt trọn vào từng chữ kinh và hơi thở vào ra, dần lắng dịu tham – sân – si và đánh thức năng lượng bình an vốn có.

> "Mỗi một lạy xuống bằng tất cả tấm lòng chí thành là một lần ta cúi đầu buông bớt cái tôi cố chấp, để ánh sáng từ bi và trí tuệ của chư Phật thấm nhuần vào từng tế bào thân tâm."

### 2. Nghi thức thực hành giản dị, dễ áp dụng

Quý đồng đạo có thể bắt đầu từ 10 đến 15 phút mỗi ngày ở nhà để làm quen nhịp thở trước khi bước vào thời khóa dưới cội Bồ Đề tại Ấn Độ:

- **Bước 1 — Chỉnh đốn thân tâm:** Rửa tay sạch sẽ, mặc trang phục kín đáo, đứng thẳng lưng, chắp tay hình búp sen trước ngực và hít thở sâu ba nhịp.
- **Bước 2 — Xướng câu đảnh lễ:** Thành kính niệm lớn hoặc niệm thầm: *"Chí tâm đảnh lễ Nam mô Đại thừa Diệu Pháp Liên Hoa Kinh, Nam mô Pháp Hoa Hội Thượng Phật Bồ Tát"*.
- **Bước 3 — Nhất tự nhất bái:** Đọc rõ ràng từng chữ trong bản kinh (ví dụ bắt đầu từ phẩm *Phổ Môn* hoặc phẩm *Phương Tiện*), cứ một chữ lại chậm rãi quỳ xuống đảnh lễ một lạy, không vội vàng chạy theo số lượng.
- **Bước 4 — Hồi hướng:** Sau khi hoàn tất thời khóa, ngồi tĩnh lặng vài phút để hơi thở điều hòa rồi phát nguyện hồi hướng công đức cho cha mẹ, gia đình và tất cả chúng sinh.

### 3. Lưu ý dành riêng cho cô bác lớn tuổi trong hành trình

Trong lịch trình Đầu Xuân Đinh Mùi 2027, đoàn có thời gian rộng rãi tại Đại tháp Mahabodhi vào chiều **Ngày 01**, tối **Ngày 02**, chiều **Ngày 03** và trọn **Ngày 11 (Tu tập & Tri ân)**. Với cô bác lớn tuổi hoặc có vấn đề về khớp gối, Thầy luôn căn dặn thực hành theo tinh thần **Trung Đạo**: có thể dùng tấm lót quỳ êm, đứng xá sâu hoặc ngồi tĩnh tọa quán tưởng từng chữ kinh — giá trị cốt lõi nằm ở lòng thành kính và sự tỉnh thức chứ không phải sự gắng gượng thể chất.

**Video thực hành bổ sung:** Xem thêm bài chia sẻ [hành trì Kinh Pháp Hoa](https://www.youtube.com/watch?v=W1gRuQi2rUs) từ kênh **Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official**.',
  'tu_tap',
  'WpRdYwlOWNI',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=WpRdYwlOWNI',
  '/assets/editorial/lotus_sutra_bowing.jpg',
  '[2,3,11]',
  'bodh-gaya',
  1,
  'published',
  2,
  '2026-12-25T08:05:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-1',
  'an-viet-nam-phat-quoc-tu-an-do',
  'Từ 450 m² đến hai ngôi An Việt Nam Phật Quốc Tự trên Đất Phật',
  'Cơ duyên từ năm 1969 khi Hòa thượng Thích Huyền Diệu lần đầu tìm về Bồ Đề Đạo Tràng, phát đại nguyện dựng ngôi chùa Việt đầu tiên từ 450 m² vươn lên 30.000 m² — điểm dừng chân đầy xúc động vào chiều Ngày 03.',
  'Giữa quần thể các tự viện Phật giáo quốc tế tại Bồ Đề Đạo Tràng (Bodh Gaya, bang Bihar, Ấn Độ), hình ảnh mái ngói cong trầm mặc, hàng cột gỗ chạm khắc và tiếng chuông chùa ngân vang mang hồn cốt Việt Nam tại **An Việt Nam Phật Quốc Tự** luôn khiến những người con xa xứ xúc động nghẹn ngào. Đằng sau ngôi già lam trang nghiêm ấy là hành trình hơn nửa thế kỷ đầy nghị lực của Hòa thượng Thích Huyền Diệu.

### 1. Cơ duyên năm 1969 và nỗi niềm của người tu sĩ xa quê

Năm 1969, khi đang theo học tại Pháp, Thầy Thích Huyền Diệu lần đầu tiên tìm về Ấn Độ chiêm bái cội Bồ Đề thiêng nơi Đức Thế Tôn thành đạo. Giữa miền đất thánh rực nắng bụi và còn nhiều thiếu thốn thời bấy giờ, các nước như Nhật Bản, Thái Lan, Tây Tạng, Myanmar đều đã có tự viện riêng để đón tiếp chư Tăng và Phật tử, trong khi người Việt Nam vẫn chưa có một mái chùa làm chỗ nương tựa.

Từ phút giây lắng lòng dưới Kim Cang Tòa ấy, Thầy đã âm thầm phát một đại nguyện lớn: dốc trọn tâm lực kiến tạo một ngôi chùa Việt Nam trang nghiêm ngay tại Bồ Đề Đạo Tràng, để bất kỳ người con đất Việt nào hữu duyên về đất Phật đều có cảm giác như được trở về nhà.

### 2. Từ mảnh đất 450 m² vươn lên khuôn viên 30.000 m²

Hành trình biến tâm nguyện thành hiện thực không hề bằng phẳng. Khởi đầu chỉ với một khu đất khiêm tốn khoảng **450 m²** cùng vô vàn trở ngại về thủ tục pháp lý, ngôn ngữ, khí hậu khắc nghiệt và tài chính eo hẹp, Thầy vẫn kiên định từng bước dựa trên tinh thần *"lấy chân thành cảm hóa, lấy nhẫn nại vượt chướng duyên"*.

> "Có những lúc khó khăn tưởng chừng không thể bước tiếp, nhưng cứ nhớ đến lời dạy về lòng từ bi và sự nhẫn nhục, rồi nhất tâm lạy Kinh Pháp Hoa, cánh cửa thiện duyên lại dần mở ra một cách kỳ diệu."

Trải qua hàng chục năm bền bỉ gây dựng từ những năm 1987 trở về sau, **An Việt Nam Phật Quốc Tự tại Bồ Đề Đạo Tràng** đã mở rộng diện tích lên đến khoảng **30.000 m²**, với chánh điện uy nghiêm, tháp chuông, vườn cây xanh mát và khu lưu trú thanh tịnh phục vụ hàng vạn lượt tăng ni, Phật tử từ khắp năm châu trở về tu học.

### 3. Điểm hẹn tâm linh vào chiều Ngày 03 (05/03/2027)

Trong lịch trình Đầu Xuân Đinh Mùi 2027, sau buổi sáng chiêm bái cụm chùa quốc tế (Đài Loan, Tây Tạng, Bhutan, Nhật Bản…), vào lúc **15h00 Ngày 03**, đoàn sẽ chính thức viếng thăm và đảnh lễ tại **Chùa Việt Nam Phật Quốc Tự**. Đây là dịp quý báu để quý đồng đạo lắng nghe lịch sử xây chùa ngay giữa khuôn viên rợp bóng cây, tri ân công đức tiền nhân trước khi bước vào thời khóa tụng kinh, kinh hành buổi tối tại Đại tháp Mahabodhi.

**Video tư liệu liên quan:** Xem thêm phần chia sẻ tại [Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official](https://www.youtube.com/watch?v=6iB1n65RtWc).',
  'lich_su',
  'XKAIyiT4uMU',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=XKAIyiT4uMU',
  '/assets/editorial/phat_quoc_tu_bodhgaya.jpg',
  '[3]',
  'bodh-gaya',
  1,
  'published',
  3,
  '2026-12-25T08:10:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-2',
  'ky-tich-lam-ty-ni-hong-hac',
  'Kỳ tích Lâm Tỳ Ni & Câu chuyện đàn Hồng Hạc bay về',
  'Từ vùng sình lầy hoang vu chỉ với 60 USD và túp lều đơn sơ, Hòa thượng Thích Huyền Diệu trở thành người nước ngoài đầu tiên xây chùa tại Lâm Tỳ Ni — nơi ngôi Chùa Một Cột uy nghiêm và đàn Sếu đầu đỏ (Hồng Hạc) cùng hồi sinh.',
  'Nếu Bồ Đề Đạo Tràng là nơi khởi đầu đại nguyện, thì **Lâm Tỳ Ni (Lumbini, Nepal)** — nơi Đức Phật Thích Ca Mâu Ni đản sinh — lại ghi dấu một trong những kỳ tích cảm động nhất của Phật giáo Việt Nam đương đại, gắn liền với cuốn hồi ký nổi tiếng **"Khi Hồng Hạc Bay Về"** của Hòa thượng Thích Huyền Diệu.

### 1. Người nước ngoài đầu tiên dựng chùa nơi đất Phật Đản Sinh

Đầu thập niên 1990, vùng đất Lâm Tỳ Ni vẫn còn là một khu vực sình lầy hẻo lánh, giao thông cách trở, thiếu điện nước và thường xuyên ngập lụt vào mùa mưa. Chính nhờ tấm lòng chân thành và nhân duyên đặc biệt với Hoàng gia Nepal, Quốc vương **Birendra** đã chấp thuận cấp đất cho Thầy Huyền Diệu — trở thành **người nước ngoài đầu tiên** xây dựng tự viện quốc tế trong quy hoạch vườn thiêng Lâm Tỳ Ni.

Bắt đầu chỉ với một túp lều đơn sơ giữa bãi cỏ hoang và **60 USD** trong tay, Thầy cùng cố **kiến trúc sư Nguyễn Bá Lăng** đã tâm huyết kiến tạo nên ngôi **An Việt Nam Phật Quốc Tự tại Lâm Tỳ Ni**, nổi bật với biểu tượng **Chùa Một Cột** xây dựng lớn gấp 2,5 lần nguyên bản tại Hà Nội, vươn mình thanh thoát giữa mặt hồ sen trong lành.

### 2. Kỳ tích đàn Hồng Hạc (Sarus Crane) bay về trú ngụ

Một ngày nọ, giữa lúc công việc xây chùa còn bộn bề, một đôi chim lớn cao thanh nhã với bộ lông xám bạc và phần đầu đỏ thắm bất ngờ bay về đáp xuống khuôn viên chùa — đó là **Hồng Hạc (Sếu đầu đỏ — Sarus Crane)**, loài chim quý hiếm nằm trong Sách Đỏ và có nguy cơ suy giảm nghiêm trọng tại vùng đồng bằng Terai do săn bắt và mất môi trường sống.

> "Khi con người biết thương yêu, không làm hại thiên nhiên và gửi năng lượng từ bi vào đất trời, muôn loài tự khắc cảm nhận được vùng đất bình an để tìm về nương náu."

Thay vì xua đuổi hay giữ làm của riêng, Thầy Huyền Diệu đã vận động bà con bản địa chấm dứt săn bắt, giữ gìn vùng đất ngập nước tự nhiên xung quanh Lâm Tỳ Ni và sáng lập hội bảo vệ loài chim quý. Từ đôi hạc đầu tiên ấy, từng đàn Hồng Hạc đã quay trở về sinh sôi lên hàng trăm cá thể (khoảng 380 cá thể trong vùng bảo tồn), biến Lâm Tỳ Ni trở thành biểu tượng sống động của sự hòa hợp giữa Phật pháp và sinh thái.

### 3. Dừng chân tỉnh thức tại Lâm Tỳ Ni (Ngày 06 & Ngày 07)

Chiều **Ngày 06 (08/03/2027)**, đoàn xuất cảnh từ Câu Thi Na sang đất Phật Nepal và nghỉ đêm an tịnh tại Lâm Tỳ Ni. Sáng **Ngày 07 (09/03/2027)**, sau khi chiêm bái đền **Maya Devi** và trụ đá vua A-dục, quý đồng đạo hãy dành ít phút dạo bước thật chậm giữa không gian thanh lương này — để cảm nhận sâu sắc bài học *"tâm bình thế giới bình"* mà Thầy Huyền Diệu và đàn Hồng Hạc đã viết nên bằng chính đời sống của mình.',
  'lich_su',
  '6iB1n65RtWc',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=6iB1n65RtWc',
  '/assets/editorial/lumbini_sarus_cranes.jpg',
  '[6,7]',
  'lumbini',
  1,
  'published',
  4,
  '2026-12-25T08:15:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-3',
  'ton-trong-hoa-hop-tri-an',
  'Tôn trọng – Hòa hợp – Tri ân: Câu chuyện Cầu Từ Bi & Khuyến học Nepal',
  'Từ cây Cầu Từ Bi xây xong vẫn gửi trả lại toàn bộ tiền dư đến Bệnh viện Tình Thương và những nhịp cầu hòa bình tại Nepal — bài học ứng xử đẹp để 12 ngày hành hương thật sự trọn vẹn.',
  'Hòa thượng Thích Huyền Diệu từng chia sẻ rằng điều làm nên sức cảm hóa bền vững nhất của đạo Phật không phải những lời diễn thuyết cầu kỳ, mà là **ba chữ vàng sống động trong từng hành động: Tôn trọng – Hòa hợp – Tri ân**. Tại vùng quê nghèo quanh Lâm Tỳ Ni (Nepal), tinh thần ấy đã hóa thành những công trình nhân sinh khiến cả bạn bè quốc tế phải xúc động.

### 1. Câu chuyện hy hữu về cây Cầu Từ Bi (Cầu Tình Thương)

Nhiều năm trước, chứng kiến cảnh người dân địa phương và các em học sinh vùng Lâm Tỳ Ni mỗi mùa mưa lũ phải lội qua con sông sâu nguy hiểm để đến trường, Thầy Huyền Diệu đã phát tâm kêu gọi xây dựng một cây cầu kiên cố mang tên **Cầu Từ Bi** với dự toán ban đầu khoảng **35.000 USD**.

Cảm động trước tấm lòng của vị sư Việt Nam, bà con Phật tử và những tấm lòng thiện nguyện khắp nơi đã chung tay đóng góp lên đến hơn **90.000 USD**. Điều khiến câu chuyện trở nên đặc biệt trong lịch sử thiện nguyện: ngay khi cây cầu hoàn thành khang trang, thay vì giữ lại phần kinh phí còn dư, Thầy đã kiên quyết kê khai minh bạch và **gửi trả lại toàn bộ số tiền dư** kèm thư tri ân sâu sắc tới từng người phát tâm. Sự thanh bạch và chính trực tuyệt đối ấy đã khắc sâu niềm tin kính của cả người dân Nepal lẫn cộng đồng quốc tế.

> "Mình giúp người bằng sự minh bạch, không tham cầu danh lợi, thì công đức mới thực sự trong sáng và lan tỏa lâu bền."

### 2. Bệnh viện Tình Thương, Khuyến học và Cầu nối Hòa bình

Không dừng lại ở cây cầu qua sông, tại vùng đất Đản Sinh, Thầy còn cùng các thiện hữu tri thức góp sức xây dựng **Bệnh viện Tình Thương** chăm sóc sức khỏe cho người nghèo, trao học bổng khuyến học cho trẻ em bản địa, đồng thời với uy tín của vị **Chủ tịch Liên đoàn Phật giáo thế giới tại Lâm Tỳ Ni**, Thầy đã âm thầm làm cầu nối đối thoại bằng tâm từ bi, góp phần giúp các bên tại Nepal tìm được tiếng nói chung hướng về hòa bình.

### 3. Ba chữ vàng cho đoàn hành hương 12 ngày Đầu Xuân 2027

Học theo tấm gương của Thầy, mỗi thành viên trong chuyến hành hương **02/03 – 14/03/2027** cùng nhau thực tập ngay trong sinh hoạt hằng ngày:

- **Tôn trọng:** Tôn trọng quy định trang nghiêm tại Thánh tích, tôn trọng văn hóa bản địa Ấn Độ – Nepal, không chen lấn hay gây ồn ào nơi hành thiền.
- **Hòa hợp:** Giữ đúng giờ giấc tập trung, sẻ chia chỗ ngồi trên xe, quan tâm nâng đỡ các cô bác lớn tuổi như người thân trong một gia đình.
- **Tri ân:** Biết ơn ban hậu cần tự nấu từng bữa cơm chay Việt Nam thanh tịnh suốt tuyến, biết ơn tài xế, hướng dẫn viên và mảnh đất hơn 2.600 năm nuôi dưỡng Chánh pháp.',
  'tu_tap',
  '6iB1n65RtWc',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=6iB1n65RtWc',
  '/assets/editorial/compassion_bridge_nepal.jpg',
  '[1,7,11]',
  'lumbini',
  0,
  'published',
  5,
  '2026-12-25T08:20:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-8',
  'kho-hanh-lam-va-trung-dao-bo-de-dao-trang',
  'Từ Khổ Hạnh Lâm (Dungeshwari) đến sông Ni Liên Thiền: Bài học Trung Đạo',
  'Giải mã chặng hành hương đầy xúc động của Ngày 02 (04/03/2027): 6 năm tu khổ hạnh tại động Pragbodhi, bát cháo sữa của nàng Sujata và bước ngoặt Trung Đạo mở đường đến giác ngộ.',
  'Sáng **Ngày 02 (Thứ Năm, 04/03/2027)** là một trong những ngày giàu chiều sâu chiêm nghiệm nhất của hành trình 12 ngày. Đoàn lần lượt đi qua **Khổ Hạnh Lâm (động Dungeshwari / Pragbodhi)**, **Tháp nàng Sujata** và **dòng sông Ni Liên Thiền** — ba địa danh nối tiếp nhau tạo nên bước ngoặt vĩ đại nhất trong cuộc đời tầm đạo của Đức Thế Tôn.

### 1. Sáu năm ép xác tại động Dungeshwari (Pragbodhi)

Cách Bồ Đề Đạo Tràng khoảng 12 km về phía Đông Bắc, trên sườn núi đá **Dungeshwari** (xưa gọi là núi Tiền Chánh Giác — *Pragbodhi*), ẩn mình một hang đá nhỏ tĩnh mịch. Sau khi rời kinh thành Ca Tỳ La Vệ, Sa-môn Cồ Đàm đã trải qua **6 năm khổ hạnh tột cùng** nơi vùng rừng núi này: có thời kỳ Ngài chỉ dùng mỗi ngày một hạt mè, một hạt gạo, thân hình gầy mòn chỉ còn da bọc xương như bức tượng Phật khổ hạnh trứ danh mà đoàn sẽ đảnh lễ ngay trong hang động.

Trải qua tận cùng khắc nghiệt ấy, Ngài nhận ra một sự thật lớn lao: hành hạ thể xác đến suy kiệt không hề làm nảy sinh trí tuệ giải thoát, cũng như đời sống chìm đắm dục lạc nơi cung vàng điện ngọc trước kia vậy.

### 2. Dây đàn Trung Đạo, sông Ni Liên Thiền và bát cháo sữa nàng Sujata

Hình ảnh **cây đàn ba dây** ngân lên trong tâm trí Ngài: dây căng quá ắt đứt, dây chùng quá không thành tiếng; chỉ khi vừa độ, âm thanh vi diệu mới vang lên. Từ bỏ lối tu cực đoan, Ngài xuống núi, tắm mát tại dòng **sông Ni Liên Thiền (Niranjana)** trong vắt và ngồi nghỉ dưới tán cây gần làng Bakraur.

Tại đây, **nàng Sujata** đã thành kính dâng lên Ngài bát cháo sữa tinh khiết (tại vị trí ngày nay dựng **Tháp Sujata**). Nhờ hồi phục khí lực, Ngài thả chiếc bát xuống dòng sông phát nguyện, rồi băng qua bãi cát Ni Liên Thiền đi về phía cội Bồ Đề, ngồi xuống Kim Cang Tòa và chứng đạt Vô Thượng Chánh Đẳng Chánh Giác sau 49 ngày thiền định.

> "Con đường Trung Đạo không phải là sự dễ dãi, mà là trí tuệ biết giữ thân tâm quân bình — không chạy theo hưởng thụ phóng túng, cũng không tự làm khổ mình một cách cực đoan."

### 3. Thực tập Trung Đạo trong chính chuyến hành hương

Khi ngồi tĩnh lặng tại hang Dungeshwari hay nhìn ra bãi cát rộng mênh mông của sông Ni Liên Thiền vào sáng Ngày 02, mỗi hành giả có thể tự quán chiếu lại nhịp sống hằng ngày của mình:

- **Biết lắng nghe thân tâm:** Giữ nếp ăn chay thanh tịnh, uống đủ nước, nghỉ trưa điều độ để đủ sức khỏe đi trọn 12 ngày.
- **Buông bớt thái cực:** Không quá cầu toàn đến căng thẳng, cũng không buông lung quên mất mục đích tu học.
- **Trân trọng bữa cơm thiện duyên:** Như bát cháo sữa của nàng Sujata, mỗi chén cơm chay thanh tịnh trên đất Phật đều kết tinh từ vô lượng nhân duyên đáng quý.',
  'lich_su',
  'SFBKwcWLpoA',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=SFBKwcWLpoA',
  '/assets/editorial/dungeshwari_sarnath_dawn.jpg',
  '[2]',
  'bodh-gaya',
  0,
  'published',
  6,
  '2026-12-25T08:25:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-9',
  'nui-linh-thuu-va-dai-hoc-co-nalanda',
  'Núi Linh Thứu & Đại học cổ Nalanda: Hội thượng Pháp Hoa và đỉnh cao trí tuệ',
  'Hành trình Ngày 04 (06/03/2027) tại Vương Xá: bước lên bậc đá cổ đỉnh Linh Thứu — nơi Đức Phật thuyết Kinh Diệu Pháp Liên Hoa và Bát Nhã — rồi ghé thăm viện đại học Phật giáo nội trú lớn nhất thời cổ đại Nalanda.',
  'Vào **Ngày 04 (Thứ Bảy, 06/03/2027)**, đoàn rời Bồ Đề Đạo Tràng đi về kinh thành **Vương Xá (Rajgir)** xưa của nước Ma-kiệt-đà. Đây là ngày quy tụ ba di tích mang chiều sâu học thuật và tâm linh bậc nhất của lịch sử Phật giáo: **Núi Linh Thứu**, **Trúc Lâm Tịnh Xá** và **Đại học cổ Nalanda**.

### 1. Đỉnh Linh Thứu (Gridhrakuta) — Hội thượng Kinh Pháp Hoa

Ngọn núi đá có hình dáng tựa đầu chim kền kền (Linh Thứu Sơn) là nơi Đức Thế Tôn thường xuyên lưu trú và thuyết giảng những bộ kinh Đại thừa thâm diệu nhất, tiêu biểu là **Kinh Diệu Pháp Liên Hoa**, **Kinh Đại Bát Nhã** và **Bát Nhã Tâm Kinh**.

Dọc theo con đường đá cổ được vua Tần-bà-sa-la (Bimbisara) cho xây dựng hơn 2.500 năm trước, hành giả sẽ đi ngang qua hang đá tĩnh lặng nơi hai bậc đại đệ tử **Tôn giả Xá Lợi Phất** và **Tôn giả A-nan** từng hành thiền, trước khi đặt chân lên nền gạch **Hương Thất (Gandhakuti)** trên đỉnh núi thoáng đãng nhìn xuống thung lũng Vương Xá mờ sương.

> "Đứng trên Hương Thất đỉnh Linh Thứu tụng một thời Bát Nhã Tâm Kinh hay niệm danh hiệu Pháp Hoa Hội Thượng Phật Bồ Tát, ta có cảm giác hội chúng năm xưa dường như vẫn chưa hề tan."

### 2. Trúc Lâm Tịnh Xá (Veluvana) — Ngôi tự viện đầu tiên của Tăng đoàn

Rời núi Linh Thứu lúc **10h00**, đoàn đến viếng và dùng cơm trưa tại **Trúc Lâm Tịnh Xá** — khu vườn trúc mát lành do vua Tần-bà-sa-la dâng cúng, chính thức trở thành ngôi tịnh xá đầu tiên của Phật giáo. Nơi đây từng chứng kiến buổi hội tụ 1.250 vị Tỳ-kheo và sự xuất gia của hai vị thượng thủ trí tuệ là Tôn giả Xá Lợi Phất và Mục Kiền Liên.

### 3. Phế tích Đại học cổ Nalanda — Ngọn hải đăng trí tuệ thế kỷ V–XII

Đầu giờ chiều (**13h00**), đoàn chiêm bái **Nalanda Mahavihara** — trường đại học nội trú cổ lớn nhất thế giới tồn tại rực rỡ suốt hơn 700 năm (từ thế kỷ V đến thế kỷ XII). Ở thời hoàng kim, Nalanda quy tụ hơn **10.000 tăng sinh** và **2.000 giáo sư** đến từ Ấn Độ, Trung Hoa, Tây Tạng, Triều Tiên, Đông Nam Á cùng nghiên cứu Kinh – Luật – Luận, nhân minh học, y học và thiên văn.

- **Bảo tháp Xá Lợi Phất:** Công trình gạch đỏ cao uy nghiêm tôn vinh bậc Trí tuệ đệ nhất sinh trưởng ngay gần vùng Nalanda.
- **Dấu ấn các bậc Luận sư vĩ đại:** Gắn liền với tên tuổi **Bồ tát Long Thọ (Nagarjuna)**, **Ngài Tịch Thiên (Shantideva)** và **Pháp sư Huyền Trang** — người đã sang đây cầu học suốt nhiều năm rồi dịch chuyển kho tàng kinh điển về phương Đông.
- **Quán niệm vô thường & lòng tri ân:** Nhìn những giảng đường gạch đỏ trầm mặc hôm nay, mỗi hành giả thêm trân quý từng trang kinh mình đang có sẵn trên tay — kết tinh từ mồ hôi, nước mắt và trí tuệ của biết bao thế hệ tiền nhân.',
  'lich_su',
  'XKAIyiT4uMU',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=XKAIyiT4uMU',
  '/assets/editorial/vulture_peak_nalanda.jpg',
  '[4]',
  'bodh-gaya',
  0,
  'published',
  7,
  '2026-12-25T08:30:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-6',
  'ket-noi-bo-de-dao-trang-lumbini',
  'Kết nối Tứ Động Tâm, Kỳ Viên & Vườn Lộc Uyển cho người lần đầu về Đất Phật',
  'Bức tranh tổng thể giúp người lần đầu hành hương Ấn Độ – Nepal hiểu rõ sợi dây liên kết thiêng liêng giữa 4 Thánh tích chính, Kỳ Viên Tịnh Xá (24 mùa an cư) và bài pháp Chuyển Pháp Luân tại tháp Dhamek.',
  'Đối với nhiều quý đồng đạo lần đầu đặt chân đến Ấn Độ và Nepal, bản đồ hành trình dài hơn 1.200 km xuyên hai quốc gia có thể khiến ta bỡ ngỡ. Tuy nhiên, khi hiểu rõ mạch câu chuyện cuộc đời Đức Phật nối liền **Tứ Động Tâm** cùng **Kỳ Viên Tịnh Xá**, mỗi chặng đường trên xe sẽ trở thành một trang kinh sống động.

### 1. Bốn mốc son của Tứ Động Tâm trong Kinh Đại Bát Niết Bàn

Trước khi nhập Niết Bàn, Đức Thế Tôn đã dạy Tôn giả A-nan rằng có bốn nơi người thiện nam tín nữ có lòng kính tin nên một lần chiêm bái để khởi tâm hoan hỷ và tinh tấn:

- **Lâm Tỳ Ni (Nepal — Ngày 06 & 07):** Nơi Đức Phật **Đản Sinh**, khởi nguồn ánh sáng từ bi giữa nhân gian, cũng là nơi tọa lạc ngôi Chùa Một Cột của An Việt Nam Phật Quốc Tự.
- **Bồ Đề Đạo Tràng (Ấn Độ — Ngày 01, 02, 03 & 11):** Nơi Đức Phật **Thành Đạo** dưới cội Bồ Đề, trái tim tâm linh nơi đoàn khởi đầu và khép lại hành trình bằng trọn một ngày tu tập, tri ân và hồi hướng.
- **Vườn Lộc Uyển / Sarnath (Ấn Độ — Ngày 10):** Nơi Đức Phật **Chuyển Pháp Luân** tại vị trí **Đại tháp Dhamek** — tuyên thuyết bài pháp đầu tiên về **Tứ Diệu Đế** và **Bát Chánh Đạo** cho năm anh em tôn giả Kiều Trần Như, chính thức thành lập ngôi Tam Bảo (Phật – Pháp – Tăng).
- **Câu Thi Na / Kushinagar (Ấn Độ — Ngày 05 & 06):** Nơi Đức Phật **Nhập Niết Bàn** giữa rừng cây Sa-la, để lại lời di huấn bất hủ về vô thường và sự tinh tấn không phóng dật.

### 2. Kỳ Viên Tịnh Xá (Jetavana) — 24 mùa an cư kiết hạ (Ngày 09)

Nối giữa Lâm Tỳ Ni và Vườn Lộc Uyển, sáng **Ngày 09 (11/03/2027)** đoàn viếng **thành Xá Vệ (Shravasti)** và **Kỳ Viên Tịnh Xá**. Đây là nơi trưởng giả **Cấp Cô Độc (Anathapindika)** đã phát đại tâm trải vàng mua khu vườn của Thái tử Kỳ Đà để cúng dường Tăng đoàn — nơi Đức Phật an cư suốt **24 mùa mưa** và thuyết giảng phần lớn kinh điển như *Kinh Kim Cang*, *Kinh A Di Đà*. Dưới tán **cội Bồ Đề A-nan** xanh mát trong khuôn viên Kỳ Viên, tâm người hành hương tự nhiên lắng dịu nhẹ nhàng.

> "Đi hành hương không phải để thu thập thật nhiều điểm check-in, mà để mỗi nơi ta dừng bước đều đánh thức một bài học sống ngay trong hiện tại."

### 3. Chuẩn bị tâm thế cho người lần đầu về xứ Phật

Để chuyến đi Đầu Xuân Đinh Mùi 2027 thật sự an lạc, quý đồng đạo hãy chuẩn bị trước 3 điều nhỏ: giữ tâm hoan hỷ trước những khác biệt về đường sá giao thông Ấn Độ – Nepal; dành vài phút tĩnh lặng không cầm điện thoại tại mỗi Thánh tích; và mang theo một cuốn sổ nhỏ ghi lại những cảm niệm sau mỗi ngày để giữ ấm năng lượng tu tập khi trở về Việt Nam.

**Video tư liệu:** Kết nối trực tuyến hai Thánh địa từ kênh [Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official](https://www.youtube.com/watch?v=SFBKwcWLpoA).',
  'cam_nang',
  'SFBKwcWLpoA',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=SFBKwcWLpoA',
  '/assets/editorial/sarnath_dhamek_stupa.jpg',
  '[1,7,9,10,11]',
  'sarnath',
  0,
  'published',
  8,
  '2026-12-25T08:35:00Z',
  '2026-12-25T09:00:00Z'
),
(
  'art-4',
  'dau-tich-ca-ty-la-ve',
  'Dấu tích thành Ca Tỳ La Vệ & Khu tưởng niệm Vua Tịnh Phạn trước giờ xuất gia',
  'Tìm hiểu bối cảnh lịch sử cố đô Ca Tỳ La Vệ (Kapilavastu) và khu tưởng niệm Vua Tịnh Phạn để lắng lòng cảm nhận ý chí xuất trần của Thái tử Tất Đạt Đa vào chiều Ngày 07 tại Nepal.',
  'Chiều **Ngày 07 (Thứ Ba, 09/03/2027)**, sau buổi sáng trang nghiêm chiêm bái đền **Maya Devi** và trụ đá vua A-dục tại vườn Lâm Tỳ Ni, đoàn tiếp tục di chuyển về vùng đất **cố đô Ca Tỳ La Vệ (Kapilavastu / Tilaurakot)** và **khu tưởng niệm Vua Tịnh Phạn**. Nếu Lâm Tỳ Ni mang niềm hân hoan của giây phút Đản Sinh, thì Ca Tỳ La Vệ lại lắng đọng chiều sâu của tình phụ tử và quyết định dũng mãnh nhất lịch sử nhân loại.

### 1. Hai mươi chín năm tuổi trẻ nơi hoàng cung dòng họ Thích Ca

Ca Tỳ La Vệ xưa kia là kinh đô trù phú của tiểu quốc Thích Ca (Sakya) dưới sự trị vì anh minh của **Vua Tịnh Phạn (Suddhodana)**. Sau khi Hoàng hậu Ma-da qua đời bảy ngày sau khi sinh, Thái tử **Tất Đạt Đa** được di mẫu Ma-ha Ba-xà-ba-đề (Kiều Đàm Di) hết lòng nuôi dưỡng khôn lớn giữa ba tòa cung điện dành cho ba mùa xuân, hạ, đông.

Vua Tịnh Phạn hết mực thương con và kỳ vọng Thái tử kế vị ngai vàng, nên xây dựng một cuộc sống đủ đầy vinh hoa bậc nhất. Thế nhưng, sau bốn lần dạo chơi bốn cửa thành chứng kiến cảnh **già – bệnh – chết** và phong thái giải thoát của một vị sa-môn, trái tim mẫn cảm của vị Thái tử trẻ đã trăn trở khôn nguôi trước nỗi khổ chung của nhân sinh.

### 2. Đêm vượt thành xuất gia tại Cửa Đông và tình thương vô lượng

Đứng giữa những nền gạch cổ tĩnh lặng của **Cửa Đông thành Ca Tỳ La Vệ** ngày nay, hành giả dễ dàng hình dung lại đêm trăng thanh vắng hơn 2.600 năm trước: Thái tử nhẹ nhàng nhìn lại vợ là công chúa Da-du-đà-la cùng con trai La-hầu-la đang say ngủ, rồi cùng người hầu Xa-nặc cưỡi ngựa Kiền-trắc lặng lẽ rời hoàng cung.

> "Thái tử rời bỏ ngai vàng không phải vì vô tình với cha mẹ và gia đình, mà chính vì tình thương quá lớn — muốn tìm ra con đường chấm dứt sinh tử khổ đau để độ thoát không chỉ người thân mà cả muôn loài."

### 3. Lắng lòng tại Khu tưởng niệm Vua Tịnh Phạn & thực tập chữ Hiếu

Sau khi chứng đạo, Đức Thế Tôn đã trở về thăm lại cố đô Ca Tỳ La Vệ, thuyết pháp độ cho phụ vương Vua Tịnh Phạn, di mẫu Kiều Đàm Di (người sau này trở thành vị Tỳ-kheo-ni đầu tiên — gắn với địa danh Vaishali mà đoàn đã ghé Ngày 05) và thân tộc bước lên con đường an lạc giải thoát.

Trong buổi chiêm bái chiều Ngày 07, hành giả có thể thầm thực tập điều Thầy Huyền Diệu thường căn dặn về **tứ ân**: đặt tay lên trái tim, hướng niệm công ơn sinh thành dưỡng dục của cha mẹ hiện tiền cũng như cửu huyền thất tổ, gửi trọn lời cầu chúc bình an từ mảnh đất cố đô thanh bình dưới chân dãy Hy Mã Lạp Sơn.',
  'lich_su',
  'Slf5TYHtSi0',
  'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official',
  'https://www.youtube.com/watch?v=Slf5TYHtSi0',
  '/assets/editorial/lumbini_kapilavastu.jpg',
  '[7]',
  'lumbini',
  0,
  'published',
  9,
  '2026-12-25T08:40:00Z',
  '2026-12-25T09:00:00Z'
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
