INSERT OR REPLACE INTO tour_templates (
  id, slug, title, subtitle, duration_days, default_price_vnd, default_deposit_1_vnd,
  default_deposit_2_vnd, included_json, excluded_json, cancellation_policy_md,
  requirements_json, updated_at
) VALUES (
  'tpl-an-do-nepal-12n',
  'hanh-trinh-12-ngay-tro-ve-dat-phat',
  'Hành Trình 12 Ngày Trở Về Đất Phật',
  'Ấn Độ – Nepal · Chiêm Bái Tứ Động Tâm',
  12,
  25000000,
  15000000,
  10000000,
  '["Vé máy bay quốc tế & nội địa trọn chặng (SGN – CCU – GAY khứ hồi)","Visa Ấn Độ (thời hạn 1 năm) & Visa Nepal","Xe du lịch đưa đón suốt hành trình Ấn Độ & Nepal","Đồ chay Việt Nam thanh tịnh do đoàn tự nấu suốt chuyến đi","Khách sạn & chỗ nghỉ trang nghiêm tại các tự viện","Vé tham quan các Thánh tích & Hướng dẫn viên đồng hành"]',
  '["Phụ thu phòng đơn nếu quý đồng đạo có nhu cầu ở riêng tại khách sạn","Bảo hiểm du lịch cá nhân mở rộng ngoài phạm vi gói đoàn","Chi tiêu mua sắm kỷ niệm, sim điện thoại và tịnh tài cúng dường cá nhân","Tiền bồi dưỡng tùy tâm cho tài xế và nhân sự hỗ trợ địa phương (nếu có)"]',
  'Đợt 1 đặt cọc 15.000.000 VNĐ ngay khi xác nhận giữ chỗ để đoàn xuất vé máy bay và tiến hành hồ sơ Visa Ấn Độ. Đợt 2 hoàn tất 10.000.000 VNĐ chậm nhất trước ngày khởi hành 15 ngày (trước 05/10/2026). Trường hợp cần đổi ngày hoặc hủy vì lý do bất khả kháng, đoàn sẽ hoàn trả tối đa phần chi phí chưa phát sinh thực tế sau khi trừ lệ phí vé máy bay và visa đã xuất theo quy định hãng hàng không và lãnh sự quán.',
  '["Hộ chiếu gốc còn hạn ít nhất 6 tháng tính từ ngày khởi hành","2–4 ảnh thẻ 4x6 nền trắng phục vụ Visa Ấn Độ & Nepal","Hành lý ký gửi ≤ 30kg & xách tay ≤ 7kg (chất lỏng ≤ 100ml)","Thuốc cá nhân đủ 12 ngày, trang phục kín đáo & giày dép dễ tháo"]',
  '2026-04-01T00:00:00Z'
);

INSERT OR REPLACE INTO departures (
  id, template_id, departure_code, start_date_solar, end_date_solar, date_lunar_label,
  price_vnd, deposit_1_vnd, deposit_2_vnd, max_seats, status, contact_name, contact_phone,
  is_featured, created_at, updated_at
) VALUES (
  'dep-dp26',
  'tpl-an-do-nepal-12n',
  'DP26',
  '2026-10-20',
  '2026-10-31',
  '11/09 – 22/09 (ÂL)',
  25000000,
  15000000,
  10000000,
  30,
  'open',
  'Tịnh Thanh',
  '0388 770 353',
  1,
  '2026-04-01T00:00:00Z',
  '2026-04-01T00:00:00Z'
);
