# Hướng dẫn Cấu hình Một lần (One-Time Setup) — Học Hành Asia V17 RC2 (`v17.0.0-rc2`)

> Áp dụng cho **dự án Vercel & tên miền `https://hochanh.asia` hiện hữu**. KHÔNG tạo app mới, KHÔNG tạo repo mới, và **KHÔNG xóa dự án Firebase cũ** (giữ nguyên để đối soát và rollback tức thì).

---

## Bước 1 — Tạo project Supabase Free (Region: Singapore)

1. Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard) → **New project**.
2. Chọn **Free plan** và Region **`ap-southeast-1` (Singapore)** để tối ưu độ trễ cho người dùng Việt Nam.
3. Lưu mật khẩu DB ở nơi an toàn (trình quản lý mật khẩu), **KHÔNG dán vào code hay `.env` commit lên Git**.
4. Vào **Project Settings → API Keys** và ghi lại (hỗ trợ cả khóa mới của Supabase lẫn khóa JWT cũ):
   - `Project URL` → dùng cho `VITE_SUPABASE_URL` và `SUPABASE_URL`.
   - **Publishable key (`sb_publishable_*`, khuyến nghị)** → dùng cho `VITE_SUPABASE_PUBLISHABLE_KEY` và `SUPABASE_PUBLISHABLE_KEY` *(hoặc khóa `anon` cũ qua `VITE_SUPABASE_ANON_KEY` / `SUPABASE_ANON_KEY`)*.
   - **Secret key (`sb_secret_*`, khuyến nghị)** → **CHỈ** dùng cho `SUPABASE_SECRET_KEY` *(hoặc khóa `service_role` cũ qua `SUPABASE_SERVICE_ROLE_KEY`)*.
   - **Quan trọng:** Tuyệt đối **KHÔNG** gắn `sb_secret_*` hoặc `service_role` vào bất kỳ biến `VITE_*` nào — client đã có lớp tự khóa ghi (`secret_rejected`) nếu cấu hình nhầm.

---

## Bước 2 — Chạy 4 bản migration SQL theo đúng thứ tự

Vào **SQL Editor** trên Supabase Dashboard và chạy lần lượt từng file:

1. `supabase/migrations/20261229000001_v17_core_schema.sql` — 29 bảng, indexes/GIN search, constraints, `updated_at` triggers, khóa 8 cờ thương mại `FALSE`.
2. `supabase/migrations/20261229000002_v17_rls_and_functions.sql` — bật RLS default-deny trên toàn bộ 29 bảng, trigger tạo `user_roles` mặc định `learner`, RPC `claim_super_admin_bootstrap()`, RPC `process_payos_webhook_event()` chỉ dành cho `service_role`, trigger lịch lái xe nền tảng.
3. `supabase/migrations/20261229000003_v17_storage_buckets_policies.sql` — 4 bucket: `public-catalog`, `course-media`, `partner-documents`, `learner-private` cùng policy MIME/dung lượng/tenant.
4. `supabase/migrations/20261231000001_v17_rc2_security_hardening.sql` — **RC2 Security Hardening (idempotent, chạy lại an toàn)**:
   - 10 trigger kiểm soát nghiệp vụ phía DB: chống tự cấp quyền xác minh cơ sở, chống tự duyệt khóa học/chỉnh sửa chỉ số/chuyển cơ sở trái phép, tự suy diễn `verified_enrollment` cho đánh giá từ đơn đăng ký hợp lệ, khóa trạng thái chuyển tiếp đăng ký & đặt lịch, bảo vệ dữ liệu phụ huynh/học sinh và báo giá đối tác.
   - Siết RLS & chặn truy cập chéo đơn vị / chuỗi rỗng `''` / path traversal (`..`, `/`) trên toàn bộ Storage bucket; thêm policy `UPDATE` tường minh.
   - Ma trận quyền Data API tối thiểu (`REVOKE`/`GRANT`): `anon` chỉ được `SELECT` 8 bảng danh mục công khai không chứa PII; khóa ghi client vào các bảng thanh toán, bootstrap, audit log; khóa `DELETE` trên các bảng cần lưu vết kiểm toán.
   - RPC công khai không chứa PII: `list_public_course_reviews(p_course_id)` (ẩn `user_id` và `registration_id`).

> **Lưu ý Production:** **KHÔNG** chạy `supabase/seed.demo.sql` trên database Production. File đó chỉ dùng cho môi trường Demo/Sandbox.
> **Dự phòng rollback:** Khi cần hoàn nguyên cấu trúc Supabase V17 RC2, dùng `supabase/rollback/20261229000000_v17_rollback_down.sql` (đã sắp xếp đúng thứ tự phụ thuộc Storage → trigger → bảng → function).

---

## Bước 3 — Cấu hình Supabase Auth

Vào **Authentication**:

1. **URL Configuration**:
   - Site URL: `https://hochanh.asia`
   - Redirect URLs: thêm `https://hochanh.asia/**` và URL Vercel Preview nếu kiểm thử staging.
