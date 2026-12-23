# KẾ HOẠCH NÂNG CẤP CHÍNH THỨC v2.0 — DUONGVEDATPHAT.ORG (CHO GOOGLE AI STUDIO)

> **Phạm vi:** Nâng cấp toàn diện `https://duongvedatphat.org/` từ bản landing page tĩnh/lưu local lên **Fullstack WebApp + CMS chuyên nghiệp** chuẩn **Clean Architecture + DevOps + Cloudflare Native**, tích hợp kho tư liệu bài viết & video thực tế từ kênh **Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official** (`@khihonghacbayve-thayhuyend9261`). **Dữ liệu tour gốc giữ nguyên 100%:** 12 ngày (20/10 – 31/10/2026 DL · 11/09 – 22/09 ÂL), tập trung tối 19/10 tại TSN, trọn gói **25.000.000 VNĐ/người** (Đợt 1: 15.000.000 VNĐ · Đợt 2: 10.000.000 VNĐ), liên hệ **Tịnh Thanh – 0388 770 353**.

---

## 1. TỔNG HỢP CHẨN ĐOÁN & DANH SÁCH CHỈNH SỬA BẮT BUỘC (TỪ AUDIT THỰC TẾ)

### P0 — Phải sửa ngay trước khi chạy quảng bá

1. **Xóa sạch thông tin kỹ thuật nội bộ khỏi giao diện công khai:**
   * Gỡ bỏ hoàn toàn đoạn *"Sẵn sàng đồng bộ với cơ sở dữ liệu Cloudflare D1 & R2… wrangler dev"* ở `#nhat-ky-doan`.
   * Gỡ nút **`Quản trị (Admin)`** khỏi mục `#nhat-ky-doan` và Footer công khai.
   * Tách trang quản trị sang đường dẫn riêng `/admin`, **bỏ hoàn toàn** ô nhập `ADMIN_TOKEN` trần; thay bằng đăng nhập **Email + Mật khẩu** (`PBKDF2-SHA256` WebCrypto + `HttpOnly; Secure; SameSite=Strict` JWT Cookie).
2. **Sửa đứt gãy Userflow & Dataflow biểu mẫu đăng ký:**
   * Thay cơ chế lưu `localStorage` bằng **ghi thật vào Cloudflare D1** qua `POST /api/v1/public/bookings` (có xác thực **Cloudflare Turnstile** + rate limit KV).
   * Sau khi gửi thành công: sinh mã **`DP26-XXXX`**, hiện màn hình xác nhận rõ 2 bước, kèm nút **"Mở Zalo gửi mã DP26-XXXX cho Tịnh Thanh"** (tự điền sẵn nội dung tin nhắn `https://zalo.me/0388770353`).
3. **Bổ sung minh bạch chi phí & chính sách:**
   * Thêm cột **"Chưa bao gồm"** cạnh cột **"Đã bao gồm trọn vẹn (6 mục)"** (phụ thu phòng đơn, bảo hiểm du lịch cá nhân ngoài gói, chi tiêu mua sắm cá nhân, tip tùy tâm nếu có).
   * Thêm khung **"Chính sách đặt cọc & hoàn/hủy/đổi vé"** (mốc đóng đợt 2 trước 15 ngày khởi hành, nguyên tắc hoàn/hủy theo tiến độ xuất vé & visa — để Admin chỉnh sửa linh hoạt qua CMS).
4. **Chuẩn hóa Header điều hướng:**
   * Thêm mục **`Cẩm nang`** (`#cam-nang`).
   * Gộp 2 liên kết trùng anchor (`Liên hệ` và `Đăng ký` cùng trỏ `#dang-ky`) thành: `Tứ Động Tâm` | `Lịch trình` | `Chi phí` | `Cẩm nang` | `Tra cứu` (`/tra-cuu`) + nút nổi bật **`Đăng ký`**.

### P1 — Nâng cấp UI/UX, Độ tin cậy & Tỷ lệ chuyển đổi (CRO)

