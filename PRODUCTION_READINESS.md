# Production Readiness Checklist — Học Hành Asia (`v7.0.0-rc1`)

Đánh giá trung thực theo **6 nhóm trạng thái bắt buộc** trước khi chuyển sang production thương mại.

---

## 1. Đã triển khai (Implemented)
- Hợp nhất backend dùng chung `src/server/sharedHandlers.ts` cho Express (`server.ts`) và 9 Vercel Serverless Functions (`api/**`).
- Security headers Express (`nosniff`, `Referrer-Policy`, `X-Robots-Tag: noindex, nofollow` trên `/cms`, `/api/*`, `/ho-so-hoc-tap`).
- `DynamicAcademyShell` cho Vocational/Professional/Certification; Driving Academy Pro (`bookingKind`, giảng viên, xe tập, ngày hợp lệ giờ VN); đơn vị hành chính có phiên bản (`2026.1-vn-ref`).
- Partner Portal (`/doi-tac`), Marketplace 360 8-stage flow tracker, Education Request Marketplace (`/dang-nhu-cau`), AI Career Intelligence (10 chế độ + rule-based fallback), Learning Passport 360 Pro (4 adapter gồm **ROAR Coffee**).
- Mega Menu, copy tìm kiếm `"Bạn muốn học gì hôm nay?"`, routing `#/` cũ, song ngữ VI/EN, `google-site-verification` (count = 1).
- Rules + blueprint + composite indexes cho 3 collection mới (`educationRequests`, `educationProposals`, `partnerApplications`) và tách chunk Vite.

## 2. Đã kiểm thử & Đạt (Tested & Passed)
- `npm test`: **24/24 pass** (0 fail, 0 skipped).
- `npx eslint firestore.rules`: **exit 0**.
- `npm run lint` (`tsc --noEmit`): **0 lỗi**.
- `npm run build` (`vite build`): **PASS**, entry chunk `760.73 kB` (gzip `158.88 kB`), giảm **130.63 kB raw / 39.81 kB gzip** so với `v6.0.0-rc1`.
- Live `curl` smoke tests trên Express (`http://127.0.0.1:3000`): pass cho `/api/catalog/time`, `/api/v6/taxonomy`, `/api/partner/check-entitlement` (valid 200 & invalid 400), `/api/ai/learning-navigator` (400 thiếu consent & 200 có consent), `/api/ai/natural-search` (200), `/api/ai/skill-gap` (400 validation), `/api/ai/mock-interview` (504 timeout guard), `/api/nonexistent` (404), `/robots.txt`, `/sitemap.xml` và các security headers.

## 3. Đã triển khai nhưng chưa kiểm chứng thực tế (Implemented but Unverified)
- Thực thi 9 Vercel Serverless Functions trên **môi trường Vercel staging thật**.
- Kiểm thử E2E Firestore 2 phiên (học viên ↔ trường ↔ quản trị viên) và quy trình tạo yêu cầu → báo giá → duyệt đánh giá xác thực.
- Đối soát số lượng khóa học/đơn vị đào tạo trên dự án Firebase production.
- Kiểm thử luồng `rule_based_fallback` trực tiếp trên HTTP khi `GEMINI_API_KEY` để trống (container hiện có `aiConfigured: true`).
- Rà soát UX/responsive thực tế trên thiết bị di động thật và tốc độ tải Lighthouse.

## 4. Chỉ ở chế độ Sandbox (Sandbox Only)
- 4 adapter hệ sinh thái (**ViecAI**, **NEXO ERP**, **VinaOffice**, **ROAR Coffee**) mới dừng ở mức interface/consent UI, chưa gọi API live bên ngoài.
- Chế độ `showReferenceCatalog = true` đang mở tạm để xem trước toàn bộ danh mục tham khảo (`229` khóa học, `70` đơn vị đào tạo) kèm nhãn cảnh báo.
- 3 gói đối tác (`Partner Basic`, `Partner Pro`, `Partner Enterprise`) đều đặt `billingActive: false`.
- Rate limiting đang là in-memory trên từng process/instance.

## 5. Bị chặn bởi môi trường (Blocked)
- **`NO_JAVA`:** thiếu Java 21 nên không chạy được `npm run test:rules` trên live Firestore Emulator.
- **`NO_GIT`:** workspace không có thư mục `.git` nên không tạo nhánh/commit trong sandbox.

## 6. Chờ kích hoạt thương mại trong tương lai (Future Commercial Activation)
- **`livePaymentsEnabled: false`** — chưa tích hợp cổng thanh toán, xuất hóa đơn, đối soát hoa hồng hay thu phí lead/subscription.
- Chưa kết nối chính thức API xác minh chứng chỉ cơ quan nhà nước hoặc đề thi sát hạch lái xe chính thức.
- Khi chuyển production: tắt chế độ preview mặc định (`showReferenceCatalog = false` khi live data sẵn sàng), nâng cấp rate limiter sang Redis/KV, chạy full emulator rules test trên CI có Java 21, và hoàn tất DPA/bảo mật cho từng adapter đối tác.
