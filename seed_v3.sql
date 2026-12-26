INSERT OR REPLACE INTO tour_templates (
  id, slug, title, subtitle, duration_days, default_price_vnd, default_deposit_1_vnd,
  default_deposit_2_vnd, included_json, excluded_json, cancellation_policy_md,
  requirements_json, updated_at
) VALUES (
  'tpl-an-do-nepal-12n',
  'hanh-trinh-12-ngay-tro-ve-dat-phat',
  'Hành Trình Trở Về Đất Phật Ấn Độ – Nepal',
  '12 Ngày Hành Hương · Chiêm Bái Tứ Động Tâm',
  12,
  28000000,
  15000000,
  13000000,
  '["Vé máy bay quốc tế & nội địa khứ hồi (đi SGN – DEL – GAY · về GAY – BKK – SGN)","Visa Ấn Độ 1 năm & thủ tục visa Nepal","Xe đưa đón suốt tuyến Ấn Độ – Nepal","Cơm chay Việt Nam thanh tịnh do đoàn tự nấu","Khách sạn / lưu trú chùa trang nghiêm & vé tham quan","Hướng dẫn viên theo đoàn xuyên suốt 12 ngày"]',
  '["Phụ thu phòng đơn nếu quý đồng đạo có nhu cầu ở riêng tại khách sạn","Bảo hiểm du lịch cá nhân mở rộng ngoài phạm vi gói đoàn","Chi tiêu mua sắm kỷ niệm, sim điện thoại và tịnh tài cúng dường cá nhân","Tiền bồi dưỡng tùy tâm cho tài xế và nhân sự hỗ trợ địa phương (nếu có)"]',
  'Đợt 1 đặt cọc 15.000.000 VNĐ ngay khi xác nhận giữ chỗ để đoàn xuất vé máy bay và tiến hành hồ sơ Visa Ấn Độ. Đợt 2 hoàn tất 13.000.000 VNĐ chậm nhất trước ngày khởi hành 15 ngày (trước 15/02/2027). Trường hợp cần đổi ngày hoặc hủy vì lý do bất khả kháng, đoàn sẽ hoàn trả tối đa phần chi phí chưa phát sinh thực tế sau khi trừ lệ phí vé máy bay và visa đã xuất theo quy định hãng hàng không và lãnh sự quán.',
  '["Hộ chiếu gốc còn hạn tối thiểu 06 tháng (đến 02/09/2027)","Ảnh thẻ 4×6 nền trắng hoàn thiện hồ sơ Visa Ấn Độ & Nepal","Thuốc cá nhân, nón & áo dài tay kín đáo","Giày dép dễ tháo khi vào nơi thờ tự · giữ gìn tiền bạc & tư trang"]',
  '2026-12-25T09:00:00Z'
);

INSERT OR REPLACE INTO departures (
  id, template_id, departure_code, start_date_solar, end_date_solar, date_lunar_label,
  price_vnd, deposit_1_vnd, deposit_2_vnd, max_seats, status, contact_name, contact_phone,
  is_featured, created_at, updated_at
) VALUES (
  'dep-dp26',
  'tpl-an-do-nepal-12n',
  'DP26',
  '2027-03-02',
  '2027-03-14',
  '25/01 – 07/02 Đinh Mùi (ÂL)',
  28000000,
  15000000,
  13000000,
  30,
  'open',
  'Tịnh Thanh',
  '0388 770 353',
  1,
  '2026-12-25T09:00:00Z',
  '2026-12-25T09:00:00Z'
);
