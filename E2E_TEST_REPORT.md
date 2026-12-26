# E2E & Connected Flow Test Report — Học Hành Asia (`v12.0.0-rc1`)

## 1. Các hạng mục trọng tâm đã sửa & hoàn thiện trong `v12.0.0-rc1`
1. **CI/CD JDK 25:** `.github/workflows/ci.yml` nâng Java 21 → **Java 25**, cố định Bun `1.4.5` (`--frozen-lockfile`) và Node `22.14.0`.
2. **Đấu nối Distributed Rate Limiter thật vào cả 4 AI API:** `handleAiSkillGap`, `handleAiMockInterview`, `handleAiNaturalSearch`, `handleAiLearningNavigator` đều gọi `await checkDistributedRateLimit(...)` kèm `Retry-After` / `X-RateLimit-Mode` khi `429`.
3. **Luồng hủy lịch lái xe chính thức:** phân tách `self_plan` (được hủy/xóa) vs `booking_request` / `center_confirmed` (chỉ được gửi `cancel_requested` giữ lịch sử & người xử lý; khóa bất biến `bookingKind`; thêm quyền tenant `school_manager`).
4. **Cô lập lịch sử Dry-Run import:** `DataQualityCenterPanel.tsx` khóa theo `userUid + tenantId`, tự xóa trắng khi đăng xuất/đổi tài khoản.
5. **Tách môi trường, URL lỗi & Map Adapter:** `envConfig.ts` (`sandbox`/`staging`/`production`), optional `VITE_FIREBASE_*` override trong `src/firebase.ts`, `safeDecodeSegment` cho 4 route động, và `mapProviderAdapter.ts` trung thực.

## 2. Kết quả kiểm thử đã thực thi (`2026-12-25`)
| Kịch bản | Hình thức | Kết quả |
| --- | --- | --- |
| Mock Upstash Redis atomic `INCR`/`EXPIRE NX`, `429` + `retryAfterSec`, `configured_unverified` → `connected`, outage → `degraded_fallback` | Unit test 33 (`bun run test`) | **PASS** |
| URL lỗi `%E0%A4%A` / `%ZZ` → `not-found` không crash, `envConfig` (3 môi trường + partial warning), `mapProviderAdapter` (no fake coords) | Unit test 34 (`bun run test`) | **PASS** |
| `/api/health` báo `v12.0.0-rc1`, `pilotStage: "pilot_launch_candidate"`, `livePaymentsEnabled: false` | Unit test 28 (`bun run test`) | **PASS** |
| `countUniqueEligibilityStats`, VN `[openAt, closeAt)`, 3 hub mới, rate limiter unconfigured | Unit tests 31–32 (`bun run test`) | **PASS** |
| Static guard `drivingPracticeBookings` (`bookingKind` immutable, `self_plan`-only delete, `cancel_requested`, tenant `school_manager`) | `bunx tsx --test firestore.rules.test.ts` | **1 PASS / 1 SKIP (`NO_JAVA`)** |
| `/api/health`, `/api/v6/taxonomy`, `/sitemap.xml`, `/robots.txt`, `google-site-verification` (= 1) | Live `curl` Express | **PASS** |

## 3. Các kịch bản CHƯA kiểm chứng thực tế
1. **GitHub Actions CI remote (JDK 25 + live Emulator)** — chưa push vì workspace không có `.git`.
2. **E2E 3 phiên độc lập** (học viên, `school_manager` cùng/khác tenant, admin) trên Firestore thật.
3. **Vercel staging URL thật** (đủ 10 endpoint + Upstash Redis thật chuyển `rateLimiterRuntimeStatus: "connected"` + AI fallback khi tắt key).
