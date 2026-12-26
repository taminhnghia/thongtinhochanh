# Changelog — Học Hành Asia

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
