# Data Verification Report — Học Hành Asia (`v11.0.0-rc1`)

## 1. Số liệu đối soát thực tế (không đổi dữ liệu gốc)
- **`INITIAL_COURSES`: `229`** (`0` verified, `229` reference, `229` thiếu `officialSourceUrl`, `0` thiếu học phí/thời lượng/chứng chỉ tham khảo).
- **`INSTITUTIONS`: `70`** (`0` verified, `70` reference).
- **Mục tiêu kế hoạch pilot (`PILOT_PLAN_TARGETS`):** `30` đơn vị xác minh, `150` khóa học xác minh, `500` người dùng pilot, `100` RFQ thật — **tất cả gắn rõ `isAchieved: false`**.

## 2. Khắc phục P0 trong `v11.0.0-rc1`
- **Đếm `Verified Provider` duy nhất (`countUniqueEligibilityStats`):** sửa lỗi `DataQualityCenterPanel.tsx` từng đếm lặp theo khóa học → đếm duy nhất theo `institutionId` của đơn vị đang hoạt động, chưa xóa, không demo.
- **Đồng bộ định nghĩa giữa `dataQuality`, `pilotMetrics`, `catalogCounting`:** tái sử dụng `isOfficialCourse` và `parseToUtcMs` kiểm tra chính xác khung `[openAt, closeAt)` theo **`Asia/Ho_Chi_Minh`**.
- **Lưu bền vững lịch sử Dry-Run import (`IMP-*`):** lưu tại `localStorage` (`hha_cms_import_dryrun_history_v1`, tối đa 20 bản chụp) phục vụ rà soát & rollback bản nháp trước khi duyệt thủ công.
