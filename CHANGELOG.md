# Changelog — Học Hành Asia

## `v17.0.0-rc2` (2026-12-31) — Final Production Hardening, Real PostgreSQL 5-Role Verification & Modern Supabase Keys

### P0 — RLS Hardening, Governance Triggers, Storage & Least-Privilege Data API
- Added idempotent migration `supabase/migrations/20261231000001_v17_rc2_security_hardening.sql` (preserving `001`/`002`/`003` history): 10 governance/anti-tampering `BEFORE INSERT/UPDATE` triggers (blocking self-verification, self-approval, metric spoofing, cross-tenant moves, fake `verified_enrollment` reviews, unauthorized registration/booking transitions, PII edits by staff, and unauthorized partner proposals), tightened RLS policies (blocking empty-string `''` leaks), path-traversal guards and explicit `UPDATE` policies across all 4 Storage buckets, least-privilege `GRANT`/`REVOKE` Data API matrix (`anon` read-only on 8 public non-PII tables; client writes revoked on bootstrap/payment/audit tables; audited `DELETE` revoked; `process_payos_webhook_event` locked to `service_role`), and zero-PII `list_public_course_reviews(p_course_id)` RPC.
- Reordered `supabase/rollback/20261229000000_v17_rollback_down.sql` (Storage policies → auth trigger → 29 tables `CASCADE` → functions/helpers) after catching a dependency error on real PostgreSQL 16.
- Added `DROP POLICY IF EXISTS reviews_select_authorized` before `CREATE POLICY` after catching a non-idempotent re-run error on real PostgreSQL 16.

### P0 — Publishable (`sb_publishable_*`) / Secret (`sb_secret_*`) Key Compatibility
- Updated `src/supabase/client.ts` (`VITE_SUPABASE_PUBLISHABLE_KEY` preferred, rejects/write-locks if a secret key is mistakenly placed in client env), `src/server/supabaseServer.ts` (`SUPABASE_PUBLISHABLE_KEY`/`SUPABASE_SECRET_KEY`, `buildSupabaseApiHeaders()` for opaque keys vs legacy JWTs, `supabaseKeyMode` on `/api/health`), `src/supabase/repository.ts` (`loadPublicCourseReviews`), `src/server/sharedHandlers.ts`, `src/server/providerInterfaces.ts`, `.env.example`, and `ONE_TIME_SETUP.md`.
- Kept `LIVE_PAYMENTS_ENABLED="false"` strictly locked OFF and preserved legacy Firebase fallback (`VITE_BACKEND_PROVIDER=firebase`).

### P0 — Real PostgreSQL 16 Integration Tests & Verification (`v17.0.0-rc2`)
- Added `tests/supabaseRls.integration.test.ts` (`bun run test:supabase-rls`, wired into `.github/workflows/ci.yml`) running real embedded PostgreSQL 16 (`@electric-sql/pglite`) across `anon`, `learner`, `school_manager`, `editor`, and `super_admin`, verifying idempotent re-run of Migration 004 and clean rollback.
- `tsc --noEmit`, `compile_applet`, & `vite build` (`1.89s`, `1836` modules): **PASS**; `bun run test`: **`42/42 PASS`** + **17 Vercel ESM entrypoints (`200 v17.0.0-rc2`)**; `bun run test:supabase-rls`: **`1/1 PASS` (`9.26s`)**; `bun run audit:i18n`: **`25/25`, `470` keys, `0` errors**; `bun run migrate:supabase:dry-run`: **`70` institutions, `229` courses, `0` orphan, `0` demo**.
- `eslint firestore.rules && firestore.rules.test.ts`: `1 PASS / 1 SKIP` (`NO_JAVA`); Playwright `--list`: `8 tests` (`NO_SYSTEM_CHROMIUM`); `bun audit`: `0` issues in `@supabase/supabase-js` and `@electric-sql/pglite` (`12` advisories in transitive tooling: `2` high in `ws@8.23.3`, `8` moderate / `2` low in dev tooling).
- Live HTTP checks (`127.0.0.1:3000`): **9/9 PASS** (`v17.0.0-rc2`, `503 PAYMENTS_DISABLED`, `401 MISSING_BEARER_TOKEN` on auth/admin routes, `18`-point readiness with `0` leaked secret values).

