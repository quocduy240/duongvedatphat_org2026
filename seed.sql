INSERT OR REPLACE INTO tours (
  id, slug, title, subtitle, departure_date, return_date, solar_dates_label, lunar_dates_label,
  gathering_note, price_vnd, deposit_phase1_vnd, deposit_phase2_vnd, phase2_deadline_days_before,
  max_seats, coordinator_name, coordinator_phone, inclusions_json, exclusions_json,
  deposit_policy_markdown, pdf_url, status, updated_at
) VALUES (
  'tour-dp26',
  'hanh-trinh-12-ngay-tro-ve-dat-phat-2026',
  'Hành Trình 12 Ngày Trở Về Đất Phật',
  'Ấn Độ – Nepal · Chiêm Bái Tứ Động Tâm',
  '2026-10-20',
  '2026-10-31',
  '20/10 – 31/10/2026 (DL)',
  '11/09 – 22/09 (ÂL)',
  'Tập trung tối 19/10 tại Tân Sơn Nhất',
  25000000,
  15000000,
  10000000,
  15,
  30,
  'Tịnh Thanh',
  '0388 770 353',
  '["Vé máy bay quốc tế & nội địa trọn chặng (SGN – CCU – GAY khứ hồi)","Visa Ấn Độ (thời hạn 1 năm) & Visa Nepal","Xe du lịch đưa đón suốt hành trình Ấn Độ & Nepal","Đồ chay Việt Nam thanh tịnh do đoàn tự nấu suốt chuyến đi","Khách sạn & chỗ nghỉ trang nghiêm tại các tự viện","Vé tham quan các Thánh tích & Hướng dẫn viên đồng hành"]',
  '["Phụ thu phòng đơn nếu quý đồng đạo có nhu cầu ở riêng tại khách sạn","Bảo hiểm du lịch cá nhân mở rộng ngoài phạm vi gói đoàn","Chi tiêu mua sắm kỷ niệm, sim điện thoại và tịnh tài cúng dường cá nhân","Tiền bồi dưỡng tùy tâm cho tài xế và nhân sự hỗ trợ địa phương (nếu có)"]',
  'Đợt 1 đặt cọc 15.000.000 VNĐ ngay khi xác nhận giữ chỗ để đoàn xuất vé máy bay và tiến hành hồ sơ Visa Ấn Độ. Đợt 2 hoàn tất 10.000.000 VNĐ chậm nhất trước ngày khởi hành 15 ngày (trước 05/10/2026). Trường hợp cần đổi ngày hoặc hủy vì lý do bất khả kháng, đoàn sẽ hoàn trả tối đa phần chi phí chưa phát sinh thực tế sau khi trừ lệ phí vé máy bay và visa đã xuất theo quy định hãng hàng không và lãnh sự quán.',
  '/api/v1/public/media/brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf',
  'open',
  '2026-04-01T00:00:00Z'
);