1. **Thanh hành động cố định dưới màn hình Mobile (Sticky Bottom Bar):**
   * Hiển thị 3 nút lớn dễ bấm cho khách 40–70 tuổi: **`Gọi ngay`** (`tel:0388770353`) | **`Nhắn Zalo`** | **`Giữ chỗ`**.
2. **Tùy chọn cỡ chữ dễ đọc (`A` / `A+`):** Nút nhỏ tinh tế ở Header cho người lớn tuổi tăng cỡ chữ body lên `18px`.
3. **Hero (`#top`) nâng cao tỷ lệ chuyển đổi:**
   * Giữ layout 2 cột trang nghiêm (`Cormorant Garamond` + `Plus Jakarta Sans` hoặc `Inter`).
   * Thêm **bộ đếm số ghế còn lại** (lấy live từ D1) và 3 badge niềm tin gọn dưới CTA: `20/10 – 31/10/2026` · `Visa Ấn Độ 1 năm & Nepal` · `Chay Việt Nam tự nấu`.
   * Đổi nhãn nút *"Xem bản in PDF"* → **`Tải lịch trình (PDF)`**.
4. **Sửa lỗi bố cục & modal đã phát hiện:**
   * Cân bằng chiều cao 2 cột tại `#chuan-bi` (đưa quy định hành lý 30kg/7kg & giờ giấc vào thẻ gọn ở cuối cột trái để khít ngang với `Sổ tay kiểm tra hành trang`).
   * Tách riêng phần ảnh header cố định và vùng nội dung cuộn bên trong modal **Chi tiết thánh tích** để thanh cuộn dọc không đè sát góc bo tròn của ảnh.
   * Đổi `#nhat-ky-doan` rỗng lệch trái thành chuyên mục **`#cam-nang`** cân đối 2–3 cột có sẵn bài viết thật + thẻ **`Thông báo đoàn mới nhất`**.
5. **Mục FAQ (5 câu hỏi thường gặp dạng Accordion):**
   * Cô bác lớn tuổi đi được không? • Đồ ăn chay trên tuyến ra sao? • Hộ chiếu dưới 6 tháng xử lý thế nào? • Thủ tục qua biên giới Nepal mất bao lâu? • Có phòng đơn riêng không?

### P2 — Hiệu năng, Hình ảnh & Tự phục vụ

1. **Tối ưu ảnh:** Xuất ảnh `WebP`/`JPEG` vào `public/images/` (không dùng Base64 inline trong code React), dùng `srcset`, giữ `loading="eager"` cho ảnh Hero và `loading="lazy"` cho ảnh dưới fold.
2. **Trang `/tra-cuu`:** Khách nhập `Mã giữ chỗ (DP26-XXXX)` + `Số điện thoại` để xem số tiền đã cọc (15tr / 25tr), đợt còn lại, hạn đóng và tiến độ Visa Ấn Độ / Nepal.
3. **Privacy-first YouTube Embed:** Dùng `https://www.youtube-nocookie.com/embed/<VIDEO_ID>` với **facade thumbnail click-to-load** (tải tức thì, không kéo nặng JS của YouTube ngay lúc mở trang).

---

## 2. KIẾN TRÚC USERFLOW & DATAFLOW CHUẨN HÓA

