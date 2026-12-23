# ROADMAP v3.0 — DUONGVEDATPHAT.ORG (CHO GOOGLE AI STUDIO)

> **Mục tiêu:** Mở rộng nền tảng **Đường Về Đất Phật** (sau khi hoàn thành v2.0: Clean Architecture + Cloudflare Workers/Hono + D1 + KV + R2 + Turnstile + `/admin` CMS) thành hệ sinh thái vận hành hành hương hoàn chỉnh: **VietQR đối soát tự động**, **Visa Pack Builder**, **Đa đợt khởi hành (Multi-Departure)**, **SEO/GEO**, **PWA đồng hành 12 ngày offline-first**, và **Cron Backup + Quyền riêng tư tự động**.
>
> **Ràng buộc kỹ thuật bắt buộc:** 100% tương thích Cloudflare Workers (`workerd`). **KHÔNG** dùng Node-only API (`fs`, `path`, `express`, `archiver`, native `bcrypt`). Mọi thay đổi D1 giữ chuẩn phẳng (`CREATE TABLE IF NOT EXISTS`, không comment/CTE trong file chạy trên D1 Web Console).

---

## 1. BỔ SUNG CẤU HÌNH `wrangler.toml`

```toml
[triggers]
crons = [
  "0 19 * * *",
  "30 1 * * *"
]

[vars]
BANK_CODE = "REPLACE_BANK_BIN"
BANK_ACCOUNT_NO = "REPLACE_ACCOUNT_NO"
BANK_ACCOUNT_NAME = "REPLACE_ACCOUNT_NAME"
KYC_RETENTION_DAYS_AFTER_TRIP = "60"
BACKUP_RETENTION_DAYS = "30"
```

* `0 19 * * *` (02:00 sáng giờ VN): Sao lưu snapshot D1 ra R2 prefix `backups/` + dọn file KYC mồ côi quá 7 ngày + xóa/ẩn ảnh hộ chiếu quá hạn lưu trữ sau chuyến đi.
* `30 1 * * *` (08:30 sáng giờ VN): Quét & gửi cảnh báo Telegram/Zalo cho đơn chờ cọc quá 48h, đơn sắp tới hạn Đợt 2 (15 ngày trước khởi hành), và hộ chiếu `< 6 tháng`.

**Secrets bổ sung (`wrangler secret put`):**

* `PAYMENT_WEBHOOK_SECRET` (xác thực HMAC/API key từ SePay / Casso / PayOS)
* `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` (thông báo vận hành tức thời cho BTC)

---

## 2. MỞ RỘNG DATABASE D1 (`schema_v3_additions.sql` — PHẲNG, KHÔNG COMMENT/CTE)

```sql
CREATE TABLE IF NOT EXISTS tour_templates (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  default_price_vnd INTEGER NOT NULL,
  default_deposit_1_vnd INTEGER NOT NULL,
  default_deposit_2_vnd INTEGER NOT NULL,
  included_json TEXT NOT NULL,
  excluded_json TEXT NOT NULL,
  cancellation_policy_md TEXT NOT NULL,
  requirements_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS departures (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  departure_code TEXT UNIQUE NOT NULL,
  start_date_solar TEXT NOT NULL,
  end_date_solar TEXT NOT NULL,
  date_lunar_label TEXT NOT NULL,
  price_vnd INTEGER NOT NULL,
  deposit_1_vnd INTEGER NOT NULL,
  deposit_2_vnd INTEGER NOT NULL,
  max_seats INTEGER NOT NULL DEFAULT 40,
  status TEXT NOT NULL DEFAULT 'open',
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  is_featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (template_id) REFERENCES tour_templates(id)
);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  external_tx_id TEXT UNIQUE NOT NULL,
  booking_code TEXT,
  amount_vnd INTEGER NOT NULL,
  raw_payload_json TEXT NOT NULL,
  process_status TEXT NOT NULL,
  received_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pilgrim_logistics (
  pilgrim_id TEXT PRIMARY KEY,
  bus_number TEXT,
  room_code TEXT,
  roommate_names TEXT,
  emergency_contact TEXT,
  meetup_note TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (pilgrim_id) REFERENCES pilgrims(id)
);

CREATE TABLE IF NOT EXISTS funnel_events (
  id TEXT PRIMARY KEY,
  session_hash TEXT NOT NULL,
  event_name TEXT NOT NULL,
  departure_code TEXT,
  path TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS backup_logs (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL,
  tables_exported INTEGER NOT NULL,
  size_bytes INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_departures_status ON departures(status, start_date_solar);
CREATE INDEX IF NOT EXISTS idx_webhook_tx ON payment_webhook_events(external_tx_id);
CREATE INDEX IF NOT EXISTS idx_funnel_event_time ON funnel_events(event_name, created_at);
```