INSERT OR REPLACE INTO holy_sites (
  id, tour_id, code, sort_order, meaning, name, location, country, short_desc,
  spiritual_note, practice_highlights_json, itinerary_days_label, image_url, image_alt
) VALUES
(
  'site-bodh-gaya', 'tour-dp26', 'bodh-gaya', 1, 'Thành Đạo', 'Bồ Đề Đạo Tràng',
  'Bodh Gaya · Ấn Độ', 'Ấn Độ',
  'Đại tháp Mahabodhi & cội Bồ Đề thiêng nơi Đức Phật chứng đắc Vô Thượng Chánh Đẳng Chánh Giác.',
  'Tại Kim Cang Tòa dưới tán cội Bồ Đề bên dòng sông Ni Liên Thuyền, Thái tử Tất Đạt Đa sau 49 ngày thiền định đã giác ngộ hoàn toàn, khai mở con đường giải thoát cho muôn loài.',
  '["Đảnh lễ dưới cội Bồ Đề, Kim Cang Tòa và hồ Muchalinda.","Tụng kinh, tọa thiền và kinh hành trang nghiêm quanh Đại tháp Mahabodhi vào buổi tối.","Chiêm bái Khổ Hạnh Lâm (Dungeshwari), tháp Sujata và sông Ni Liên Thuyền.","Trọn Ngày 11 tự do tu tập, tĩnh tâm chiêm bái tại Bồ Đề Đạo Tràng."]',
  'Ngày 1, Ngày 2, Ngày 3 & Ngày 11',
  '/api/v1/public/media/images/site_bodh_gaya_1798019419575.jpg',
  'Đại tháp Mahabodhi và cội Bồ Đề thiêng tại Bồ Đề Đạo Tràng, Ấn Độ'
),
(
  'site-sarnath', 'tour-dp26', 'sarnath', 2, 'Chuyển Pháp', 'Vườn Lộc Uyển',
  'Sarnath · Ấn Độ', 'Ấn Độ',
  'Nơi Đức Phật chuyển bánh xe Chánh Pháp đầu tiên cho năm anh em tôn giả Kiều Trần Như.',
  'Tại tháp Dhamek uy nghi giữa công viên Lộc Uyển tĩnh lặng gần Varanasi, bài pháp Tứ Diệu Đế và Bát Chánh Đạo lần đầu tiên được tuyên thuyết, chính thức hình thành ngôi Tam Bảo giữa thế gian.',
  '["Chiêm bái Đại tháp Dhamek và khu di tích Vườn Lộc Uyển thanh bình.","Kinh hành và ôn niệm bài kinh Chuyển Pháp Luân.","Kết hợp đi thuyền ngắm bình minh thanh tịnh trên dòng sông Hằng vào rạng sáng Ngày 10."]',
  'Ngày 9 & Ngày 10',
  '/api/v1/public/media/images/site_sarnath_stupa_1798019418380.jpg',
  'Đại tháp Dhamek tại Vườn Lộc Uyển, Sarnath, Ấn Độ'
),
(
  'site-kushinagar', 'tour-dp26', 'kushinagar', 3, 'Niết Bàn', 'Câu Thi Na',
  'Kushinagar · Ấn Độ', 'Ấn Độ',
  'Thánh địa thiêng liêng nơi Đức Thế Tôn nhập Đại Bát Niết Bàn giữa rừng cây Sa-la song thọ.',
  'Trong dáng nằm an nhiên tự tại của tôn tượng Phật nhập Niết Bàn, mỗi hành giả lắng lòng quán chiếu lời di huấn cuối cùng của Đức Phật: Các pháp hữu vi đều vô thường, hãy tinh tấn chớ phóng dật.',
  '["Đảnh lễ tôn tượng Đức Phật nhập Niết Bàn và trang nghiêm làm lễ dâng y áo cúng dường.","Viếng Đại tháp Ramabhar — nơi làm lễ trà tỳ kim thân Đức Phật.","Nghỉ đêm an tịnh tại chùa Linh Sơn Kushinagar."]',
  'Ngày 5 & Ngày 6',
  '/api/v1/public/media/images/site_kushinagar_nirvana_1798019421114.jpg',
  'Tôn tượng Đức Phật nhập Niết Bàn tại Câu Thi Na, Ấn Độ'
),
(
  'site-lumbini', 'tour-dp26', 'lumbini', 4, 'Đản Sinh', 'Lâm Tỳ Ni',
  'Lumbini · Nepal', 'Nepal',
  'Đền Maya Devi bên hồ Puskarini và trụ đá vua A-dục — nơi Đức Phật đản sinh xuống cõi ta-bà.',
  'Nằm dưới chân dãy Hy Mã Lạp Sơn yên bình tại Nepal, vườn Lâm Tỳ Ni mang nguồn năng lượng thanh lương, tinh khôi. Bên hồ thiêng Puskarini và đền Maya Devi, người hành hương như được trở về thuở ban sơ đầy hân hoan.',
  '["Đi bộ chiêm bái 3 giờ trong khu Thánh tích Đản Sinh và đền Maya Devi.","Tham quan thành cổ Ca Tỳ La Vệ (Kapilavastu) và phần mộ vua Tịnh Phạn Vương.","Chiêm bái Tháp thờ Xá Lợi Phật tại Nepal trước khi xuất cảnh trở lại Ấn Độ."]',
  'Ngày 6, Ngày 7 & Ngày 8',
  '/api/v1/public/media/images/site_lumbini_mayadevi_1798019420477.jpg',
  'Đền Maya Devi soi bóng xuống hồ Puskarini tại Lâm Tỳ Ni, Nepal'
);

