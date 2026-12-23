#!/usr/bin/env bash
set -euo pipefail

DB_NAME="duongvedatphatorg2026-db"
R2_BUCKET="duongvedatphatorg2026-r2"
KV_NAMESPACE_ID="260eeac53e5f4fd98b53c289b197bd7f"

echo "=== [1/6] Kiểm tra phiên đăng nhập Cloudflare Wrangler ==="
if ! npx wrangler whoami >/dev/null 2>&1; then
  echo "Lỗi: Bạn chưa đăng nhập Cloudflare Wrangler."
  echo "Vui lòng chạy 'npx wrangler login' trước rồi chạy lại lệnh này."
  exit 1
fi
npx wrangler whoami

echo "=== [2/6] Khởi tạo schema D1 (v2 + v3) trên ${DB_NAME} ==="
npx wrangler d1 execute "${DB_NAME}" --remote --file=./schema.sql
npx wrangler d1 execute "${DB_NAME}" --remote --file=./schema_v3_additions.sql

echo "=== [3/6] Nạp toàn bộ dữ liệu hành trình, Tứ Động Tâm, Cẩm nang, FAQ & Admin vào D1 ==="
npx wrangler d1 execute "${DB_NAME}" --remote --file=./seed.sql
npx wrangler d1 execute "${DB_NAME}" --remote --file=./seed_v3.sql

echo "=== [4/6] Đồng bộ toàn bộ ảnh Thánh tích & PDF lịch trình lên Cloudflare R2 (${R2_BUCKET}) ==="
for img in src/assets/images/*.jpg; do
  fname="$(basename "${img}")"
  echo "  -> Đang tải public/images/${fname} ..."
  npx wrangler r2 object put "${R2_BUCKET}/public/images/${fname}" \
    --remote \
    --file="${img}" \
    --content-type="image/jpeg" \
    --cache-control="public, max-age=31536000, immutable"
done

PDF_SRC="public/assets/aistudio/Hanh_Huong_An_Do_Nepal_12N_Infographic_fd16399f.pdf"
if [ -f "${PDF_SRC}" ]; then
  echo "  -> Đang tải public/brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf ..."
  npx wrangler r2 object put "${R2_BUCKET}/public/brochure/Hanh_Huong_An_Do_Nepal_12N_Infographic.pdf" \
    --remote \
    --file="${PDF_SRC}" \
    --content-type="application/pdf" \
    --cache-control="public, max-age=31536000, immutable"
fi

echo "=== [5/6] Xóa cache KV cũ để hiển thị dữ liệu mới ngay lập tức ==="
npx wrangler kv key delete --remote --namespace-id="${KV_NAMESPACE_ID}" "cache:v1:public:tour" || true

echo "=== [6/6] Build frontend & Deploy Cloudflare Worker lên hệ thống chính thức ==="
npm run build
npx wrangler deploy

echo ""
echo "HOÀN TẤT! Toàn bộ dữ liệu D1, media R2 và Worker đã được triển khai lên Cloudflare."
echo "Kiểm tra nhanh:"
echo "  - Health API: https://duongvedatphat.org/api/v1/health"
echo "  - Public Bundle: https://duongvedatphat.org/api/v1/public/tour"
echo "  - Cổng quản trị: https://duongvedatphat.org/admin"
