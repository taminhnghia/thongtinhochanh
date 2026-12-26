# Release Gates Assessment — Học Hành Asia (`v12.0.0-rc1`)

> **Kết luận trung thực:** Phiên bản hiện tại là **`v12.0.0-rc1` (Pilot Launch Candidate)** — **CHƯA tuyên bố `Production Ready`** cho tới khi Gates B, C, D và E được kiểm chứng thực tế trên CI (JDK 25), trình duyệt đa phiên và Vercel staging thật.

| Gate | Tên gate | Trạng thái | Bằng chứng & Lý do |
| --- | --- | --- | --- |
| **Gate A** | Code Quality & CI Alignment | **PASS (local)** / **UNVERIFIED (remote GH Actions)** | `.github/workflows/ci.yml` đã nâng **Java 21 → Java 25**, cố định **Bun `1.4.5 --frozen-lockfile`** và **Node `22.14.0`**. Local: `tsc --noEmit` 0 lỗi, `compile_applet` PASS, `vite build` (`2.25s`, entry **`542.34 kB` / `121.46 kB` gzip**), **`34/34` unit tests PASS**, `eslint firestore.rules` exit 0. Chưa có lần chạy GitHub Actions remote xác nhận vì workspace không có `.git`. |
| **Gate B** | Security & Emulator Rules | **PARTIAL (static PASS)** / **BLOCKED live (`NO_JAVA`)** | Đã siết `drivingPracticeBookings` (bất biến `bookingKind`, chặn xóa lịch chính thức, bắt buộc `cancel_requested`, tenant-scoped `school_manager`), cô lập lịch sử Dry-Run theo `userUid + tenantId`, và thêm test đối kháng vào `firestore.rules.test.ts` (1 static PASS / 1 live SKIP). **Chưa chạy live Firestore Emulator (`bun run test:rules`)** do container thiếu Java 25. |
| **Gate C** | Business E2E | **PARTIAL / UNVERIFIED** | Unit tests xác nhận Redis atomic pipeline + outage fallback, malformed URL → 404, `envConfig`, `mapProviderAdapter`, unique `institutionId`, VN timestamp `[openAt, closeAt)`. **Chưa chạy E2E 3 phiên thực** (học viên, đối tác, admin). |
| **Gate D** | Vercel Operational | **PARTIAL / UNVERIFIED** | Express cục bộ PASS (`/api/health` 200 `v12.0.0-rc1`, `pilotStage: "pilot_launch_candidate"`, `rateLimiterMode: "in_memory_instance"`, `rateLimiterRuntimeStatus: "not_configured"`, `/api/v6/taxonomy`, `/sitemap.xml`, `/robots.txt`, `google-site-verification` = `1`). **Chưa deploy & smoke-test trên URL Vercel staging thật.** |
| **Gate E** | Real Data & Pilot Readiness | **NOT READY (Dữ liệu tham khảo)** | `DataQualityCenterPanel` đếm đúng `institutionId` duy nhất và cô lập bản chụp Dry-Run `IMP-*` theo `userUid + tenantId`. Tuy nhiên **`229/229` khóa học và `70/70` đơn vị** vẫn là `reference` (`verifiedCourses: 0`, mục tiêu pilot `30/150/500/100` đều `isAchieved: false`). |

## Điều kiện bắt buộc để lên `Production`
1. Đẩy mã nguồn lên GitHub và xác nhận **GitHub Actions CI (Bun 1.4.5 + Node 22.14.0 + Java 25 + Emulator)** PASS 100%.
2. Kiểm thử E2E 3 phiên độc lập (học viên, đối tác, admin) trên Firestore thật (bao gồm luồng `cancel_requested` và `school_manager` cùng/khác tenant).
3. Cấu hình dịch vụ một lần theo **`ONE_TIME_SETUP.md`** (đặc biệt Upstash Redis REST → xác nhận `/api/health` chuyển `rateLimiterRuntimeStatus: "connected"`, và smoke test Vercel staging URL).
4. Hoàn thiện nguồn cung xác minh có `officialSourceUrl` thật và pháp lý/kế toán trước khi mở từng cờ trong `COMMERCIAL_ACTIVATION_CHECKLIST.md`.