## `v17.0.0-rc1` (2026-12-29) — Supabase Production Migration RC (Dual-Provider Rollback Preserved)

### P0 — Versioned Supabase Schema, RLS, Storage & Rollback
- Added 3 versioned SQL migrations (`supabase/migrations/20261229000001_v17_core_schema.sql`, `20261229000002_v17_rls_and_functions.sql`, `20261229000003_v17_storage_buckets_policies.sql`): 29 PostgreSQL tables, indexes/GIN search, constraints (`https://` verified source URL, official driving booking `institution_id`), triggers (`updated_at`, immutable driving booking audit fields), default-deny RLS on all 29 tables, least-privilege `learner` signup trigger, one-time verified-email `claim_super_admin_bootstrap()` RPC (`taminhnghia.com@gmail.com`), `service_role`-only `process_payos_webhook_event()` RPC, and 4 Storage buckets (`public-catalog`, `course-media`, `partner-documents`, `learner-private`) with MIME/size/tenant policies.
- Added isolated `supabase/seed.demo.sql` (`is_demo = TRUE`, never run in production) and `supabase/rollback/20261229000000_v17_rollback_down.sql`.
- Preserved all legacy Firebase code, rules, and config intact with instant rollback switch `VITE_BACKEND_PROVIDER=firebase`.

### P0 — Auth UI, Server-Side RBAC, Persistent PayOS Webhook & 18-Point Readiness
- Added `src/supabase/{client,auth,storage,repository,index}.ts` and bilingual `src/components/AuthModal.tsx` (Sign in, Sign up with email verification, Forgot password, Google OAuth, and legacy Firebase Google fallback) wired into `src/App.tsx`.
- Added zero-dependency `src/server/supabaseServer.ts`, `/api/auth/me`, `/api/auth/bootstrap-admin` (sanitized error response), `/api/admin/roles` (`super_admin`-only), and persistent `handlePayosWebhookPersistent` for `/api/payments/payos-webhook` (kept strictly locked OFF with `LIVE_PAYMENTS_ENABLED=false`).
- Upgraded `/api/system/readiness` and `PilotOperationsPanel.tsx` to **18 honest checkpoints** (`ai` reported `READY` with free rule-based fallback; zero required paid Gemini dependency).
- Added `scripts/migrateFirebaseToSupabase.ts` (`bun run migrate:supabase:dry-run`), updated `.env.example`, `ONE_TIME_SETUP.md`, `SUPABASE_MIGRATION_GUIDE.md`, and `V17_MIGRATION_REPORT.md`.

### Verification Evidence (`v17.0.0-rc1`)
- `tsc --noEmit` & `vite build` (`5.21s`): **PASS**; `bun run test`: **`41/41 PASS`** + **17 Vercel ESM entrypoints loaded (`200 v17.0.0-rc1`)**.
- `bun run migrate:supabase:dry-run`: **PASS** (`70` institutions, `229` courses, `0` orphan, `0` demo); `bun run audit:i18n`: **PASS** (`25/25`, `470` keys, `0` errors).
- `eslint firestore.rules && firestore.rules.test.ts`: `1 PASS / 1 SKIP` (`NO_JAVA`); Playwright `--list`: `8 tests` (`NO_SYSTEM_CHROMIUM`); `bun audit`: `0` issues in `@supabase/supabase-js` (`3` moderate in dev tooling).
- Live HTTP checks (`127.0.0.1:3000`): **9/9 PASS** (including `503 PAYMENTS_DISABLED`, `401 MISSING_BEARER_TOKEN` on `/api/auth/me`, `/api/auth/bootstrap-admin`, `/api/admin/roles`, `18`-point readiness with `hasLeak: false`).

## `v16.0.0-rc1` (2026-12-27) — Total Completion, Hardened PayOS Webhook & 17-Point Production Control Center