2. **Providers → Email**: bật đăng ký email/mật khẩu và **bắt buộc bật Confirm email**.
3. **Providers → Google (tùy chọn)**: bật Google OAuth bằng Client ID/Secret từ Google Cloud Console, dán Callback URL mà Supabase cung cấp.
4. **SMTP (khuyến nghị trước Go-Live)**: cấu hình Resend SMTP miễn phí (hoặc SMTP riêng) để email xác minh/quên mật khẩu không bị giới hạn gửi của gói mặc định.

---

## Bước 4 — Điền biến môi trường trên project Vercel hiện hữu (`hochanh.asia`)

Dựa đúng theo `.env.example`:

| Biến | Loại | Giá trị |
| --- | --- | --- |
| `VITE_APP_ENV` | Public | `production` (hoặc `staging` cho Preview) |
| `VITE_BACKEND_PROVIDER` | Public | `supabase` (đổi thành `firebase` để rollback ngay) |
| `APP_URL` | Server-only | `https://hochanh.asia` |
| `VITE_PUBLIC_SITE_URL` | Public | `https://hochanh.asia` |
| `VITE_SUPABASE_URL` | Public | Project URL từ Bước 1 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public | `sb_publishable_*` từ Bước 1 *(khuyến nghị)* |
| `VITE_SUPABASE_ANON_KEY` | Public | *(Tùy chọn legacy JWT nếu chưa dùng Publishable Key)* |
| `VITE_SUPABASE_REGION` | Public | `ap-southeast-1` |
| `SUPABASE_URL` | Server-only | Project URL từ Bước 1 |
| `SUPABASE_PUBLISHABLE_KEY` | Server-only | `sb_publishable_*` từ Bước 1 *(khuyến nghị)* |
| `SUPABASE_SECRET_KEY` | Server-only | `sb_secret_*` từ Bước 1 *(khuyến nghị, tuyệt đối không gắn `VITE_`)* |
| `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` | Server-only | *(Tùy chọn legacy JWT nếu chưa dùng Publishable/Secret Key)* |
| `SUPABASE_REGION` | Server-only | `ap-southeast-1` |
| `LIVE_PAYMENTS_ENABLED` | Server-only | **`false`** (giữ nguyên cho tới khi nghiệm thu thương mại) |
| `GEMINI_API_KEY` | Server-only | *(Để trống vẫn chạy bình thường nhờ gợi ý miễn phí theo quy tắc)* |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Server-only | *(Tùy chọn miễn phí để giới hạn tần suất phân tán)* |
| `PAYOS_CLIENT_ID` / `PAYOS_API_KEY` / `PAYOS_CHECKSUM_KEY` | Server-only | *(Chỉ điền khi kiểm thử payOS sandbox; vẫn giữ `LIVE_PAYMENTS_ENABLED=false`)* |

> **Dự phòng rollback:** Giữ lại 6 biến `VITE_FIREBASE_*` (nếu đã cấu hình trên Vercel) để có thể chuyển về Firebase cũ ngay lập tức nếu cần.

---

## Bước 5 — Khởi tạo tài khoản Super Admin chính (`taminhnghia.com@gmail.com`)

1. Trên website staging/production đã nối Supabase, đăng ký tài khoản bằng đúng email **`taminhnghia.com@gmail.com`**.
2. Mở hộp thư và bấm **link xác minh email** (`email_confirmed_at` phải khác null — hệ thống từ chối nếu email chưa xác minh).
3. Đăng nhập lại, lấy Bearer access token của phiên đăng nhập, sau đó gọi:
   ```bash
   curl -X POST https://<preview-hoặc-domain>/api/auth/bootstrap-admin \
     -H "Authorization: Bearer <ACCESS_TOKEN>"
   ```
   Hoặc chạy từ phiên đã đăng nhập thông qua `claimPrimarySuperAdminBootstrap()`.
4. Kiểm tra lại bằng `GET /api/auth/me` → phải trả `"role": "super_admin"`. Quy trình này chỉ claim được **một lần duy nhất** và có ghi `audit_logs`.

---

## Bước 6 — Kiểm tra trước khi cắt traffic `hochanh.asia`

- Chạy `GET /api/health` → `version: "v17.0.0-rc2"`, `supabaseServerReady: true`, `supabaseKeyMode: "modern_publishable_secret"` (hoặc `"legacy_jwt"`), `livePaymentsEnabled: false`.
- Chạy `GET /api/system/readiness` → xác nhận 18 hạng mục hiển thị trung thực, không lộ secret.
- Chạy `POST /api/payments/payos-webhook` → khi `LIVE_PAYMENTS_ENABLED=false` phải trả `503 PAYMENTS_DISABLED`.
- Chạy `GET /api/auth/me`, `POST /api/auth/bootstrap-admin` và `GET /api/admin/roles` không token → phải trả `401 MISSING_BEARER_TOKEN`.
- Kiểm thử đánh giá công khai trên giao diện/API → đi qua `list_public_course_reviews` RPC (không lộ `user_id` hay `registration_id`).
- Hoàn tất nghiệm thu E2E và đối soát dữ liệu theo `SUPABASE_MIGRATION_GUIDE.md` trước khi merge hoặc chuyển traffic chính thức.
