# Security Test Report — Học Hành Asia (`v12.0.0-rc1`)

## 1. Các bản vá & gia cố bảo mật trong `v12.0.0-rc1`
| Khu vực | Cải tiến đã áp dụng |
| --- | --- |
| `firestore.rules` (`drivingPracticeBookings`) | Khóa chặt **`bookingKind` và `institutionId` bất biến** với học viên; **`delete` CHỈ cho phép khi `bookingKind == 'self_plan'`**; lịch chính thức (`booking_request`/`center_confirmed`) chỉ cho học viên gửi **`cancel_requested`** (giữ lịch sử & người xử lý); bổ sung quyền **`school_manager` đúng phạm vi `institutionId`** (đọc/cập nhật chéo tenant bị chặn cứng). |
| `src/services/connectedMarketplaceService.ts` & `DrivingAcademyHub.tsx` | Từ chối client-side `SELF_COMPLETION_FORBIDDEN`, `DIRECT_CANCEL_FORBIDDEN`, `OFFICIAL_BOOKING_DELETE_FORBIDDEN`; lưu `cancelRequestedByUid`, `cancelRequestedAtIso`, `statusHistory`; ẩn nút Xóa trên lịch chính thức và thay bằng **Yêu cầu hủy**. |
| `DataQualityCenterPanel.tsx` & `AdminCms.tsx` | Cô lập lịch sử bản chụp Dry-Run import (`IMP-*`) theo **`userUid + tenantId`** (`readScopedStorage`/`writeScopedStorage`); tự xóa trắng state khi đăng xuất hoặc đổi tài khoản/tenant. |
| `src/server/sharedHandlers.ts` | Đấu nối thật **`await checkDistributedRateLimit(...)`** (Upstash Redis atomic `INCR` + `EXPIRE NX` pipeline) vào **cả 4 AI API handlers**, trả header `Retry-After` + `X-RateLimit-Mode` khi `429`, tách rõ `configured_unverified` vs `connected` vs `degraded_fallback` trên `/api/health`. |
| `src/utils/appRouting.ts` | Bọc `safeDecodeSegment` (`try/catch`) quanh cả 4 lệnh `decodeURIComponent` — URL mã hóa lỗi trả sạch `not-found` (404) thay vì crash `URIError`. |
| `.github/workflows/ci.yml` | Nâng **Java 21 → Java 25** (theo yêu cầu `firebase-tools`), cố định **Bun `1.4.5 --frozen-lockfile`**, **Node `22.14.0`**, `FIREBASE_EMULATOR_FAIL_ON_SKIP=true`. |

## 2. Kết quả kiểm thử đã chạy (`2026-12-25`)
- `bunx eslint firestore.rules`: **PASS (exit 0)** — *(Kiểm tra cú pháp tĩnh; **không thay thế** Firestore Emulator.)*
- `bunx tsx --test firestore.rules.test.ts`: **1 static PASS / 1 live SKIP** *(do container thiếu Java 25; sẽ hard FAIL nếu `CI=true` hoặc `REQUIRE_EMULATOR=1`).*
- `bun run test`: **34/34 pass** (`0 fail`, `0 skipped`, `5.48s`).
- `bun run lint` (`tsc --noEmit`): **0 lỗi**.
- `GET /api/health`: **`200 OK`**, `version: "v12.0.0-rc1"`, `pilotStage: "pilot_launch_candidate"`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, `rateLimiterRuntimeStatus: "not_configured"`, không lộ secret.

> **Trạng thái thực thi Emulator:** **BLOCKED (`NO_JAVA`)** — container thiếu Java 25 nên chưa chạy được live `bun run test:rules`. Cần xác nhận GitHub Actions remote PASS sau khi push code.