### P0 — Version Sync, Hardened PayOS Engine & 17-Point Readiness Dashboard
- Synchronized version to **`v16.0.0-rc1`** (`package.json` `16.0.0-rc.1`, `src/data/appVersion.ts`, `APP_RELEASE_TAG`, `/api/health` with `pilotStage: 'pre_commercial_rc'`, `/api/system/readiness`, `/api/v6/taxonomy`, Playwright E2E, and unit tests).
- Upgraded **`src/server/providerInterfaces.ts`** with **`processHardenedPayosWebhook()`**: master lock (`503 PAYMENTS_DISABLED`), constant-time HMAC-SHA256 (`crypto.timingSafeEqual`, `401 INVALID_WEBHOOK_SIGNATURE`), `orderCode`/amount validation (`400`), optional `expectedAmountVnd` reconciliation (`409 AMOUNT_MISMATCH`), bounded idempotency ledger (`MAX_LEDGER_ENTRIES = 5_000`, `200 DUPLICATE_IGNORED`), monotonic anti out-of-order state transition guard (`PENDING: 0`, `CANCELLED/EXPIRED: 1`, `PAID: 2`, `200 OUT_OF_ORDER_IGNORED`), and non-PII structured audit log (`getPaymentAuditLogSummary`).
- Expanded `buildSystemReadinessReport` and `PilotOperationsPanel.tsx` to a **17-checkpoint Production Control Center** using standardized statuses **`READY / NOT_CONFIGURED / DEGRADED / FAILED / UNVERIFIED`**, live `summaryCounts`, `webhookAuditCount`, and formula-injection-safe CSV export (`csvSafeCell`).
- Upgraded **`.env.example`** classifying every variable with `[REQUIRED]`, `[OPTIONAL]`, `[DEMO]`, `[STAGING]`, `[PRODUCTION]`, `[PUBLIC]`, and `[SERVER-ONLY]`.

### P0 — Bilingual Localization Progress & Bug Fixes
- Rewrote **`B2BTrainingHub.tsx`**, **`AffiliatePortalHub.tsx`**, and **`SchoolSubpage.tsx`** for full bilingual VI/EN UI using `useLanguage()` and `formatVndByLocale()`.
- Fixed **`SchoolSubpage.tsx`** badge honesty bug (`institution.verified !== false` → `institution.verified === true`) so unverified/reference listings no longer display a false verified badge, fixed `estimateCommuteText(distanceKm, false, lang)` signature, and normalized share links to `/truong/:id`.
- `bun run audit:i18n` stayed strict (**25/25 namespaces, 470 keys, 0 errors**); Category E reduced **`2,400 → 2,269` (`-131` lines in V16; `-359` lines since V14)**.

### P0 — Tests, Verification & V16 Deliverables
- `tests/catalogAndGuards.test.ts` expanded to **`40 / 40 PASS`** (`2.53s`), including 9-case V16 PayOS hardened webhook test.
- `tests/e2e/app.spec.ts` updated to `V16.0` (`8` tests listed; Chromium unavailable in container).
- `bun run build`: **`1.41s`** (`1787` modules); `tsc --noEmit`: **`0` errors**; `eslint firestore.rules`: exit `0`; `firestore.rules.test.ts`: `1 PASS / 1 SKIP` (`NO_JAVA`).
- Updated/added V16 documentation: `CHANGELOG.md`, `LANGUAGE_AUDIT_REPORT.md`, `I18N_TEST_REPORT.md`, `E2E_TEST_REPORT.md`, `V16_COMPLETION_REPORT.md`, `PRODUCTION_READINESS_REPORT.md`, `SECURITY_AUDIT_REPORT.md`, `SERVICE_SETUP_GUIDE.md`, `GO_LIVE_CHECKLIST.md`, `MASTER_DATA_DICTIONARY.md`.

## `v15.0.0-rc1` (2026-12-26) — Full System Completion & Production Readiness Candidate

### P0 — Version Sync, Provider Interfaces & Locked PayOS Webhook
- Synchronized version across `package.json` (`15.0.0-rc.1`), `src/data/appVersion.ts` (`v15.0.0-rc1`), `APP_RELEASE_TAG` (`v15.0.0-rc1`), `/api/health`, `/api/system/readiness`, E2E suite, and documentation.
- Added **`src/server/providerInterfaces.ts`** with PayOS order code/idempotency helpers, constant-time HMAC-SHA256 webhook verification (`crypto.timingSafeEqual`), non-payment adapter contracts, and honest 13-service readiness reporting (`READY` / `NOT CONFIGURED` / `DEMO` / `FAILED` / `UNVERIFIED`, zero secrets exposed).
- Mounted **`GET /api/system/readiness`** and **`POST /api/payments/payos-webhook`** (strictly locked `503 PAYMENTS_DISABLED` unless `LIVE_PAYMENTS_ENABLED=true` and all 3 PayOS keys exist) in `server.ts` and added Vercel wrappers `api/system/readiness.ts` and `api/payments/payos-webhook.ts`.

