# Changelog — Học Hành Asia

## `v8.0.0-rc1` (2026-12-23) — Nâng cấp V7.1–V8.0: Connected Education Marketplace, Transactional Booking & Governance

### Shared Repository Layer & Connected/Sandbox Honesty
- Thêm `src/types/v8Types.ts`, `src/utils/dataQuality.ts` và `src/services/connectedMarketplaceService.ts` hợp nhất truy cập dữ liệu giữa Connected Mode (Firestore) và Sandbox Mode (cục bộ có nhãn rõ).
- Đảm bảo không tự động đẩy dữ liệu cá nhân từ `localStorage` lên cloud khi chưa có đồng ý và không hiển thị "đã gửi tới đối tác/admin" khi mới lưu cục bộ.
- Kết nối `DrivingAcademyHub.tsx` (`handleAddBooking`) vào `saveDrivingPracticeConnectedRepo`.

### Connected Partner Onboarding & Partner Workspace Pro
- Viết lại `PartnerPortalHub.tsx` hỗ trợ **12 loại hình đối tác** (+2 khóa tương thích ngược), mã hồ sơ, lịch sử xét duyệt, trạng thái `pending_review` / `docs_requested` / `verified` / `workspace_active` / `rejected`.
- Mở khóa **Partner Workspace Pro** (14 module, CRM 9 giai đoạn, nhúng `EducationBookingEnginePanel`) **chỉ khi** được admin liên kết `managedInstitutionId`.
- Thêm `PartnerReviewQueuePanel.tsx` trong Admin CMS (`partner_queue`).

### Two-Way Education RFQ Marketplace & Contact Separation
- Viết lại `EducationRequestMarketplaceHub.tsx` hỗ trợ **9 loại nhu cầu** (`EducationRequestKind`), tách siêu dữ liệu công khai (`educationRequests`) và liên hệ riêng tư (`requestPrivateContacts`, đọc qua `readPrivateContactIfConsented`).
- Hoàn thiện hộp thư RFQ đối tác, gửi đề xuất/báo giá thật (`educationProposals`), hành động học viên (`accepted` / `revision_requested` / `declined`), cooldown 15s và gắn cờ phản ánh.

### Unified Education Booking Engine, Learning Wallet & Skill Graph
- Thêm `EducationBookingEnginePanel.tsx`: 10 loại lịch hẹn, 7 loại tài nguyên, giao dịch Firestore `runTransaction` kèm `resourceLocks` chống double-booking.
- Thêm `LearningWalletPanel.tsx` (công cụ lập kế hoạch ngân sách 8 hạng mục, sandbox only, không nạp/rút tiền) và `SKILL_GRAPH_CATALOG` trong `LearningPassportHub.tsx`.

### Governance, Trust Center, Commercial Lock & Navigation
- Thêm 3 panel mới vào `AdminCms.tsx`: `DataQualityCenterPanel.tsx` (7 trạng thái quản trị + CSV/TSV dry-run import), `TrustCenterPanel.tsx` (8 tiêu chí độc lập gói trả phí), `CommercialActivationPanel.tsx` (8 cờ thương mại hóa khóa cứng `false`).
- Cập nhật Mega Menu (`Header.tsx`) theo **8 nhóm hệ sinh thái tiếng Việt** (`1. Học Hành Discovery — Khám phá` đến `8. Học Hành Career — Nghề nghiệp`).
- Đồng bộ `APP_VERSION` (`src/data/appVersion.ts`), `APP_RELEASE_TAG` (`src/server/sharedHandlers.ts`) và `api/README.md` sang **`v8.0.0-rc1`**.

### Security Rules, Indexes, Blueprint & Verification
- **Sửa lỗi bảo mật tiềm ẩn:** thay hàm chưa định nghĩa `isStaffOrAbove()` trong `firestore.rules` (`verificationRecords`) bằng `isSuperAdmin() || isEditor()`.
- Khóa cứng 8 cờ billing trong `featureFlags` (`firestore.rules`); bổ sung 5 collection mới (`requestPrivateContacts`, `educationBookings`, `resourceLocks`, `learningWalletItems`, `educationOpportunities`) nâng tổng lên **25 collections**, **19 composite indexes** và cập nhật `firebase-blueprint.json`.
- Mở rộng unit tests lên **26/26 PASS** (`npm test`) và bổ sung kịch bản V8 trong `firestore.rules.test.ts` (chờ chạy trên CI có Java 21).
- Tạo 4 tài liệu mới: `SECURITY_MODEL.md`, `MARKETPLACE_WORKFLOW.md`, `PARTNER_OPERATIONS.md`, `COMMERCIAL_ACTIVATION.md`.

---

## `v7.0.0-rc1` (2026-12-22) — Nâng cấp V6.1–V7.0: Backend Parity, Dynamic Academy, Partner Portal, Request Marketplace & Ecosystem
- Hợp nhất `src/server/sharedHandlers.ts` cho Express & 9 Vercel Serverless Functions; thêm `DynamicAcademyShell`, `DrivingAcademyHub` nâng cấp, `PartnerPortalHub`, `EducationRequestMarketplaceHub`, `MarketplaceFlowTracker` (8 giai đoạn), adapter `ROAR Coffee`.
- Tối ưu bundle chính xuống `760.73 kB` (`158.88 kB` gzip) và đạt 24/24 unit tests.

---

## `v6.0.0-rc1`
- Ra mắt hệ sinh thái 16 nhóm ngành `HH01–HH16`, các academy hubs, AI Learning Navigator và Learning Passport 360.
