# Báo cáo Nâng cấp & Di trú Học Hành Asia V17 (`v17.0.0-rc1`)

> **Trạng thái phát hành:** `Release Candidate (supabase_migration_rc)` — **Chưa merge và chưa chuyển traffic Production (`hochanh.asia`).**
> **Nguyên tắc:** Giữ nguyên toàn bộ giao diện, nghiệp vụ, route, dữ liệu tham chiếu và Firebase cũ để dự phòng rollback.

---

## 1. Hạng mục đã triển khai trong mã nguồn

- **PostgreSQL Schema, RLS & Storage (version hóa):**
  - `supabase/migrations/20261229000001_v17_core_schema.sql`: 29 bảng, indexes (kèm GIN search), constraints, `updated_at` triggers, 8 cờ thương mại mặc định `FALSE`.
  - `supabase/migrations/20261229000002_v17_rls_and_functions.sql`: bật RLS default-deny toàn bộ 29 bảng, trigger tạo quyền mặc định `learner`, RPC `claim_super_admin_bootstrap()` (chỉ nhận email đã xác minh `taminhnghia.com@gmail.com`, chạy 1 lần, có audit log), RPC `process_payos_webhook_event()` (chỉ `service_role`), trigger khóa bất biến lịch thực hành lái xe.
  - `supabase/migrations/20261229000003_v17_storage_buckets_policies.sql`: 4 bucket (`public-catalog`, `course-media`, `partner-documents`, `learner-private`) kèm giới hạn MIME, dung lượng và RLS theo owner/tenant.
  - `supabase/seed.demo.sql`: dữ liệu demo tách biệt (`is_demo = TRUE`, không chạy vào Production).
  - `supabase/rollback/20261229000000_v17_rollback_down.sql`: kịch bản rollback SQL an toàn.
- **Lớp Auth/DB/Storage & Dual-Provider Rollback:**
  - `src/supabase/{client,auth,storage,repository,index}.ts` và `src/components/AuthModal.tsx` (Đăng nhập, Đăng ký có xác minh email, Quên mật khẩu, Google OAuth và dự phòng Firebase cũ).
  - Khóa ghi tự động trên Production nếu `VITE_BACKEND_PROVIDER=supabase` nhưng thiếu `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`.
  - Công tắc rollback tức thì `VITE_BACKEND_PROVIDER=firebase`.
- **API Server-Side, RBAC & PayOS Webhook bền vững:**
  - `src/server/supabaseServer.ts`, `/api/auth/me`, `/api/auth/bootstrap-admin`, `/api/admin/roles` (tất cả xác thực Bearer JWT phía server và kiểm tra quyền `super_admin` từ DB; đã làm sạch phản hồi lỗi `BOOTSTRAP_REJECTED` không lộ chi tiết DB thô).
  - `/api/payments/payos-webhook` dùng `handlePayosWebhookPersistent`: kiểm tra khóa cứng `LIVE_PAYMENTS_ENABLED=false` → HMAC → đối chiếu số tiền → chống xử lý trùng → lưu PostgreSQL qua RPC khi Supabase server env sẵn sàng.
  - `/api/system/readiness` nâng lên **18 hạng mục trung thực**; mục `ai` báo `READY` mà **không cần `GEMINI_API_KEY` trả phí** (fallback quy tắc miễn phí).
- **Di trú dữ liệu, cấu hình & giao diện:**
  - `scripts/migrateFirebaseToSupabase.ts` + script `bun run migrate:supabase:dry-run`.
  - `.env.example` cập nhật đúng biến thực tế, không chứa secret, giữ `LIVE_PAYMENTS_ENABLED="false"`.
  - Đồng bộ phiên bản `v17.0.0-rc1` tại `package.json`, `src/data/appVersion.ts`, `src/components/PilotOperationsPanel.tsx`, `src/server/sharedHandlers.ts`, `scripts/smokeVercelEsm.mjs`, `tests/catalogAndGuards.test.ts` và `tests/e2e/app.spec.ts`.

---

## 2. Bằng chứng kiểm thử thực tế (chạy trong phiên này)

