# UPGRADE_REPORT — ThôngTinHọcHành / Học Hành Asia (`v4.1.1`)

- **Phiên bản trước**: `v4.1.0` (mốc đối chiếu audit commit `37633dde90f7c9de8e3ee4a238274196ce419fef`)
- **Phiên bản hiện tại**: `v4.1.1`
- **Ngày hoàn tất cục bộ**: `2026-12-21`
- **Cơ sở dữ liệu mục tiêu**: Firebase Firestore (`ai-studio-thngtinhchnhchuy-64d7eafb-bd7a-4b83-b613-e850aac61493`)
- **Trạng thái triển khai production**: **CHƯA SẴN SÀNG / CHƯA TRIỂN KHAI** — theo đúng ràng buộc an toàn (không tự deploy, không thêm dữ liệu mẫu vào production, không xóa dữ liệu), và còn 2 mục bắt buộc chưa thể kiểm chứng trong container: (1) chạy thật `npm run test:rules` trên Firestore Emulator vì thiếu Java (`NO_JAVA`), (2) đối soát số liệu & luồng 2 phiên thật trực tiếp trên môi trường Firestore production/staging.

---

## 1. Bảng trạng thái 6 hạng mục `v4.1.1`

| # | Hạng mục | Trạng thái | Ghi chú & Bằng chứng |
| --- | --- | --- | --- |
| 1 | Biên dịch `firestore.rules` + cấu hình Emulator + CI không skip | **PASS (static)** / **BLOCKED (emulator runtime: NO_JAVA)** | Đã cài `firebase-tools@16.0.1` & `@firebase/rules-unit-testing`; tạo `firebase.json` trỏ `demo-hochanh-rules-test`; tách `isValidCourse` thành 7 hàm con (`hasValidCourseKeys`, `isValidCourseIdentity`, `isValidCourseScheduleAndFee`, `isValidCourseLocation`, `isValidCourseFlags`, `isValidCourseHierarchy`, `isValidCourseMeta`); `npx eslint firestore.rules` exit `0`. Đã thêm `.github/workflows/ci.yml` chạy Java 21 + `CI=true npm run test:rules`. Runtime emulator bị chặn tại container: `Error: Could not spawn java -version. Please make sure Java is installed and on your system PATH.` |
| 2 | Sửa đường đi học viên lần đầu (`getDoc` trước `setDoc`) & 5 loại yêu cầu | **PASS (unit & code)** / **UNVERIFIED (emulator live)** | Thêm `executeCreateFirstRegistration` trong `src/utils/submissionGuard.ts` và áp dụng tại `src/services/firestoreService.ts`: kiểm tra khóa tồn tại, đúng `institutionId`, đúng `cohortId`, `approvalStatus == 'approved'`, không paused/hidden/deleted, còn hạn `[openAt, closeAt)` → gọi `setDoc` trực tiếp (KHÔNG `getDoc` ID chưa tồn tại trước khi tạo) → chỉ đọc phục hồi cùng `learnerUid` nếu write lỗi. Mở rộng `intent` thành 5 loại: `consult`, `callback`, `trial`, `hold`, `enroll`. Rules `allow get` bổ sung guard `resource != null`. |
| 3 | Số thật bắt buộc — bỏ fallback `INITIAL_COURSES`, bỏ mặc định `approved`, gỡ số mô phỏng | **PASS (unit & code)** | `src/App.tsx`: tách `isFirestoreLive` và `showReferenceCatalog` (`false` mặc định); live rỗng trả đúng `0` kể cả khi đã có trường; không trộn `localCourses` / `courseOverrides` vào số live; nút riêng để mở danh mục biên tập tham khảo kèm nhãn không cộng vào số tuyển thật. `src/utils/catalogCounting.ts`: bỏ mặc định `'approved'`, thêm `missingApproval` & `missingWindow`; bắt buộc `[openAt, closeAt)` hợp lệ & `windowConfirmed !== false` trừ `isContinuous === true`. `realCoursesExpansion3.ts`: gỡ `idx % 9` / `idx % 11`, đặt `windowConfirmed: false`, `views: 0`, `rating: 0`, `seatsLeft: 0`. Gỡ `mostViewed: true` ở `educationData.ts` & `realCoursesExpansion.ts`. Ẩn lượt xem/đánh giá/ghế chưa xác thực trong UI (`CourseBoard`, `CompareBar`, `SchoolSubpage`, `SchoolStorefrontHub`, `CourseModals`, `SeatAlertRadarHub`, `AdminCms`, `SchoolGrowthTools`). `seedInitialCatalog` lưu `approvalStatus: 'pending'`, `mostViewed: false`, `views: 0`, `rating: 0`. |
| 4 | Bỏ cắt cụt `100x20` / `100x10`, đồng hồ sống & đối soát | **PASS (unit & code)** | `loadPublicCatalog` tăng trần an toàn lên `200x200` (40.000 doc/collection) kèm `getCountFromServer` để tính cờ `isCompleteCourses` / `isCompleteInstitutions`. `HeroMasthead` phân biệt rõ **Tổng**, **Đã tải** (khi `!isComplete`), **Khớp lọc**, và **Danh mục tham khảo**. Thêm `catalogClockIso` tự cập nhật mỗi 60s và khi `visibilitychange`. Test `0` khóa với trường có sẵn, `2001` khóa, `1001` trường, thiếu duyệt, nhiều lớp 1 chương trình, xóa, hết hạn đều **PASS**. |
| 5 | Cách ly tài khoản A → B & đối chiếu `vercel.json` vs `server.ts` | **PASS (unit & code)** | Tạo `src/utils/accountStorage.ts` (`::uid::...`, từ chối ghi khi chưa đăng nhập). `src/App.tsx` xóa sạch toàn bộ state cá nhân (`registrations`, `eventRegs`, `issuedCerts`, `flashClaims`, `b2bRequests`, `visitBookings`, `mentorBookings`, `appliedJobIds`, `trialPasses`, `savedCourseIds`, `followedSchoolIds`, `savedExamIds`, `watchedCourseIds`, `affiliateProfile`, `lmsEnrollments`, `seatAlertPrefs`) ngay trong `onAuthStateChanged` trước khi nạp key của tài khoản mới; bỏ seed `INITIAL_B2B_REQUESTS` cho user đăng nhập. `vercel.json` đổi rewrite thành `"/((?!api/).*)"` để `/api/*` không bị rewrite về SPA `index.html`. |
| 6 | Lint, Build, Test, Smoke test & Cập nhật tài liệu | **PASS** (trừ emulator `NO_JAVA` & live prod) | `npm test` 14/14 PASS; `npx eslint firestore.rules` exit 0; `npm run lint` PASS; `npm run build` PASS; smoke test Express server PASS. |

