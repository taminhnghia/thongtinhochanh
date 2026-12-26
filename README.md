# Học Hành Asia (`v10.0.0-rc1` — Commercial Readiness Candidate)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Connected Education Marketplace & Unified Education Super Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, chứng chỉ, kết nối đối tác đào tạo và phát triển nghề nghiệp suốt đời.

Phiên bản **`v10.0.0-rc1`** nâng cấp từ `v9.0.0-rc1` tập trung vào **Real Data Engine, 3-Tier Eligibility, Six Core Verticals, Pilot Plan Targets, Commercial Blueprint (khóa cứng `false`) và tối ưu bundle đầu vào**. **Chưa tuyên bố `V10.0 Production`** do Gates B/C/D/E còn hạng mục chưa kiểm chứng hoặc bị chặn bởi môi trường (xem `RELEASE_GATES.md`).

## Điểm mới chính trong V9.1–V10.0 (`v10.0.0-rc1`)
- **Real Data Engine (`src/utils/dataQuality.ts` & `DataQualityCenterPanel.tsx`):** hỗ trợ nhập thử dry-run **CSV/TSV & JSON**, ánh xạ trường, validation, chống trùng lặp, bản chụp lịch sử phiên bản (`IMP-*`) & rollback cục bộ, tách cứng 3 tầng **`Verified Provider ≠ Verified Course ≠ Open Enrollment`** (fail-closed, **có `officialSourceUrl` KHÔNG bao giờ tự gắn `verified`**).
- **Six Core Education Verticals (`src/utils/pilotMetrics.ts`):** ánh xạ 6 ngành trọng tâm (Driving, Vocational, Professional, Language, Digital, Corporate) trực tiếp trên hệ thống **`HH01–HH16`** (không tách 6 app riêng).
- **Pilot Operations & Commercial Blueprint (`PilotOperationsPanel.tsx`):** hiển thị mục tiêu kế hoạch pilot đề xuất (`30` đơn vị xác minh, `150` khóa học xác minh, `500` người dùng pilot, `100` RFQ thật — gắn rõ **`isAchieved: false`**, không giả số liệu thật) và **8 hạng mục thương mại khóa cứng `enabled: false`**.
- **Tối ưu hiệu năng & Build (`src/App.tsx` & `vite.config.ts`):** lazy-load **15 sub-hub phụ** (`React.lazy` + `<Suspense>`) giúp entry chunk giảm từ **`800.30 kB` / `169.73 kB` gzip → `535.65 kB` / `119.61 kB` gzip (`-29.5%`)**, vượt mục tiêu `< 150 kB` gzip; thay `__dirname` bằng `import.meta.dirname` để loại bỏ cảnh báo Vite.
- **Bảo mật & Backend giữ nguyên nền tảng V9.0:** `firestore.rules` (25 collections), transaction đọc-trước-ghi, khóa bucket 30 phút atomic đa tài nguyên, không silent fallback, `/api/health` + `X-Request-Id` + structured JSON logging.

## Trạng thái dữ liệu & thương mại hóa
- **`showReferenceCatalog = true`** (xem tạm): `229/229` khóa học và `70/70` đơn vị hiện là **`reference`** (`verifiedCourses: 0`, `missingSourceUrlCourses: 229`).
- **Thương mại hóa:** toàn bộ **8 hạng mục thương mại khóa cứng `false`** (`livePaymentsEnabled: false`).

## Lệnh kiểm tra cục bộ
```bash
npm test                  # 30/30 unit tests PASS
npm run lint              # tsc --noEmit (0 lỗi)
npm run build             # vite build -> dist/ (entry 535.65 kB / gzip 119.61 kB)
npx eslint firestore.rules
```

## Bộ tài liệu `v10.0.0-rc1`
- **Tài liệu mới V9.1–V10.0:** `DATA_SOURCE_REGISTRY.md` · `PARTNER_ONBOARDING_GUIDE.md` · `VERCEL_SMOKE_TEST_REPORT.md` · `COMMERCIAL_ACTIVATION_CHECKLIST.md`
- **Báo cáo trọng yếu:** `RELEASE_GATES.md` · `PILOT_OPERATIONS.md` · `SECURITY_TEST_REPORT.md` · `E2E_TEST_REPORT.md` · `PERFORMANCE_REPORT.md` · `DATA_VERIFICATION_REPORT.md` · `CHANGELOG.md` · `UPGRADE_REPORT.md` · `PRODUCTION_READINESS.md`
- **Tài liệu nền:** `VERCEL_DEPLOYMENT.md` · `DATA_DICTIONARY.md` · `TEST_PLAN.md` · `SECURITY_MODEL.md` · `MARKETPLACE_WORKFLOW.md` · `PARTNER_OPERATIONS.md` · `COMMERCIAL_ACTIVATION.md` · `api/README.md`
