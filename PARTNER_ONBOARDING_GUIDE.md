# Partner Onboarding Guide — Học Hành Asia (`v10.0.0-rc1`)

> Hướng dẫn quy trình tích hợp & vận hành đối tác đào tạo trên phân hệ `/doi-tac` (`PartnerPortalHub.tsx`) và `AdminCms.tsx`. **Không kích hoạt thu phí hay thanh toán thật trong giai đoạn `v10.0.0-rc1` (`billingActive: false`).**

## 1. Phạm vi 12 nhóm đối tác đào tạo
Học Hành Asia sử dụng một kiến trúc đối tác thống nhất ánh xạ lên hệ sinh thái **`HH01–HH16`**:
1. Trường phổ thông & liên cấp (`HH01`)
2. Đại học / Cao đẳng (`HH02`)
3. Trung tâm đào tạo & sát hạch lái xe (`HH03`)
4. Trường nghề & kỹ thuật thực hành (`HH04`)
5. Học viện nghiệp vụ chuyên môn (`HH05`)
6. Đơn vị đào tạo dịch vụ / nhà hàng / khách sạn / làm đẹp (`HH06`)
7. Trung tâm công nghệ & kỹ năng số (`HH07`)
8. Trung tâm ngoại ngữ (`HH08`)
9. Tổ chức luyện thi & khảo thí chứng chỉ (`HH09`)
10. Học viện kinh doanh & quản trị (`HH10`)
11. Giáo dục trẻ em & năng khiếu (`HH11`) / Kỹ năng sống (`HH12`)
12. Tư vấn du học, nghề nghiệp toàn cầu, đào tạo doanh nghiệp & workshop (`HH13–HH16`)

## 2. Quy trình 10 bước chuẩn (Registration → Outcome)
```text
1. Registration       → Đối tác gửi hồ sơ tại /doi-tac (partnerApplications)
2. Verification       → super_admin/editor kiểm tra pháp lý & gắn institutionId
3. Profile            → Hoàn thiện thông tin cơ sở, địa chỉ, hotline, officialSourceUrl
4. Program            → Tạo khóa học nháp (draft; không tự gắn verified)
5. Moderation         → Admin đối chiếu học phí, thời lượng, chứng chỉ, hạn tuyển sinh
6. Publish            → Chuyển trạng thái approved + verified (nếu đủ nguồn chính thức)
7. RFQ                → Nhận yêu cầu tư vấn công khai (chỉ thấy dữ liệu không nhạy cảm)
8. Consultation       → Gửi báo giá & trao đổi; chỉ xem liên hệ riêng khi học viên cấp consent
9. Enrollment         → Đặt lịch tư vấn / giữ chỗ qua Booking Engine (khóa bucket 30 phút atomic)
10. Outcome           → Cập nhật trạng thái hoàn tất / hủy & đối soát trong Pilot Ops Center
```

## 3. Chính sách chống tự xác minh & phân quyền bảo mật
- **Anti-self-verification:** tài khoản `school_manager` / đối tác **không được phép** tự chuyển `verificationStatus` sang `'verified'` trên `institutions`, `courses`, `partnerApplications`, hay `educationOpportunities` (bị chặn cứng bởi `firestore.rules`).
- **Quyền riêng tư RFQ:** liên hệ cá nhân tách riêng tại `requestPrivateContacts`. Học viên có thể cấp hoặc thu hồi `contactConsentShared` bất kỳ lúc nào qua `updatePrivateContactConsentRepo()`.
- **Draft-from-public-source policy:** dữ liệu nhập từ nguồn công khai chỉ được lưu ở trạng thái `reference` / `draft` với nhãn rõ ràng, tuyệt đối không gắn nhãn "Đối tác chính thức" cho đến khi có xác nhận và hồ sơ pháp lý từ đơn vị đào tạo.

## 4. Checklist onboarding trước khi mở pilot thực tế
- [ ] Giấy phép hoạt động / đăng ký kinh doanh / quyết định thành lập hợp lệ
- [ ] Thông tin người đại diện & email liên hệ nghiệp vụ xác minh được
- [ ] Ít nhất 1 `officialSourceUrl` còn hoạt động cho từng khóa học dự kiến mở
- [ ] Xác nhận minh bạch học phí, khoản phụ thu (đặc biệt với đào tạo lái xe), lịch khai giảng & điều kiện đầu vào
- [ ] Đã đọc & đồng ý quy tắc xử lý RFQ, không spam học viên, tôn trọng quyền thu hồi consent
- [ ] Đã gán đúng `institutionId` và kiểm thử vai trò `school_manager` (chỉ thấy đúng dữ liệu của đơn vị mình)
