# E2E & Connected Flow Test Report — Học Hành Asia (`v13.0.0-rc1`)

## 1. Các hạng mục trọng tâm đã hoàn thiện trong `v13.0.0-rc1`
1. **Driving Academy Booking Engine (`DrivingAcademyHub.tsx` + `connectedMarketplaceService.ts` + `PartnerPortalHub.tsx`):** bắt buộc chọn trung tâm đào tạo hợp lệ (`institutionId`) khi gửi `booking_request`, đi qua giao dịch nguyên tử `resourceLocks` + `educationBookings` + `drivingPracticeBookings`, đồng bộ trạng thái & hàng đợi quản lý tenant-scoped (xác nhận, từ chối, đổi lịch, phân công GV/xe, duyệt hủy, hoàn thành).
2. **Environment Separation & PII Stripping (`envConfig.ts` + `firebase.ts`):** tách 4 môi trường `demo`/`sandbox`/`staging`/`production`, khóa ghi thật trên `production` khi thiếu đủ 6 biến `VITE_FIREBASE_*`, không trộn 2 project Firebase, gỡ `email`/`providerInfo` khỏi log `handleFirestoreError`.
3. **Atomic Lua Redis & All 4 AI Handlers (`sharedHandlers.ts`):** Lua `EVAL` nguyên tử, kiểm tra từng phần tử pipeline, cost cap ở `degraded_fallback`, `AiHandlerDeps` cho unit test xác định.
4. **Bản đồ Giáo dục 360 (`EducationMap360.tsx`) & Learning Workspace 360 (`LearningPassportHub.tsx`):** Leaflet + OSM tải lười gom cụm theo zoom, chỉ hiển thị tọa độ hợp lệ, đồng bộ lọc & chỉ đường ngoài; Workspace 4 tab gọn nhẹ.
5. **Playwright E2E & CI (`.github/workflows/ci.yml`, `playwright.config.ts`, `tests/e2e/app.spec.ts`):** 7 kịch bản Chromium kèm job `e2e` xuất report/trace khi lỗi.

## 2. Kết quả kiểm thử đã thực thi (`2026-12-25`)
| Kịch bản | Hình thức | Kết quả |
| --- | --- | --- |
| Lua `EVAL` atomic Redis, partial pipeline error, JSON lỗi, network outage degraded cap (`X-RateLimit-Limit: 4`, `429`) | Unit test 33 (`bun run test`) | **PASS** |
| URL lỗi `%E0%A4%A` / `%ZZ` → `not-found`, `envConfig` 4 môi trường + 6-key Firebase + production write lock, `mapProviderAdapter` | Unit test 34 (`bun run test`) | **PASS** |
| Cả 4 AI handlers (`handleAiSkillGap`, `handleAiMockInterview`, `handleAiNaturalSearch`, `handleAiLearningNavigator`): consent check, fallback, degraded cap | Unit test 35 (`bun run test`) | **PASS** |
| `/api/health` báo `v13.0.0-rc1`, `pilotStage: "pilot_acceptance_candidate"`, `livePaymentsEnabled: false` | Unit test 28 (`bun run test`) | **PASS** |
| Static guard `drivingPracticeBookings` V13 (`institutionId` required, `isValidDrivingHistoryAppend`, `scheduled -> cancel_requested`, no client `handledByUid`) | `bunx tsx --test firestore.rules.test.ts` | **1 PASS / 1 SKIP (`NO_JAVA`)** |
| Playwright test discovery (`tests/e2e/app.spec.ts`) | `bunx playwright test --list` (`v1.66.1`) | **PASS (7 tests discovered)** |
| `/api/health`, `/api/v6/taxonomy`, `/sitemap.xml`, `/robots.txt`, `google-site-verification` (= 1) | Live `curl` Express | **PASS** |

## 3. Các kịch bản CHƯA kiểm chứng thực tế / Bị chặn
1. **Thực thi trình duyệt Playwright Chromium (`bun run test:e2e`)** — **BLOCKED / UNVERIFIED trong container** vì thiếu sẵn Chromium (`NO_SYSTEM_CHROMIUM`); cần chạy trong job `e2e` của GitHub Actions sau khi push.
2. **GitHub Actions CI remote (`verify` JDK 25 + live Emulator, `e2e` Chromium)** — chưa push vì workspace không có `.git`.
3. **E2E 3 phiên độc lập** (học viên, `school_manager` cùng/khác tenant, admin) trên Firestore thật.
4. **Vercel staging URL thật** (10 endpoint + Upstash Redis thật chuyển `rateLimiterRuntimeStatus: "connected"` + AI fallback khi tắt key).