INSERT OR REPLACE INTO itinerary_days (
  id, tour_id, day_number, day_label, date_label, weekday, title, location_tag,
  distance_or_route, region, accommodation, meal_note, summary, events_json, footnote, highlight_site_code
) VALUES
(
  'day-0', 'tour-dp26', 0, 'Tối 19/10', '19/10/2026', 'Thứ 2',
  'Tập Trung & Phổ Biến Đoàn Tại Tân Sơn Nhất', 'Khởi hành · TP.HCM', NULL, 'chuyen-bay', NULL, NULL,
  'Hội tụ đoàn hành hương, phổ biến nội quy và chuẩn bị thủ tục xuất cảnh rạng sáng.',
  '[{"time":"20h00","activity":"Tập trung gần sân bay Tân Sơn Nhất, phổ biến chương trình & lưu ý làm thủ tục xuất cảnh."},{"time":"23h30","activity":"Có mặt tại khu vực sân bay, ổn định hành lý, chuẩn bị check-in chuyến bay rạng sáng hôm sau."}]',
  'Hộ chiếu gốc còn hạn ít nhất 6 tháng · Ký gửi 30kg & xách tay 7kg (chất lỏng ≤ 100ml) · Giữ kỹ tiền bạc, tư trang cá nhân.',
  NULL
),
(
  'day-1', 'tour-dp26', 1, 'Ngày 1', '20/10', 'Thứ 3',
  'TP.HCM → Kolkata → Gaya · Viếng Bồ Đề Đạo Tràng', 'Ấn Độ', 'SGN → CCU → GAY', 'chuyen-bay',
  'Chùa Đài Loan (Bodh Gaya)', NULL,
  'Đặt chân đến miền đất Phật và có buổi tu tập đầu tiên đầy xúc động dưới ánh đèn Bồ Đề Đạo Tràng.',
  '[{"time":"03h40","activity":"Bay TP.HCM (SGN) → Kolkata (CCU) (3h25m). 05h35 đến Kolkata, transit 9h55."},{"time":"15h30","activity":"Bay nối chuyến Kolkata → Gaya (1h15). 16h30 đến Gaya, nhận hành lý, dùng bữa & về chùa Đài Loan nghỉ ngơi."},{"time":"18h30","activity":"Đến Bồ Đề Đạo Tràng tu tập, tham quan buổi tối (1h30)."},{"time":"19h30","activity":"Trở về chùa Đài Loan nghỉ đêm."}]',
  NULL, 'bodh-gaya'
),
(
  'day-2', 'tour-dp26', 2, 'Ngày 2', '21/10', 'Thứ 4',
  'Bodh Gaya · Khổ Hạnh Lâm & Đại Tháp Mahabodhi', 'Ấn Độ · Bodh Gaya', NULL, 'an-do',
  'Nghỉ tại chùa ở Bodh Gaya', NULL,
  'Trọn ngày chiêm bái dấu tích 6 năm khổ hạnh, sông Ni Liên Thuyền và cội Bồ Đề thiêng.',
  '[{"time":"06h00","activity":"Ăn sáng. 07h00 đi Khổ Hạnh Lâm (Dungeshwari) — lễ bái tượng Phật khổ hạnh (6 năm tu tập)."},{"time":"08h00","activity":"Thăm tháp Sujata (nơi cô Sujata dâng sữa) & 09h00 viếng sông Ni Liên Thuyền."},{"time":"10h00","activity":"Trở về Đại tháp Mahabodhi — lễ Phật dưới cội Bồ Đề, Kim Cang Tòa, hồ Muchalinda."},{"time":"11h30","activity":"Ăn cơm trưa & nghỉ ngơi."},{"time":"15h00","activity":"Tham quan Đại Tượng Phật & chùa Việt Ấn (hoặc chùa Thái)."},{"time":"17h00","activity":"Quay lại Đại tháp Mahabodhi: tụng kinh, thiền, kinh hành quanh tháp. 19h00 ăn tối, nghỉ tại chùa."}]',
  NULL, 'bodh-gaya'
),
(
  'day-3', 'tour-dp26', 3, 'Ngày 3', '22/10', 'Thứ 5',
  'Kính Viếng Các Tự Viện Quanh Bồ Đề Đạo Tràng', 'Ấn Độ · Bodh Gaya', NULL, 'an-do',
  'Nghỉ tại chùa ở Bodh Gaya', NULL,
  'Đảnh lễ An Việt Nam Phật Quốc Tự và các ngôi tự viện quốc tế quy tụ quanh Thánh địa.',
  '[{"time":"06h00","activity":"Ăn sáng và thời khóa tu tập."},{"time":"08h00","activity":"Đoàn đến chùa An Việt Nam Phật Quốc Tự tại Bồ Đề Đạo Tràng."},{"time":"11h30","activity":"Dùng cơm trưa tại chùa. 13h00 kính viếng các chùa xung quanh Bồ Đề Đạo Tràng."},{"time":"17h00","activity":"Ăn cơm chiều tại chùa, tự do tu tập tại Bồ Đề Đạo Tràng."}]',
  NULL, 'bodh-gaya'
),
(
  'day-4', 'tour-dp26', 4, 'Ngày 4', '23/10', 'Thứ 6',
  'Núi Linh Thứu · Trúc Lâm Tịnh Xá · Đại Học Nalanda', 'Ấn Độ · Vương Xá & Nalanda', '73km + 137km', 'an-do',
  'Chùa Kiều Đàm Di (chùa Việt Nam)', NULL,
  'Lên đỉnh Linh Thứu nơi thuyết kinh Pháp Hoa, thăm Trúc Lâm Tịnh Xá và phế tích Đại học Nalanda.',
  '[{"time":"07h00","activity":"Ăn sáng, khởi hành đi núi Linh Thứu (73km ~ 2 tiếng). 08h00 viếng núi Linh Thứu (2 tiếng)."},{"time":"10h00","activity":"Viếng Trúc Lâm Tịnh Xá và dùng cơm trưa tại đây."},{"time":"13h00","activity":"Tham quan trường đại học cổ Nalanda (2 tiếng)."},{"time":"14h00","activity":"Lên xe về chùa Kiều Đàm Di (chùa Việt Nam, 137km). 18h00 dùng cơm, nhận phòng nghỉ đêm."}]',
  NULL, NULL
),
(
  'day-5', 'tour-dp26', 5, 'Ngày 5', '24/10', 'Thứ 7',
  'Vaishali · Đại Tháp Kesariya · Về Kushinagar', 'Ấn Độ · Vaishali → Kushinagar', '178km · 5 giờ', 'an-do',
  'Chùa Linh Sơn Kushinagar', 'Đoàn nấu cơm chay đem theo dùng trưa',
  'Chiêm bái xá lợi Phật tại Vaishali, Đại tháp Kesariya và di chuyển về Thánh địa Câu Thi Na.',
  '[{"time":"06h00","activity":"Ăn sáng, nấu cơm đem theo dùng trưa. 07h00 đi Vaishali – Stupa (viếng 2 tiếng)."},{"time":"09h00","activity":"Viếng đại tháp Kesariya Stupa — nơi ngài A-nan thỉnh Phật cho phép Ni đoàn xuất gia đầu tiên."},{"time":"10h00","activity":"Đảnh lễ xá lợi Phật tại Vaishali."},{"time":"11h00","activity":"Dùng cơm, di chuyển về Kushinagar (178km ~ 5 tiếng). 16h00 nhận phòng, ăn cơm, nghỉ tại chùa Linh Sơn Kushinagar."}]',
  NULL, 'kushinagar'
),
(
  'day-6', 'tour-dp26', 6, 'Ngày 6', '25/10', 'Chủ Nhật',
  'Thánh Tích Kushinagar → Xuất Cảnh Sang Nepal', 'Ấn Độ → Nepal', '135km · 3h30', 'nepal',
  'Chùa tại Lumbini (Nepal)', NULL,
  'Trang nghiêm lễ dâng y áo tại nơi Đức Phật nhập Niết Bàn, sau đó xuất cảnh sang đất Phật Nepal.',
  '[{"time":"06h00","activity":"Ăn sáng. 07h00 viếng nơi Đức Phật nhập Niết bàn, làm lễ dâng y áo cho Đức Phật (1h30)."},{"time":"08h30","activity":"Viếng nơi làm lễ trà tỳ Đức Phật. 09h00 khởi hành đi Lumbini – Nepal (135km ~ 3h30)."},{"time":"12h30","activity":"Đến biên giới Nepal: ăn trưa & làm thủ tục nhập cảnh (~3 tiếng)."},{"time":"15h30","activity":"Về chùa tại Lumbini (Nepal). 17h00 nhận phòng, nghỉ ngơi, ăn tối tại Nepal."}]',
  NULL, 'kushinagar'
),
(
  'day-7', 'tour-dp26', 7, 'Ngày 7', '26/10', 'Thứ 2',
  'Lâm Tỳ Ni (Nơi Đản Sinh) & Thành Ca Tỳ La Vệ', 'Nepal · Lumbini', NULL, 'nepal',
  'Chùa tại Lumbini (Nepal)', NULL,
  'Trọn ngày chiêm bái vườn Lâm Tỳ Ni thanh tịnh và thăm cố hương Ca Tỳ La Vệ của Thái tử Tất Đạt Đa.',
  '[{"time":"06h00","activity":"Ăn sáng, tham quan Lâm Tỳ Ni — nơi Đức Phật đản sinh."},{"time":"07h00","activity":"Đi bộ vào Thánh tích Đản sinh (viếng 3 tiếng)."},{"time":"11h00","activity":"Về chùa dùng cơm trưa và nghỉ ngơi."},{"time":"13h00","activity":"Tham quan thành Ca Tỳ La Vệ & phần mộ vua Tịnh Phạn Vương. 17h00 ăn cơm, nghỉ ngơi."}]',
  NULL, 'lumbini'
),
(
  'day-8', 'tour-dp26', 8, 'Ngày 8', '27/10', 'Thứ 3',
  'Tháp Thờ Xá Lợi Phật → Nhập Cảnh Ấn Độ → Shravasti', 'Nepal → Ấn Độ', '186km', 'nepal',
  'Nghỉ tại chùa ở Shravasti', NULL,
  'Chiêm bái Tháp Xá Lợi Phật tại Nepal rồi hoàn tất thủ tục trở về Ấn Độ, hướng về Xá Vệ.',
  '[{"time":"06h00","activity":"Ăn sáng. 07h00 tham quan tháp thờ xá lợi Phật tại Nepal."},{"time":"08h00","activity":"Di chuyển về cửa khẩu Nepal làm thủ tục xuất/nhập cảnh lại Ấn Độ."},{"time":"13h30","activity":"Di chuyển về Shravasti (186km). 16h00 về lại chùa nghỉ ngơi, ăn tối."}]',
  NULL, NULL
),
(
  'day-9', 'tour-dp26', 9, 'Ngày 9', '28/10', 'Thứ 4',
  'Tịnh Xá Kỳ Viên (Shravasti) → Varanasi', 'Ấn Độ · Shravasti → Varanasi', '326km', 'an-do',
  'Khách sạn tại Varanasi', 'Đoàn nấu cơm sáng mang theo & dùng trưa nhà hàng chay Ấn Độ',
  'Viếng Tịnh xá Kỳ Viên nơi Đức Phật an cư 25 mùa mưa, sau đó hành trình về thành cổ Varanasi.',
  '[{"time":"06h00","activity":"Ăn sáng, nấu cơm đem theo khởi hành đi. 06h30 viếng nhà ông Cấp Cô Độc & ngài Vô Não."},{"time":"07h30","activity":"Viếng Tịnh xá Kỳ Viên Cấp Cô Độc (2 tiếng)."},{"time":"11h00","activity":"Di chuyển về Varanasi – Sarnath (Vườn Lộc Uyển, 326km). 12h00 ăn cơm nhà hàng chay Ấn Độ."},{"time":"16h00","activity":"Đến Varanasi, nhận phòng nghỉ đêm."}]',
  NULL, NULL
),
(
  'day-10', 'tour-dp26', 10, 'Ngày 10', '29/10', 'Thứ 5',
  'Bình Minh Sông Hằng · Vườn Lộc Uyển → Bodh Gaya', 'Ấn Độ · Varanasi → Bodh Gaya', '256km · 6h30', 'an-do',
  'Nghỉ tại chùa gần Bồ Đề Đạo Tràng', NULL,
  'Đón bình minh thanh tịnh trên dòng sông Hằng và đảnh lễ Vườn Lộc Uyển — Thánh tích Chuyển Pháp Luân.',
  '[{"time":"05h00","activity":"Ăn sáng, đoàn đi tàu ngắm bình minh trên sông Hằng."},{"time":"08h00","activity":"Viếng Vườn Lộc Uyển (Sarnath) — nơi Đức Phật chuyển bánh xe Chánh pháp đầu tiên."},{"time":"11h00","activity":"Ăn cơm trưa, trở lại Bodh Gaya (256km ~ 6h30). 18h00 về chùa nghỉ ngơi gần Bồ Đề Đạo Tràng."}]',
  NULL, 'sarnath'
),
(
  'day-11', 'tour-dp26', 11, 'Ngày 11', '30/10', 'Thứ 6',
  'Tự Do Tu Tập Tại Bồ Đề Đạo Tràng & Mua Sắm Kỷ Niệm', 'Ấn Độ · Bodh Gaya', NULL, 'an-do',
  'Nghỉ đêm tại Gaya', NULL,
  'Một ngày thảnh thơi hoàn toàn để hành giả tĩnh tọa, hồi hướng công đức dưới cội Bồ Đề trước ngày về.',
  '[{"time":"06h00","activity":"Ăn sáng. Cả ngày tự do tu tập, chiêm bái tại Bồ Đề Đạo Tràng & mua sắm đồ lưu niệm."},{"time":"18h00","activity":"Ăn tối, nghỉ đêm tại Gaya."}]',
  NULL, 'bodh-gaya'
),
(
  'day-12', 'tour-dp26', 12, 'Ngày 12', '31/10', 'Thứ 7',
  'Gaya → Kolkata → Về Lại TP.HCM', 'Hoàn mãn · Về Việt Nam', 'GAY → CCU → SGN', 'chuyen-bay',
  NULL, NULL,
  'Khép lại 12 ngày hành hương viên mãn, mang theo sự an lạc trở về quê hương.',
  '[{"time":"06h00","activity":"Ăn sáng, chuẩn bị đồ đạc, kiểm tra giấy tờ. 14h00 ra sân bay Bodh Gaya, 15h50 làm thủ tục."},{"time":"16h50","activity":"Bay Gaya → Kolkata (18h00 đến nơi, 1h00). Transit 3h45."},{"time":"21h45","activity":"Bay Kolkata → TP.HCM (3h50m). 03h00 sáng 01/11/2026 về đến TP.HCM."}]',
  NULL, NULL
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
  '2026-04-01T08:00:00Z'
),
(
  'art-1',
  'an-viet-nam-phat-quoc-tu-an-do',
  'Từ 450 m² đến hai ngôi An Việt Nam Phật Quốc Tự trên Đất Phật',
  'Cơ duyên từ năm 1969 khi Thầy Thích Huyền Diệu lần đầu đến Bồ Đề Đạo Tràng, phát nguyện dựng ngôi chùa Việt đầu tiên từ 450 m² vươn lên 30.000 m².',
  'Năm 1969, khi đang theo học tại Pháp, Thầy Thích Huyền Diệu lần đầu tìm về Bồ Đề Đạo Tràng chiêm bái cội Bồ Đề thiêng. Từ nỗi niềm mong mỏi có một mái chùa mang hồn cốt Việt Nam cho chư Tăng và Phật tử xa quê nương tựa, Thầy đã phát đại nguyện xây dựng An Việt Nam Phật Quốc Tự.\n\nKhởi đầu chỉ từ mảnh đất khiêm tốn 450 m², trải qua bao nhọc nhằn bền bỉ với hạnh nguyện phụng sự, ngôi chùa đã mở rộng lên đến 30.000 m² tại Bồ Đề Đạo Tràng — trở thành điểm dừng chân quen thuộc của đoàn trong Ngày 3 hành trình.\n\n**Video bổ sung liên quan:** Xem thêm phần chia sẻ tại [YouTube Official](https://www.youtube.com/watch?v=6iB1n65RtWc).',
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
  '2026-04-01T08:10:00Z'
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
  '2026-04-01T08:20:00Z'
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
  '[0,7]',
  'lumbini',
  0,
  'published',
  4,
  '2026-04-01T08:30:00Z',
  '2026-04-01T08:30:00Z'
),
(
  'art-4',
  'dau-tich-ca-ty-la-ve',
  'Dấu tích cung điện thành Ca Tỳ La Vệ trước giờ xuất gia',
  'Tìm hiểu bối cảnh cố đô Ca Tỳ La Vệ và phần mộ vua Tịnh Phạn Vương để lắng lòng trước buổi chiêm bái chiều Ngày 7 tại Nepal.',
  'Chiều Ngày 7, sau khi đảnh lễ vườn Lâm Tỳ Ni, đoàn sẽ dừng chân tại cố đô Ca Tỳ La Vệ (Kapilavastu) và phần mộ vua Tịnh Phạn Vương. Đây là nơi Thái tử Tất Đạt Đa đã lớn lên trong nhung lụa suốt 29 năm trước khi dứt khoát rời bỏ ngai vàng, vượt thành xuất gia tìm phương thuốc cứu khổ cho nhân loại.\n\nĐứng giữa những nền gạch cổ tĩnh lặng của cung điện xưa, hành giả dễ dàng cảm nhận sâu sắc ý chí xuất trần và tình thương vô lượng của bậc Đạo Sư.',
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
  '2026-04-01T08:40:00Z'
),
(
  'art-5',
  'huong-dan-lay-kinh-phap-hoa',
  'Thực hành chiêm bái: Hướng dẫn lạy kinh Diệu Pháp Liên Hoa',
  'Hướng dẫn thực hành lạy kinh Pháp Hoa và lắng tâm tọa thiền dưới cội Bồ Đề trong Ngày 2 và Ngày 11 để chuyến đi thực sự chuyển hóa nội tâm.',
  'Trong lịch trình 12 ngày, đoàn dành thời gian trọn vẹn tại Bồ Đề Đạo Tràng (đặc biệt là buổi tối Ngày 2 và trọn Ngày 11 tự do tu tập) để quý đồng đạo có thể lễ Phật, tụng kinh, kinh hành và hành trì theo sở nguyện.\n\nThực hành lạy kinh Diệu Pháp Liên Hoa với thân tâm thư thái, nhịp thở đều đặn và tâm thành kính giúp lắng dịu phiền não, khơi mở hạt giống Bồ Đề ngay dưới tán cây thiêng nơi Đức Thế Tôn thành đạo.\n\n**Video thực hành bổ sung:** Xem thêm bài chia sẻ [hành trì kinh Pháp Hoa](https://www.youtube.com/watch?v=W1gRuQi2rUs).',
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
  '2026-04-01T08:50:00Z'
);

