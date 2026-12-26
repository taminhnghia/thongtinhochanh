# Security Test Report — Học Hành Asia (`v11.0.0-rc1`)

## 1. Các cơ chế & bản vá bảo mật mới trong `v11.0.0-rc1`
| Khu vực | Cải tiến đã áp dụng |
| --- | --- |
| `firestore.rules` (`drivingPracticeBookings`) | Chặn học viên tạo bản ghi có `bookingKind == 'center_confirmed'` hoặc `status == 'completed'`; chặn học viên tự chuyển `booking_request`/`center_confirmed` sang `status == 'completed'`. Chỉ `isEditor()` (hoặc `super_admin`) mới chốt hoàn thành buổi tập chính thức. |
| `src/services/connectedMarketplaceService.ts` | `updateDrivingPracticeConnectedRepo` từ chối client-side (`SELF_COMPLETION_FORBIDDEN`) nếu học viên cố tự đánh dấu hoàn thành buổi không phải `self_plan`. |
| `src/utils/dataQuality.ts` | `classifyEnrollmentEligibility` loại đơn vị đã xóa/ngừng hoạt động/demo, khóa fail-closed `verified && verificationStatus === 'verified'`, kiểm tra chính xác `[openAt, closeAt)` theo `Asia/Ho_Chi_Minh`. |
| `src/server/sharedHandlers.ts` | Thêm adapter `checkDistributedRateLimit` (Upstash Redis REST khi cấu hình `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, fallback an toàn `in_memory_instance` không ghi token vào log). |
| `.github/workflows/ci.yml` | Sửa sang Bun `frozen-lockfile` + Node.js 22 + Java 21 + `FIREBASE_EMULATOR_FAIL_ON_SKIP=true`. |

## 2. Kết quả kiểm thử đã chạy (`2026-12-25`)
- `bunx eslint firestore.rules`: **PASS (exit 0)** — *(Kiểm tra cú pháp tĩnh; **không thay thế** Firestore Emulator.)*
- `bun run test`: **32/32 pass** (`0 fail`, `0 skipped`, `1.57s`).
- `bun run lint`: **0 lỗi**.
- `GET /api/health`: **`200 OK`**, `version: "v11.0.0-rc1"`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, không lộ secret.

> **Trạng thái thực thi Emulator:** **BLOCKED (`NO_JAVA`)** — container thiếu Java 21 nên chưa chạy được `bun run test:rules`. Cần xác nhận GitHub Actions remote PASS sau khi push code.