### P0 — Master Data Localization, Production Control Center & Bilingual SEO
- Added optional localized/governance metadata fields in `src/types/education.ts` and **`src/utils/masterDataLocalization.ts`** (4-tier `DEMO`/`REFERENCE`/`VERIFIED`/`ARCHIVED`, diacritic-insensitive duplicate detection, completeness reporting, formula-safe CSV/JSON export).
- Upgraded `PilotOperationsPanel.tsx` to **Production Control Center** fetching live `/api/system/readiness`; fully localized `CommercialActivationPanel.tsx`, `DataQualityCenterPanel.tsx`, `TrustCenterPanel.tsx`, `ReconciliationPanel.tsx`, `EducationBookingEnginePanel.tsx`, and `EducationRequestMarketplaceHub.tsx`; localized shell chrome in `AdminCms.tsx`; added explicit jurisdiction, version (`v2026.1-ref`), and official verification notice in `DrivingAcademyHub.tsx`; exported `formatVndByLocale` alias in `src/i18n/formatters.ts`.
- Upgraded `server.ts` `injectSeoMeta` for server-side bilingual SEO (`?lang=en` vs default `vi`), fixing duplicate `og:locale` replacement so `GET /?lang=en` emits a single `og:locale="en_US"`, `<html lang="en">`, English `<title>`, `canonical`, and `hreflang="vi"|"en"|"x-default"`.

### P0 — Quality Gate, Tests & Documentation
- Upgraded `scripts/auditLanguage.ts` with classified A/B/C/E residual scanning (`25/25` namespaces, `470` keys, `0` strict errors; Category E reduced **`2,628 → 2,400`**, `-228` lines).
- Expanded `tests/catalogAndGuards.test.ts` to **`39/39 PASS`** and `tests/e2e/app.spec.ts` (`8` specs listed).
- Created **`ENVIRONMENT_MATRIX.md`** and updated `LANGUAGE_AUDIT_REPORT.md`, `PRODUCTION_READINESS.md`, `RELEASE_GATES.md`, `COMMERCIAL_ACTIVATION_CHECKLIST.md`, `E2E_TEST_REPORT.md`, `SECURITY_TEST_REPORT.md`, `VERCEL_SMOKE_TEST_REPORT.md`, `ONE_TIME_SETUP.md`, `README.md`, and `api/README.md`.

## `v14.0.0-rc1` (2026-12-26) — V13.1–V14.0: Complete Language Purity & Bilingual Architecture (Bilingual Experience Candidate)

### P0 — 25-Namespace Type-Safe I18N Core & No Cross-Language Fallback
- **`src/i18n/` (`types.ts`, `locales/vi.ts`, `locales/en.ts`, `LanguageContext.tsx`, `formatters.ts`, `localizedText.ts`, `index.ts`):** kiến trúc **25 namespace** đối xứng 1:1 (**470 khóa**), **không fallback chéo VI ↔ EN**, nội suy tham số được kiểm tra chặt, bộ định dạng `Intl` cố định múi giờ `Asia/Ho_Chi_Minh` (không quy đổi tiền tệ VND), và `resolveLocalizedField()` báo trung thực trạng thái bản dịch (`isTranslated`).
- **`index.html` & `GLOSSARY_VI_EN.md`:** script pre-hydration gán `<html lang>` trước khi React render; bảo toàn đúng 1 thẻ `google-site-verification`; ban hành bảng thuật ngữ chuẩn VI–EN.
- **`src/utils/distance.ts`, `src/utils/vnDateTime.ts`, `src/utils/exportTools.ts`:** hỗ trợ tham số `lang: AppLanguage = 'vi'` (kể cả xuất lịch `.ics`).

