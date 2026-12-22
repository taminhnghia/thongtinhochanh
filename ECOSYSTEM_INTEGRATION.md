# Ecosystem Integration Specification — Học Hành Asia (`v7.0.0-rc1`)

> **Trạng thái tổng thể:** Các adapter dưới đây đang ở chế độ **contract/interface sẵn sàng tích hợp (sandbox only)** — chưa kết nối API production của hệ thống bên ngoài và luôn yêu cầu sự đồng ý rõ ràng từ người dùng trước khi chia sẻ bất kỳ trường dữ liệu nào.

---

## 1. Danh sách 4 hệ thống tích hợp (`ECOSYSTEM_INTEGRATION_ADAPTERS`)

| ID | Hệ thống | Vai trò dự kiến | Đồng ý người dùng | Trạng thái `v7.0.0-rc1` |
| --- | --- | --- | --- | --- |
| `viecai` | **ViecAI** | Đồng bộ hồ sơ kỹ năng/chứng chỉ nền tảng để gợi ý việc làm phù hợp | `requiresUserConsent: true` | Sandbox adapter (chưa gọi API live) |
| `nexo-erp` | **NEXO ERP** | Đồng bộ lớp học nội bộ, ngân sách đào tạo doanh nghiệp (`HH15`) và báo cáo hoàn thành | `requiresUserConsent: true` | Sandbox adapter (chưa gọi API live) |
| `vinaoffice` | **VinaOffice** | Lưu trữ/chia sẻ hồ sơ học tập, biên bản đánh giá và chứng từ nội bộ | `requiresUserConsent: true` | Sandbox adapter (chưa gọi API live) |
| `roar-coffee` | **ROAR Coffee** | Liên kết chương trình đào tạo pha chế/barista, rang cà phê, vận hành F&B và cơ hội thực tập | `requiresUserConsent: true` | Sandbox adapter (mới thêm ở V6.4) |

Nguồn khai báo: `src/data/v6EcosystemData.ts` và kiểu dữ liệu `src/types/education.ts` (`IntegrationAdapterStatus`) / `src/types/v7Types.ts` (`EcosystemAdapterDescriptor`).

---

## 2. Nguyên tắc bảo mật & đồng ý chia sẻ (Consent-First)

1. **Opt-in theo từng hệ thống:** mặc định không có dữ liệu nào được gửi sang `ViecAI`, `NEXO ERP`, `VinaOffice` hoặc `ROAR Coffee`.
2. **Minh bạch nguồn chứng chỉ:** `Learning Passport 360` luôn tách rõ:
   - `self_declared` (học viên tự khai báo)
   - `verified_platform` (chứng chỉ/ghi nhận do đơn vị trong hệ thống cấp và đã đối soát)
   - `reference` (dữ liệu mẫu/tham khảo)
3. **Thu hồi quyền chia sẻ (Revocation):** người dùng có thể tắt/thu hồi chia sẻ bất kỳ lúc nào; các yêu cầu chia sẻ không gắn quyền đọc rộng trên Firestore.
4. **Không lộ khóa API ở client:** nếu bật tích hợp thực trong tương lai, toàn bộ token/secret/webhook signature phải đặt ở backend (`process.env.*`), xác thực bằng HTTPS + HMAC/OAuth2 phía máy chủ.

---

## 3. Cơ chế dự phòng (Fallback) khi dịch vụ ngoài không khả dụng

- **Khi adapter ngoài chưa cấu hình / lỗi mạng / timeout:** giao diện hiển thị rõ trạng thái sandbox/tạm ngưng kết nối, **không tạo dữ liệu đồng bộ giả**, **không báo thành công giả**.
- **Với phân hệ AI phía máy chủ (`/api/ai/*`):**
  - Nếu `GEMINI_API_KEY` chưa được cấu hình hoặc dịch vụ AI gặp lỗi/timeout, `/api/ai/learning-navigator` trả về kế hoạch khung theo quy tắc (`mode: 'rule_based_fallback'`, `aiAvailable: false`) và UI gắn nhãn rõ **`Khung theo quy tắc (không dùng AI)`**.

---

## 4. Cờ tính năng & Lộ trình kích hoạt

- `livePaymentsEnabled`: luôn bị khóa **`false`**.
- Toàn bộ cờ doanh thu/thương mại hóa (`commission`, `leadFee`, `partnerSubscription`, `sponsoredListing`, `premiumLearning`, …) mặc định `enabled: false`.
- **Điều kiện trước khi mở kết nối live với từng đối tác:**
  1. Ký thỏa thuận chia sẻ dữ liệu & quyền riêng tư (DPA/NDA).
  2. Cấu hình biến môi trường webhook/API key ở server Vercel hoặc Cloud Run.
  3. Hoàn tất kiểm thử staging end-to-end (timeout, retry an toàn, thu hồi quyền).
  4. Triển khai audit log phía máy chủ cho mỗi sự kiện đồng bộ.