INSERT OR REPLACE INTO faqs (id, question, answer, sort_order, is_published, updated_at) VALUES
(
  'faq-1',
  'Cô bác lớn tuổi (60–75 tuổi) có tham gia hành trình 12 ngày được không?',
  'Hoàn toàn phù hợp. Lịch trình được thiết kế nhịp độ vừa phải, xen kẽ thời gian nghỉ trưa tại chùa và có trọn Ngày 11 tự do tĩnh tâm tại Bồ Đề Đạo Tràng. Xe du lịch đưa đón sát các điểm thánh tích và trưởng đoàn luôn ưu tiên hỗ trợ cô bác lớn tuổi. Nếu có bệnh nền, quý cô bác chỉ cần ghi chú khi đăng ký và mang theo thuốc cá nhân đủ 12 ngày.',
  1, 1, '2026-04-01T09:00:00Z'
),
(
  'faq-2',
  'Đồ ăn chay trên suốt tuyến Ấn Độ – Nepal ra sao, có dễ ăn không?',
  'Đoàn tổ chức nấu đồ chay thuần Việt thanh tịnh mỗi ngày (kể cả nấu cơm đem theo vào các chặng di chuyển xa như Ngày 5 và Ngày 9) để phù hợp khẩu vị, ấm bụng và bảo đảm vệ sinh cho quý đồng đạo, xen kẽ một bữa trải nghiệm nhà hàng chay Ấn Độ chọn lọc vào trưa Ngày 9.',
  2, 1, '2026-04-01T09:00:00Z'
),
(
  'faq-3',
  'Hộ chiếu còn hạn dưới 6 tháng thì xử lý như thế nào?',
  'Theo quy định xuất nhập cảnh Ấn Độ và Nepal, hộ chiếu gốc bắt buộc còn hạn tối thiểu 6 tháng tính từ ngày khởi hành (tức còn hạn ít nhất đến tháng 04/2027). Nếu hộ chiếu sắp hết hạn, quý đồng đạo vẫn có thể đăng ký giữ chỗ trước, đồng thời làm cấp đổi hộ chiếu online qua Cổng Dịch vụ công (thường nhận sau 8–12 ngày làm việc) rồi bổ sung ảnh hộ chiếu mới để đoàn nộp Visa.',
  3, 1, '2026-04-01T09:00:00Z'
),
(
  'faq-4',
  'Thủ tục xuất nhập cảnh qua biên giới Ấn Độ – Nepal mất bao lâu?',
  'Vào trưa Ngày 6 (từ Kushinagar sang Lumbini) và sáng Ngày 8 (từ Nepal trở lại Ấn Độ), đoàn làm thủ tục biên giới khoảng 2–3 tiếng tùy lượng khách hành hương. Trưởng đoàn và hướng dẫn viên sẽ hỗ trợ trọn gói tờ khai và sắp xếp dùng bữa trưa chu đáo ngay khu vực cửa khẩu.',
  4, 1, '2026-04-01T09:00:00Z'
),
(
  'faq-5',
  'Đoàn có hỗ trợ sắp xếp phòng đơn riêng nếu đi một mình không?',
  'Tại các tự viện, đoàn sắp xếp phòng nghỉ trang nghiêm theo giới tính (2–4 người/phòng tùy chùa). Tại các đêm nghỉ khách sạn, nếu quý đồng đạo đi một mình nhưng muốn ở phòng đơn riêng hoàn toàn, vui lòng chọn mục Phòng đơn khi đăng ký để Tịnh Thanh báo mức phụ thu thực tế trước khi chốt chỗ.',
  5, 1, '2026-04-01T09:00:00Z'
);

INSERT OR REPLACE INTO announcements (
  id, title, body, severity, is_pinned, is_published, created_at, updated_at
) VALUES (
  'ann-1',
  'Chính thức mở ghi danh đoàn Hành Hương Đất Phật tháng 10/2026',
  'Đoàn khởi hành 20/10 – 31/10/2026 (tập trung tối 19/10 tại Tân Sơn Nhất), giới hạn 30 đồng đạo để bảo đảm sự trang nghiêm và chăm sóc chu đáo. Quý đồng đạo vui lòng kiểm tra hạn hộ chiếu ≥ 6 tháng trước khi nộp hồ sơ Visa đợt 1.',
  'info',
  1,
  1,
  '2026-04-01T09:00:00Z',
  '2026-04-01T09:00:00Z'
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
