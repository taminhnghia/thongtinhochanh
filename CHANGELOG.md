# Changelog — Học Hành Asia

## `v7.0.0-rc1` (2026-12-22) — Nâng cấp V6.1–V7.0: Backend Parity, Dynamic Academy, Partner Portal, Request Marketplace & Ecosystem

### V6.1 — Vercel & Express Shared Backend Parity (P0)
- Hợp nhất toàn bộ logic API và SEO vào `src/server/sharedHandlers.ts` (sliding-window rate limit, timeout 25s, validate input, consent guard, `GEMINI_API_KEY` server-only, fallback quy tắc minh bạch).
- Bổ sung 9 Vercel Serverless Functions mỏng tại `api/` đồng bộ hoàn toàn với Express `server.ts`: `/api/catalog/time`, `/api/v6/taxonomy`, `/api/ai/learning-navigator`, `/api/ai/natural-search`, `/api/ai/skill-gap`, `/api/ai/mock-interview`, `/api/partner/check-entitlement`, `/sitemap.xml`, `/robots.txt` (kèm rewrites trong `vercel.json`).
- Khắc phục triệt để thứ tự catch-all `ALL /api/*` trong `server.ts`; thêm header bảo mật (`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`) và `X-Robots-Tag: noindex, nofollow` cho `/cms`, `/api/*`, `/ho-so-hoc-tap`.

### V6.2 — Master Data V2 & Dynamic Academy Engine
- Thêm `src/utils/vnDateTime.ts` xử lý ngày hợp lệ theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`) và `src/data/adminDivisions.ts` (`2026.1-vn-ref`, 8 tỉnh/thành mẫu có phiên bản).
- Thêm `src/components/DynamicAcademyShell.tsx` làm shell dùng chung cho **Vocational Academy**, **Professional Academy** và **Certification Trust Center** (trust banner, lọc từ khóa + tỉnh thành, ghép khóa học grounded).
- **Driving Academy Pro:** phân tách `bookingKind` (`self_plan` / `booking_request` / `center_confirmed`), trường giảng viên/xe tập, ngày mặc định hợp lệ theo giờ VN.
- **Vocational Academy Pro:** so sánh 2–3 ngành nghề & công cụ tính ngân sách học phí.
- **Certification Trust Center:** nhắc hạn theo giờ VN, cam kết không giả lập trạng thái `Verified` từ mã nhập tay.

### V6.3 — Partner Portal & Marketplace 360
- Thêm `/doi-tac` (`PartnerPortalHub.tsx`): 6 loại hình đối tác, luồng xét duyệt `pending_review`, 3 gói sandbox (`Partner Basic` / `Pro` / `Enterprise`, `billingActive: false`), cô lập dữ liệu theo tenant/UID.
- Thêm `MarketplaceFlowTracker.tsx`: theo dõi 8 giai đoạn Marketplace 360 và hàm kiểm soát `canSubmitVerifiedReview(stage)`.

### V6.4 — AI Career Intelligence & Learning Passport 360 Pro
- Mở rộng `AiLearningNavigatorHub.tsx` lên **10 chế độ định hướng**, truyền `mode` về backend và hiển thị nhãn rõ **`Khung theo quy tắc (không dùng AI)`** khi dùng fallback.
- Bổ sung adapter thứ 4 **ROAR Coffee** cạnh **ViecAI**, **NEXO ERP** và **VinaOffice** trong `LearningPassportHub.tsx` và `v6EcosystemData.ts`.

### V6.5 — Education Request Marketplace, Routing, Mega Menu & SEO
- Thêm `/dang-nhu-cau` (`EducationRequestMarketplaceHub.tsx`): 5 mẫu nhu cầu, chống spam 15 giây, công tắc đồng ý chia sẻ liên hệ (`contactConsentShared`), cờ phản ánh/khiếu nại.
- Cập nhật `appRouting.ts`, `Header.tsx` (Mega Menu & mobile drawer), `LanguageContext.tsx` (`"Bạn muốn học gì hôm nay?"` / `"What would you like to learn today?"`).
- Sitemap động gồm thêm `/doi-tac`, `/dang-nhu-cau`; đặt `noindex, nofollow` cho `/ho-so-hoc-tap`.

### V7.0 — Security Rules, Performance Chunking, Tests & Docs
- Cập nhật `firestore.rules`, `firestore.indexes.json`, `firebase-blueprint.json` cho 3 collection mới: `educationRequests`, `educationProposals`, `partnerApplications` (giữ nguyên toàn bộ 15 collection cũ, `npx eslint firestore.rules` pass).
- Tối ưu tách chunk trong `vite.config.ts`: giảm bundle chính `index-*.js` từ **`891.36 kB`** (`198.69 kB` gzip) xuống **`760.73 kB`** (`158.88 kB` gzip) — tiết kiệm **130.63 kB raw / 39.81 kB gzip**.
- Mở rộng unit tests lên **24/24 PASS** (`npm test`).
- Bổ sung `ECOSYSTEM_INTEGRATION.md` và đồng bộ toàn bộ 8 tài liệu kỹ thuật.

---

## `v6.0.0-rc1`
- Ra mắt hệ sinh thái 16 nhóm ngành `HH01–HH16`, Driving/Vocational/Professional/Certification hubs, AI Learning Navigator và Learning Passport 360 (3 adapter ban đầu).
- Duy trì `showReferenceCatalog = true` (mở tạm dữ liệu tham khảo kèm cảnh báo) và `livePaymentsEnabled = false`.