### P0 — UI Localization, Bilingual SEO & 4 AI Handlers
- **Khung điều hướng & Học viện:** song ngữ hóa `Header.tsx` (`data-testid="header-lang-vi"` / `"header-lang-en"`), `MobileBottomNav.tsx`, `NotFoundView.tsx`, `ErrorBoundary.tsx`, `EcosystemIntentStrip.tsx`, `DynamicAcademyShell.tsx`, `HeroMasthead.tsx`, `EditorialBottomSection.tsx`, `CourseBoard.tsx`, `EducationMap360.tsx`; viết lại thuần VI/EN `LanguageAcademyHub.tsx`, `DigitalAcademyHub.tsx`, `CorporateAcademyHub.tsx`; song ngữ hóa UI + ghi chú dữ liệu tham chiếu gốc tại `VocationalAcademyHub.tsx`, `ProfessionalAcademyHub.tsx`, `CertificationCenterHub.tsx`; song ngữ hóa header/tabs/badges/RBAC/ICS tại `DrivingAcademyHub.tsx`, `LearningPassportHub.tsx`, `PartnerPortalHub.tsx`, `PilotOperationsPanel.tsx`.
- **AI Language Intelligence (`src/server/sharedHandlers.ts`, `AiLearningNavigatorHub.tsx`, `AiSkillGapHub.tsx`, `AiMockInterviewHub.tsx`):** cả 4 AI handlers + `handlePartnerEntitlement` nhận `locale: 'vi' | 'en'`, system prompt/schema/fallback/error thuần VI hoặc EN và `errorCode` ổn định (`CONSENT_REQUIRED`, `RATE_LIMITED`, `VALIDATION_ERROR`, `AI_NOT_CONFIGURED`, `AI_EMPTY_RESPONSE`, `AI_TIMEOUT`, `AI_UPSTREAM_ERROR`).
- **Bilingual SEO (`src/App.tsx`, `buildSitemapXml`):** đồng bộ `document.title`, meta description, `og:locale`, `canonical`, và `hreflang="vi"|"en"|"x-default"` trên cả DOM lẫn `/sitemap.xml` (`xmlns:xhtml`).

### P0 — Language Quality Gate, CI & Tests
- **`scripts/auditLanguage.ts` & `.github/workflows/ci.yml`:** thêm lệnh **`bun run audit:i18n`** chạy strict gate đối xứng 25/25 namespace + residual scan trung thực (**68 file / 3275 dòng** có literal VI gồm cả nhánh VI hợp lệ và module legacy chưa di trú hết).
- **`tests/catalogAndGuards.test.ts` & `tests/e2e/app.spec.ts`:** nâng tổng unit test lên **`37/37 PASS`** và Playwright test list lên **`8 tests`** (bổ sung test chuyển đổi VI/EN giữ nguyên route và tìm kiếm).
- **Tài liệu mới:** `I18N_ARCHITECTURE.md`, `LANGUAGE_AUDIT_REPORT.md`, `I18N_TEST_REPORT.md`, `GLOSSARY_VI_EN.md`.

### Verification (`v14.0.0-rc1`)
- `compile_applet` PASS, `tsc --noEmit` 0 lỗi, `bun run audit:i18n` PASS (**25/25 namespaces, 470 keys, 0 strict errors**), `bun run test` **37/37 PASS**, `bunx eslint firestore.rules` exit 0, `firestore.rules.test.ts` 1 static PASS / 1 live SKIP (`NO_JAVA`), `bun run build` **`2.18s`** (`1785` modules), `bunx playwright test --list` **8 tests** (`NO_SYSTEM_CHROMIUM`), Express live `curl` PASS (`/api/health`, `/api/v6/taxonomy`, `/sitemap.xml` có `hreflang`, `/robots.txt`, AI `CONSENT_REQUIRED` EN/VI, `google-site-verification` = `1`). Vẫn khóa **8 cờ thương mại hóa = `false`** và **chưa tuyên bố `Production Ready`**.

---

## `v13.0.0-rc1` (2026-12-25) — V12.1–V13.0: Driving Booking Engine, Strict 6-Key Env Lock, Atomic Lua Redis, Real Leaflet Map 360 & Playwright E2E (Pilot Acceptance Candidate)

