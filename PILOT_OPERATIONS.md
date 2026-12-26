# Pilot Operations Guide — Học Hành Asia (`v11.0.0-rc1`)

## 1. Cập nhật mới trong `v11.0.0-rc1`
- **6 Learning Hubs có đường dẫn riêng:** `/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, **`/ngoai-ngu`**, **`/cong-nghe`**, **`/dao-tao-doanh-nghiep`** (tất cả ánh xạ trên `HH01–HH16` và xuất hiện trong `sitemap.xml` + Mega Menu).
- **Quản trị chất lượng dữ liệu (`DataQualityCenterPanel.tsx`):** đếm **Verified Provider** theo `institutionId` duy nhất; lưu bền vững lịch sử Dry-Run import `IMP-*`; kiểm tra khung giờ `[openAt, closeAt)` chính xác theo `Asia/Ho_Chi_Minh`.
- **Lịch thực hành lái xe:** tải lại từ Firestore khi mở/đổi tài khoản, hỗ trợ sửa/hủy/xóa, khóa double-click và **không cho học viên tự chốt hoàn thành buổi tập chính thức của trung tâm**.
- **Mục tiêu pilot (`PILOT_PLAN_TARGETS` — `isAchieved: false`):** `30` đơn vị xác minh, `150` khóa học xác minh, `500` người dùng pilot, `100` RFQ thật.
- **Thương mại hóa:** toàn bộ **8 hạng mục & PayOS khóa cứng `false`** (`livePaymentsEnabled: false`).

## 2. Cấu hình một lần & Rollback
- Thiết lập toàn bộ dịch vụ ngoài theo **`ONE_TIME_SETUP.md`** và **`.env.example`**.
- Theo dõi `/api/health` (`version: "v11.0.0-rc1"`, `rateLimiterMode`, `X-Request-Id`).
- Khi phát hiện lỗi bản phát hành: dùng **Vercel Instant Rollback**, khôi phục `firestore.rules` đã qua CI Emulator test, và kiểm tra snapshot `IMP-*` trước khi chỉnh sửa dữ liệu.
