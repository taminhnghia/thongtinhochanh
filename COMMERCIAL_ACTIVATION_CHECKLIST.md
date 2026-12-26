# Commercial Activation Checklist — Học Hành Asia (`v10.0.0-rc1`)

> **Trạng thái thương mại hiện tại:** **`LOCKED / DEFERRED`**. Toàn bộ **8 hạng mục thương mại hóa** trong `COMMERCIAL_TIER_BLUEPRINT` (`src/utils/pilotMetrics.ts`) và `firestore.rules` đang bị **khóa cứng `enabled: false` (`livePaymentsEnabled: false`)**. **Tuyệt đối không kích hoạt thu phí hoặc thanh toán thật trong `v10.0.0-rc1`.**

## 1. Danh mục 8 hạng mục thương mại hóa (Tất cả đang `false`)
| # | Hạng mục (Blueprint Item) | Trạng thái | Điều kiện tiên quyết riêng |
| --- | --- | --- | --- |
| 1 | **Basic Partner Tier** (Gói cơ bản miễn phí / giới hạn) | `enabled: false` | Hoàn tất duyệt pháp lý đối tác & quy trình moderation |
| 2 | **Pro Partner Tier** (Workspace Pro, mở rộng hạn mức) | `enabled: false` | Hợp đồng đối tác, chính sách hoàn tiền & xuất hóa đơn VAT |
| 3 | **Enterprise Partner Tier** (Chuỗi nhiều cơ sở, phân quyền) | `enabled: false` | SLA hỗ trợ, tách tenant nghiêm ngặt, đối soát kế toán |
| 4 | **Verified Lead** (Lead/RFQ đã xác minh consent) | `enabled: false` | Cơ chế xác minh số điện thoại/consent hợp pháp & quy định hoàn credit khi lead rác |
| 5 | **Sponsored Listing** (Tin tài trợ tách biệt organic) | `enabled: false` | Nhãn "Tài trợ" minh bạch, không phá vỡ thứ hạng tự nhiên (`partitionOrganicAndSponsored`) |
| 6 | **Booking Commission** (Hoa hồng đặt lịch / ghi danh) | `enabled: false` | Cổng thanh toán được cấp phép, đối soát hủy/hoàn lịch tự động |
| 7 | **Corporate Training** (Đào tạo doanh nghiệp B2B) | `enabled: false` | Hợp đồng B2B, quy trình báo giá & nghiệm thu |
| 8 | **Premium AI** (Tư vấn AI nâng cao theo hạn mức) | `enabled: false` | Rate limiter phân tán (Redis/Upstash KV), kiểm soát chi phí token & cảnh báo quota |

## 2. Điều kiện cổng bắt buộc TRƯỚC KHI mở bất kỳ cờ thương mại nào
1. **Release Gate B (Security) PASS 100%:** chạy `npm run test:rules` trên Firebase Emulator thật qua GitHub Actions (Java 21 + Node 22, không skip).
2. **Release Gate C (E2E) PASS:** kiểm thử 3 phiên độc lập (RFQ, consent revoke, partner onboarding, booking concurrency) không phát hiện lỗi dữ liệu hay rò rỉ chéo tenant.
3. **Release Gate D (Vercel) PASS:** triển khai staging/production ổn định, đo Lighthouse Mobile đạt mục tiêu, chuyển rate limiter sang Redis/Upstash KV.
4. **Release Gate E (Real Data & Pilot) PASS:** hoàn thành mục tiêu pilot đề xuất hoặc được chủ dự án phê duyệt (tham chiếu `PILOT_PLAN_TARGETS`: `30` đơn vị xác minh, `150` khóa học xác minh, `500` người dùng pilot, `100` RFQ thật — **hiện chưa đạt, `isAchieved: false`**).
5. **Pháp lý & Kế toán Việt Nam:** điều khoản dịch vụ, chính sách bảo vệ dữ liệu cá nhân (Nghị định 13/2023/NĐ-CP), quy định thương mại điện tử, tích hợp hóa đơn điện tử và cổng thanh toán hợp pháp (VNPay/MoMo/Stripe/Chuyển khoản đối soát).
6. **Chính sách mở khóa an toàn:** chỉ mở từng cờ theo thứ tự ưu tiên từ server-side / `super_admin` có audit log; **giữ nguyên `enabled: false` trong code client** và luôn có kill-switch tắt nhanh nếu phát sinh sự cố.