---

## 3. ĐẶC TẢ 6 MODULE NÂNG CẤP

### Module A — VietQR Động & Webhook Đối Soát Tự Động

* **Use Cases:** `GenerateVietQrUseCase`, `HandlePaymentWebhookUseCase`.
* **Cơ chế sinh QR (không gọi API ngoài dễ lỗi):**
  * Tạo chuỗi VietQR theo chuẩn EMVCo / NAPAS 24/7 hoặc URL ảnh `img.vietqr.io/image/<BANK_CODE>-<BANK_ACCOUNT_NO>-compact2.png` với `amount` (Đợt 1: `15000000`, Đợt 2: `10000000` hoặc số tiền còn thiếu) và `addInfo=DP26-XXXX D1` (hoặc `D2`).
* **Webhook Idempotent (`POST /api/v1/webhooks/payment`):**
  1. Xác thực chữ ký/header `PAYMENT_WEBHOOK_SECRET`.
  2. Chặn trùng bằng `external_tx_id UNIQUE` trong `payment_webhook_events`.
  3. Regex tách mã đơn `DP26-[A-Z0-9]{4}` từ nội dung chuyển khoản.
  4. Nếu khớp đơn & số tiền hợp lệ → ghi vào `payments`, cộng dồn `paid_amount_vnd`, cập nhật `payment_status` (`partial` / `paid`) & `booking_status` (`deposited` / `paid_full`).
  5. Gửi thông báo tức thời cho BTC qua Telegram Bot (`TELEGRAM_BOT_TOKEN`).
  6. Nếu không khớp mã đơn → đánh dấu `manual_review` để Admin đối soát tay trong `/admin/payments`.

### Module B — Visa Pack Builder (Xuất ZIP Hồ Sơ Visa 1 Chạm)

* **Thư viện bắt buộc (Workers-safe):** **`fflate`** (`zipSync`) — chạy hoàn toàn trong RAM Cloudflare Workers, không dùng `fs` hay `archiver`.
* **Endpoint:** `POST /api/v1/admin/exports/visa-pack` (yêu cầu quyền `admin` hoặc `staff`).
* **Đầu ra ZIP (`VisaPack_<departure_code>_<YYYYMMDD>.zip`):**
  * `00_DANH_SACH_DOAN.csv` (UTF-8 BOM, escaping chống CSV injection cho ký tự `= + - @`).
  * `passports/01_NGUYEN_VAN_A_PASSPORT.jpg` (hoặc `.pdf`)
  * `photos_4x6/01_NGUYEN_VAN_A_4X6.jpg`
  * `README_KIEM_TRA.txt` (tổng số khách, danh sách khách thiếu ảnh hộ chiếu/4×6, danh sách cảnh báo hộ chiếu `< 6 tháng`).
* **Bảo mật:** Ghi `audit_logs` mỗi lần xuất gói; giới hạn batch tối đa 25 khách/lần xuất để đảm bảo bộ nhớ Worker ổn định (nếu đoàn 40 người thì xuất tách theo `part=1`, `part=2`).
* **Watermark tùy chọn:** Khi xem ảnh hộ chiếu riêng lẻ trên UI Admin, hiển thị lớp phủ CSS/Canvas mờ chéo: `"CHỈ DÙNG XIN VISA ẤN ĐỘ – NEPAL · <email_admin> · <ngay>"`.