### P0 — Driving Academy Booking Engine & Firestore Rules
- **`DrivingAcademyHub.tsx`, `connectedMarketplaceService.ts`, `PartnerPortalHub.tsx`, `src/types/education.ts`:** bắt buộc chọn cơ sở đào tạo hợp lệ (`institutionId`) khi gửi `booking_request`; định tuyến qua giao dịch nguyên tử **`resourceLocks` + `educationBookings` + `drivingPracticeBookings`** (dùng `BookingResourceType` chuẩn: `seat_pool`, `instructor`, `driving_vehicle`); thêm hàng đợi quản lý lịch lái xe tenant-scoped trong `PartnerPortalHub.tsx` (xác nhận, từ chối, đổi lịch có hoán đổi lock, phân công giáo viên & xe, duyệt hủy, hoàn thành).
- **`firestore.rules`:** thêm `isValidDrivingHistoryAppend()` (append-only ≤ 25), bắt buộc `institutionId` cho `booking_request`, cấm client tự đặt `handledByUid`/`handledAtIso`, khóa `affectedKeys()` tách biệt `school_manager` vs học viên, chặn phục hồi đơn đã `completed`/`cancelled`, chỉ cho học viên chuyển lịch chính thức từ `scheduled` sang `cancel_requested`.

### P0 — Security & Environment Separation
- **`src/utils/envConfig.ts` & `src/firebase.ts`:** tách 4 môi trường `demo` / `sandbox` / `staging` / `production`; bắt buộc đủ trọn bộ 6 biến `VITE_FIREBASE_*` khi override (không trộn 2 project Firebase); tự khóa ghi thật (`IS_REAL_WRITE_LOCKED = true`) ở `production` nếu thiếu cấu hình; gỡ bỏ PII (`email`, `providerInfo`) khỏi log lỗi `handleFirestoreError`.

### P0 — Atomic Lua Redis & AI Handlers Hardening
- **`src/server/sharedHandlers.ts`:** thay `INCR + EXPIRE NX` bằng **Lua script `EVAL` nguyên tử**, kiểm tra từng phần tử pipeline response, hạ trần chi phí AI khi Redis `degraded_fallback` (`Math.max(1, Math.min(4, Math.floor(maxRequests / 2)))`, header `X-RateLimit-Limit`), hỗ trợ `deps?: AiHandlerDeps` kiểm thử xác định cả 4 AI API handlers.

### P1 — Real Leaflet Education Map 360 & Learning Workspace 360
- **`src/components/EducationMap360.tsx` & `CourseBoard.tsx`:** bản đồ Leaflet + OpenStreetMap tương tác thật tải lười (`EducationMap360` tách riêng chunk JS/CSS ngoài entry), gom cụm theo zoom, chỉ hiển thị tọa độ hợp lệ, đồng bộ tìm kiếm/tỉnh/bán kính, panel tóm tắt cơ sở + link chỉ đường ngoài.
- **`src/components/LearningPassportHub.tsx` & `App.tsx`:** nâng cấp 4 tab gọn nhẹ gom khóa học, lịch học/lái xe, tài liệu/chứng chỉ/kỹ năng, AI cố vấn & việc làm.

### P0 — Playwright E2E & CI
- **`playwright.config.ts`, `tests/e2e/app.spec.ts`, `.github/workflows/ci.yml`:** bổ sung 7 kịch bản E2E Chromium và job `e2e` chạy sau `verify`, lưu report/trace khi thất bại.

### Verification (`v13.0.0-rc1`)
- `compile_applet` PASS, `tsc --noEmit` 0 lỗi, `bun run test` **35/35 PASS** (`1.42s`), `bunx eslint firestore.rules` exit 0, `firestore.rules.test.ts` 1 static PASS / 1 live SKIP (`NO_JAVA`), `bun run build` **`1.72s`** (entry **`545.50 kB` / `122.38 kB` gzip**, lazy Leaflet chunk **`163.87 kB` / `48.09 kB` gzip**), `bunx playwright test --list` nhận **7 tests** (chưa chạy Chromium thực do `NO_SYSTEM_CHROMIUM`). Vẫn khóa **8 cờ thương mại hóa = `false`** và **chưa tuyên bố `Production Ready`**.

---

## `v12.0.0-rc1` (2026-12-25) — V11.1–V12.0: JDK 25 CI, Redis Wired to All 4 AI APIs, Booking & Tenant Isolation Hardening (Pilot Launch Candidate)

### P0 — CI/CD Final Fix
- Nâng `.github/workflows/ci.yml` từ Java 21 lên **Java 25** (temurin) đáp ứng yêu cầu JDK 25+ của `firebase-tools`.
- Cố định **Bun `1.4.5 --frozen-lockfile`**, **Node `22.14.0`** và `FIREBASE_EMULATOR_FAIL_ON_SKIP=true` cho `bun run test:rules`.

