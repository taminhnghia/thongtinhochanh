# Security Test Report — Học Hành Asia (`v13.0.0-rc1`)

## 1. Các bản vá & gia cố bảo mật trong `v13.0.0-rc1`
| Khu vực | Cải tiến đã áp dụng |
| --- | --- |
| `firestore.rules` (`drivingPracticeBookings`) | Bắt buộc **`institutionId` hợp lệ** khi `bookingKind == 'booking_request'`; cấm client tự đặt `handledByUid`/`handledAtIso` khi tạo; thêm **`isValidDrivingHistoryAppend()`** (append-only, không được co lại, tối đa 25 mục); khóa chặt **`affectedKeys().hasOnly(...)`** tách riêng cho `school_manager` vs học viên; cấm phục hồi đơn `completed`/`cancelled`; học viên trên lịch chính thức chỉ được chuyển `scheduled -> cancel_requested`. |
| `src/services/connectedMarketplaceService.ts` | Mọi hàm ghi đều đi qua **`getWriteLockError()`** (tự chặn khi `IS_REAL_WRITE_LOCKED`); `saveDrivingPracticeConnectedRepo` chạy giao dịch nguyên tử **`resourceLocks` + `educationBookings` + `drivingPracticeBookings`** (dùng `seat_pool`, `instructor`, `driving_vehicle`); `manageDrivingPracticeByCenterRepo` hoán đổi lock an toàn khi đổi lịch. |
| `src/utils/envConfig.ts` & `src/firebase.ts` | Tách 4 môi trường `demo`/`sandbox`/`staging`/`production`; bắt buộc đủ trọn bộ **6 biến `VITE_FIREBASE_*`** khi override (không trộn 2 project Firebase); tự động khóa ghi thật ở `production` nếu thiếu cấu hình; **gỡ bỏ hoàn toàn PII (`email`, `providerInfo`) khỏi log `handleFirestoreError`** (chỉ giữ trạng thái xác thực, hậu tố UID và chuỗi lỗi đã ẩn email). |
| `src/server/sharedHandlers.ts` | Thay `INCR + EXPIRE NX` bằng **Lua script `EVAL` nguyên tử** (chống sót key vô hạn TTL); kiểm tra từng phần tử pipeline JSON (từ chối `.error`, null, kiểu sai); hạ trần AI ở `degraded_fallback` (`Math.max(1, Math.min(4, Math.floor(maxRequests / 2)))`) kèm header `Retry-After`, `X-RateLimit-Mode`, `X-RateLimit-Limit`. |
| `.github/workflows/ci.yml` | Giữ **Java 25**, **Bun `1.4.5 --frozen-lockfile`**, **Node `22.14.0`**, `FIREBASE_EMULATOR_FAIL_ON_SKIP=true`; bổ sung job `e2e` chạy Playwright Chromium và xuất artifact khi lỗi. |

## 2. Kết quả kiểm thử đã chạy (`2026-12-25`)
- `bunx eslint firestore.rules`: **PASS (exit 0)** — *(Kiểm tra cú pháp tĩnh; **không thay thế** Firestore Emulator.)*
- `bunx tsx --test firestore.rules.test.ts`: **1 static PASS / 1 live SKIP** *(do container thiếu Java 25; sẽ hard FAIL nếu `CI=true` hoặc `REQUIRE_EMULATOR=1`).*
- `bun run test`: **35/35 pass** (`0 fail`, `0 skipped`, `1.42s`) — bao gồm test mới cho 6-key `envConfig` + production write lock, Lua Redis atomic/partial-error/degraded cap và toàn bộ 4 AI API handlers.
- `bun run lint` (`tsc --noEmit`): **0 lỗi**.
- `GET /api/health`: **`200 OK`**, `version: "v13.0.0-rc1"`, `pilotStage: "pilot_acceptance_candidate"`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, `rateLimiterRuntimeStatus: "not_configured"`, không lộ secret.

> **Trạng thái thực thi Emulator:** **BLOCKED (`NO_JAVA`)** — container thiếu Java 25 nên chưa chạy được live `bun run test:rules`. Cần xác nhận GitHub Actions remote PASS sau khi push code.