---

## 2. Đối chiếu mốc `INITIAL_COURSES` trước và sau khi sửa (KHÔNG phải tổng production)

Chạy `computeCatalogMetrics(INITIAL_COURSES, INSTITUTIONS, {}, '2026-12-20T05:00:00Z')`:

| Chỉ số | Trước sửa (`v4.1.0`) | Sau sửa (`v4.1.1`) | Lý do thay đổi |
| --- | --- | --- | --- |
| `platformTotalRows` | `229` | `229` | Tổng bản ghi biên tập tĩnh (không đổi) |
| `recruitingProgramsCount` | `229` | **`0`** | Bỏ mặc định `approvalStatus \|\| 'approved'` và yêu cầu xác nhận thời hạn hợp lệ (`windowConfirmed !== false`) |
| `excluded.missingApproval` | *(bị coi là approved)* | **`129`** | 129 bản ghi cũ thiếu `approvalStatus` → chờ duyệt/đối soát |
| `excluded.missingWindow` | *(bị bỏ qua)* | **`100`** | 100 bản ghi `realCoursesExpansion3.ts` dùng chung thời hạn chưa xác nhận từng trường (`windowConfirmed: false`) |
| `mostViewed === true` | `16` (`12` bản ghi `views === 0`) | **`0`** | Đã gỡ toàn bộ `idx % 9 === 0` và flag mô phỏng |

---

## 3. Nguồn gốc từng chỉ số hiển thị trên UI

