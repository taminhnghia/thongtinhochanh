# Upgrade Report — Học Hành Asia (`v8.0.0-rc1` → `v9.0.0-rc1`)

**Ngày báo cáo:** 2026-12-23  
**Phiên bản nguồn:** `v8.0.0-rc1`  
**Phiên bản mới:** `v9.0.0-rc1` (Operational Release Candidate — **chưa tuyên bố Pilot Ready**)

## 1. File đã tạo mới & chỉnh sửa chính
- **Security & CI (V8.1):** `firestore.rules`, `firestore.rules.test.ts`, `.github/workflows/ci.yml`.
- **Marketplace & Booking Engine (V8.2–V8.3):** `src/types/v8Types.ts`, `src/utils/dataQuality.ts`, `src/services/connectedMarketplaceService.ts`.
- **Pilot Ops & UX (V8.4–V8.5, V8.7):** `src/utils/pilotMetrics.ts` (NEW), `src/components/PilotOperationsPanel.tsx` (NEW), `src/components/AdminCms.tsx`, `src/components/MobileBottomNav.tsx`, `src/App.tsx`.
- **Backend Health & Logging (V8.6):** `src/server/sharedHandlers.ts`, `api/health.ts` (NEW), `server.ts`, `src/data/appVersion.ts`, `api/README.md`.
- **Tests:** `tests/catalogAndGuards.test.ts` (**28/28 pass**).
- **Docs (6 mới + 5 cập nhật):** `RELEASE_GATES.md`, `PILOT_OPERATIONS.md`, `SECURITY_TEST_REPORT.md`, `E2E_TEST_REPORT.md`, `PERFORMANCE_REPORT.md`, `DATA_VERIFICATION_REPORT.md`, `README.md`, `CHANGELOG.md`, `UPGRADE_REPORT.md`, `PRODUCTION_READINESS.md`, `TEST_PLAN.md`.

## 2. Lỗi thực tế phát hiện & khắc phục
1. **Lỗi thứ tự đọc-sau-ghi trong Firestore transaction** ở `updateBookingStatusRepo` (`tx.update` trước `tx.get`) → sửa đọc tất cả trước khi ghi.
2. **Silent Connected → Sandbox fallback** khi đọc Firestore thất bại → giữ nguyên `mode: 'connected'`, trả `ok: false`, `data: []`, `errorCode`, `requestId`.
3. **Lỗ hổng thay đổi phạm vi `resourceLocks` đã `released`** và tự gắn `verificationStatus: 'verified'` trên `educationOpportunities` → khóa chặt trong `firestore.rules`.
4. **Hai lỗi TypeScript khi tích hợp `pilotMetrics.ts`** (`EducationPublicRequest.status` không có `'matched'`, `CourseProgram.officialSourceUrl` thay vì `sourceUrl`) → sửa sạch (`tsc --noEmit` 0 lỗi).

## 3. Tóm tắt kết quả xác minh & blocker
- **Đạt:** `npm test` **28/28 pass**, `tsc --noEmit` 0 lỗi, `compile_applet` PASS, `npx eslint firestore.rules` exit 0, `vite build` PASS (`800.30 kB` / `169.73 kB` gzip), live Express `/api/health` (`200 OK`, `X-Request-Id`), `/api/v6/taxonomy` (`v9.0.0-rc1`).
- **Chưa kiểm chứng / Bị chặn:** `NO_JAVA` (chưa chạy live Firestore Emulator), `NO_GIT`, chưa deploy Vercel staging, chưa chạy E2E 3 phiên, `229/229` khóa học & `70/70` đơn vị vẫn là dữ liệu `reference` (`verifiedCourses: 0`), chưa đo Lighthouse Mobile.
