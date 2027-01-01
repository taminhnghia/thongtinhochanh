# Báo cáo Nâng cấp & Di trú Học Hành Asia V17 RC2 (`v17.0.0-rc2`)

> **Trạng thái phát hành:** `Release Candidate 2 (supabase_migration_rc)` — **Chưa merge và chưa chuyển traffic Production (`hochanh.asia`).**
> **Nguyên tắc:** Giữ nguyên toàn bộ giao diện, nghiệp vụ, route, dữ liệu tham chiếu và Firebase cũ để dự phòng rollback (`VITE_BACKEND_PROVIDER=firebase`).

---

## 1. Hạng mục đã triển khai & siết bảo mật trong RC2

- **PostgreSQL Schema, RLS, Triggers, Storage & Rollback (4 bản migration version hóa):**
  - `supabase/migrations/20261229000001_v17_core_schema.sql`: 29 bảng, indexes (kèm GIN search), constraints, `updated_at` triggers, 8 cờ thương mại mặc định `FALSE`.
  - `supabase/migrations/20261229000002_v17_rls_and_functions.sql`: bật RLS default-deny toàn bộ 29 bảng, trigger tạo quyền mặc định `learner`, RPC `claim_super_admin_bootstrap()` (chỉ nhận email đã xác minh `taminhnghia.com@gmail.com`, chạy 1 lần, có audit log), RPC `process_payos_webhook_event()` (chỉ `service_role`).
  - `supabase/migrations/20261229000003_v17_storage_buckets_policies.sql`: 4 bucket (`public-catalog`, `course-media`, `partner-documents`, `learner-private`) kèm giới hạn MIME, dung lượng và RLS theo owner/tenant.
  - `supabase/migrations/20261231000001_v17_rc2_security_hardening.sql` (**mới trong RC2, idempotent**):
    - 10 trigger kiểm soát nghiệp vụ phía DB: chống tự cấp quyền xác minh cơ sở, chống tự duyệt khóa học / giả mạo chỉ số / chuyển cơ sở trái phép, tự suy diễn `verified_enrollment` cho đánh giá từ đơn đăng ký hợp lệ (`confirmed`/`enrolled`/`completed`), khóa chuyển trạng thái đơn đăng ký & đặt lịch, nâng cấp bất biến lịch lái xe, bảo vệ dữ liệu liên hệ phụ huynh/học sinh và báo giá đối tác.
    - Siết RLS & chặn rò rỉ chuỗi rỗng `''` / truy cập chéo đơn vị; thêm `DROP POLICY IF EXISTS` để chạy lại migration an toàn (đã bắt và sửa lỗi tái thực thi nhờ PostgreSQL thật).
    - Khóa đường dẫn Storage (chặn `..` traversal và `/` đầu) cùng các policy `UPDATE` tường minh trên `public-catalog`/`course-media`/`learner-private`/`partner-documents`.
    - Ma trận quyền Data API tối thiểu (`REVOKE`/`GRANT`): `anon` chỉ có quyền `SELECT` trên 8 bảng danh mục công khai không chứa PII; khóa ghi client vào `super_admin_bootstrap`, `payment_orders`, `payment_webhook_events`, `audit_logs`; khóa `DELETE` trên các bảng lưu vết kiểm toán; khóa RPC `process_payos_webhook_event` chỉ cho `service_role`.
    - RPC công khai không chứa PII `list_public_course_reviews(p_course_id)` (ẩn `user_id` và `registration_id`).
  - `supabase/seed.demo.sql`: dữ liệu demo tách biệt (`is_demo = TRUE`, không chạy vào Production).
  - `supabase/rollback/20261229000000_v17_rollback_down.sql`: đã sắp xếp lại đúng thứ tự phụ thuộc (Storage policies → `on_auth_user_created` → 29 bảng `CASCADE` → functions/helpers) và xác minh rollback sạch trên PostgreSQL 16 thật.
- **Tương thích Publishable Key (`sb_publishable_*`) & Secret Key (`sb_secret_*`):**
  - `src/supabase/client.ts`: ưu tiên `VITE_SUPABASE_PUBLISHABLE_KEY` (fallback `VITE_SUPABASE_ANON_KEY`); tự phân loại và **từ chối + khóa ghi (`secret_rejected`)** nếu gắn nhầm `sb_secret_*` hoặc JWT `service_role` vào biến `VITE_*`.
  - `src/server/supabaseServer.ts`: hỗ trợ `SUPABASE_PUBLISHABLE_KEY`/`SUPABASE_SECRET_KEY` song song khóa JWT cũ; helper `buildSupabaseApiHeaders()` lược bỏ header `Authorization: Bearer` cho khóa opaque mới (`sb_secret_*`/`sb_publishable_*`) và báo rõ `supabaseKeyMode` tại `/api/health`.
  - `src/supabase/repository.ts`: bổ sung `loadPublicCourseReviews(courseId)` gọi RPC `list_public_course_reviews`.
- **API Server-Side, RBAC, PayOS Webhook & CI:**
  - `/api/auth/me`, `/api/auth/bootstrap-admin`, `/api/admin/roles` dùng `buildSupabaseApiHeaders` và khóa xác thực Bearer phía server.
  - `/api/payments/payos-webhook` tiếp tục **khóa cứng `LIVE_PAYMENTS_ENABLED="false"`** (`503 PAYMENTS_DISABLED`).
  - `.github/workflows/ci.yml`: bổ sung bước **`bun run test:supabase-rls`** chạy kiểm thử PostgreSQL 16 thật (PGlite) trong CI.
  - `.env.example`, `ONE_TIME_SETUP.md`, `package.json` (`17.0.0-rc.2`), `src/data/appVersion.ts`, `PilotOperationsPanel.tsx`, `scripts/smokeVercelEsm.mjs`, `tests/catalogAndGuards.test.ts` và `tests/e2e/app.spec.ts` đồng bộ `v17.0.0-rc2`.

