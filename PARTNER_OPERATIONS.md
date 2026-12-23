# Partner Operations Guide — Học Hành Asia (`v8.0.0-rc1`)

## 1. Danh mục 12 loại hình đối tác (`ExtendedPartnerType`)
1. `university` — Trường đại học
2. `college` — Trường cao đẳng
3. `vocational_school` — Trường nghề
4. `language_center` — Trung tâm ngoại ngữ
5. `driving_center` — Trung tâm đào tạo lái xe
6. `professional_center` — Trung tâm đào tạo nghiệp vụ
7. `corporate_trainer` — Doanh nghiệp đào tạo
8. `independent_instructor` — Giảng viên độc lập
9. `tutor` — Gia sư
10. `online_provider` — Đơn vị đào tạo trực tuyến
11. `talent_center` — Trung tâm năng khiếu / thể thao / nghệ thuật
12. `safety_trainer` — Đơn vị huấn luyện an toàn bắt buộc

*(Giữ tương thích ngược 2 khóa V7 cũ: `school`, `instructor_tutor`.)*

## 2. Quy trình Onboarding đối tác thực tế
```
Partner Registration (/doi-tac)
  → submitted / pending_review
  → Admin CMS → Hàng đợi đối tác (partner_queue)
  → Request Additional Docs (nếu thiếu)
  → Verification Review
  → Approve & Link institutionId (Tạo/liên kết đơn vị đào tạo)
  → workspace_active (Mở khóa Partner Workspace Pro)
```
- Mỗi hồ sơ lưu mã yêu cầu, ghi chú xét duyệt và **lịch sử trạng thái (`history[]`)**.
- Đối tác **không thể tự duyệt** hồ sơ hoặc tự gán `managedInstitutionId` phía client (bị chặn cả ở UI lẫn `firestore.rules`).
- Khi ở **Sandbox Mode** (chưa đăng nhập/chưa có kết nối Firestore), giao diện ghi rõ dữ liệu chỉ lưu cục bộ để xem trước, **không gửi tới ban quản trị**.

## 3. Partner Workspace Pro (14 module, mở khóa khi có `managedInstitutionId`)
Sau khi hồ sơ được liên kết `institutionId` và kích hoạt `workspace_active`, đối tác mở được không gian quản trị theo đúng tenant:
- Quản lý hồ sơ tổ chức, chi nhánh, chương trình, lớp khai giảng, giảng viên/tài nguyên.
- **CRM tuyển sinh 9 giai đoạn (`PartnerCrmStage`):** `new_lead` → `contacted` → `qualified` → `consultation` → `trial_class` → `application` → `enrollment` → `learning` → `completed`.
- **Unified Education Booking Engine** nhúng trực tiếp (`EducationBookingEnginePanel.tsx`) để xác nhận, dời lịch, hoàn thành hoặc hủy lịch hẹn.
- **Hộp thư RFQ đối tác** (`EducationRequestMarketplaceHub.tsx`) để xem nhu cầu học tập công khai và gửi đề xuất/báo giá riêng cho từng học viên.
- Rà soát trạng thái dữ liệu, chất lượng hồ sơ và thống kê live trung thực (0 khi chưa có hồ sơ thật).

## 4. Quản trị chất lượng dữ liệu & Nhập CSV an toàn (Admin CMS)
- Tab **Data Quality (`data_quality`)**: kiểm toán khóa học theo **7 trạng thái quản trị**: `reference`, `draft`, `pending_verification`, `verified`, `published`, `expired`, `archived`.
- Công cụ **CSV/TSV Dry-Run Import** (`parseDelimitedImportText`, `validateAndDetectCsvDuplicates`): xem trước cột, kiểm tra thiếu trường bắt buộc/học phí không hợp lệ và phát hiện trùng lặp — **không tự động ghi vào production**.
- Tab **Trust Center (`trust_center`)**: chấm minh bạch 8 tiêu chí độc lập với gói trả phí.
- Tab **Commercial (`commercial`)**: theo dõi 8 cờ thương mại hóa đang khóa cứng `false`.