```text
[PUBLIC USERFLOW]
Vào trang (Facebook / Zalo / Mobile)
  → Xem Hero + Số ghế trống (D1 cached KV)
  → Khám phá Tứ Động Tâm (modal có liên kết 2 chiều tới Lịch trình & Bài viết Thầy Huyền Diệu)
  → Lọc Lịch trình 12 ngày (Tất cả / Ấn Độ / Nepal / Bay) + Đọc Cẩm nang & FAQ
  → Xem Chi phí trọn gói (Đã bao gồm / Chưa bao gồm / Chính sách cọc)
  → Điền Form Đăng ký (1 bước, ít trường) + Turnstile
  → POST /api/v1/public/bookings → Lưu D1 (bookings + pilgrims)
  → Màn hình Xác nhận: Hiện mã `DP26-XXXX` + Nút gửi Zalo sẵn nội dung + (Tùy chọn) Tải ảnh hộ chiếu & 4×6 vào private R2
  → Khách tự theo dõi tiến độ tại `/tra-cuu`

[ADMIN CMS FLOW — /admin độc lập]
Đăng nhập Email/Mật khẩu → Cookie JWT HttpOnly
  → Dashboard KPI (số khách / max_seats, phải thu, đã thu đợt 1/2, cảnh báo hộ chiếu < 6 tháng)
  → Quản lý Đơn (`/admin/bookings`): duyệt trạng thái, ghi nhận thanh toán 15tr/10tr, ghi chú tư vấn
  → Quản lý Đoàn & Visa (`/admin/pilgrims`): cập nhật visa Ấn Độ & Nepal, xem ảnh hộ chiếu R2 (stream qua Worker + audit log), xuất CSV UTF-8 BOM
  → CMS Nội dung (`/admin/content`): sửa Lịch trình 12 ngày, Thông báo đoàn, Bài viết Cẩm nang, FAQ, Chính sách (tự xóa cache KV)
```

---

## 3. TÍCH HỢP NỘI DUNG TỪ KÊNH *KHI HỒNG HẠC BAY VỀ – THẦY HUYỀN DIỆU OFFICIAL*

Kênh nguồn: **`https://www.youtube.com/@khihonghacbayve-thayhuyend9261`** (dẫn nguồn rõ ràng, nhúng video gốc bằng `youtube-nocookie.com/embed/...` tôn trọng bản quyền kênh, **không** re-upload video).

| \# | Slug bài viết | Tiêu đề | Vị trí liên kết | Video ID nguồn | Nội dung cốt lõi đã xác thực |
| --- | --- | --- | --- | --- | --- |
| 1 | `an-viet-nam-phat-quoc-tu-an-do` | Từ 450 m² đến hai ngôi An Việt Nam Phật Quốc Tự trên Đất Phật | Ngày 3 & Modal *Bồ Đề Đạo Tràng* | `XKAIyiT4uMU`, `6iB1n65RtWc` | Năm 1969 Thầy đến Bồ Đề Đạo Tràng (khi học tại Pháp), phát nguyện xây chùa Việt đầu tiên; từ 450 m² mở rộng lên 30.000 m² tại Ấn Độ. |
| 2 | `ky-tich-lam-ty-ni-hong-hac` | Kỳ tích Lâm Tỳ Ni & Câu chuyện đàn Hồng Hạc bay về | Ngày 7 & Modal *Lâm Tỳ Ni* | `6iB1n65RtWc` | Quốc vương Nepal Birendra cấp đất cho người nước ngoài đầu tiên; dựng lều từ đầm lầy chỉ với 60 USD; cùng KTS Nguyễn Bá Lăng dựng **Chùa Một Cột** lớn gấp 2,5 lần; bảo tồn chim Hồng Hạc (Sarus Crane) tăng lên khoảng 380 cá thể. |
| 3 | `ton-trong-hoa-hop-tri-an` | Tinh thần "Tôn trọng – Hòa hợp – Tri ân" khi hành hương | Trang chủ & `#chuan-bi` | `6iB1n65RtWc` | Câu chuyện xây cầu Từ Bi giúp dân qua sông, khuyến học trẻ em Nepal và góp phần đối thoại hòa bình; nhắc đoàn giữ tâm biết ơn tứ ân, sống hòa hợp. |
| 4 | `dau-tich-ca-ty-la-ve` | Dấu tích cung điện thành Ca Tỳ La Vệ trước giờ xuất gia | Ngày 7 (chiều) | `Slf5TYHtSi0` | Bối cảnh nơi Thái tử Tất Đạt Đa rời bỏ cung điện tìm đường giải thoát, tạo chiều sâu trước khi chiêm bái thực tế. |
| 5 | `huong-dan-lay-kinh-phap-hoa` | Thực hành chiêm bái: Hướng dẫn lạy kinh Diệu Pháp Liên Hoa | Ngày 2 & Ngày 11 | `WpRdYwlOWNI`, `W1gRuQi2rUs` | Hướng dẫn lạy kinh Pháp Hoa và ý nghĩa tu tập dưới cội Bồ Đề, biến chuyến đi thành hành trình chuyển hóa nội tâm. |
| 6 | `ket-noi-bo-de-dao-trang-lumbini` | Kết nối hai Thánh địa: Bồ Đề Đạo Tràng & Lâm Tỳ Ni | Đầu mục `#cam-nang` | `SFBKwcWLpoA` | Buổi chia sẻ trực tuyến kết nối 2 ngôi chùa Việt tại Ấn Độ & Nepal làm tư liệu nhập môn cho người mới đi lần đầu. |

