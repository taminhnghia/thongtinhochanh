# Upgrade Report — Học Hành Asia (`v6.0.0-rc1` → `v7.0.0-rc1`)

**Ngày báo cáo:** 2026-12-22  
**Nền tảng nguồn:** `v6.0.0-rc1`  
**Phiên bản mới:** `v7.0.0-rc1`  
**Nguyên tắc thực hiện:** Nâng cấp trực tiếp, không xóa dữ liệu, không tạo module trùng lặp, giữ nguyên VI/EN, `#/` routing cũ, `google-site-verification`, chế độ xem tạm dữ liệu tham khảo (`showReferenceCatalog = true`) và khóa thanh toán (`livePaymentsEnabled = false`).

---

## 1. Tóm tắt kiến trúc đã nâng cấp
1. **Shared Backend & Vercel Parity (V6.1):** gom toàn bộ logic xử lý 7 API + `/sitemap.xml` + `/robots.txt` vào `src/server/sharedHandlers.ts`, tái sử dụng bởi `server.ts` và 9 thin wrappers trong `api/`.
2. **Dynamic Academy Engine (V6.2):** chuẩn hóa ngày theo múi giờ Việt Nam (`src/utils/vnDateTime.ts`), đơn vị hành chính có phiên bản (`2026.1-vn-ref`), đưa Vocational / Professional / Certification lên `DynamicAcademyShell`; nâng cấp Driving Academy Pro (phân loại `bookingKind`, giảng viên, xe tập).
3. **Partner Portal & Request Marketplace (V6.3–V6.5):** bổ sung `/doi-tac` (6 loại hình, 3 gói sandbox, cô lập tenant), `MarketplaceFlowTracker` (8 giai đoạn + cổng duyệt đánh giá xác thực) và `/dang-nhu-cau` (5 mẫu, chống spam 15 giây, công tắc đồng ý chia sẻ liên hệ, báo cáo phản ánh).
4. **AI Career Intelligence & Passport 360 Pro (V6.4):** mở rộng lên 10 chế độ định hướng với fallback quy tắc minh bạch và thêm adapter thứ 4 **ROAR Coffee**.
5. **Security Rules & Bundle Optimization (V7.0):** thêm 3 collection (`educationRequests`, `educationProposals`, `partnerApplications`) vào `firestore.rules`, `firestore.indexes.json` và `firebase-blueprint.json`; tách chunk dữ liệu trong `vite.config.ts`.

---

## 2. Hiệu quả tối ưu Bundle (`vite build`)
| Chỉ số | `v6.0.0-rc1` | `v7.0.0-rc1` | Thay đổi |
| --- | --- | --- | --- |
| Entry chunk `index-*.js` (raw) | `891.36 kB` | **`760.73 kB`** | **-130.63 kB (-14.7%)** |
| Entry chunk `index-*.js` (gzip) | `198.69 kB` | **`158.88 kB`** | **-39.81 kB (-20.0%)** |

Các chunk tách riêng mới: `data-v6-ecosystem` (`47.31 kB`), `data-career-market` (`55.62 kB`), `data-library-books` (`46.65 kB`), `data-learning-suite` (`33.38 kB`), `DynamicAcademyShell` (`8.70 kB`), `PartnerPortalHub` (`15.70 kB`), `EducationRequestMarketplaceHub` (`16.78 kB`).

---

## 3. Khắc phục kỹ thuật phát hiện trong quá trình xác minh
- Khắc phục 8 lỗi TypeScript trong `src/App.tsx` khi nối `DynamicAcademyShell` (`onToggleCompare`, `compareCourseIds`) và `PartnerPortalHub` (`effectiveRole.managedInstitutionId`, điều kiện nhân sự CMS).
- Xác nhận sửa triệt để thứ tự `ALL /api/*` trong `server.ts` (không còn che `/api/v6/taxonomy`, `/api/ai/*` hoặc `/api/partner/check-entitlement`).
- Xác nhận cơ chế timeout 25s hoạt động thật: `POST /api/ai/mock-interview` trả JSON HTTP `504` gọn gàng khi dịch vụ AI phản hồi chậm.

---

## 4. Hạng mục bị chặn bởi môi trường & chưa kiểm chứng
- **`NO_JAVA`:** không chạy được live Firestore Emulator (`npm run test:rules`) trong container hiện tại.
- **`NO_GIT`:** workspace không có `.git`, không thể tạo branch/commit trong sandbox.
- **Vercel Staging:** các function trong `api/` chưa được deploy & smoke-test trên một URL Vercel staging thực tế.
