# E2E & Connected Flow Test Report — Học Hành Asia (`v9.0.0-rc1`)

## 1. Các lỗi thực tế phát hiện & đã sửa trong V8.2 / V8.3
1. **Lỗi thứ tự đọc-trước-ghi trong Firestore transaction (`updateBookingStatusRepo`):** trước đây hàm gọi `tx.update(bookingRef)` **trước** `tx.get(lockRef)` — điều này gây lỗi runtime Firestore khi hủy/hoàn tất booking. Đã sửa lại: thực hiện **toàn bộ `tx.get()` (booking + tất cả lock buckets) trước khi ghi**.
2. **Silent Connected → Sandbox fallback:** `loadPartnerApplicationsRepo` và `loadLearningWalletRepo` trước đây tự chuyển `mode: 'sandbox'` và trả cache cục bộ khi Firestore lỗi. Đã sửa lại giữ nguyên `mode: 'connected'`, `ok: false`, `data: []`, `errorCode`, `requestId`.
3. **Chặn trùng khoảng thời gian thực (Booking Engine):** nâng từ kiểm tra trùng lock ID đơn lẻ sang **khóa bucket 30 phút atomic đa tài nguyên** (`buildBookingSlotLockIds`) + kiểm tra hết hạn theo `Asia/Ho_Chi_Minh`, `maxCapacity`, `resourceUnavailable` và `idempotencyKey`.

## 2. Kết quả kiểm thử đã thực thi
| Kịch bản | Hình thức | Kết quả |
| --- | --- | --- |
| Khoảng giờ giao nhau `08:00-10:00` vs `09:00-11:00` | Unit test (`npm test`) | **PASS** (va chạm bucket) |
| Khoảng giờ liền kề `08:00-10:00` vs `10:00-12:00` | Unit test (`npm test`) | **PASS** (không va chạm) |
| Booking đa tài nguyên (xe + giảng viên) | Unit test (`npm test`) | **PASS** (4 lock buckets) |
| Booking hết hạn theo giờ Việt Nam (`Asia/Ho_Chi_Minh`) | Unit test (`npm test`) | **PASS** |
| `/api/health`, `/api/v6/taxonomy`, headers bảo mật | Live `curl` Express | **PASS (`200 OK`, `X-Request-Id`)** |
| Create-first registration, account switch epoch, double-click idempotency | Unit test (`npm test`) | **PASS** |

## 3. Các kịch bản E2E đa phiên CHƯA kiểm chứng thực tế
1. **RFQ 3 phiên đăng nhập độc lập** (Học viên đăng nhu cầu → Đối tác xem/gửi báo giá → Học viên phản hồi & cấp/thu hồi consent → Admin theo dõi lịch sử).
2. **Partner Onboarding E2E 2 phiên** (Đăng ký `/doi-tac` → Admin duyệt & gắn `institutionId` → Mở khóa Partner Workspace Pro).
3. **Booking concurrency live trên Firestore** (2 trình duyệt cùng đặt 2 khoảng giờ giao nhau đồng thời).
4. **9 Vercel Serverless Functions trên URL Vercel staging thật** (đã thêm `api/health.ts` dùng chung handler nhưng chưa deploy staging).
