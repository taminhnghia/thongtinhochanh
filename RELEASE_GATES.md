# Release Gates Assessment — Học Hành Asia (`v10.0.0-rc1`)

> **Kết luận trung thực:** Phiên bản hiện tại là **`v10.0.0-rc1` (Commercial Readiness Candidate)** — **CHƯA tuyên bố `V10.0 Production`** và chưa mở thương mại hóa vì Gates B, C, D và E còn hạng mục chưa kiểm chứng hoặc bị chặn bởi môi trường.

| Gate | Tên gate | Trạng thái | Bằng chứng & Lý do |
| --- | --- | --- | --- |
| **Gate A** | Code Quality | **PASS** | `tsc --noEmit` 0 lỗi, `compile_applet` PASS, `vite build` PASS (`1771 modules`, `1.34s`, entry **`535.65 kB` / `119.61 kB` gzip**, 0 cảnh báo `__dirname`), `npm test` **30/30 pass** (0 skip, 0 fail), `npx eslint firestore.rules` exit 0. |
| **Gate B** | Security | **BLOCKED (`NO_JAVA`)** | Đã giữ toàn bộ vá V8.1 trên `firestore.rules` (25 collections), siết fail-closed `classifyEnrollmentEligibility`, giữ 8 cờ thương mại `false`, CI cấu hình Java 21 + Node 22 + `FIREBASE_EMULATOR_FAIL_ON_SKIP=true`, **nhưng chưa chạy live Firestore Emulator** do container thiếu Java 21. |
| **Gate C** | Business E2E | **PARTIAL / UNVERIFIED** | Unit test JSON dry-run, 3-tier eligibility, rollback snapshot, interval overlap, 30-min bucket locks, VN expiration, 6 verticals & commercial lock đã PASS. **Chưa chạy E2E 2–3 phiên trình duyệt thực** (Partner onboarding, RFQ 3 phiên, booking concurrency live, CRM). |
| **Gate D** | Vercel Operational | **PARTIAL / UNVERIFIED** | Express smoke tests PASS (`/api/health` 200 kèm `X-Request-Id`, `/api/v6/taxonomy`, `/api/catalog/time`, `/api/partner/check-entitlement`, `404 JSON`, `noindex`). **Chưa deploy & smoke-test 10 endpoints trên URL Vercel staging thật** (xem `VERCEL_SMOKE_TEST_REPORT.md`). |
| **Gate E** | Pilot & Data Readiness | **NOT READY (Dữ liệu tham khảo)** | `PilotOperationsPanel.tsx` & `DataQualityCenterPanel.tsx` đã hoàn tất (có mục tiêu kế hoạch `PILOT_PLAN_TARGETS` với `isAchieved: false`). Tuy nhiên **`229/229` khóa học và `70/70` đơn vị** hiện vẫn là `reference` (`verifiedCourses: 0`, `missingSourceUrlCourses: 229`). |

## Điều kiện bắt buộc để nâng từ `v10.0.0-rc1` lên `V10.0 Production`
1. **Gate B:** chạy CI GitHub Actions (hoặc máy có Java 21) đạt 100% `npm run test:rules` trên Firebase Emulator thật.
2. **Gate C:** hoàn thành E2E 3 phiên độc lập cho RFQ, consent revoke, partner onboarding & booking concurrency.
3. **Gate D:** triển khai & smoke-test 10 endpoints trên Vercel staging thật + xác nhận AI fallback khi tắt `GEMINI_API_KEY` + đo Lighthouse Mobile + nâng rate limiter lên Redis/Upstash KV.
4. **Gate E:** bổ sung dữ liệu đối tác & khóa học **đã xác minh có `officialSourceUrl` thật** (đối chiếu mục tiêu kế hoạch trong `PILOT_OPERATIONS.md`) và hoàn tất pháp lý/kế toán trước khi mở từng cờ trong `COMMERCIAL_ACTIVATION_CHECKLIST.md`.
