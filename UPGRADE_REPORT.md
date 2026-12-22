# UPGRADE_REPORT — ThôngTinHọcHành / Học Hành Asia (`v5.0.0-rc1`)

- **Phiên bản trước**: `v4.1.1`
- **Phiên bản hiện tại**: `v5.0.0-rc1`
- **Ngày hoàn tất cục bộ**: `2026-12-22`
- **Cơ sở dữ liệu mục tiêu**: Firebase Firestore (`ai-studio-thngtinhchnhchuy-64d7eafb-bd7a-4b83-b613-e850aac61493`)
- **Trạng thái số liệu live**: **Chưa xác minh số lượng production** (không tự deploy, không thêm dữ liệu mẫu vào production, không xóa dữ liệu).
- **Trạng thái xem tạm tham khảo**: Theo yêu cầu *"Mở tạm tất cả khóa học và thông tin ra"*, `showReferenceCatalog` mặc định là `true` để người dùng xem ngay đầy đủ **229 khóa học & 70 cơ sở tham khảo** (thông tin chi tiết, tìm kiếm, bản đồ, lọc cấp học, tính học phí, so sánh). Banner vàng hiển thị rõ `"Đang mở xem tạm tất cả khóa học tham khảo (không cộng số tuyển thật): 229 mục"` cùng nút `"Quay lại số liệu live"`. Chức năng gửi hồ sơ chính thức lên bản ghi tham khảo (`editorial_seed`/`demo`) vẫn bị khóa an toàn.

---

## 1. Bảng trạng thái `v5.0.0-rc1` (yêu cầu → tệp → kiểm thử → trạng thái)