| Kiểm tra | Kết quả thực tế |
| --- | --- |
| `tsc --noEmit` (`lint_applet`) | **PASS** (0 lỗi TypeScript) |
| `compile_applet` & `bun run build` (`vite build`) | **PASS** (`✓ built in 5.21s`, 1.836 modules) |
| `bun run test` (`tests/catalogAndGuards.test.ts` + `smokeVercelEsm.mjs`) | **PASS** (`41/41` unit tests pass; `17` Vercel ESM entrypoints loaded, `/api/health` → `200 v17.0.0-rc1`) |
| `bun run migrate:supabase:dry-run` | **PASS** (read-only: `70` institutions, `229` courses, `0` orphan courses, `0` demo) |
| `bun run audit:i18n` | **PASS** (`25/25` namespaces, `470` keys, `0` strict errors; tồn dư cũ Category E: `2.269`) |
| `bunx eslint firestore.rules && bunx tsx --test firestore.rules.test.ts` | **1 PASS / 1 SKIP** (`NO_JAVA`: container không có Java 25 cho Emulator live) |
| `bunx playwright test --list` | **8 tests listed** (chưa chạy trình duyệt thật do `NO_SYSTEM_CHROMIUM`) |
| `bun audit` | **0 lỗ hổng ở `@supabase/supabase-js`**; còn **3 moderate** trong tooling dev (`firebase-tools`/`eslint`/`@firebase/eslint-plugin-security-rules`) |
| Live HTTP checks (`http://127.0.0.1:3000`) | **9/9 PASS**: `/api/health` (`200`, `v17.0.0-rc1`, `livePaymentsEnabled: false`, `provider: firebase_legacy_fallback`, `supabaseServerReady: false`, `aiOptionalFallback: true`), `/api/system/readiness` (`200`, `18` hạng mục, `hasLeak: false`, `ai: READY`), `POST /api/payments/payos-webhook` (`503 PAYMENTS_DISABLED`), `GET /api/auth/me` (`401 MISSING_BEARER_TOKEN`), `POST /api/auth/bootstrap-admin` (`401 MISSING_BEARER_TOKEN`), `GET /api/admin/roles` (`401 MISSING_BEARER_TOKEN`), `/api/v6/taxonomy` (`200`, `16`), `/sitemap.xml` (`200`, có `hreflang`), `/robots.txt` (`200`, có `Sitemap`) |

---

## 3. Hạng mục CHƯA xác minh được (cần dịch vụ bên ngoài / cấu hình một lần)

- **Supabase live (`ap-southeast-1`):** `NOT_CONFIGURED` — chưa có URL/key thật nên 3 file SQL migration và Storage policies chưa được chạy trên PostgreSQL thật.
- **Super Admin bootstrap thật:** chưa chạy trên Supabase live cho `taminhnghia.com@gmail.com` (đã test logic bằng mock fetch: chặn `403 EMAIL_NOT_VERIFIED`, chặn `403 NOT_ELIGIBLE`, cho phép khi email đã xác minh).
- **Firestore Emulator live:** `SKIP` (`NO_JAVA` trong container).
- **Playwright Chromium live:** `UNVERIFIED` (`NO_SYSTEM_CHROMIUM` trong container).
- **Vercel Staging/Preview & Git push:** `UNVERIFIED` (container không có `.git/` và biến Vercel thật).
- **payOS thanh toán thật:** **Đang khóa cứng `LIVE_PAYMENTS_ENABLED="false"`** (cố ý theo yêu cầu).

---

## 4. Điều kiện bắt buộc trước khi chuyển traffic `hochanh.asia`

1. Tạo project Supabase Free (`ap-southeast-1`) và chạy 3 migration SQL theo `ONE_TIME_SETUP.md`.
2. Điền đầy đủ biến `VITE_SUPABASE_*`, `SUPABASE_*` trên Vercel project hiện hữu, giữ `LIVE_PAYMENTS_ENABLED="false"`.
3. Xác minh email và claim Super Admin 1 lần cho `taminhnghia.com@gmail.com`.
4. Chạy lại `bun run migrate:supabase:dry-run` với file export Firestore thật (nếu có dữ liệu thật cần di trú).
5. Chạy CI GitHub Actions (bao gồm Java 25 Firestore Emulator & Playwright Chromium) và smoke test trên Vercel Preview URL trước khi merge/chuyển traffic.
