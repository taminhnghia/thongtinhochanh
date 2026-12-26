# E2E & Connected Flow Test Report — Học Hành Asia (`v10.0.0-rc1`)

## 1. Các lỗi thực tế đã phát hiện & khắc phục
1. **Fail-open ở tầng `Verified Provider` (`classifyEnrollmentEligibility` — `v10.0.0-rc1`):** sửa từ `||` sang `&&` (`institution?.verified && institution?.verificationStatus === 'verified'`) để chặn trường hợp `verified: false` nhưng `verificationStatus` còn cũ.
2. **Lỗi thứ tự đọc-trước-ghi trong Firestore transaction (`updateBookingStatusRepo`):** thực hiện toàn bộ `tx.get()` (booking + tất cả lock buckets) **trước** mọi lệnh ghi.
3. **Silent Connected → Sandbox fallback:** `loadPartnerApplicationsRepo` và `loadLearningWalletRepo` giữ nguyên `mode: 'connected'`, trả `ok: false`, `data: []`, `errorCode`, `requestId` khi Firestore lỗi.
4. **Chặn trùng khoảng thời gian thực (Booking Engine):** khóa bucket 30 phút atomic đa tài nguyên (`buildBookingSlotLockIds`) + kiểm tra hết hạn theo `Asia/Ho_Chi_Minh`, `maxCapacity`, `resourceUnavailable` và `idempotencyKey`.

## 2. Kết quả kiểm thử đã thực thi (`2026-12-25`)
| Kịch bản | Hình thức | Kết quả |
| --- | --- | --- |
| JSON dry-run import hợp lệ & lỗi cú pháp | Unit test 29 (`npm test`) | **PASS** |
| URL nguồn chính thức không tự động verified + 3-tier eligibility + snapshot `IMP-*` | Unit test 29 (`npm test`) | **PASS** |
| 6 Core Verticals, `PILOT_PLAN_TARGETS.isAchieved === false`, 8 cờ thương mại `false` | Unit test 30 (`npm test`) | **PASS** |
| Khoảng giờ giao nhau `08:00-10:00` vs `09:00-11:00` & liền kề `10:00-12:00` | Unit test (`npm test`) | **PASS** |
| Booking đa tài nguyên (xe + giảng viên) & hết hạn giờ `Asia/Ho_Chi_Minh` | Unit test (`npm test`) | **PASS** |
| Create-first registration, account switch epoch, double-click idempotency | Unit test (`npm test`) | **PASS** |
| `/api/health`, `/api/v6/taxonomy`, `/api/catalog/time`, `/api/partner/check-entitlement`, `/api/nonexistent` | Live `curl` Express | **PASS (`200`/`404 JSON`, `X-Request-Id`)** |

## 3. Các kịch bản E2E đa phiên CHƯA kiểm chứng thực tế
1. **RFQ 3 phiên đăng nhập độc lập** (Học viên đăng nhu cầu → Đối tác xem/gửi báo giá → Học viên phản hồi & cấp/thu hồi consent → Admin theo dõi lịch sử).
2. **Partner Onboarding E2E 2 phiên** (Đăng ký `/doi-tac` → Admin duyệt & gắn `institutionId` → Mở khóa Partner Workspace Pro).
3. **Booking concurrency live trên Firestore** (2 trình duyệt cùng đặt 2 khoảng giờ giao nhau đồng thời).
4. **10 Vercel Serverless Functions trên URL Vercel staging thật** (chi tiết xem `VERCEL_SMOKE_TEST_REPORT.md`).
