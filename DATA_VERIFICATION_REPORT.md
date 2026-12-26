# Data Verification Report — Học Hành Asia (`v10.0.0-rc1`)

## 1. Kết quả đối soát trực tiếp bộ dữ liệu hiện tại (`INITIAL_COURSES` & `INSTITUTIONS`)
Đối soát bởi `auditMasterDataRecords(INITIAL_COURSES, INSTITUTIONS)` (`2026-12-25`):

| Chỉ số | Số lượng thực tế | Ghi chú trung thực |
| --- | ---: | --- |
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

## 2. Nâng cấp Real Data Engine trong `v10.0.0-rc1`
- **Hỗ trợ nhập thử dry-run CSV/TSV & JSON** (`parseJsonImportText` trong `src/utils/dataQuality.ts` & `DataQualityCenterPanel.tsx`): xem trước mapping, validation, chống trùng lặp, **lưu bản chụp lịch sử `IMP-*` và rollback cục bộ** — tuyệt đối **không tự động ghi production**.
- **3 tầng đủ điều kiện tách biệt cứng (`classifyEnrollmentEligibility`):** `Verified Provider ≠ Verified Course ≠ Open Enrollment`. `isVerifiedProvider` fail-closed (`verified && verificationStatus === 'verified'`).
- **URL không bao giờ tự xác minh:** có `officialSourceUrl` không tự nâng `editorial_seed` / `unverified` lên `verified`.
- **Đối chiếu đăng ký nguồn:** xem chi tiết quy trình tại `DATA_SOURCE_REGISTRY.md`.
- **6 ngành trọng tâm (`SIX_CORE_VERTICALS`):** ánh xạ trên `HH01–HH16`, không tách 6 app riêng.
