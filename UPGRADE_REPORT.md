# UPGRADE_REPORT — ThôngTinHọcHành / Học Hành Asia

- **Phiên bản bắt đầu**: `v3.5.0` (mốc tham chiếu `https://github.com/taminhnghia/thongtinhochanh` @ `ffd5907`)
- **Phiên bản kết thúc**: `v4.0.0`
- **Ngày hoàn tất kiểm thử cục bộ**: `2026-12-19`
- **Cơ sở dữ liệu mục tiêu**: Firebase Firestore (`ai-studio-thngtinhchnhchuy-64d7eafb-bd7a-4b83-b613-e850aac61493`)
- **Trạng thái triển khai production**: **Chưa triển khai** (theo đúng ràng buộc an toàn: không tự deploy rules/app lên production, không sửa quyền production, không ghi đè/xóa dữ liệu thật).

---

## 1. Bảng trạng thái theo yêu cầu

| Nhóm | Yêu cầu | Trạng thái | Ghi chú kiểm chứng |
| --- | --- | --- | --- |
| **Ưu tiên cao nhất** | Loại bỏ số liệu phóng đại/bịa (`+ 30980`, `getAlumniOutcomeForCourse` trên trang khóa học trực tiếp) | `đạt` | Đã xóa `30980 + totalCoursesCount` trong `HeroMasthead.tsx`; gating alumni outcome theo `getVerifiedOutcomeIfPublishable(course)` trong `CourseModals.tsx`. |
| **Ưu tiên cao nhất** | Tách đếm theo cấp bậc (`institution → program → cohort → class`), khung `[openAt, closeAt)` lưu UTC / hiển thị `Asia/Ho_Chi_Minh`, loại `draft/demo/duplicate/deleted/hidden` | `đạt` | Triển khai trong `src/utils/catalogCounting.ts`; 4/4 test đếm & lọc xanh trong `tests/catalogAndGuards.test.ts`. |
| **Ưu tiên cao nhất** | Tách tổng hệ thống vs tổng sau lọc vs số đã tải (`hasMore`), trạng thái `loading / error / empty` rõ ràng (lỗi không hiện `0`) | `đạt` | Wired trong `App.tsx`, `HeroMasthead.tsx`, `ReconciliationPanel.tsx`. |
| **Ưu tiên cao nhất** | Không giả định Quận 1 / khoảng cách khi chưa chọn vị trí; chỉ hiện `"Miễn phí"` khi xác nhận; ghế trống `capacity - holds - confirmed` hoặc `"Liên hệ trường"`; tỷ lệ mẫu số `0` trả `"Chưa đủ dữ liệu"` | `đạt` | `hasUserSelectedLocation` khởi tạo `false`; `ensureUserProfile` bỏ default `'hcm-q1'`; verified qua unit test #4. |
| **P0 · Hạng mục 1** | Gửi lead/đăng ký idempotent, chỉ xác nhận sau khi Firestore trả về record ID, không fallback local demo, giữ nháp khi yêu cầu đăng nhập, chặn double-click, kiểm tra khóa đã duyệt/mở, hủy chỉ xóa UI sau khi ghi thành công | `đạt` | Triển khai trong `src/utils/submissionGuard.ts`, `src/services/firestoreService.ts`, `src/components/CourseModals.tsx`, `src/App.tsx`; verified unit test #6 & #7. |
| **P0 · Hạng mục 2** | Cách ly tài khoản nghiêm ngặt: bỏ lưu `registrations` vào `localStorage` dùng chung, xóa ngay khi đăng xuất/đổi user, epoch guard chống response cũ, thay mảng vô điều kiện kể cả `[]`, tách `registrationInternalNotes` khỏi `registrations` | `đạt` (mã & static rules) / `chưa chạy` (Emulator live) | `AsyncSessionEpoch` + `localStorage` read-only notice trong `SavedDrawer` + `loadRegistrationInternalNotes` trong `AdminCms`. Rules check trên Emulator bị chặn do thiếu Java & `@firebase/rules-unit-testing`. |
| **P0 · Hạng mục 3** | Gỡ hard cap thầm lặng (`limit(60/80/30)`) bằng cursor pagination (`orderBy(documentId()) + startAfter`) | `đạt` | Triển khai `fetchAllCursorPages` trong `src/services/firestoreService.ts`. |
| **P1 · Hạng mục 4** | Trường phân cấp tương thích ngược (`programId`, `cohortId`, `branchId`, `classCount`), field đăng ký có cấu trúc thay tiền tố `note`, giao dịch giữ/trả ghế atomic (`runTransaction`), CRM phân trang | `đạt` (unit & compile) / `chưa chạy` (production concurrency test) | Đã cập nhật `education.ts`, `firestoreService.ts`, `CourseModals.tsx`, `firestore.rules`. |
| **P1 · Hạng mục 5** | URL chia sẻ (`/truong/:id`, `/chuong-trinh/:id`, `/dot/:id`, `/cong-truong/:id?`, `/cms`, tương thích `#/`), đồng bộ bộ lọc URL, `<title>`/`<meta>` động, `/sitemap.xml` | `đạt` | Triển khai `src/utils/appRouting.ts`, `App.tsx`, `server.ts`. Đã smoke-test `GET /sitemap.xml` → `200` XML. |
| **P1 · Hạng mục 5** | Gia cố AI backend (`/api/ai/skill-gap`, `/api/ai/mock-interview`): consent bắt buộc trước khi gửi CV, không log CV, timeout 30s, chặn HTML fallback, JSON 404 cho `/api/*` không tồn tại | `đạt` | Smoke-test `POST /api/ai/skill-gap` thiếu `consentGiven` → `400 JSON`; `GET /api/nonexistent` → `404 JSON`. |
| **Tech Notes** | Code splitting bằng `React.lazy` + đo kích thước chunk trước/sau | `đạt` | Xem Mục 4 (giảm 391.29 kB raw / 79.40 kB gzip ở entry bundle). |
| **Kiểm thử Rules** | `npx eslint firestore.rules` | `đạt` | Exit code `0`, 0 lỗi, 0 cảnh báo. |
| **Kiểm thử Rules** | `npm run test:rules` trên Firestore Emulator | `chưa chạy` | **Blocker môi trường**: Container không có `java` (`NO_JAVA`) và chưa cài `@firebase/rules-unit-testing`. |
| **Đối soát Production** | So sánh số lượng DB production thật với UI | `chưa chạy` | **Blocker ngoài AI Studio**: Chưa kết nối/đọc trực tiếp Firestore production trong phiên kiểm thử cục bộ; panel Reconciliation hiển thị rõ `"Chưa xác minh số lượng production"` khi chưa ở chế độ live Firestore. |

