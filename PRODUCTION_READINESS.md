# Production Readiness Checklist — Học Hành Asia (`v8.0.0-rc1`)

Báo cáo trung thực theo **6 nhóm trạng thái bắt buộc** trước khi triển khai thương mại hóa.

---

## 1. Đã triển khai (Implemented)
- Connected/Sandbox repository layer (`src/services/connectedMarketplaceService.ts`, `src/types/v8Types.ts`, `src/utils/dataQuality.ts`) tách bạch chế độ lưu cục bộ vs Firestore, không tự động upload `localStorage`.
- Connected Partner Onboarding (12 loại hình +2 legacy, lịch sử xét duyệt) và gated Partner Workspace Pro (14 module, CRM 9 giai đoạn, nhúng Booking Engine) chỉ mở khi có `managedInstitutionId`.
- Two-way Education RFQ Marketplace (9 loại nhu cầu, tách `requestPrivateContacts` khỏi `educationRequests` công khai, hộp thư đối tác, báo giá thật, học viên chấp nhận/sửa/từ chối, cooldown 15s, cờ phản ánh).
- Unified Education Booking Engine (10 loại lịch hẹn, 7 loại tài nguyên, Firestore `runTransaction` + `resourceLocks` chống double-booking).
- Learning Wallet (sandbox planning tool 8 hạng mục) & Skill Graph trong `/ho-so-hoc-tap`; nối `DrivingAcademyHub` vào repository chung.
- 4 tab Admin CMS mới: `partner_queue`, `data_quality` (7 trạng thái + CSV dry-run), `trust_center` (8 tiêu chí độc lập gói trả phí), `commercial` (8 cờ billing khóa `false`).
- Mega Menu 8 nhóm hệ sinh thái tiếng Việt; sửa lỗi `isStaffOrAbove()` trong `firestore.rules`; nâng cấp rules lên **25 collections** & **19 composite indexes**.
- Đồng bộ `APP_RELEASE_TAG` / `APP_VERSION` = **`v8.0.0-rc1`** và hoàn thiện bộ **11 tài liệu kỹ thuật**.

## 2. Đã kiểm thử và đạt (Tested & Passed)
- `npm test`: **26/26 pass** (0 fail, 0 skipped, 2274.37 ms).
- `npx eslint firestore.rules`: **exit 0**.
- `compile_applet`: **Build succeeded**.
- `lint_applet` (`tsc --noEmit`): **0 lỗi**.
- `npm run build` (`vite build`): **PASS** (`1769 modules`, `2.01s`, entry chunk `795.94 kB` / gzip `168.36 kB`).
- Live `curl` smoke tests trên Express (`http://127.0.0.1:3000`): xác nhận `/api/v6/taxonomy` (`version: "v8.0.0-rc1"`, 16 nhóm ngành, `livePaymentsEnabled: false`), `/api/catalog/time` (`200`), `/api/partner/check-entitlement` (`200`, `billingActive: false`), `/robots.txt` (`Disallow: /ho-so-hoc-tap`), `/sitemap.xml` (`/lai-xe`, `/dang-nhu-cau`, `/doi-tac`).
- `index.html`: giữ nguyên đúng `1` thẻ `google-site-verification`.

## 3. Đã triển khai nhưng chưa kiểm chứng (Implemented but Unverified)
- Thực thi 9 Vercel Serverless Functions trên **URL Vercel staging thực tế**.
- Kiểm thử E2E Firestore 2 trình duyệt/phiên (học viên ↔ đối tác ↔ admin) cho RFQ, `requestPrivateContacts`, `resourceLocks` collision và Partner Onboarding.
- Đối soát số lượng khóa học/đơn vị đào tạo trên dự án Firebase production.
- Chạy nhánh `rule_based_fallback` trực tiếp qua HTTP khi `GEMINI_API_KEY` trống (container hiện có `aiConfigured: true`).
- Rà soát responsive di động thực tế và Lighthouse score.

## 4. Chỉ ở chế độ Sandbox (Sandbox Only)
- 4 adapter hệ sinh thái (**ViecAI**, **NEXO ERP**, **VinaOffice**, **ROAR Coffee**).
- **Learning Wallet** (`LearningWalletPanel.tsx` / `learningWalletItems`) chỉ lập kế hoạch ngân sách học tập, **không phải ví điện tử**.
- **CSV/TSV Import** trong Data Quality Center chỉ chạy **dry-run** kiểm tra/chống trùng lặp, không tự ghi production.
- Chế độ xem tạm `showReferenceCatalog = true` (`229` khóa học, `70` đơn vị đào tạo tham khảo).
- 3 gói đối tác (`partner_basic`, `partner_pro`, `partner_enterprise`) đều khóa `billingActive: false`.
- Rate limiter đang là in-memory trên từng instance.

## 5. Bị chặn bởi môi trường (Blocked)
- **`NO_JAVA`:** thiếu Java 21 nên không chạy được `npm run test:rules` trên live Firestore Emulator.
- **`NO_GIT`:** workspace không có thư mục `.git`.

## 6. Chờ kích hoạt thương mại trong tương lai (Future Commercial Activation)
- **Tất cả 8 cờ thanh toán/thương mại khóa `false`** (`livePaymentsEnabled`, `subscriptionBillingEnabled`, `commissionEnabled`, `leadBillingEnabled`, `premiumListingEnabled`, `partnerAdsEnabled`, `aiPremiumEnabled`, `corporateBillingEnabled`).
- Chưa kết nối cổng thanh toán, hóa đơn điện tử, Redis/KV rate limiter, hoặc API xác minh chính thức từ cơ quan nhà nước / sát hạch lái xe.
- Xem lộ trình mở khóa tại `COMMERCIAL_ACTIVATION.md`.