### Module C — Multi-Departure Engine (Đa Đợt Khởi Hành & CRM)

* **Mục tiêu:** Quản trị nhiều đoàn (Tết, Vu Lan, Tháng 10/2026…) trên cùng 1 hệ thống mà không sửa code.
* **API:**
  * `GET /api/v1/public/departures` — liệt kê các đợt đang `open` / `waitlist` (cache KV 60s).
  * `POST /api/v1/admin/departures/:id/clone` — nhân bản lịch trình từ `tour_templates` hoặc đợt cũ sang ngày mới.
  * `GET /api/v1/admin/crm/contacts` — gộp khách cũ theo số điện thoại chuẩn hóa (`+84` / `0`), xem số lần từng đi & tổng giá trị đóng góp.

### Module D — SEO / GEO & Trang Con Tối Ưu Chia Sẻ

* **Đường dẫn mới:**
  * `/thanh-tich/bo-de-dao-trang`, `/thanh-tich/vuon-loc-uyen`, `/thanh-tich/cau-thi-na`, `/thanh-tich/lam-ty-ni`
  * `/cam-nang/:slug` (cho 6 bài viết nguồn Thầy Thích Huyền Diệu)
  * `/sitemap.xml` & `/robots.txt` sinh động từ Worker (cache KV 1 giờ).
* **Structured Data (JSON-LD):**
  * Trang chủ / đợt tour: `TouristTrip` (ngày đi, giá `25000000 VND`, điểm đến Ấn Độ – Nepal, đơn vị tổ chức).
  * Mục FAQ: `FAQPage`.
  * Bài viết cẩm nang: `Article` (ghi rõ tác giả/nguồn tham khảo kênh *Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official*).
* **Dynamic Meta / Open Graph:** Worker inject `<title>`, `<meta description>`, `og:image` chuẩn cho từng URL chia sẻ qua Zalo/Facebook.

### Module E — PWA Offline-First (Ứng Dụng Đồng Hành 12 Ngày)

* **Thành phần:**
  * `public/manifest.webmanifest` (`display: standalone`, theme `#5C1D1B`, background `#FBF7F0`, icon lấy từ Avatar Đường Về Đất Phật 192×192 & 512×512).
  * Service Worker (`sw.js`) với chiến lược:
    * **Cache-first:** ảnh tĩnh `/images/*`, fonts, CSS/JS build.
    * **Stale-while-revalidate:** `/api/v1/public/tour` & lịch trình 12 ngày (đảm bảo cô bác vẫn xem được lịch trình khi mất sóng ở biên giới Nepal!).
    * **Network-only:** `/api/v1/admin/*`, `/api/v1/public/bookings` và mọi dữ liệu KYC.
* **Tính năng đồng hành tại `/tra-cuu` (nhập `DP26-XXXX` + SĐT):**
  * Hiển thị **Số xe**, **Số phòng**, **Bạn cùng phòng**, **Thông báo ghim mới nhất từ trưởng đoàn**, **Giờ tập trung ngày kế tiếp**, nút gọi khẩn cấp trưởng đoàn.
  * Tab **Tủ kinh ngắn**: bài nguyện/chú ngắn đọc offline & danh sách video hướng dẫn lạy kinh Pháp Hoa (khi có mạng).

### Module F — Cron Triggers, Backup D1→R2 & Quyền Riêng Tư Tự Động