---

## 2. Bằng chứng kiểm thử thực tế (chạy trong phiên này)

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| `tsc --noEmit` (`lint_applet`) | **PASS** (0 lỗi TypeScript) |
| `compile_applet` & `bun run build` (`vite build`) | **PASS** (`✓ built in 1.89s`, 1.836 modules) |
| `bun run test` (`tests/catalogAndGuards.test.ts` + `smokeVercelEsm.mjs`) | **PASS** (`42/42` unit tests pass, gồm test #42 về Publishable/Secret key; `17` Vercel ESM entrypoints loaded, `/api/health` → `200 v17.0.0-rc2`) |
| `bun run test:supabase-rls` (PostgreSQL 16 thật qua `@electric-sql/pglite`) | **PASS** (`1/1` suite toàn diện trong `9.26s`): chạy cả 4 migration (chạy lại Migration 004 lần 2 kiểm chứng idempotency) + kiểm thử đủ 5 vai trò (`anon`, `learner`, `school_manager`, `editor`, `super_admin`), ma trận Data API `GRANT`/`REVOKE`, 10 trigger nghiệp vụ, Storage traversal/policies, khóa RPC PayOS & `list_public_course_reviews`, và chạy sạch `rollback_down.sql` |
| `bun run migrate:supabase:dry-run` | **PASS** (read-only: `70` institutions, `229` courses, `0` orphan courses, `0` demo) |
| `bun run audit:i18n` | **PASS** (`25/25` namespaces, `470` keys, `0` strict errors; tồn dư cũ Category E: `2.269`) |
| `bunx eslint firestore.rules && bunx tsx --test firestore.rules.test.ts` | **1 PASS / 1 SKIP** (`NO_JAVA`: container không có Java 25 cho Emulator live) |
| `bunx playwright test --list` | **8 tests listed** (chưa chạy trình duyệt thật do `NO_SYSTEM_CHROMIUM`) |
| `bun audit` | **0 lỗ hổng ở `@supabase/supabase-js` và `@electric-sql/pglite`**; còn **12 cảnh báo gián tiếp trong tooling/dependency khác** (`2 high` ở `ws@8.23.3` qua `@google/genai` và `firebase-tools`; `8 moderate` / `2 low` ở `glob`, `minimatch`, `@isaacs/nonrecursive-glob-match`, `tar` qua `eslint`, `firebase-tools`, `@firebase/eslint-plugin-security-rules`) |
| Live HTTP checks (`http://127.0.0.1:3000`) | **9/9 PASS**: `/api/health` (`200`, `v17.0.0-rc2`, `livePaymentsEnabled: false`, `backendProvider: firebase_legacy_fallback`, `supabaseServerReady: false`, `supabaseKeyMode: not_configured`, `aiOptionalFallback: true`), `/api/system/readiness` (`200`, `18` hạng mục, `ai: READY`, **0 giá trị secret lộ** — chỉ có tên biến môi trường mô tả), `POST /api/payments/payos-webhook` (`503 PAYMENTS_DISABLED`), `GET /api/auth/me` (`401 MISSING_BEARER_TOKEN`), `POST /api/auth/bootstrap-admin` (`401 MISSING_BEARER_TOKEN`), `GET /api/admin/roles` (`401 MISSING_BEARER_TOKEN`), `/api/v6/taxonomy` (`200`, `16`), `/sitemap.xml` (`200`, `55755` bytes, có `hreflang`), `/robots.txt` (`200`, `177` bytes, có `Sitemap:`) |

---

## 3. Hạng mục CHƯA xác minh được (cần dịch vụ bên ngoài / cấu hình một lần)

- **Supabase live (`ap-southeast-1`):** `NOT_CONFIGURED` — chưa có URL/key thật trên project đích; SQL migration và RLS đã được xác minh trên PostgreSQL 16 thật (PGlite), vẫn cần chạy trên project Supabase Singapore live một lần.
- **Super Admin bootstrap thật:** chưa chạy trên Supabase live cho `taminhnghia.com@gmail.com` (đã xác minh logic RPC trên PostgreSQL 16 PGlite & mock HTTP).
- **Firestore Emulator live:** `SKIP` (`NO_JAVA` trong container).
- **Playwright Chromium live:** `UNVERIFIED` (`NO_SYSTEM_CHROMIUM` trong container).
- **Vercel Staging/Preview & Git push:** `UNVERIFIED` (container không có `.git/` và biến Vercel thật).
- **payOS thanh toán thật:** **Đang khóa cứng `LIVE_PAYMENTS_ENABLED="false"`** (cố ý theo yêu cầu).

---

## 4. Điều kiện bắt buộc trước khi chuyển traffic `hochanh.asia`

1. Tạo project Supabase Free (`ap-southeast-1`) và chạy **4 bản migration SQL** theo đúng thứ tự trong `ONE_TIME_SETUP.md`.
2. Điền đầy đủ biến `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_*`), `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (`sb_secret_*`) trên project Vercel hiện hữu (`hochanh.asia`), giữ `LIVE_PAYMENTS_ENABLED="false"`.
3. Xác minh email và claim Super Admin 1 lần cho `taminhnghia.com@gmail.com`.
4. Chạy lại `bun run migrate:supabase:dry-run` với file export Firestore thật (nếu có dữ liệu thật cần di trú).
5. Chạy CI GitHub Actions (bao gồm `test:supabase-rls`, Java 25 Firestore Emulator & Playwright Chromium) và smoke test trên Vercel Preview URL trước khi merge/chuyển traffic.