---

## 4. CẤU TRÚC DATABASE D1 BỔ SUNG (`schema.sql` — PHẲNG, KHÔNG COMMENT/CTE)

> Giữ toàn bộ các bảng cốt lõi (`tours`, `holy_sites`, `itinerary_days`, `bookings`, `pilgrims`, `payments`, `pilgrim_documents`, `admin_users`, `audit_logs`) từ bản thiết kế v1, và **bổ sung 3 bảng nội dung** (`articles`, `faqs`, `announcements`) để CMS vận hành động 100%:

```sql
CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'cam_nang',
  youtube_video_id TEXT,
  source_channel TEXT,
  source_url TEXT,
  thumbnail_url TEXT,
  linked_day_numbers_json TEXT DEFAULT '[]',
  linked_holy_site_code TEXT,
  is_featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS faqs (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status, sort_order);
CREATE INDEX IF NOT EXISTS idx_articles_site ON articles(linked_holy_site_code);
CREATE INDEX IF NOT EXISTS idx_faqs_order ON faqs(is_published, sort_order);
```

---

## 5. CẬP NHẬT API ENDPOINTS (HONO WORKER — CLEAN ARCHITECTURE)

### Public API bổ sung

* `GET /api/v1/public/tour` → trả kèm `remaining_seats`, `announcements` đang ghim, `faqs` đã xuất bản, `articles` tóm tắt (cache KV 60s).
* `GET /api/v1/public/articles` & `GET /api/v1/public/articles/:slug` → danh sách & chi tiết bài viết cẩm nang (kèm `youtube_video_id` & ngày lịch trình liên quan).
* `POST /api/v1/public/bookings` → xác thực Turnstile + rate limit KV + kiểm tra ghế trống + sinh mã `DP26-XXXX` + trả kèm `zalo_prefill_url`.
* `GET /api/v1/public/bookings/lookup?code=&phone=` → tra cứu trạng thái cọc & visa.
* `POST /api/v1/public/bookings/:code/documents` → upload hộ chiếu/ảnh 4×6 (JPEG/PNG/PDF ≤ 5MB) vào private R2 prefix `kyc/`.

### Admin CMS API bổ sung (`/api/v1/admin/*`, yêu cầu JWT HttpOnly Cookie)

* CRUD đầy đủ cho `/articles`, `/faqs`, `/announcements` (tự purge cache KV sau mỗi thao tác ghi).
* `GET /dashboard/summary`, CRUD `/bookings`, `POST /bookings/:id/payments` (ghi nhận đợt 1: 15tr / đợt 2: 10tr), `PATCH /pilgrims/:id` (cập nhật hộ chiếu & visa Ấn Độ/Nepal), `GET /documents/:id/stream` (audit log), `GET /exports/manifest.csv` (UTF-8 BOM + chống CSV injection).

---

## 6. LỘ TRÌNH BUILD & KIỂM THỬ (CHO GITHUB + CLOUDFLARE)