---

## 2. Danh sách tệp đã tạo / chỉnh sửa trong `v4.0.0`

**Tệp tạo mới:**
- `src/utils/catalogCounting.ts` — Engine đếm, lọc chung, chuẩn hóa tiếng Việt không dấu, múi giờ `Asia/Ho_Chi_Minh`, kiểm tra `[openAt, closeAt)`, tính ghế trống, tỷ lệ an toàn, snapshot đối soát.
- `src/utils/submissionGuard.ts` — `InFlightSubmissionGuard`, idempotency key/doc ID, state transition matrix, `evaluateAtomicSeatTransition`, `AsyncSessionEpoch`.
- `src/utils/appRouting.ts` — Parse/build URL chia sẻ + tương thích `#/` hash + đồng bộ bộ lọc query + cập nhật `<title>`/`<meta>`.
- `src/components/ReconciliationPanel.tsx` — Bảng đối soát dữ liệu trong Admin CMS.
- `tests/catalogAndGuards.test.ts` — 8 test case chạy bằng Node built-in `node:test`.
- `UPGRADE_REPORT.md`, `TEST_PLAN.md` — Báo cáo nâng cấp & kế hoạch kiểm thử.

**Tệp chỉnh sửa:**
- `src/types/education.ts`
- `src/data/appVersion.ts` (`v3.5.0` → `v4.0.0`)
- `src/data/onlineEventsData.ts` (đánh dấu `@deprecated` cho `getAlumniOutcomeForCourse`)
- `src/services/firestoreService.ts` (cursor pagination, idempotent create, `runTransaction` giữ/trả ghế, `registrationInternalNotes` tách biệt, bỏ default `'hcm-q1'`, sửa type `QueryConstraint`/`QuerySnapshot`)
- `src/components/HeroMasthead.tsx`
- `src/components/CourseModals.tsx` (bỏ `getAlumniOutcomeForCourse`, structured registration fields, consent checkbox, idempotency guard, cảnh báo read-only cho `legacyLocalRegistrationsCount` trong `SavedDrawer`)
- `src/components/AdminCms.tsx` (tab `reconciliation`, load ghi chú nội bộ từ `registrationInternalNotes`, hiển thị số lượng trường/khóa động, bổ sung nhãn `draft`/`expired`/`flagged`)
- `src/components/AiSkillGapHub.tsx`, `src/components/AiMockInterviewHub.tsx`
- `src/App.tsx` (`React.lazy`, URL routing/filters, `AsyncSessionEpoch`, bỏ shared `localStorage` cho `registrations`, `handlePublishCourse` / `handleBulkCreateCourses` không nuốt lỗi im lặng)
- `server.ts` (consent guard, không log payload CV, timeout/504, JSON 404 `/api/*`, `/sitemap.xml`)
- `firestore.rules` (tách `/registrationInternalNotes`, append-only `/auditLogs`, guard `'institutionId' in incoming()`, kiểm tra `approvalStatus == 'approved'` khi tạo đăng ký, khóa `staffNote == ''` trên `/registrations`)
- `firebase-blueprint.json`
- `firestore.rules.test.ts` (nâng cấp thành `node:test` với 16 case đối kháng + emulator test block)
- `package.json` (thêm script `test` và `test:rules`)

