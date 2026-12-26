# Upgrade Report — Học Hành Asia (`v10.0.0-rc1` → `v11.0.0-rc1`)

**Ngày báo cáo:** 2026-12-25  
**Phiên bản nguồn:** `v10.0.0-rc1`  
**Phiên bản mới:** `v11.0.0-rc1` (Release Candidate — **CHƯA tuyên bố `Production Ready`**)

## 1. File đã tạo mới & chỉnh sửa chính
- **CI/CD & Vercel (P0):** `.github/workflows/ci.yml`, `vercel.json`.
- **Rules & P0 Business Fixes:** `firestore.rules`, `src/utils/dataQuality.ts`, `src/components/DataQualityCenterPanel.tsx`, `src/services/connectedMarketplaceService.ts`, `src/components/DrivingAcademyHub.tsx`.
- **3 Learning Hubs mới & 404 (P1):** `src/components/LanguageAcademyHub.tsx` (NEW), `src/components/DigitalAcademyHub.tsx` (NEW), `src/components/CorporateAcademyHub.tsx` (NEW), `src/components/NotFoundView.tsx` (NEW), `src/types/education.ts`, `src/utils/appRouting.ts`, `src/components/Header.tsx`, `src/utils/pilotMetrics.ts`, `src/App.tsx`.
- **Backend & Rate Limiter:** `src/server/sharedHandlers.ts`, `src/data/appVersion.ts`, `src/components/PilotOperationsPanel.tsx`, `api/README.md`.
- **Tests:** `tests/catalogAndGuards.test.ts` (**32/32 pass**).
- **One-Time Setup & Docs:** `ONE_TIME_SETUP.md` (NEW), `.env.example`, cập nhật bộ báo cáo release.

## 2. Lỗi thực tế phát hiện & đã khắc phục
1. **CI/CD dùng `npm ci` + `cache: 'npm'` dù repo chỉ có `bun.lock`** → chuyển sang Bun (`bun install --frozen-lockfile`) trên cả GitHub Actions lẫn Vercel, giữ Node.js 22 + Java 21.
2. **Đếm lặp Verified Provider theo khóa học trong `DataQualityCenterPanel.tsx`** → sửa sang `countUniqueEligibilityStats` đếm theo `institutionId` duy nhất của đơn vị đang hoạt động, chưa xóa, không demo.
3. **So sánh ngày đóng tuyển sinh chỉ cắt `YYYY-MM-DD` (bỏ qua giờ mở/đóng VN)** → dùng `parseToUtcMs` kiểm tra khung nửa mở `[openAt, closeAt)` theo `Asia/Ho_Chi_Minh`.
4. **Học viên có thể tự đánh dấu hoàn thành lịch lái xe chính thức của trung tâm (cả UI lẫn `firestore.rules`)** → khóa cứng ở `firestore.rules`, `updateDrivingPracticeConnectedRepo` và `DrivingAcademyHub.tsx`; bổ sung tải lại/sửa/hủy/xóa Firestore có `AsyncSessionEpoch` và khóa double-click.
5. **URL không hợp lệ trước đây âm thầm rơi về trang chủ** → trả về `not-found` hiển thị trang 404 (`robots: 'noindex, nofollow'`).
6. **Lỗi TypeScript khi nối epoch & request ID (`next()` → `advance()`, `makeClientRequestId` → `makeRequestId`, narrow literal unions)** → sửa sạch (`tsc --noEmit` 0 lỗi).

## 3. Bằng chứng xác minh & blocker còn tồn tại
- **Đạt cục bộ:** `bun run lint` (`0` lỗi), `npm test` / `bun run test` (**32/32 pass**), `compile_applet` **PASS**, `npx eslint firestore.rules` **exit 0**, `npm run build` (**`1.50s`**, entry **`540.44 kB` / `120.73 kB` gzip**), Bun **`1.4.5`**, Express `/api/health` (`200`, `v11.0.0-rc1`, `X-Request-Id`), `/api/v6/taxonomy`, `/sitemap.xml` (đủ 3 hub mới), `/robots.txt`, `google-site-verification` count = `1`.
- **Chưa kiểm chứng / Bị chặn:** chưa chạy GitHub Actions trên repo remote (`NO_GIT`), thiếu Java 21 trong container (`NO_JAVA` — chưa chạy `bun run test:rules`), chưa chạy E2E đa phiên, chưa deploy & smoke-test Vercel preview URL thật, chưa bật Upstash Redis, `229/229` khóa học & `70/70` đơn vị vẫn là `reference`.
