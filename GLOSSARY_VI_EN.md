# Từ điển Thuật ngữ Chuẩn VI ↔ EN — Học Hành Asia (`v14.0.0-rc1`)

Từ điển này là quy chuẩn bắt buộc cho toàn bộ giao diện, tài liệu, thông báo hệ thống, xuất báo cáo và API AI của **Học Hành Asia**.

- **VI (mặc định):** Thuần tiếng Việt chuẩn mực, tránh pha trộn tiếng Anh khi đã có thuật ngữ tiếng Việt rõ ràng.
- **EN:** Thuần tiếng Anh tự nhiên, không rò rỉ tiếng Việt ở các nhãn giao diện, thông báo, lỗi hoặc báo cáo.

## 1. Bảng thuật ngữ nghiệp vụ & giao diện bắt buộc

| Khái niệm gốc / không pha trộn | Chuẩn tiếng Việt (`vi`) | Chuẩn tiếng Anh (`en`) |
| --- | --- | --- |
| Dashboard | Tổng quan | Overview |
| Workspace | Không gian làm việc | Workspace |
| Sandbox | Môi trường thử nghiệm | Test environment |
| Staging | Môi trường kiểm thử | Staging environment |
| Workshop | Hội thảo | Workshop |
| Booking | Đặt lịch | Booking |
| Marketplace | Sàn kết nối | Marketplace |
| Partner | Đối tác | Partner |
| Learning Passport | Hồ sơ học tập | Learning Passport |
| Verified | Đã xác minh | Verified |
| Pending | Đang chờ xử lý | Pending |
| Approved | Đã phê duyệt | Approved |
| Rejected | Đã từ chối | Rejected |
| Cancelled | Đã hủy | Cancelled |
| Completed | Đã hoàn thành | Completed |
| Lead | Khách hàng tiềm năng | Lead |
| Subscription | Phí thuê bao | Subscription |
| Data Analytics | Phân tích dữ liệu | Data Analytics |
| E-commerce | Thương mại điện tử | E-commerce |
| Onboarding | Tiếp nhận và hướng dẫn | Onboarding |
| Reference | Tham khảo | Reference |
| Enrollment | Tuyển sinh / Ghi danh | Enrollment |
| Tuition | Học phí | Tuition |
| Certificate | Chứng chỉ | Certificate |
| Request for Quote (RFQ) | Yêu cầu báo giá | Request for Quote |
| Retry | Thử lại | Retry |
| Filter | Bộ lọc | Filter |
| Sort | Sắp xếp | Sort |

## 2. Danh sách ngoại lệ được phép giữ nguyên

Các nhóm sau **không bị coi là lỗi pha trộn ngôn ngữ**:
1. **Tên thương hiệu & sản phẩm riêng:** `Học Hành Asia`, `ThôngTinHọcHành`, `ViecAI`, `NEXO ERP`, `VinaOffice`, `ROAR Coffee`, `PayOS`, `Upstash Redis`, `Google`, `OpenStreetMap`, `Leaflet`.
2. **Tên riêng địa danh & cơ sở đào tạo Việt Nam:** `Hà Nội`, `TP.HCM`, `Đà Nẵng`, `Cần Thơ`, `Bách khoa`, v.v.
3. **Chứng chỉ & chuẩn quốc tế:** `IELTS`, `TOEIC`, `TOEFL`, `CEFR`, `VSTEP`, `HSK`, `JLPT`, `TOPIK`, `PMP`, `CFA`, `ACCA`, `AWS`, `MOS`, `IC3`, `GPA`, `SQL`, `Python`, `Power BI`, `UI/UX`, `ERP`, `CRM`, `B2B`, `MBA`, `STEM`, `STEAM`, `GPLX`, `A1`, `B1`, `C1`.
4. **Ký hiệu & mã kỹ thuật:** `HH01–HH16`, `API`, `GPS`, `QR`, `PDF`, `CSV`, `JSON`, `ICS`, `ROI`, `URL`, `UID`, `ID`, `RBAC`, `SEO`, `HTML`, `CMS`, `LMS`, `ICT`, `GMT+7`, `VND`, `AI`, `404`.
5. **Nội dung học ngoại ngữ & ví dụ chuyên môn:** thuật ngữ nằm trong bài giảng/bài thi luyện tiếng Anh, tiếng Trung, tiếng Nhật, tiếng Hàn hoặc thuật ngữ kỹ thuật chuyên ngành.
6. **Dữ liệu gốc do người dùng/đối tác nhập:** giữ nguyên bản gốc theo quy định nghiệp vụ; với dữ liệu master do đối tác đăng tải chưa có bản dịch EN, hệ thống hiển thị thông báo tiếng Anh *"English translation is not yet available."* thay vì âm thầm hiển thị tiếng Việt.

## 3. Quy ước định dạng theo ngôn ngữ (`Intl`, múi giờ `Asia/Ho_Chi_Minh`)

| Loại dữ liệu | Tiếng Việt (`vi`) | Tiếng Anh (`en`) |
| --- | --- | --- |
| Ngày tháng | `dd/mm/yyyy` (vd: `26/12/2026`) | `dd MMM yyyy` (vd: `26 Dec 2026`) |
| Giờ | 24 giờ (vd: `14:30`) | 24 giờ (vd: `14:30`) |
| Tiền tệ (không tự quy đổi) | `1.500.000 ₫` | `VND 1,500,000` |
| Số phân cách | `1.250` (`vi-VN`) | `1,250` (`en-US`) |