---

## 3. Lệnh chạy lại & Kết quả thực tế

```bash
# 1. Unit tests (Node built-in test runner qua tsx)
npm test
# => 8/8 pass (0 fail, duration_ms ~895ms)

# 2. Static check firestore.rules specs + emulator gate
npx tsx --test firestore.rules.test.ts
# => tests 2 | pass 1 (16 adversarial static guards) | skip 1 (FIRESTORE_EMULATOR_HOST is not set)

# 3. ESLint cho firestore.rules
npx eslint firestore.rules
# => Exit code 0 (0 errors, 0 warnings)

# 4. TypeScript strict check
npm run lint   # ($ tsc --noEmit)
# => Exit code 0 (Linting completed successfully)

# 5. Production build (Vite)
npm run build
# => Exit code 0 (built in 1.47s)

# 6. Firestore Rules Emulator (cần chạy ngoài container có Java)
npm run test:rules
# => CHƯA CHẠY trong container này (NO_JAVA, NO_RULES_UNIT_TESTING)
```

**Smoke-test HTTP trên dev server cục bộ (`http://127.0.0.1:3000`):**
- `GET /` → `HTTP 200 (text/html)`
- `GET /sitemap.xml` → `HTTP 200` (trả XML hợp lệ gồm `/`, `/cong-truong`, `/truong/:id`, ...)
- `GET /api/nonexistent` → `HTTP 404 (application/json; charset=utf-8)` → `{"error":"API endpoint không tồn tại."}`
- `POST /api/ai/skill-gap` (thiếu `consentGiven`) → `HTTP 400 (application/json; charset=utf-8)` → `{"error":"Vui lòng xác nhận đồng ý trước khi gửi nội dung CV/JD đến dịch vụ AI để phân tích."}`

---

## 4. Đo kích thước Bundle trước & sau `React.lazy`