### P0 — Security Hardening & Tenant Isolation
- **`drivingPracticeBookings` (`firestore.rules`, `connectedMarketplaceService.ts`, `DrivingAcademyHub.tsx`, `src/types/education.ts`):** khóa bất biến `bookingKind` và `institutionId` với học viên; chỉ cho xóa trực tiếp `self_plan`; lịch chính thức (`booking_request`/`center_confirmed`) bắt buộc luồng `cancel_requested` (lưu `cancelRequestedByUid`, `cancelRequestedAtIso`, `statusHistory`); bổ sung quyền quản lý đúng phạm vi `institutionId` cho `school_manager`.
- **Dry-Run Snapshot Isolation (`DataQualityCenterPanel.tsx` & `AdminCms.tsx`):** đổi sang `readScopedStorage`/`writeScopedStorage` khóa theo `userUid + tenantId`, tự xóa trắng khi đăng xuất/đổi tài khoản.
- **Adversarial Rules Tests (`firestore.rules.test.ts`):** cập nhật thông báo JDK 25+, bổ sung static & live emulator assertions cho `drivingPracticeBookings` (chặn giả mạo `bookingKind`, chặn xóa lịch chính thức, cho phép `cancel_requested`, chặn/cho phép `school_manager` khác/cùng tenant).

### P0 — Distributed Rate Limiter & Environment Separation
- **`src/server/sharedHandlers.ts`:** đấu nối thật `await checkDistributedRateLimit(...)` (Upstash Redis atomic `INCR` + `EXPIRE NX`) vào **cả 4 AI API handlers**, gắn header `Retry-After` + `X-RateLimit-Mode` khi `429`, tách rõ `configured_unverified` vs `connected` vs `degraded_fallback` và `pilotStage: "pilot_launch_candidate"` trên `/api/health`.
- **`src/utils/envConfig.ts` & `src/firebase.ts`:** hỗ trợ tách 3 môi trường `sandbox` / `staging` / `production` qua `VITE_APP_ENV` và optional `VITE_FIREBASE_*` overrides (fallback an toàn về `firebase-applet-config.json`).

### P1 — URL Safety & Map Provider Adapter
- **`src/utils/appRouting.ts`:** bọc `safeDecodeSegment` (`try/catch`) cho cả 4 lệnh `decodeURIComponent`, trả sạch `not-found` (404) khi URL mã hóa lỗi.
- **`src/utils/mapProviderAdapter.ts`:** adapter trung thực (`osm_leaflet_default` vs `google_maps_configured`), kiểm tra tọa độ chặt và không bao giờ giả lập tọa độ.

### Verification (`v12.0.0-rc1`)
- `tsc --noEmit` 0 lỗi, `compile_applet` PASS, `bun run test` **34/34 PASS**, `bunx eslint firestore.rules` exit 0, `firestore.rules.test.ts` 1 static PASS / 1 live SKIP (`NO_JAVA`), `vite build` **`2.25s`** (entry **`542.34 kB` / `121.46 kB` gzip**). Vẫn khóa **8 cờ thương mại hóa = `false`** và **chưa tuyên bố `Production Ready`**.

---

## `v11.0.0-rc1` (2026-12-25) — V10.1–V11.0: Bun CI/CD, P0 Business Fixes, 6 Dedicated Hubs, 404 & One-Time Setup

### P0 — CI/CD & Package Manager Alignment
- Sửa `.github/workflows/ci.yml`: thay `cache: 'npm'` và `npm ci` (gây lỗi do repo chỉ có `bun.lock`) bằng `oven-sh/setup-bun@v2` + `bun install --frozen-lockfile`, giữ Node.js 22 & Java 21 phục vụ `bun run test:rules` (không skip khi thiếu emulator).
- Đồng bộ `vercel.json` sang `installCommand: "bun install --frozen-lockfile"` và `buildCommand: "bun run build"`.