| Chỉ số | Nguồn chính thức | Quy tắc hiển thị | Trạng thái đối soát Production |
| --- | --- | --- | --- |
| Tổng chương trình đang tuyển | Firestore `courses` (`approvalStatus == 'approved'`, `[openAt, closeAt)` ICT, `windowConfirmed !== false`, không paused/hidden/deleted/demo) | Chỉ hiện tổng khi `isCompleteCourses === true`; nếu rỗng trả đúng `0`; nếu bị cắt chỉ hiện `"Đã tải X"` | Chưa xác minh production |
| Tổng đơn vị tuyển sinh | Firestore `institutions` đang hoạt động có ít nhất 1 đợt đang tuyển hợp lệ | Dedupe theo `institutionId` | Chưa xác minh production |
| Tổng khớp lọc | `matchesCatalogFilter` dùng chung giữa danh sách và bộ đếm | Bao gồm bộ lọc bán kính Haversine thật (loại online khỏi bán kính km) | Đã kiểm chứng unit |
| Lượt xem khóa học | `viewEventCount` (chỉ sự kiện đo thật) | Ẩn / ghi `"Chưa đo"` khi `<= 0` | Chưa có collector sự kiện thật trên prod |
| Đánh giá sao | `reviewCount > 0 && rating > 0` | Ẩn sao khi chưa có đánh giá xác thực | Chưa xác minh production |
| Chỗ trống còn lại | `capacity - activeHoldCount - confirmedCount` (`getRemainingSeats`) | Hiển thị `"Liên hệ trường"` khi thiếu quota xác nhận | Chưa xác minh production |
| Tỷ lệ chuyển đổi | Chưa có nguồn sự kiện đo thật | Hiển thị `"Chưa đo"` (đã gỡ `6.8%` và `+24%` hardcode) | Cần tích hợp analytics thật |

---

## 4. Tóm tắt tệp thay đổi (diff summary — workspace không có `.git`)

- **Tạo mới**: `firebase.json`, `.github/workflows/ci.yml`, `src/utils/accountStorage.ts`
- **Cập nhật cốt lõi**: `firestore.rules`, `firestore.rules.test.ts`, `package.json`, `vercel.json`, `src/types/education.ts`, `src/utils/submissionGuard.ts`, `src/utils/catalogCounting.ts`, `src/services/firestoreService.ts`, `src/App.tsx`, `src/data/appVersion.ts` (`v4.1.1`)
- **Gỡ số/flag mô phỏng**: `src/data/realCoursesExpansion3.ts`, `src/data/realCoursesExpansion.ts`, `src/data/educationData.ts`, `src/components/CourseBoard.tsx`, `src/components/CompareBar.tsx`, `src/components/SchoolSubpage.tsx`, `src/components/SchoolStorefrontHub.tsx`, `src/components/CourseModals.tsx`, `src/components/SeatAlertRadarHub.tsx`, `src/components/AdminCms.tsx`, `src/components/SchoolGrowthTools.tsx`, `src/components/HeroMasthead.tsx`
- **Kiểm thử & Tài liệu**: `tests/catalogAndGuards.test.ts` (14 test), `TEST_PLAN.md`, `UPGRADE_REPORT.md`
- **Lưu ý bảo toàn SEO**: Thẻ `<meta name="google-site-verification" content="QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c" />` trong `/index.html` được giữ nguyên.

---

## 5. Kế hoạch Rollback

1. **Code & Hosting**: Hoàn nguyên về bản `v4.1.0` trước đó (hoặc tag/snapshot phát hành trên Git/Vercel); không có migration xóa hay đổi tên trường cũ trong Firestore.
2. **Firestore Rules**: Do chưa tự deploy rules mới trong phiên này, production giữ nguyên rules đang chạy; khi deploy lên staging/prod sau này, lưu bản sao rules cũ trước `firebase deploy --only firestore:rules` để revert tức thì nếu phát sinh từ chối ngoài ý muốn.
3. **Dữ liệu cục bộ trình duyệt**: `accountStorage.ts` chỉ tạo khóa mới dạng `...::uid::<UID>`, không xóa khóa cũ. Rollback code vẫn tương thích hoàn toàn.

---

## 6. Việc bắt buộc phải làm trước khi tuyên bố sẵn sàng Production

1. Cài **Java 21** (hoặc đẩy code lên GitHub để `.github/workflows/ci.yml` chạy) và xác nhận `CI=true npm run test:rules` đạt **PASS 100%** (không skip).
2. Triển khai `server.ts` dạng Node service (hoặc chuyển `/api/*` + `/sitemap.xml` sang Vercel Serverless Functions), vì `vercel.json` hiện tại chỉ phục vụ SPA tĩnh (đã chặn `/api/*` trả HTML nhưng chưa chạy được Express routes trên Vercel static).
3. Đối soát trực tiếp dữ liệu Firestore production trong Admin CMS tab **Đối soát dữ liệu** và xác nhận thời hạn tuyển sinh thực tế cho từng trường trước khi chuyển `windowConfirmed` sang `true` hoặc duyệt `approvalStatus: 'approved'`.
4. Chạy kịch bản 2 phiên thật (Học viên A + Trường UEH + Trường FTU + Học viên B) trên staging để xác nhận thực địa.