| Artifact | Trước (`v3.5.0`) | Sau (`v4.0.0`) | Chênh lệch |
| --- | --- | --- | --- |
| `dist/index.html` | `3.71 kB` (gzip `1.41 kB`) | `3.71 kB` (gzip `1.41 kB`) | `0` |
| `dist/assets/index-*.css` | `71.56 kB` (gzip `13.51 kB`) | `71.79 kB` (gzip `13.54 kB`) | `+0.23 kB` |
| **Entry JS (`index-*.js`)** | **`2,451.34 kB` (gzip `619.88 kB`)** | **`2,060.05 kB` (gzip `540.48 kB`)** | **`-391.29 kB` (-16.0%) / gzip `-79.40 kB` (-12.8%)** |
| Lazy chunks tách rời | — | `AdminCms` `124.66 kB` (gzip `23.84 kB`), `BookLibraryHub` `101.85 kB` (gzip `28.43 kB`), `SchoolStorefrontHub` `69.93 kB` (gzip `13.00 kB`), `CareerTransitionHub` `42.97 kB` (gzip `8.43 kB`), `EditorialJournalismHub` `40.29 kB` (gzip `10.14 kB`), `ReaderUtilitySuiteHub` `35.96 kB` (gzip `8.31 kB`), `editorialToolsData` `25.17 kB` (gzip `8.74 kB`) | Tải theo nhu cầu |

> Lưu ý: Chunk `index-*.js` vẫn > 500 kB (chủ yếu do Firebase SDK, Lucide icons, và dữ liệu seed lớn trong `src/data/*`). Bước tối ưu tiếp theo khuyến nghị: tách dữ liệu seed/tĩnh (`educationData`, `libraryBooksData`) sang dynamic import hoặc fetch từ Firestore hoàn toàn, và cấu hình `manualChunks` trong `vite.config.ts`.

---

## 5. Cảnh báo triển khai `vercel.json` vs `server.ts`

Tệp `vercel.json` hiện cấu hình **static Vite SPA**:
```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```
Với cấu hình này, khi triển khai lên Vercel static hosting:
- Các route Express trong `server.ts` (`/api/ai/skill-gap`, `/api/ai/mock-interview`, `/sitemap.xml`) **sẽ KHÔNG được thực thi** và mọi request sẽ bị rewrite về `index.html`!
- Frontend đã có guard `content-type: application/json` nên sẽ báo lỗi rõ ràng thay vì crash JSON parse, nhưng tính năng AI backend & sitemap động sẽ ngưng hoạt động trên Vercel nếu không sửa cách deploy.

**Phương án khắc phục khuyến nghị (chọn 1):**
1. Chuyển `/api/ai/skill-gap`, `/api/ai/mock-interview`, `/sitemap.xml` thành Vercel Serverless Functions (`/api/*.ts`) và cập nhật `rewrites` trong `vercel.json` để bỏ qua `/api/*` và `/sitemap.xml`.
2. Hoặc triển khai ứng dụng full-stack dạng Node.js container chạy `"start": "node server.ts"` (ví dụ: Cloud Run, Render, Railway, Fly.io).

---

## 6. Biến môi trường cần thiết (chỉ tên biến — không chứa giá trị bí mật)

- Trong `.env.example` hiện có: `GEMINI_API_KEY`, `APP_URL`
- Sử dụng thêm trong runtime `server.ts`: `PORT`, `DISABLE_HMR`, `NODE_ENV`
- Dùng cho kiểm thử Emulator ngoài container: `FIRESTORE_EMULATOR_HOST`

---

## 7. Security Rules, Indexes & Kế hoạch Migration dữ liệu phân cấp

### Rules & Indexes
- `firestore.rules` đã được kiểm tra bằng `npx eslint firestore.rules` (0 lỗi), **CHƯA deploy lên production**.
- Hiện tại dự án **chưa có** tệp `firestore.indexes.json`. Khi chạy thực tế với dữ liệu lớn trên Firestore production, cần tạo composite index nếu bổ sung query kết hợp `where(...)` + `orderBy(...)`:
  - `courses`: `(approvalStatus ASC, __name__ ASC)` (mặc định thường tự xử lý với `documentId()`, nhưng nên kiểm tra console link nếu Firestore yêu cầu)
  - `registrations`: `(institutionId ASC, __name__ ASC)`, `(learnerUid ASC, __name__ ASC)`
  - `registrationInternalNotes`: `(institutionId ASC, __name__ ASC)`