* **Branch workflow:** `main` (khóa bảo vệ → Production `duongvedatphat.org`), AI Studio đẩy lên nhánh `dev` / `feature/*` → Cloudflare Preview URL kiểm thử mobile thực tế trước khi merge PR.
* **Tech constraints bắt buộc:**
  * 100% Cloudflare Workers compatible (**KHÔNG** `fs`, `path`, `express`, native `bcrypt`).
  * Zero Base64 images trong code; dùng `/images/...` tĩnh hoặc R2.
  * Mật khẩu Admin hash bằng `WebCrypto PBKDF2-SHA256`; JWT ký bằng `HMAC-SHA256`.
  * CSP header cho phép `frame-src https://www.youtube-nocookie.com https://challenges.cloudflare.com;` và `img-src 'self' data: https://i.ytimg.com;`.
* **Acceptance Criteria tối thiểu:**
  1. Không còn bất kỳ chuỗi `D1`, `R2`, `wrangler`, `ADMIN_TOKEN` nào trên DOM công khai.
  2. Gửi form đăng ký thật tạo bản ghi D1, sinh mã `DP26-XXXX`, hiển thị nút Zalo prefill, chặn spam khi thiếu Turnstile.
  3. 6 bài viết nguồn Thầy Thích Huyền Diệu hiển thị đẹp, video load dạng click-to-play facade, liên kết mượt từ Tứ Động Tâm & Lịch trình.
  4. Trang `/admin` riêng biệt đăng nhập được, cập nhật thanh toán 15tr→`partial`, +10tr→`paid`, xuất CSV mở Excel không lỗi tiếng Việt.
  5. Sticky Bottom Bar & form đăng ký dễ thao tác trên màn hình 375px–430px (iPhone/Android).

---

## 7. PROMPT MẪU COPY-PASTE VÀO GOOGLE AI STUDIO

```text
Hãy đóng vai Senior Fullstack Architect, UX/CRO Designer và Cloudflare Engineer.
Dựa trên file PLAN_Nang_Cap_duongvedatphat_org_v2_AIStudio.md đính kèm, hãy nâng cấp toàn diện dự án duongvedatphat.org theo Clean Architecture (domain / application / infrastructure / presentation):

Yêu cầu bắt buộc:
1. Gỡ bỏ hoàn toàn các thông báo kỹ thuật (Cloudflare D1 & R2, wrangler dev) và nút Admin/ADMIN_TOKEN khỏi giao diện công khai. Tách trang quản trị sang /admin dùng Email + Mật khẩu (WebCrypto PBKDF2 + HttpOnly JWT Cookie).
2. Chuyển form đăng ký sang lưu thật vào D1 (kèm Turnstile, rate limit KV), sinh mã giữ chỗ DP26-XXXX, màn hình xác nhận kèm nút mở Zalo gửi sẵn mã cho Tịnh Thanh (0388 770 353), và trang /tra-cuu.
3. Nâng cấp UI/UX & CRO: thêm Sticky Bottom Bar trên mobile, nút cỡ chữ A/A+, mục "Chưa bao gồm" & "Chính sách cọc/hoàn hủy", FAQ 5 câu, cân bằng cột #chuan-bi, sửa thanh cuộn modal Tứ Động Tâm, và thêm chuyên mục #cam-nang.
4. Seed đầy đủ 6 bài viết & video facade (youtube-nocookie.com) từ kênh "Khi hồng hạc bay về - Thầy Huyền Diệu Official" đúng theo bảng mapping Video ID trong file plan, liên kết 2 chiều với Tứ Động Tâm và Lịch trình 12 ngày.
5. 100% Workers-safe (Hono + TS + D1 + KV + R2), không Node-only API, không nhúng ảnh Base64, schema.sql phẳng (không comment/CTE).
6. Kèm cấu hình CSP header, test Vitest cho logic tính tiền/ghế trống/hạn hộ chiếu 6 tháng/chống CSV injection, và cập nhật wrangler.toml.

Hãy thực hiện lần lượt: (1) Schema + Seed + Backend Worker API, sau đó dừng để tôi kiểm tra trước khi (2) nâng cấp Frontend Public và (3) hoàn thiện /admin CMS.
```