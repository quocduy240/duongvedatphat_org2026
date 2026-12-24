# Cấu hình form ghi danh + đăng nhập admin — duongvedatphat_org2026

## Đã sửa trong code (patch `duongvedatphat_form_login.patch`)
- Thêm chế độ tùy chọn `ALLOW_FIRST_LOGIN_WITHOUT_EMAIL_OTP=true`: khi CHƯA có khóa email, lần đăng nhập đầu bỏ qua OTP nhưng vẫn bắt buộc đổi mật khẩu (≥10 ký tự, có chữ và số). Khi đã có khóa Resend/Brevo, chế độ này tự vô hiệu.
- Lỗi 500 không còn lộ nội dung lỗi nội bộ ra trình duyệt (ghi vào log của Worker).
- 3 test mới, tổng 28 test qua; lint và build qua.

## Việc chỉ bạn làm được trên Cloudflare (mình không có quyền vào dashboard)
Chạy trong thư mục dự án, nhập giá trị khi được hỏi (không dán vào chat):
```
npx wrangler secret put JWT_SECRET               # chuỗi ngẫu nhiên >= 32 ký tự
npx wrangler secret put ADMIN_INITIAL_PASSWORD   # >= 8 ký tự, dùng cho lần đăng nhập đầu
npx wrangler secret put RESEND_API_KEY           # hoặc BREVO_API_KEY (gửi mail thông báo ghi danh)
npx wrangler secret put TURNSTILE_SECRET_KEY     # cặp với TURNSTILE_SITE_KEY trong wrangler.toml
```
1. **Tên Worker**: wrangler.toml đặt `duongvedatphatorg2026` (không gạch nối), còn link dashboard của bạn là `duongvedatphat-org2026` (có gạch nối). Hãy chọn một tên, sửa `name` trong wrangler.toml cho khớp Worker đang gắn tên miền; secret đặt cho Worker nào thì chỉ Worker đó dùng được.
2. **Email**: tạo khóa ở Resend và xác minh domain `duongvedatphat.org` (hoặc Brevo: xác minh người gửi), để `EMAIL_FROM` gửi được. Người nhận lấy từ `BOOKING_NOTIFY_EMAIL`.
3. **Cơ sở dữ liệu**: đảm bảo đã chạy `npm run db:init`, `db:init:v3`, `db:seed`, `db:seed:v3` với `--remote`.
4. **Chưa có khóa email, muốn vào admin ngay**: thêm `ALLOW_FIRST_LOGIN_WITHOUT_EMAIL_OTP = "true"` vào `[vars]`, deploy, đăng nhập bằng `ADMIN_INITIAL_PASSWORD`, đặt mật khẩu mới. Sau khi có khóa email nên đổi lại `false`.
5. **Ngân hàng**: thay các giá trị `REPLACE_*` (BANK_CODE, BANK_ACCOUNT_NO, BANK_ACCOUNT_NAME).

## Kiểm tra sau khi deploy
- Gửi một form ghi danh thử: kết quả phải có `email_notified: true` và mail đến các địa chỉ trong `BOOKING_NOTIFY_EMAIL`. Nếu `false`, thiếu khóa email hoặc domain gửi chưa xác minh.
- Đăng nhập admin bằng email đã seed, ví dụ `quocduy240@gmail.com`.
- Đăng nhập Google chỉ chạy khi đã đặt GOOGLE_CLIENT_ID/SECRET và redirect URI.

## Chưa kiểm chứng được
Mình chưa thấy site thật nên chưa thử gửi mail thật, Turnstile với khóa thật hay Google OAuth.
