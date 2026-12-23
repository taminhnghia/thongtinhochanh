# Commercial Activation Policy — Học Hành Asia (`v8.0.0-rc1`)

> **Trạng thái hiện tại:** **TẤT CẢ 8 cờ tính năng thương mại đều khóa `false`.** Không phát sinh thu phí, thanh toán thật, xuất hóa đơn, hoa hồng hay quảng cáo trả phí.

## 1. Bảng 8 cờ thương mại hóa (`DEFAULT_COMMERCIAL_FLAGS`)
Được khóa đồng thời ở **code (`src/utils/dataQuality.ts`)**, **API (`/api/v6/taxonomy`, `/api/partner/check-entitlement`)**, **UI (`CommercialActivationPanel.tsx`)** và **bảo mật (`firestore.rules` → `featureFlags`)**:

| Cờ cấu hình | Trạng thái hiện tại | Phạm vi kiểm soát |
| --- | --- | --- |
| `livePaymentsEnabled` | **`false`** | Cổng thanh toán & giao dịch tiền thật |
| `subscriptionBillingEnabled` | **`false`** | Thu phí gói đăng ký đối tác định kỳ |
| `commissionEnabled` | **`false`** | Đối soát & thu hoa hồng tuyển sinh |
| `leadBillingEnabled` | **`false`** | Thu phí theo từng hồ sơ/nhu cầu học viên |
| `premiumListingEnabled` | **`false`** | Gói hiển thị nổi bật có gắn nhãn tài trợ |
| `partnerAdsEnabled` | **`false`** | Quảng cáo tài trợ tách biệt khỏi xếp hạng tự nhiên |
| `aiPremiumEnabled` | **`false`** | Gói tính năng AI nâng cao trả phí |
| `corporateBillingEnabled` | **`false`** | Thanh toán/hợp đồng đào tạo doanh nghiệp |

## 2. Cấu hình bảng giá tham khảo Sandbox (`sandboxPricingConfig`)
Chỉ dùng để mô phỏng giới hạn entitlement và xem trước giao diện — **`billingActive: false`**:
| Gói sandbox | Phí tháng tham khảo | Phí lead tham khảo | Hoa hồng tham khảo |
| --- | --- | --- | --- |
| `partner_basic` | `0 đ` | `0 đ` | `0%` |
| `partner_pro` | `499.000 đ` | `35.000 đ` | `5%` |
| `partner_enterprise` | `1.990.000 đ` | `25.000 đ` | `3%` |

*(Ghi chú: Gói trả phí trong tương lai **không bao giờ** làm tăng điểm Trust Center hoặc mua được huy hiệu `Verified`.)*

## 3. Learning Wallet (Công cụ lập kế hoạch chi phí cá nhân — Sandbox Only)
- `LearningWalletPanel.tsx` / `learningWalletItems` chỉ phục vụ ghi chép **8 hạng mục kế hoạch học tập** (`tuition_planned`, `materials`, `exam_fee`, `travel`, `practice_fee`, `scholarship_offset`, `employer_support`, `actual_spent`).
- **Không phải ví điện tử**, không nạp/rút tiền, không liên kết thẻ hoặc tài khoản ngân hàng.

## 4. Điều kiện tiên quyết trước khi bật bất kỳ cờ thương mại nào
1. Vượt qua toàn bộ kiểm thử `npm run test:rules` trên Firestore Emulator (yêu cầu môi trường có Java 21).
2. Triển khai và kiểm thử end-to-end trên URL **Vercel Staging** thật (9 API serverless + SEO headers + error paths).
3. Chuyển rate limiter từ in-memory sang **Upstash Redis / Vercel KV**.
4. Hoàn tất kết nối cổng thanh toán được cấp phép, hóa đơn điện tử, quy trình hoàn tiền/đối soát và chính sách pháp lý/DPA.
5. Kiểm tra tắt chế độ dữ liệu tham khảo mặc định (`showReferenceCatalog = false`) khi dữ liệu thật từ đối tác đã sẵn sàng.
6. Thực hiện đánh giá bảo mật, kiểm soát truy cập & mở khóa có kiểm soát từng cờ một trong `firestore.rules` và `src/utils/dataQuality.ts`.