| Hạng mục | Tệp chính | Kiểm thử | Trạng thái |
| --- | --- | --- | --- |
| Đồng nhất danh sách, bộ đếm, cấp học, bản đồ & `onlyRecruiting` | `src/utils/catalogCounting.ts`, `src/App.tsx` | `npm test` (#15) | **PASS** |
| Đồng hồ máy chủ & quy tắc `request.time` trên rules | `server.ts` (`GET /api/catalog/time`), `src/services/firestoreService.ts`, `firestore.rules`, `src/components/ReconciliationPanel.tsx` | `npm test` (#16), curl `200` | **PASS** (emulator: `NO_JAVA`) |
| Bổ sung cấp học `gdtx` / `so-cap` & minh bạch chi phí/hoàn phí/giảng viên/nguồn | `src/types/education.ts`, `src/utils/catalogCounting.ts`, `src/components/CourseModals.tsx` | `npm test` (#16), `tsc` | **PASS** |
| Chặn hồ sơ chính thức vào `editorial_seed`/`demo`, hỗ trợ `waitlist` khi hết chỗ, content-bound idempotency, yêu cầu duyệt lại khi sửa trường trọng yếu | `src/utils/submissionGuard.ts`, `src/services/firestoreService.ts`, `firestore.rules`, `src/components/CourseModals.tsx` | `npm test` (#18) | **PASS** (emulator: `NO_JAVA`) |
| Hồ sơ phụ huynh đa con, chia sẻ chọn lọc & thu hồi quyền đọc | `src/utils/familyProfiles.ts`, `src/components/FamilyProfilesPanel.tsx`, `src/services/firestoreService.ts`, `firestore.rules`, `firestore.indexes.json` | `npm test` (#17) | **PASS** (module sẵn sàng; chưa gắn tab điều hướng riêng trong `App.tsx`) |
| 6 vai trò (`counselor`, `parent`, ...) & 12 trạng thái CRM | `src/types/education.ts`, `src/utils/submissionGuard.ts`, `src/components/AdminCms.tsx`, `src/components/SchoolStorefrontHub.tsx`, `firestore.rules` | `npm test` (#18), `tsc` | **PASS** |
| Gói đối tác sandbox (`billingActive: false`), tách riêng organic/sponsored | `src/utils/partnerPlans.ts`, `server.ts` (`POST /api/partner/check-entitlement`), `firestore.rules` | `npm test` (#19), curl `200` | **PASS** |
| Tìm kiếm tự nhiên bằng Gemini trên máy chủ (`gemini-helium`, `store: false`, yêu cầu `consentGiven: true`) | `server.ts` (`POST /api/ai/natural-search`), `src/utils/naturalSearchParser.ts` | `npm test` (#19), curl `400`/`200` | **PASS** |
| Migration dry-run chỉ đọc & rollback hướng dẫn | `scripts/migrateCatalogDryRun.ts` | `npx tsx scripts/migrateCatalogDryRun.ts` | **PASS** |
| Tách bundle `manualChunks`, composite indexes, tài liệu Vercel caveat | `vite.config.ts`, `firestore.indexes.json`, `api/README.md` | `npm run build` | **PASS** |
| Mở tạm toàn bộ 229 khóa học & 70 cơ sở tham khảo kèm banner & nút quay lại live | `src/App.tsx`, `src/components/HeroMasthead.tsx`, `src/components/CourseModals.tsx` | `tsc`, `npm run build`, `npm test` (#15) | **PASS** |
| Kiểm thử live trên Firestore Emulator | `firestore.rules.test.ts`, `.github/workflows/ci.yml` | `npm run test:rules` | **BLOCKED (NO_JAVA)** |
| Đối soát dữ liệu Firestore production & 2 phiên thật | — | Chưa chạy trên production | **Chưa xác minh số lượng production** |

---

## 2. Kết quả Dry-Run Migration (chỉ đọc, không sửa dữ liệu)

Chạy `npx tsx scripts/migrateCatalogDryRun.ts`:
- `dryRun`: `true`
- `totalScanned`: `229`
- `duplicateIds`: `[]`
- `missingApprovalCount`: `129` (mặc định đề xuất `pending`, **không** tự duyệt)
- `missingOrUnconfirmedWindowCount`: `229` (cần xác nhận hạn tuyển từng trường trước khi đặt `windowConfirmed: true`)
- Hướng dẫn hoàn tác: sao lưu JSON trước khi backfill, chỉ ghi bổ sung trường mới, dùng `FieldValue.delete()` hoặc khôi phục từ backup JSON theo `documentId`.

---

## 3. Kích thước bundle sau tối ưu (`npm run build` — `2.50s`)

- `dist/index.html`: `7.40 kB` (gzip `2.38 kB`)
- `dist/assets/index-*.css`: `71.81 kB` (gzip `13.56 kB`)
- `dist/assets/vendor-icons-*.js`: `45.52 kB` (gzip `15.83 kB`)
- `dist/assets/data-editorial-*.js`: `340.18 kB` (gzip `83.72 kB`)
- `dist/assets/vendor-react-*.js`: `403.99 kB` (gzip `122.75 kB`)
- `dist/assets/vendor-firebase-*.js`: `586.52 kB` (gzip `175.42 kB`)
- `dist/assets/index-*.js`: `825.22 kB` (gzip `181.03 kB`)

---

## 4. Biến môi trường & Bảo mật

- Biến môi trường cần thiết trên máy chủ Node (không ghi cứng vào code hay `.env` commit):
  - `GEMINI_API_KEY`: dùng cho `/api/ai/skill-gap` và `/api/ai/natural-search` phía máy chủ (chỉ gửi đi khi người dùng đồng ý `consentGiven: true`; `store: false`).
  - `APP_URL`: URL gốc cho `robots.txt` và `sitemap.xml`.
  - `GOOGLE_SITE_VERIFICATION`: giữ thẻ `<meta name="google-site-verification" content="QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c" />` trong `/index.html`.
- Bảo vệ an toàn chính:
  - Phân tách nguồn dữ liệu `live` vs `editorial_seed`/`demo`; khóa gửi hồ sơ chính thức lên bản ghi tham khảo.
  - Cách ly tài khoản người dùng & hồ sơ phụ huynh theo UID ở cả client storage và `firestore.rules`.
  - `partnerSubscriptions` luôn khóa `billingActive: false` ở chế độ sandbox.
  - Khuyến nghị kiểm thử `CI=true npm run test:rules` trên môi trường có Java 21 trước khi deploy rules lên production.

---

## 5. Lưu ý triển khai Vercel vs Node (`server.ts`)

- `vercel.json` đã loại trừ `/api/` khỏi rewrite SPA nên `/api/*` không trả về HTML.
- Tuy nhiên, Vercel static build **không chạy** tiến trình Express `server.ts`. Các route `/api/catalog/time`, `/api/partner/check-entitlement`, `/api/ai/natural-search`, `/api/ai/skill-gap`, `/sitemap.xml` cần deploy trên Node server (`npm start`) hoặc chuyển sang Vercel Serverless Functions (chi tiết tại `/api/README.md`).

---

## 6. Kế hoạch Rollback

1. Hoàn nguyên mã nguồn về bản `v4.1.1` nếu cần; không có migration xóa/đổi tên trường cũ trên Firestore.
2. Lưu bản sao `firestore.rules` hiện tại trên production trước khi deploy rules mới.
3. Khi cần tắt chế độ xem tạm toàn bộ danh mục tham khảo, người dùng có thể bấm **"Quay lại số liệu live"** ngay trên banner, hoặc đặt lại `showReferenceCatalog` mặc định về `false` trong `src/App.tsx`.