### Migration tương thích ngược (`courseId` cũ → `programId / cohortId / branchId / classCount`)
1. **Dry-run (không ghi)**: Đọc toàn bộ `courses` & `registrations` bằng script Node/Admin SDK ở chế độ chỉ đọc; in bảng ánh xạ đề xuất (`courseId` → `programId = course.programId || course.id`, `cohortId = course.cohortId || "${course.id}-c1"`, `openAt/closeAt` chuẩn hóa UTC ISO nếu có). Báo cáo các bản ghi thiếu `institutionId` hoặc `approvalStatus` bất thường.
2. **Backfill từng lô nhỏ (batch ≤ 200 docs)**: Chỉ bổ sung field mới nếu thiếu, **không xóa** `courseId` cũ hay các field hiện có. Lưu bản sao JSON snapshot trước khi chạy (ngoài repo, mã hóa/phân quyền nội bộ).
3. **Rollback**: Vì mọi thay đổi schema đều additive/optional và UI vẫn fallback về `courseId`, rollback code chỉ cần revert phiên bản app/rules; rollback dữ liệu dùng snapshot trước migration để restore các field mới về trạng thái cũ hoặc xóa đúng các field đã backfill bằng `FieldValue.delete()`.

---

## 8. Bảng đối soát nguồn dữ liệu vs UI

| Chỉ số | Nguồn chính thức | UI hiển thị | Trạng thái đối soát production |
| --- | --- | --- | --- |
| Tổng trường đào tạo | `institutions` (loại `isDemo`, dedupe `id`) | `HeroMasthead`, `ReconciliationPanel` | `Chưa xác minh số lượng production` |
| Tổng chương trình đang mở | `courses` (`approvalStatus == 'approved'`, `[openAt, closeAt)` theo `Asia/Ho_Chi_Minh`, không `isPaused/isHidden/isDeleted/isDemo`) | `HeroMasthead`, `ReconciliationPanel` | `Chưa xác minh số lượng production` |
| Tổng khóa sau lọc / Đã tải | Predicate chung `matchesCatalogFilter` + `loadedCoursesCount` + `hasMore` | `HeroMasthead`, board khóa học, `ReconciliationPanel` | `Chưa xác minh số lượng production` |
| Ghế còn lại | `capacity - activeHoldCount - confirmedCount` (nếu thiếu quota → `"Liên hệ trường"`) | `CourseModals` | `Chưa xác minh số lượng production` |
| Tỷ lệ việc làm/đầu ra cựu học viên | Chỉ hiện khi có `VerifiedOutcomeMetadata` đã kiểm duyệt | `CourseModals` | Đã tắt helper giả lập `getAlumniOutcomeForCourse` |
| Ghi chú nội bộ nhân sự | Collection riêng `/registrationInternalNotes/{regId}` | `AdminCms` (chỉ staff) | Đã tách schema; cần deploy rules & migrate ghi chú cũ (nếu có) |

---

## 9. Hành động cần thực hiện bên ngoài AI Studio

1. **Chạy Emulator Security Rules Test thật**: Trên máy/CI có Java 17+ và Firebase CLI, cài `npm install -D @firebase/rules-unit-testing` (hoặc dùng môi trường CI riêng) và chạy `npm run test:rules` để xác minh live cả 16 tình huống bảo mật (đặc biệt test cách ly `registrationInternalNotes`, `auditLogs` append-only, chặn `approvalStatus != 'approved'`).
2. **Deploy `firestore.rules` sau khi test Emulator pass**: `firebase deploy --only firestore:rules` (chỉ làm sau khi đã kiểm tra & có backup snapshot).
3. **Sửa hạ tầng deploy Vercel vs Express backend** (Mục 5) để `/api/ai/*` và `/sitemap.xml` hoạt động trên production.
4. **Kiểm tra & đối soát số lượng thật trên Firestore production** bằng tài khoản `super_admin` trong tab **Đối soát dữ liệu** của Admin CMS, kiểm chứng có dữ liệu `legacyLocalRegistrationsCount` hay ghi chú nội bộ cũ trong `registrations.staffNote` cần backfill sang `registrationInternalNotes`.
5. **Tạo tài khoản kiểm thử tổng hợp (synthetic)** trên staging project để chạy đầy đủ kịch bản end-to-end trong `TEST_PLAN.md` trước khi phát hành chính thức.
