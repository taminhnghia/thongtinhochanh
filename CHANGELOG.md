# Changelog — Học Hành Asia

## `v9.0.0-rc1` (2026-12-23) — V8.1–V9.0: Operational Excellence, Security Hardening, Atomic Booking & Pilot Ops Center

### V8.1 — Security Hardening
- Siết `firestore.rules`: `resourceLocks` bắt buộc `lockId`/`institutionId`/`resourceType`/`resourceId`/`date` và bất biến khi update; `requestPrivateContacts` ép boolean `contactConsentShared`; `educationOpportunities` yêu cầu `title` và chặn trường tự gắn `verificationStatus: 'verified'`.
- Mở rộng `firestore.rules.test.ts` (role escalation, partner impersonation, consent revoke, lock immutability, opportunity self-verify block) và cập nhật `.github/workflows/ci.yml` (`FIREBASE_EMULATOR_FAIL_ON_SKIP=true`, Java 21, Node 22).

### V8.2 — Connected Marketplace Validation
- Loại bỏ silent Connected → Sandbox fallback khi lỗi Firestore trong `loadPartnerApplicationsRepo` và `loadLearningWalletRepo`.
- Bổ sung `requestId`, structured `errorCode` và hàm `updatePrivateContactConsentRepo()` cho phép học viên cấp/thu hồi quyền đọc liên hệ riêng tư.

### V8.3 — Booking Engine Hardening
- **Sửa lỗi runtime quan trọng trong `updateBookingStatusRepo`**: thực hiện toàn bộ `tx.get()` (booking + tất cả lock buckets) **trước** mọi lệnh ghi trong Firestore transaction.
- Nâng cấp `createTransactionalBookingRepo` sang **khóa bucket 30 phút atomic đa tài nguyên** (`buildBookingSlotLockIds`, `doTimeSlotsOverlap`, `parseTimeSlotToMinutes`, `isBookingExpiredInVn`) ngăn chặn khoảng giờ giao nhau, quá sức chứa, tài nguyên tạm ngừng, quá hạn theo giờ VN và retry trùng (`idempotencyKey`).

### V8.4, V8.5 & V8.7 — Pilot Ops Center, Module Audit & Mobile UX
- Thêm `src/utils/pilotMetrics.ts` (kiểm kê 16 module, KPI thật trả `0`/`N/A`, đối soát Master Data) và `src/components/PilotOperationsPanel.tsx` (`AdminCms.tsx → pilot_ops`, xuất CSV/JSON, nhật ký sự cố).
- Cập nhật `src/components/MobileBottomNav.tsx` sang điều hướng học viên: **Trang chủ – Khám phá – AI – Lịch học – Cá nhân** (bổ sung `aria-current` và focus indicator).

### V8.6 — Vercel Health & Observability
- Thêm `handleHealthCheck`, `makeServerRequestId`, `logStructuredApiEvent` trong `src/server/sharedHandlers.ts`, tạo `api/health.ts` và nối `/api/health` + `X-Request-Id` + structured JSON logging trong `server.ts`.
- Đồng bộ `APP_VERSION` (`src/data/appVersion.ts`), `APP_RELEASE_TAG` (`src/server/sharedHandlers.ts`) và `api/README.md` sang **`v9.0.0-rc1`**.

### Tests & Reports
- Mở rộng unit tests lên **28/28 PASS** (`npm test`); `tsc --noEmit` **0 lỗi**; `npx eslint firestore.rules` **exit 0**; `vite build` PASS (`800.30 kB` / gzip `169.73 kB`).
- Bổ sung 6 báo cáo mới: `RELEASE_GATES.md`, `PILOT_OPERATIONS.md`, `SECURITY_TEST_REPORT.md`, `E2E_TEST_REPORT.md`, `PERFORMANCE_REPORT.md`, `DATA_VERIFICATION_REPORT.md`.

---

## `v8.0.0-rc1` (2026-12-23) — V7.1–V8.0: Connected Education Marketplace, Transactional Booking & Governance
- Ra mắt `connectedMarketplaceService.ts`, Partner Portal 12 loại hình + Workspace Pro, RFQ hai chiều tách `requestPrivateContacts`, Booking Engine, Learning Wallet, Skill Graph, 4 tab Admin CMS, sửa `isStaffOrAbove()` trong `firestore.rules` và bộ 11 tài liệu chuẩn.

## `v7.0.0-rc1` (2026-12-22) — V6.1–V7.0: Backend Parity & Dynamic Academy
- Hợp nhất `src/server/sharedHandlers.ts` cho Express & 9 Vercel Serverless Functions, `DynamicAcademyShell`, Driving/Vocational/Professional/Certification hubs và adapter `ROAR Coffee`.
