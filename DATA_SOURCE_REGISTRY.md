# Data Source Registry — Học Hành Asia (`v10.0.0-rc1`)

> **Nguyên tắc vàng:** Mọi bản ghi không có xác minh pháp lý & duyệt quản trị viên (`super_admin` / `editor`) đều giữ nguyên trạng thái **`reference`**. **Việc điền `officialSourceUrl` KHÔNG BAO GIỜ tự động chuyển khóa học hoặc đơn vị sang `verified`.**

## 1. Kiểm kê nguồn dữ liệu hiện hành (chạy thực tế ngày `2026-12-25`)
Kết quả từ `auditMasterDataRecords(INITIAL_COURSES, INSTITUTIONS)`:

| Nhóm dữ liệu | Nguồn gốc (`dataSource`) | Tổng | Đã xác minh (`verified`) | Tham khảo (`reference`) | Thiếu `officialSourceUrl` | Thiếu học phí | Thiếu thời lượng | Thiếu chứng chỉ |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Khóa học (`INITIAL_COURSES`) | `editorial_seed` | **`229`** | **`0`** | **`229`** | **`229`** | `0` | `0` | `0` |
| Đơn vị đào tạo (`INSTITUTIONS`) | `editorial_seed` | **`70`** | **`0`** | **`70`** | N/A | N/A | N/A | N/A |

## 2. Phân tách bắt buộc 3 tầng đủ điều kiện (`classifyEnrollmentEligibility`)
Kể từ `v10.0.0-rc1` (`src/utils/dataQuality.ts`), hệ thống phân biệt cứng 3 trạng thái độc lập:
1. **`Verified Provider`** (`institution.verified === true && institution.verificationStatus === 'verified'`): đơn vị đào tạo đã có hồ sơ pháp lý được duyệt (fail-closed nếu thiếu 1 trong 2 điều kiện).
2. **`Verified Course`** (`dataSource !== 'editorial_seed' && dataSource !== 'demo' && !isDemo && approvalStatus === 'approved' && verificationStatus === 'verified' && !isDeleted`): khóa học do đối tác hoặc biên tập viên gửi, đã kiểm duyệt đối chiếu nguồn chính thức.
3. **`Open Enrollment`**: chỉ đạt `true` khi **đồng thời** thỏa mãn `Verified Provider` + `Verified Course` + (`windowConfirmed || isContinuous`) + chưa quá `closeAt` (theo giờ `Asia/Ho_Chi_Minh`) + `!isPaused` + `!isHidden` + `!isDeleted`.

> Do đó: **`Verified Provider ≠ Verified Course ≠ Open Enrollment`**. Có URL nguồn chính thức vẫn trả `isVerifiedCourse = false` nếu bản ghi còn ở `editorial_seed`/`unverified`.

## 3. Quy trình đăng ký & xác minh nguồn dữ liệu thực tế
| Bước | Hạng mục | Người thực hiện | Bằng chứng tối thiểu |
| --- | --- | --- | --- |
| 1 | Nhập thử (Dry-run) CSV/TSV hoặc JSON | Biên tập viên / Admin | Bản chụp `IMP-*` trong `DataQualityCenterPanel.tsx` (chưa ghi production) |
| 2 | Ánh xạ trường & chống trùng lặp | Biên tập viên | Khớp `title + institutionId`, chuẩn hóa học phí & định dạng ngày `YYYY-MM-DD` / `DD/MM/YYYY` |
| 3 | Gắn `officialSourceUrl` & ngày kiểm tra | Biên tập viên / Đối tác | URL chính thức từ website cơ sở đào tạo, thông báo tuyển sinh hoặc cơ quan quản lý |
| 4 | Thẩm định & duyệt `verified` | `super_admin` / `editor` | Đối chiếu giấy phép hoạt động, học phí, thời lượng, tên chứng chỉ, điều kiện đầu vào |
| 5 | Kiểm tra hết hạn & rollback | Hệ thống / Admin | Theo dõi `closeAt`, lưu snapshot cục bộ để hoàn tác trước khi xuất bản |

## 4. Chính sách không dữ liệu giả
- **Cấm tuyệt đối:** bịa số học viên, tỷ lệ đỗ, tỷ lệ có việc làm, mức lương cam kết, lịch sát hạch nhà nước hoặc chứng chỉ chính thức không có nguồn.
- **6 ngành trọng tâm (`SIX_CORE_VERTICALS`)** ánh xạ trực tiếp lên hệ thống **`HH01–HH16`**: Driving, Vocational, Professional, Language, Digital, Corporate (không tạo 6 ứng dụng tách rời).
- **Trạng thái hiển thị hiện tại:** `showReferenceCatalog = true` phục vụ xem trước tạm thời; cần tắt hoặc thu hẹp về nhóm `verified` trước khi mở tuyển sinh công khai chính thức.
