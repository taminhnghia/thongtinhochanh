# Release Gates Assessment — Học Hành Asia (`v9.0.0-rc1`)

> **Kết luận trung thực:** Phiên bản hiện tại là **`v9.0.0-rc1` (Operational Release Candidate)** — **CHƯA tuyên bố `V9.0 Pilot Ready`** vì Gates B, C, D và E còn hạng mục chưa kiểm chứng hoặc bị chặn bởi môi trường.

| Gate | Tên gate | Trạng thái | Bằng chứng & Lý do |
| --- | --- | --- | --- |
| **Gate A** | Code Quality | **PASS** | `tsc --noEmit` 0 lỗi, `compile_applet` PASS, `vite build` PASS (`1771 modules`, `1.36s`), `npm test` **28/28 pass** (0 skip, 0 fail), `npx eslint firestore.rules` exit 0. |
| **Gate B** | Security | **BLOCKED (`NO_JAVA`)** | Đã siết `firestore.rules` (25 collections), cập nhật `.github/workflows/ci.yml` (Java 21 + Node 22 + `FIREBASE_EMULATOR_FAIL_ON_SKIP=true`) và mở rộng `firestore.rules.test.ts`, **nhưng chưa chạy live Firestore Emulator** do container thiếu Java 21. |
| **Gate C** | Business E2E | **PARTIAL / UNVERIFIED** | Unit test logic interval overlap, 30-min bucket locks, VN expiration và zero-fake KPIs đã PASS. Đã sửa lỗi silent fallback & lỗi thứ tự đọc-trước-ghi transaction. **Chưa chạy E2E 2–3 phiên trình duyệt thực** (Partner onboarding, RFQ 3 phiên, booking concurrency live, CRM). |
| **Gate D** | Vercel Operational | **PARTIAL / UNVERIFIED** | Express smoke tests PASS (`/api/health` 200 kèm `X-Request-Id`, `/api/v6/taxonomy` `v9.0.0-rc1`, headers bảo mật, `noindex` cho `/cms`, `/api`, `/ho-so-hoc-tap`). Đã thêm `api/health.ts`. **Chưa deploy & verify trên URL Vercel staging thật.** |
| **Gate E** | Pilot Readiness | **NOT READY (Dữ liệu tham khảo)** | `PilotOperationsPanel.tsx` đã hoàn tất (số liệu thật, xuất CSV/JSON, nhật ký sự cố). Tuy nhiên **229/229 khóa học và 70/70 đơn vị đào tạo** trong bộ dữ liệu mẫu hiện đều là `reference` (`verifiedCourses: 0`, `missingSourceUrlCourses: 229`). |

## Điều kiện bắt buộc để nâng từ `v9.0.0-rc1` lên `V9.0 Pilot Ready`
1. Chạy CI GitHub Actions (hoặc máy có Java 21) đạt 100% `npm run test:rules` (Gate B).
2. Kiểm thử E2E 3 phiên đăng nhập độc lập cho RFQ, consent revoke, partner onboarding & booking concurrency (Gate C).
3. Triển khai & smoke-test 10 endpoints (gồm `/api/health`) trên Vercel preview/staging thật + xác nhận biến môi trường & fallback AI (Gate D).
4. Bổ sung ít nhất nhóm đối tác & khóa học **đã xác minh có `officialSourceUrl` thật** cho phạm vi pilot, tắt `showReferenceCatalog` nếu mở công khai, và hoàn tất quy trình xử lý sự cố / rollback (Gate E).
