# Upgrade Report — Học Hành Asia (`v9.0.0-rc1` → `v10.0.0-rc1`)

**Ngày báo cáo:** 2026-12-25  
**Phiên bản nguồn:** `v9.0.0-rc1`  
**Phiên bản mới:** `v10.0.0-rc1` (Commercial Readiness Candidate — **CHƯA tuyên bố `V10.0 Production`**)

## 1. File đã tạo mới & chỉnh sửa chính
- **Real Data Engine & 3-Tier Eligibility:** `src/utils/dataQuality.ts`, `src/components/DataQualityCenterPanel.tsx`.
- **Six Verticals, Pilot Plan Targets & Commercial Blueprint:** `src/utils/pilotMetrics.ts`, `src/components/PilotOperationsPanel.tsx`.
- **Performance & Build:** `src/App.tsx` (lazy-load 15 sub-hub phụ với `<Suspense>`), `vite.config.ts` (`import.meta.dirname`).
- **Release Tag & API Docs:** `src/data/appVersion.ts`, `src/server/sharedHandlers.ts`, `api/README.md`.
- **Tests:** `tests/catalogAndGuards.test.ts` (**30/30 pass**, 0 fail, 0 skipped).
- **4 tài liệu MỚI:** `DATA_SOURCE_REGISTRY.md`, `PARTNER_ONBOARDING_GUIDE.md`, `VERCEL_SMOKE_TEST_REPORT.md`, `COMMERCIAL_ACTIVATION_CHECKLIST.md`.
- **10 tài liệu CẬP NHẬT:** `README.md`, `CHANGELOG.md`, `UPGRADE_REPORT.md`, `RELEASE_GATES.md`, `PRODUCTION_READINESS.md`, `SECURITY_TEST_REPORT.md`, `E2E_TEST_REPORT.md`, `PERFORMANCE_REPORT.md`, `DATA_VERIFICATION_REPORT.md`, `PILOT_OPERATIONS.md`.

## 2. Lỗi thực tế phát hiện & khắc phục trong vòng `v10.0.0-rc1`
1. **Fail-open trong `classifyEnrollmentEligibility`:** điều kiện cũ `institution?.verified || institution?.verificationStatus === 'verified'` có thể trả `true` khi `verified` bị hạ xuống `false` nhưng `verificationStatus` còn cũ. Đã siết thành `&&` (fail-closed) và đồng bộ fixture `unverifiedInst` trong test 29 → **30/30 tests PASS**.
2. **Entry chunk vượt ngưỡng `150 kB` gzip (`169.73 kB` ở `v9.0.0-rc1`):** tách lazy-load **15 sub-hub phụ** giúp entry giảm xuống **`535.65 kB` raw / `119.61 kB` gzip (`-50.12 kB` gzip / `-29.5%`)**.
3. **Cảnh báo `__dirname` trong `vite.config.ts`:** thay bằng `import.meta.dirname` → build sạch `1.34s`, không còn cảnh báo.
4. **Kiểu dữ liệu `pilotMetrics.ts` & test 29:** chuẩn hóa `EducationPublicRequest.status`, `officialSourceUrl`, `DataSource` (`'firestore'`) và `CsvImportPreviewRow.raw`.

## 3. Tóm tắt kết quả xác minh & blocker
- **Đạt:** `npm test` **30/30 pass**, `tsc --noEmit` **0 lỗi**, `compile_applet` **PASS**, `npx eslint firestore.rules` **exit 0**, `vite build` **PASS** (`1771 modules`, `1.34s`, entry **`119.61 kB` gzip**), live Express `/api/health` (`200 OK`, `X-Request-Id`, `v10.0.0-rc1`), `/api/v6/taxonomy`, `/api/catalog/time`, `/api/partner/check-entitlement`, `/api/nonexistent` (`404 JSON`), `google-site-verification` count = `1`.
- **Chưa kiểm chứng / Bị chặn:** `NO_JAVA` (chưa chạy live Firestore Emulator), `NO_GIT`, chưa deploy/smoke-test Vercel staging URL thật, chưa chạy E2E 3 phiên, chưa đo Lighthouse Mobile, `229/229` khóa học & `70/70` đơn vị vẫn là `reference` (`verifiedCourses: 0`).
