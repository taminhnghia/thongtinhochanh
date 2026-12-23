# Học Hành Asia (`v9.0.0-rc1` — Operational Release Candidate)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Connected Education Marketplace & Unified Education Super Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, chứng chỉ, kết nối đối tác đào tạo và phát triển nghề nghiệp suốt đời.

Phiên bản **`v9.0.0-rc1`** nâng cấp từ `v8.0.0-rc1` tập trung vào **Operational Excellence, Security Hardening, Booking Concurrency, Vercel Observability và Pilot Readiness**. **Chưa tuyên bố `V9.0 Pilot Ready`** do Gates B/C/D/E còn hạng mục chưa kiểm chứng hoặc bị chặn bởi môi trường (xem `RELEASE_GATES.md`).

## Điểm mới chính trong V8.1–V9.0 (`v9.0.0-rc1`)
- **V8.1 Security Hardening**: siết `firestore.rules` (`resourceLocks` bất biến, `requestPrivateContacts` ép boolean + hàm thu hồi quyền, `educationOpportunities` chặn tự gắn `verified`), cập nhật `.github/workflows/ci.yml` (Java 21 + Node 22 + `FIREBASE_EMULATOR_FAIL_ON_SKIP=true`) và mở rộng ma trận `firestore.rules.test.ts`.
- **V8.2 Connected Marketplace Validation**: bỏ hoàn toàn **silent fallback** Connected → Sandbox khi Firestore lỗi đọc, bổ sung `requestId`, `errorCode` và `updatePrivateContactConsentRepo()`.
- **V8.3 Booking Engine Hardening**: **sửa lỗi đọc-sau-ghi trong Firestore transaction** (`updateBookingStatusRepo`), nâng cấp sang **khóa bucket 30 phút atomic đa tài nguyên** ngăn trùng khoảng giờ thực (`08:00-10:00` vs `09:00-11:00`), kiểm tra hết hạn giờ VN (`Asia/Ho_Chi_Minh`), `maxCapacity`, `resourceUnavailable` và `idempotencyKey`.
- **V8.4 & V8.7 Pilot Operations Center**: bổ sung `PilotOperationsPanel.tsx` (`AdminCms.tsx → pilot_ops`) với số liệu thật (0 / `N/A` khi rỗng), kiểm kê 16 module, đối soát Master Data (`229` khóa học, `70` đơn vị), nhật ký sự cố và xuất CSV/JSON.
- **V8.5 UI/UX Mobile Navigation**: tinh gọn `MobileBottomNav.tsx` theo hành trình học viên (**Trang chủ – Khám phá – AI – Lịch học – Cá nhân**), kèm `aria-current` và focus indicator.
- **V8.6 Vercel Health & Observability**: thêm `/api/health` (`api/health.ts` + `handleHealthCheck` dùng chung, không lộ secret), `X-Request-Id` và structured JSON logging trên Express.

## Trạng thái dữ liệu & thương mại hóa
- **`showReferenceCatalog = true`** (chế độ xem tạm): `229/229` khóa học và `70/70` đơn vị trong bộ dữ liệu mẫu hiện là **`reference`** (`verifiedCourses: 0`, `missingSourceUrlCourses: 229`).
- **Thương mại hóa:** toàn bộ **8 cờ thanh toán/thương mại khóa cứng `false`** (`livePaymentsEnabled: false`).

## Lệnh kiểm tra cục bộ
```bash
npm test                  # 28/28 unit tests PASS
npm run lint              # tsc --noEmit (0 lỗi)
npm run build             # vite build -> dist/ (entry 800.30 kB / gzip 169.73 kB)
npx eslint firestore.rules
```

## Bộ tài liệu V9.0-rc1
- **Báo cáo mới V8.1–V9.0:** `RELEASE_GATES.md` · `PILOT_OPERATIONS.md` · `SECURITY_TEST_REPORT.md` · `E2E_TEST_REPORT.md` · `PERFORMANCE_REPORT.md` · `DATA_VERIFICATION_REPORT.md`
- **Tài liệu nền:** `CHANGELOG.md` · `UPGRADE_REPORT.md` · `PRODUCTION_READINESS.md` · `VERCEL_DEPLOYMENT.md` · `DATA_DICTIONARY.md` · `TEST_PLAN.md` · `SECURITY_MODEL.md` · `MARKETPLACE_WORKFLOW.md` · `PARTNER_OPERATIONS.md` · `COMMERCIAL_ACTIVATION.md` · `api/README.md`
