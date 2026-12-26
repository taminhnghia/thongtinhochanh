# Changelog — Học Hành Asia

## `v10.0.0-rc1` (2026-12-25) — V9.1–V10.0: Real Data Engine, Six Verticals, Code Splitting & Commercial Readiness Candidate

### V9.2 — Real Data Engine & 3-Tier Eligibility
- Bổ sung `parseJsonImportText`, `EnrollmentEligibilityBreakdown`, `classifyEnrollmentEligibility`, `ImportDryRunSnapshot`, và `createImportDryRunSnapshot` trong `src/utils/dataQuality.ts`.
- Nâng cấp `src/components/DataQualityCenterPanel.tsx`: chuyển đổi định dạng **CSV/TSV & JSON dry-run**, đếm 3 tầng đủ điều kiện (**`Verified Provider ≠ Verified Course ≠ Open Enrollment`**), lưu bản chụp `IMP-*` và rollback cục bộ.
- Siết fail-closed cho `isVerifiedProvider`: yêu cầu đồng thời `institution.verified && institution.verificationStatus === 'verified'` (không để `verified: false` lọt qua trạng thái cũ).
- Khẳng định bất biến: có `officialSourceUrl` **KHÔNG bao giờ** tự gắn `verified`.

### V9.3–V10.0-rc1 — Six Core Verticals, Pilot Plan Targets & Locked Commercial Blueprint
- Thêm `SIX_CORE_VERTICALS` (6 ngành trọng tâm trên `HH01–HH16`), `PILOT_PLAN_TARGETS` (`30` đơn vị, `150` khóa học, `500` học viên pilot, `100` RFQ thật — `isAchieved: false`) và `COMMERCIAL_TIER_BLUEPRINT` (8 hạng mục, tất cả `enabled: false`) trong `src/utils/pilotMetrics.ts`.
- Cập nhật `src/components/PilotOperationsPanel.tsx` hiển thị mục tiêu kế hoạch vs số liệu thật, 6 ngành trọng tâm, 8 hạng mục thương mại bị khóa và xuất báo cáo gắn nhãn `v10.0.0-rc1`.

### Performance & Build Optimization
- Chuyển **15 sub-hub phụ** trong `src/App.tsx` sang `React.lazy` bọc `<Suspense>` (`AffiliatePortalHub`, `AiMockInterviewHub`, `AiSkillGapHub`, `B2BTrainingHub`, `ExamCalendarHub`, `FlashScholarshipHub`, `KnowledgeSkillHub`, `LearningPassportHub`, `MentorBookingHub`, `MiniLmsHub`, `MockTestVaultHub`, `OnlineEventsHub`, `StudyCommunityHub`, `TuitionBenchmarkHub`, `TuitionSponsorHub`).
- Entry chunk giảm từ **`800.30 kB` / `169.73 kB` gzip → `535.65 kB` / `119.61 kB` gzip (`-264.65 kB` raw / `-50.12 kB` gzip, `-29.5%`)**, vượt mục tiêu `< 150 kB` gzip.
- Thay `__dirname` bằng `import.meta.dirname` trong `vite.config.ts` (loại bỏ cảnh báo Vite configLoader).

### Versioning, Tests & Documentation
- Đồng bộ `APP_VERSION` (`src/data/appVersion.ts`), `APP_RELEASE_TAG` (`src/server/sharedHandlers.ts`) và `api/README.md` sang **`v10.0.0-rc1`**.
- Mở rộng unit tests lên **30/30 PASS** (`tests/catalogAndGuards.test.ts`, gồm test 29 cho JSON dry-run/3-tier eligibility/rollback và test 30 cho 6 verticals/pilot plan targets/8 cờ thương mại khóa `false`).
- Thêm 4 tài liệu mới: `DATA_SOURCE_REGISTRY.md`, `PARTNER_ONBOARDING_GUIDE.md`, `VERCEL_SMOKE_TEST_REPORT.md`, `COMMERCIAL_ACTIVATION_CHECKLIST.md`; cập nhật 10 báo cáo trọng yếu.

---

## `v9.0.0-rc1` (2026-12-23) — V8.1–V9.0: Operational Excellence, Security Hardening, Atomic Booking & Pilot Ops Center
- Siết `firestore.rules` (`resourceLocks` bất biến, `requestPrivateContacts` ép boolean + hàm thu hồi quyền, `educationOpportunities` chặn tự gắn `verified`), cập nhật `.github/workflows/ci.yml` (Java 21 + Node 22 + `FIREBASE_EMULATOR_FAIL_ON_SKIP=true`).
- Sửa lỗi đọc-sau-ghi trong `updateBookingStatusRepo`, khóa bucket 30 phút atomic đa tài nguyên, bỏ silent fallback Connected → Sandbox, thêm `PilotOperationsPanel`, `MobileBottomNav` học viên và `/api/health` + `X-Request-Id`.
- Unit tests đạt 28/28 PASS, bổ sung 6 báo cáo `v9.0.0-rc1`.

## `v8.0.0-rc1` (2026-12-23) — V7.1–V8.0: Connected Education Marketplace, Transactional Booking & Governance
- Ra mắt `connectedMarketplaceService.ts`, Partner Portal 12 loại hình + Workspace Pro, RFQ hai chiều tách `requestPrivateContacts`, Booking Engine, Learning Wallet, Skill Graph, 4 tab Admin CMS, sửa `isStaffOrAbove()` và bộ 11 tài liệu chuẩn.

## `v7.0.0-rc1` (2026-12-22) — V6.1–V7.0: Backend Parity & Dynamic Academy
- Hợp nhất `src/server/sharedHandlers.ts` cho Express & 9 Vercel Serverless Functions, `DynamicAcademyShell`, Driving/Vocational/Professional/Certification hubs và adapter `ROAR Coffee`.
