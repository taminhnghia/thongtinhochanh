# Hướng dẫn Cấu hình Một lần (One-Time Setup) — Học Hành Asia V17 (`v17.0.0-rc1`)

> Áp dụng cho **dự án Vercel & tên miền `https://hochanh.asia` hiện hữu**. KHÔNG tạo app mới, KHÔNG tạo repo mới, và **KHÔNG xóa dự án Firebase cũ** (giữ nguyên để đối soát và rollback tức thì).

---

## Bước 1 — Tạo project Supabase Free (Region: Singapore)

1. Đăng nhập [Supabase Dashboard](https://supabase.com/dashboard) → **New project**.
2. Chọn **Free plan** và Region **`ap-southeast-1` (Singapore)** để tối ưu độ trễ cho người dùng Việt Nam.
3. Lưu mật khẩu DB ở nơi an toàn (trình quản lý mật khẩu), **KHÔNG dán vào code hay `.env` commit lên Git**.
4. Vào **Project Settings → API** và ghi lại:
   - `Project URL` → dùng cho `VITE_SUPABASE_URL` và `SUPABASE_URL`.
   - `anon / public` key → dùng cho `VITE_SUPABASE_ANON_KEY` và `SUPABASE_ANON_KEY`.
   - `service_role` key → **CHỈ** dùng cho `SUPABASE_SERVICE_ROLE_KEY` (server-only, tuyệt đối KHÔNG thêm prefix `VITE_`).

---

## Bước 2 — Chạy 4 bản migration SQL theo đúng thứ tự

Vào **SQL Editor** trên Supabase Dashboard và chạy lần lượt (mỗi file chạy 1 lần):

1. `supabase/migrations/20261229000001_v17_core_schema.sql` (29 bảng, indexes, constraints, triggers, khóa 8 cờ thương mại `FALSE`).
2. `supabase/migrations/20261229000002_v17_rls_and_functions.sql` (bật RLS default-deny trên toàn bộ 29 bảng, trigger tạo `user_roles` mặc định `learner`, RPC `claim_super_admin_bootstrap()`, RPC `process_payos_webhook_event()` chỉ dành cho `service_role`, trigger khóa bất biến lịch lái xe).
3. `supabase/migrations/20261229000003_v17_storage_buckets_policies.sql` (4 bucket: `public-catalog`, `course-media`, `partner-documents`, `learner-private` cùng policy MIME/dung lượng/tenant).
4. `supabase/migrations/20270101000001_v17_client_security.sql` (thu hồi quyền mặc định rộng, chống tự duyệt/xác minh, khóa trường định danh và trạng thái, bảo vệ hồ sơ riêng tư).

**Gate RC2:** Không mở dữ liệu thật trước khi workflow `V17 Supabase PostgreSQL policy checks` PASS và kiểm tra trực tiếp Auth, Data API, Storage, RPC trên đúng project Supabase. Workflow dùng PostgreSQL thật với Auth/Storage giả lập, không thay thế kiểm thử Supabase thật. Với project mới, chạy cả bốn migration trước khi đưa biến môi trường lên Vercel; với project đã có dữ liệu, backup/đối soát schema và policies trước khi áp dụng migration mới. Không chạy file trong `supabase/tests` trên Supabase thật. Các bản ghi review/yêu cầu và bằng chứng xác minh được hạn chế truy cập; cần projection công khai đã loại bỏ dữ liệu định danh nếu muốn hiển thị lại toàn bộ marketplace công khai. Cập nhật proposal qua client tạm khóa cho tới khi có quy trình transition server-side.

> **Lưu ý Production:** **KHÔNG** chạy `supabase/seed.demo.sql` trên database Production. File đó chỉ dùng cho môi trường Demo/Sandbox.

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
| `VITE_SUPABASE_ANON_KEY` | Public | `anon` key từ Bước 1 |
| `VITE_SUPABASE_REGION` | Public | `ap-southeast-1` |
| `SUPABASE_URL` | Server-only | Project URL từ Bước 1 |
| `SUPABASE_ANON_KEY` | Server-only | `anon` key từ Bước 1 |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | `service_role` key từ Bước 1 |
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

- Chạy `GET /api/health` → `version: "v17.0.0-rc1"`, `supabaseServerReady: true`, `livePaymentsEnabled: false`.
- Chạy `GET /api/system/readiness` → xác nhận 18 hạng mục hiển thị trung thực, không lộ secret.
- Chạy `POST /api/payments/payos-webhook` → khi `LIVE_PAYMENTS_ENABLED=false` phải trả `503 PAYMENTS_DISABLED`.
- Chạy `GET /api/auth/me` và `GET /api/admin/roles` không token → phải trả `401 MISSING_BEARER_TOKEN`.
- Hoàn tất nghiệm thu E2E và đối soát dữ liệu theo `SUPABASE_MIGRATION_GUIDE.md` trước khi merge hoặc chuyển traffic chính thức.
