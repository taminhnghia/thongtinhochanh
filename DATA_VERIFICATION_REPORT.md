# Data Verification Report — Học Hành Asia (`v9.0.0-rc1`)

## 1. Kết quả đối soát trực tiếp bộ dữ liệu hiện tại (`INITIAL_COURSES` & `INSTITUTIONS`)
Thực thi bằng `npx tsx` gọi `auditMasterDataRecords(INITIAL_COURSES, INSTITUTIONS)` ngày `2026-12-23`:

| Chỉ số | Số lượng thực tế | Ghi chú trung thực |
| --- | --- | --- |
| Tổng số khóa học (`totalCourses`) | **`229`** | Không xóa/chỉnh sửa dữ liệu gốc |
| Khóa học đã xác minh (`verifiedCourses`) | **`0`** | Không có bản ghi nào đủ chuẩn verified tự động |
| Khóa học tham khảo (`referenceCourses`) | **`229`** | Luôn hiển thị nhãn cảnh báo khi `showReferenceCatalog = true` |
| Khóa học thiếu `officialSourceUrl` | **`229`** | Cần bổ sung URL nguồn chính thức trước khi duyệt verified |
| Khóa học thiếu học phí (`tuitionKnown`/`tuitionVnd`) | **`0`** | Đã có giá trị tham khảo |
| Khóa học thiếu thời lượng (`duration`) | **`0`** | Đã có trường thời lượng |
| Khóa học thiếu thông tin chứng chỉ (`certificateName`) | **`0`** | Đã có trường tên chứng chỉ tham khảo |
| Tổng số đơn vị đào tạo (`totalInstitutions`) | **`70`** | — |
| Đơn vị đã xác minh (`verifiedInstitutions`) | **`0`** | Chưa gắn hồ sơ xác minh pháp lý thực tế |
| Đơn vị tham khảo (`referenceInstitutions`) | **`70`** | — |

## 2. Nguyên tắc quản trị Master Data trong V8.4 / V9.0-rc1
- **Không tự tạo** thông tin tuyển sinh, học phí, tỷ lệ việc làm, mức lương, chứng chỉ hay kết nối sát hạch lái xe nhà nước.
- Dữ liệu biên tập/tham khảo và dữ liệu Firestore xác minh được **tách biệt tuyệt đối** (`selectCatalogSnapshot`, `DataQualityCenterPanel`, `PilotOperationsPanel`).
- Công cụ **CSV/TSV Import** trong Admin CMS chỉ chạy **dry-run** (xem trước cột, kiểm tra lỗi, phát hiện trùng lặp), **không tự động ghi vào production**.
- Các thông tin pháp lý tại `/lai-xe` và `/chung-chi` giữ trạng thái `editorial_reference` / `pending` kèm ngày hiệu lực và ghi chú nguồn tham chiếu.