### P0 — Business Logic & Security Fixes
- **Unique Verified Provider Count (`DataQualityCenterPanel.tsx` & `countUniqueEligibilityStats`):** sửa lỗi đếm lặp Verified Provider theo số khóa học → đếm theo **`institutionId` duy nhất** của đơn vị đang hoạt động, chưa xóa, không demo.
- **Exact Vietnam Timezone Open/Close Check (`src/utils/dataQuality.ts`):** nâng cấp `classifyCourseGovernanceStatus` và `classifyEnrollmentEligibility` kiểm tra khung nửa mở `[openAt, closeAt)` theo `Asia/Ho_Chi_Minh` (`parseToUtcMs`) thay vì chỉ cắt chuỗi ngày `YYYY-MM-DD`; dùng chung `isOfficialCourse` để đồng bộ định nghĩa `verified` / `reference` / `open enrollment`.
- **Driving Practice Cross-Device Sync & Anti Self-Completion (`DrivingAcademyHub.tsx`, `connectedMarketplaceService.ts`, `firestore.rules`):**
  - Thêm `loadDrivingPracticeConnectedRepo`, `updateDrivingPracticeConnectedRepo`, `deleteDrivingPracticeConnectedRepo` (có `requestId`/`errorCode`, không silent fallback).
  - Thêm tải lại Firestore có `AsyncSessionEpoch`, khóa chống double-click, sửa/đổi lịch và hủy lịch.
  - **Khóa chặn ở cả client lẫn `firestore.rules`**: học viên không được tạo `center_confirmed`, không được tạo `status: 'completed'`, và không được tự xác nhận hoàn thành buổi `booking_request` / `center_confirmed`.
- **Distributed Rate Limiter Adapter (`src/server/sharedHandlers.ts`):** thêm `checkDistributedRateLimit` hỗ trợ Upstash Redis REST (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`), fallback an toàn về `in_memory_instance`, báo trung thực qua `getRateLimiterMode()` tại `/api/health`.

### P1 — 6 Dedicated Learning Hubs, 404 & Audit Persistence
- Tạo 3 hub chuyên biệt tải lười trên `DynamicAcademyShell`: **`/ngoai-ngu` (`LanguageAcademyHub.tsx`)**, **`/cong-nghe` (`DigitalAcademyHub.tsx`)**, **`/dao-tao-doanh-nghiep` (`CorporateAcademyHub.tsx`)**.
- Tạo trang **`404` (`NotFoundView.tsx`)** cho đường dẫn không hợp lệ (`robots: 'noindex, nofollow'`), thay vì tự điều hướng âm thầm về trang chủ.
- Cập nhật `SIX_CORE_VERTICALS` (`pilotMetrics.ts`), `Header.tsx` Mega Menu, `appRouting.ts`, `App.tsx` SEO meta và `PUBLIC_STATIC_SITEMAP_PATHS` (`/sitemap.xml`).
- Lưu bền vững lịch sử bản chụp Dry-Run import `IMP-*` trong `localStorage` (`DataQualityCenterPanel.tsx`).

### Setup & Docs
- Tạo **`ONE_TIME_SETUP.md`** (10 dịch vụ cấu hình một lần) và mở rộng **`.env.example`** (không secret; 8 cờ thương mại hóa vẫn khóa `false`).
- Đồng bộ `APP_VERSION`, `APP_RELEASE_TAG`, `api/README.md`, `PilotOperationsPanel.tsx` và mở rộng unit tests lên **32/32 PASS**.

---

## `v10.0.0-rc1` (2026-12-25) — V9.1–V10.0: Real Data Engine, Six Verticals, Code Splitting & Commercial Readiness Candidate
- Bổ sung JSON/CSV/TSV dry-run import + rollback snapshot `IMP-*`, tách cứng 3 tầng eligibility (fail-closed), `SIX_CORE_VERTICALS`, `PILOT_PLAN_TARGETS` (`isAchieved: false`), 8 hạng mục thương mại khóa `false`, lazy-load 15 sub-hub phụ giảm entry gzip xuống `119.61 kB`, 4 hướng dẫn mới và 30/30 tests PASS.

## `v9.0.0-rc1` (2026-12-23) — V8.1–V9.0: Operational Excellence, Security Hardening, Atomic Booking & Pilot Ops Center
- Siết `firestore.rules`, sửa lỗi đọc-trước-ghi transaction, khóa bucket 30 phút atomic, bỏ silent fallback, thêm `PilotOperationsPanel`, `MobileBottomNav` học viên và `/api/health`.