* **Handler `scheduled(event, env, ctx)` trong Worker:**
  1. **Nightly Backup (`0 19 * * *`):** Xuất JSON snapshot toàn bộ các bảng nghiệp vụ (trừ `admin_users.password_hash` nếu không cần, hoặc mã hóa riêng) nén gzip bằng `CompressionStream('gzip')` (Web API native trên Workers!) → lưu vào `backups/d1_snapshot_YYYY-MM-DD.json.gz` trên R2 → ghi `backup_logs` → tự xóa bản backup cũ hơn `BACKUP_RETENTION_DAYS`.
  2. **Orphan KYC Cleanup:** Xóa các object trong `kyc/` quá 7 ngày không gắn với `pilgrim_documents` hợp lệ.
  3. **Post-Trip Privacy Purge:** Sau `end_date_solar + KYC_RETENTION_DAYS_AFTER_TRIP`, tự động xóa ảnh hộ chiếu/4×6 trong R2 và mask số hộ chiếu trong D1 (chỉ giữ 4 ký tự cuối) để bảo vệ dữ liệu cá nhân.
  4. **Daily Ops Digest (`30 1 * * *`):** Gửi bản tin sáng về Telegram cho BTC (số đơn mới 24h, đơn chờ cọc > 48h, tổng khách đã duyệt visa Ấn Độ/Nepal).
* **Funnel Analytics nhẹ:** Ghi sự kiện ẩn danh (`view_hero`, `open_itinerary`, `start_booking`, `submit_booking`, `open_vietqr`, `upload_kyc`) vào `funnel_events` (hash IP + UA theo ngày bằng SHA-256, không lưu PII).

---

## 4. TIÊU CHÍ NGHIỆM THU (ACCEPTANCE CRITERIA)

1. Webhook thanh toán gọi lặp lại cùng `external_tx_id` phải **idempotent** (không cộng tiền 2 lần).
2. `Visa Pack ZIP` mở được trên macOS & Windows, tên file không dấu/an toàn, CSV hiển thị chuẩn tiếng Việt trong Excel.
3. Nhân bản đợt tour (`clone`) tạo đợt mới với `departure_code` riêng, không ảnh hưởng dữ liệu khách đợt cũ.
4. `/sitemap.xml` trả về XML hợp lệ gồm đầy đủ URL Thánh tích & 6 bài viết Cẩm nang.
5. Bật chế độ Offline (DevTools → Offline) sau 1 lần tải trang vẫn xem được trọn vẹn lịch trình 12 ngày & checklist hành trang.
6. Hàm `scheduled()` chạy test thành công với `wrangler dev --test-scheduled`, tạo file `.json.gz` hợp lệ trong R2 và ghi dòng `backup_logs`.

---

## 5. PROMPT MẪU COPY-PASTE VÀO GOOGLE AI STUDIO (TRIỂN KHAI v3.0)

```text
Hãy đóng vai Senior Cloudflare Architect & Fullstack Engineer.
Dựa trên file ROADMAP_v3_duongvedatphat_org_AIStudio.md đính kèm, hãy triển khai nâng cấp v3.0 theo từng đợt (không phá vỡ code v2.0 đang chạy):

Thứ tự thực hiện:
- Đợt A: Thêm schema_v3_additions.sql (phẳng, không comment/CTE), cập nhật wrangler.toml (triggers cron + vars), xây dựng Module A (VietQR động + Webhook đối soát idempotent + Telegram alert) và Module B (Visa Pack Builder dùng fflate zipSync, batch <= 25 khách, chống CSV injection, audit log).
- Đợt B: Triển khai Module C (Multi-Departure Engine + CRM gộp theo SĐT) và Module D (trang con SEO/GEO, JSON-LD TouristTrip/FAQPage/Article, sitemap.xml).
- Đợt C: Triển khai Module E (PWA offline-first + logistics số xe/phòng trong /tra-cuu) và Module F (Cron backup D1->R2 nén gzip bằng CompressionStream, dọn rác KYC, post-trip privacy purge, funnel events).

Ràng buộc bắt buộc: 100% Workers-safe (zero fs/path/express/archiver), Clean Architecture 4 lớp, có Vitest unit test cho: webhook idempotency, regex tách mã DP26-XXXX, CSV injection guard, và logic tính hạn xóa KYC sau chuyến đi. Hoàn thành Đợt A rồi dừng lại để tôi review.
```