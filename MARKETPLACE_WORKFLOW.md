# Marketplace Workflow — Học Hành Asia (`v8.0.0-rc1`)

## 1. Luồng Education RFQ Marketplace hai chiều (`/dang-nhu-cau`)
Nền tảng hỗ trợ **9 loại nhu cầu học tập (`EducationRequestKind`)**:
1. `individual` — Cá nhân tự học
2. `group` — Nhóm học chung
3. `corporate` — Đào tạo doanh nghiệp
4. `vocational` — Học nghề kỹ thuật
5. `driving` — Học lái xe
6. `tutor` — Gia sư kèm riêng
7. `certification` — Luyện thi / cấp chứng chỉ
8. `career_switch` — Chuyển đổi nghề nghiệp
9. `business_launch` — Học để kinh doanh / mở tiệm

### Tách dữ liệu công khai và liên hệ riêng tư
- **`educationRequests` (metadata công khai):** loại nhu cầu, lĩnh vực, khu vực, hình thức, ngân sách dự kiến, mô tả chung, trạng thái (`open` / `matched` / `closed` / `flagged`) và cờ `contactConsentShared`. Không lưu số điện thoại/email trực tiếp ở bản ghi công khai.
- **`requestPrivateContacts` (tách riêng):** SĐT, email, ghi chú liên hệ chỉ lưu ở collection tách biệt. Hàm `readPrivateContactIfConsented()` và `firestore.rules` chỉ cho phép chủ sở hữu, admin/editor, hoặc đối tác đủ điều kiện đọc khi người học chủ động bật đồng ý chia sẻ.

### Quy trình xử lý đầu-cuối
1. Học viên tạo nhu cầu (chống spam bằng cooldown 15 giây phía client, rõ nhãn **Connected** hoặc **Sandbox**).
2. Đối tác có `managedInstitutionId` hợp lệ mở **Hộp thư RFQ đối tác** trong `EducationRequestMarketplaceHub.tsx` và gửi đề xuất/báo giá thật (`educationProposals`).
3. Hệ thống cô lập đề xuất: đối tác B **không xem được** đề xuất của đối tác A.
4. Học viên nhận đề xuất và thực hiện 1 trong 3 hành động: **Chấp nhận (`accepted`)**, **Yêu cầu điều chỉnh (`revision_requested`)**, hoặc **Từ chối (`declined`)**.
5. Mọi người dùng có thể gắn cờ phản ánh/khiếu nại (`flagEducationRequestRepo`) nếu nhu cầu có dấu hiệu vi phạm.

## 2. Luồng Đặt lịch hợp nhất (Unified Education Booking Engine)
- Hỗ trợ **10 loại lịch hẹn** (`consultation`, `trial_class`, `individual_class`, `group_class`, `driving_practice`, `vocational_practice`, `workshop`, `campus_visit`, `entrance_interview`, `aptitude_test`) trên **7 loại tài nguyên** (`instructor`, `teacher`, `classroom`, `practice_lab`, `driving_vehicle`, `equipment`, `seat_pool`).
- Vòng đời trạng thái: `requested` → `confirmed` / `rescheduled` → `completed` / `cancelled`.
- Ở **Connected Mode**, `createTransactionalBookingRepo()` thực thi **Firestore `runTransaction`** với khóa `resourceLocks/{buildResourceLockId(...)}` để ngăn chặn **double-booking** khi hai người cùng đặt một tài nguyên/khung giờ.
- Người học không được tự đổi trạng thái booking sang `confirmed`; chỉ đối tác đúng `institutionId` hoặc admin/editor mới xác nhận.

## 3. Marketplace 360 & Cổng đánh giá xác thực (8 giai đoạn)
- `MarketplaceFlowTracker.tsx` theo dõi hành trình khép kín 8 giai đoạn từ khám phá → tư vấn → học thử → đăng ký → nhập học → học tập → hoàn thành → đánh giá.
- Hàm `canSubmitVerifiedReview(stage)` chỉ mở nút đánh giá **Đã xác minh** khi học viên đạt giai đoạn học/hoàn thành hợp lệ; **không có dữ liệu đánh giá giả lập**.

## 4. Trust Center (8 tiêu chí minh bạch)
Đánh giá trong `src/utils/dataQuality.ts` (`evaluateInstitutionTrust`) dựa trên 8 tiêu chí:
1. Hồ sơ pháp lý đã xác minh
2. Thông tin liên hệ đã xác minh
3. Thông tin khóa học đầy đủ
4. Học phí minh bạch
5. Chứng chỉ có nguồn tham chiếu
6. Đánh giá từ học viên đã xác minh
7. Tốc độ phản hồi (đang theo dõi)
8. Lịch sử cập nhật dữ liệu

> **Nguyên tắc bất biến:** Gói trả phí / sandbox Pro / Enterprise **không bao giờ** cộng điểm uy tín hoặc mua được huy hiệu `Verified`.
