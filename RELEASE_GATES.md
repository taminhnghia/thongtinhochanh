# Release Gates Assessment — Học Hành Asia (`v11.0.0-rc1`)

> **Kết luận trung thực:** Phiên bản hiện tại là **`v11.0.0-rc1` (Release Candidate)** — **CHƯA tuyên bố `Production Ready`** cho tới khi Gates B, C, D và E được kiểm chứng thực tế trên CI, trình duyệt đa phiên và Vercel preview.

| Gate | Tên gate | Trạng thái | Bằng chứng & Lý do |
| --- | --- | --- | --- |
| **Gate A** | Code Quality & CI Alignment | **PASS (local)** / **UNVERIFIED (remote GH Actions)** | Đã sửa `.github/workflows/ci.yml` & `vercel.json` sang Bun (`bun.lock`, `--frozen-lockfile`). Local: `tsc --noEmit` 0 lỗi, `compile_applet` PASS, `vite build` (`1.50s`, entry **`540.44 kB` / `120.73 kB` gzip**), `32/32` unit tests PASS, `eslint firestore.rules` exit 0. Chưa có lần chạy GitHub Actions remote xác nhận vì workspace không có `.git`. |
| **Gate B** | Security & Emulator Rules | **BLOCKED (`NO_JAVA`)** | Đã siết `firestore.rules` (chặn học viên tạo `center_confirmed` hoặc tự hoàn thành lịch chính thức, immutable `resourceLocks`, consent bool, anti-self-verify). **Chưa chạy live Firestore Emulator (`bun run test:rules`)** do container thiếu Java 21. |
| **Gate C** | Business E2E | **PARTIAL / UNVERIFIED** | Unit test đếm unique `institutionId`, VN timestamp `[openAt, closeAt)`, 3 hub mới + 404, rate limiter fallback, interval overlap & booking locks đã PASS. **Chưa chạy E2E 3 phiên thực** (học viên, đối tác, admin). |
| **Gate D** | Vercel Operational | **PARTIAL / UNVERIFIED** | Express cục bộ PASS (`/api/health` 200 `v11.0.0-rc1`, `X-Request-Id`, security headers, `/api/v6/taxonomy`, `/sitemap.xml` có `/ngoai-ngu`, `/cong-nghe`, `/dao-tao-doanh-nghiep`, `/robots.txt`). **Chưa deploy & smoke-test trên URL Vercel preview thật.** |
| **Gate E** | Real Data & Pilot Readiness | **NOT READY (Dữ liệu tham khảo)** | `DataQualityCenterPanel` đếm đúng `institutionId` duy nhất và lưu bền vững lịch sử Dry-Run `IMP-*`. Tuy nhiên **`229/229` khóa học và `70/70` đơn vị** vẫn là `reference` (`verifiedCourses: 0`, mục tiêu pilot `30/150/500/100` đều `isAchieved: false`). |

## Điều kiện bắt buộc để lên `Production`
1. Đẩy mã nguồn lên GitHub và xác nhận **GitHub Actions CI (Bun + Node 22 + Java 21 + Emulator)** PASS 100%.
2. Kiểm thử E2E 3 phiên độc lập (học viên, đối tác, admin) trên Firestore thật.
3. Cấu hình dịch vụ một lần theo **`ONE_TIME_SETUP.md`** (đặc biệt Upstash Redis cho distributed rate limiter & kiểm tra Vercel preview URL).
4. Hoàn thiện nguồn cung xác minh có `officialSourceUrl` thật và pháp lý/kế toán trước khi mở từng cờ trong `COMMERCIAL_ACTIVATION_CHECKLIST.md`.
