# Báo cáo Hoàn thiện V16.0 (`v16.0.0-rc1`) — Học Hành Asia

> **Ngày phát hành ứng viên:** `2026-12-27`  
> **Phiên bản:** `v16.0.0-rc1` (`pilotStage: pre_commercial_rc`)  
> **Baseline trước đó:** `v15.0.0-rc1`

---

## 1. Các hạng mục đã hoàn tất trong mã nguồn
1. **Đồng bộ phiên bản toàn hệ thống `v16.0.0-rc1`:** `package.json` (`16.0.0-rc.1`), `src/data/appVersion.ts`, `APP_RELEASE_TAG`, `/api/health`, `/api/system/readiness`, `/api/v6/taxonomy`, `tests/catalogAndGuards.test.ts`, `tests/e2e/app.spec.ts`, và 10 tài liệu phát hành.
2. **Gia cố động cơ webhook PayOS (`src/server/providerInterfaces.ts`):** `processHardenedPayosWebhook()` thực thi khóa tổng `503 PAYMENTS_DISABLED`, xác thực HMAC-SHA256 thời gian hằng (`crypto.timingSafeEqual`), kiểm tra `orderCode` và `amount`, đối soát `expectedAmountVnd` (`409 AMOUNT_MISMATCH`), chống replay trùng lặp (`200 DUPLICATE_IGNORED`), chống tụt trạng thái khi webhook đến sai thứ tự (`PAID` không bao giờ bị hạ về `CANCELLED`/`PENDING`), và nhật ký kiểm toán không chứa PII/secret.
3. **Production Control Center 17 điểm (`PilotOperationsPanel.tsx` & `/api/system/readiness`):** chuẩn hóa 5 trạng thái **`READY / NOT_CONFIGURED / DEGRADED / FAILED / UNVERIFIED`**, hiển thị `summaryCounts`, `webhookAuditCount`, xuất CSV an toàn chống formula injection (`csvSafeCell`) và JSON.
4. **Chuẩn hóa `.env.example`:** gắn nhãn đầy đủ `[REQUIRED] / [OPTIONAL] / [DEMO] / [STAGING] / [PRODUCTION] / [PUBLIC] / [SERVER-ONLY]`, khóa mặc định `LIVE_PAYMENTS_ENABLED="false"`.
5. **Tiến độ thuần song ngữ VI/EN:** hoàn tất viết lại `B2BTrainingHub.tsx`, `AffiliatePortalHub.tsx`, và `SchoolSubpage.tsx` sang `useLanguage()` / `formatVndByLocale()`; Category E giảm **`2,400 → 2,269` (`-131` dòng trong V16)**.

## 2. Lỗi đã phát hiện và khắc phục
- `SchoolSubpage.tsx`: sửa điều kiện badge xác thực sai (`institution.verified !== false` → `institution.verified === true`) để tránh gán nhầm nhãn "Cơ sở đào tạo xác thực" cho dữ liệu tham khảo.
- `SchoolSubpage.tsx`: sửa chữ ký hàm `estimateCommuteText(distanceKm, false, lang)` và chuẩn hóa link chia sẻ sang `/truong/:id`.
- `tests/catalogAndGuards.test.ts`: đồng bộ test V16 với hợp đồng thực tế của `processHardenedPayosWebhook` (`checksumKey`, `httpStatus`, `outcome`, `totalEvents`).

## 3. Kết quả kiểm thử thực tế
- `compile_applet`: **PASS**
- `lint_applet` (`tsc --noEmit`): **PASS (`0` lỗi)**
- `bun run audit:i18n`: **PASS (`25/25` namespaces, `470` keys, `0` lỗi; `E = 2,269`)**
- `bun run test`: **`40 / 40 PASS` (`2525.02ms`)**
- `bun run build`: **PASS (`1.41s`, `1787` modules)**
- `bunx eslint firestore.rules`: **PASS (exit `0`)**
- `bunx tsx --test firestore.rules.test.ts`: **`1 PASS / 1 SKIP` (`NO_JAVA`)**
- `bunx playwright test --list`: **`8` tests (`NO_SYSTEM_CHROMIUM`)**
- Live `curl` trên `http://127.0.0.1:3000`: **8/8 PASS** (chi tiết tại `E2E_TEST_REPORT.md`).

## 4. Tồn đọng trung thực & giới hạn môi trường
- **Ngôn ngữ:** còn `2,269` dòng Category E (tập trung ở `AdminCms.tsx`, `CourseModals.tsx`, `SchoolStorefrontHub.tsx`, `SchoolGrowthTools.tsx`, `App.tsx`, `PartnerPortalHub.tsx`, ...).
- **Dữ liệu gốc:** `0` khóa học xác minh chính thức (`VERIFIED`), `229` khóa tham chiếu (`REFERENCE`), `70` cơ sở đào tạo.
- **Môi trường ngoài:** `NO_JAVA` (chưa chạy live Firestore Emulator), `NO_SYSTEM_CHROMIUM` (chưa chạy Playwright trên trình duyệt thật), `NO_GIT` (chưa push/kiểm chứng GitHub Actions và Vercel staging).
- **Dịch vụ chưa gắn credential production:** Storage, Email/SMTP, PayOS live, Webhook secret, Upstash Redis (`DEGRADED`), Backup bucket, Monitoring/Error tracking.

## 5. Điều kiện chuyển lên V17 (Commercial Pilot Launch)
1. Xử lý các module Category E ưu tiên (`CourseModals`, `App`, `DrivingAcademyHub`, `SchoolStorefrontHub`, `PartnerPortalHub`, `AdminCms`).
2. Chạy xanh GitHub Actions CI với JDK 25 (Firestore Emulator live) + Playwright Chromium 8/8 PASS.
3. Triển khai & kiểm chứng thực tế trên Vercel staging với Firebase project tách biệt production/staging, Upstash Redis, Storage, Email, Backup và Monitoring.
4. Có ít nhất đối tác/khóa học xác minh thật có `sourceUrl` `https://` hợp lệ trước khi mở nhãn `VERIFIED`.
5. Chỉ bật `LIVE_PAYMENTS_ENABLED=true` sau khi vượt qua kiểm thử PayOS sandbox + đối soát thực tế và có phê duyệt bằng văn bản của chủ sở hữu.
