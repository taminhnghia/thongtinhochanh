# TEST_PLAN — ThôngTinHọcHành / Học Hành Asia (`v5.0.0-rc1`)

Mục tiêu bản `v5.0.0-rc1`: giữ vững nguyên tắc **số liệu thật, không bịa/không cắt cụt**, đồng nhất danh sách/bộ đếm/cấp học/bản đồ qua `selectCatalogSnapshot`, đồng bộ đồng hồ máy chủ (`/api/catalog/time`), chặn gửi hồ sơ chính thức lên bản ghi `editorial_seed`/`demo`, mở rộng hồ sơ phụ huynh đa con & chia sẻ có chọn lọc/thu hồi, phân quyền 6 vai trò / 12 trạng thái CRM, gói đối tác sandbox (`billingActive: false`), tìm kiếm tự nhiên qua máy chủ Gemini, đồng thời **mở xem tạm tất cả 229 khóa học & 70 cơ sở tham khảo** kèm nhãn rõ ràng và nút quay lại số liệu live.

---

## 1. Môi trường & Phiên bản đã ghi nhận

- Phiên bản ứng dụng: `v5.0.0-rc1` (`21/12/2026`)
- Node.js / runtime: Vite + Express (`server.ts`), Bun lockfile (`bun.lock`)
- `firebase-tools`: `16.0.1` (`devDependencies`)
- `@firebase/rules-unit-testing`: đã cài trong `devDependencies`
- Java trong container AI Studio: **Không có (`NO_JAVA`)** → Chạy CI bằng Java 21 (`temurin`) qua `.github/workflows/ci.yml`
- Firestore Emulator config: `/firebase.json` (project `demo-hochanh-rules-test`, port `127.0.0.1:8080`, `singleProjectMode: true`)
- Composite indexes: `/firestore.indexes.json` (`courses`, `registrations`, `auditLogs`, `childProfiles`, `applicationShares`)

---

## 2. Tài khoản kiểm thử tổng hợp (Synthetic Test Roles)

| Vai trò | UID giả lập | Quyền phạm vi |
| --- | --- | --- |
| Guest | *(chưa đăng nhập)* | Xem danh mục đã duyệt hoặc xem tạm danh mục tham khảo; không ghi dữ liệu cá nhân vào storage dùng chung |
| Learner A / B | `learner-a`, `learner-b` | Tạo/xem/hủy phiếu của chính mình; cách ly hoàn toàn khi đổi tài khoản trên cùng thiết bị |
| Parent A / B | `parent-a`, `parent-b` | Quản lý `childProfiles` & `applicationShares` đa con; chia sẻ chọn lọc trường dữ liệu & thu hồi bất kỳ lúc nào |
| School Counselor | `counselor-ueh` | Chăm sóc hồ sơ CRM theo phạm vi cơ sở được phân công |
| School Manager UEH / FTU | `mgr-ueh`, `mgr-ftu` | Quản lý khóa, hạn tuyển, hồ sơ thuộc đúng `managedInstitutionId`; không xem được hồ sơ trường khác |
| Editor / Super Admin | `editor-1`, `admin-1` | Duyệt khóa, đối soát, audit log, toàn quyền CMS |

---

## 3. Lệnh tái hiện kiểm thử

```bash
# 1. Kiểm tra cú pháp Firestore rules
npx eslint firestore.rules

# 2. TypeScript strict check
npm run lint

# 3. Unit & integration tests (19/19 ca)
npm test

# 4. Chạy dry-run migration chỉ đọc (không ghi Firestore)
npx tsx scripts/migrateCatalogDryRun.ts

# 5. Build production bundle (đã tách manualChunks)
npm run build

# 6. Kiểm thử thực trên Firestore Emulator (yêu cầu Java 21)
CI=true npm run test:rules
```

- Khi `CI=true` hoặc `REQUIRE_EMULATOR=1` mà thiếu `FIRESTORE_EMULATOR_HOST`, `firestore.rules.test.ts` **báo lỗi cứng (FAIL)** thay vì skip âm thầm.

---

## 4. Ma trận kết quả `v5.0.0-rc1`

| Hạng mục | Lệnh / Kịch bản | Trạng thái | Ghi chú thực tế |
| --- | --- | --- | --- |
| Rules syntax | `npx eslint firestore.rules` | **PASS** | Exit 0; đã bổ sung `counselor`/`parent`, `isCourseWindowOpenForServerTime`, `isSeatIntentAllowedForCourse`, chặn `editorial_seed`/`demo`, `/childProfiles`, `/applicationShares`, `/partnerSubscriptions` (`billingActive == false`) |
| Rules Emulator (live) | `npm run test:rules` | **BLOCKED (NO_JAVA)** | Container thiếu Java 21 (`NO_JAVA`). Bắt buộc chạy trên CI có Java 21 trước khi deploy rules |
| Unit & integration tests | `npm test` | **PASS (19/19)** | Bao phủ 14 ca `v4.1.1` + 5 ca `v5.0.0-rc1`: `onlyRecruiting` & `selectCatalogSnapshot` (live `0` vs tham khảo `229`), đồng hồ máy chủ vs thiết bị lệch & cấp học `gdtx`/`so-cap`, hồ sơ phụ huynh 2 tài khoản/đa con/thu hồi, waitlist vs hold & content-bound idempotency & CRM RBAC & re-approval khi sửa trường trọng yếu, partner entitlements sandbox & natural search sanitizer & dry-run migration |
| Migration dry-run | `npx tsx scripts/migrateCatalogDryRun.ts` | **PASS** | `totalScanned: 229`, `duplicateIds: []`, `missingApprovalCount: 129`, `missingOrUnconfirmedWindowCount: 229` (không tự duyệt, chỉ đọc) |
| TypeScript check | `npm run lint` (`tsc --noEmit`) | **PASS** | 0 lỗi TypeScript |
| Production build | `npm run build` | **PASS** | Built in `2.50s` với `manualChunks` (`vendor-firebase`, `vendor-icons`, `vendor-react`, `data-editorial`, `data-reference-catalog`) |
| Express API smoke test | `/api/catalog/time`, `/api/partner/check-entitlement`, `/api/ai/natural-search`, `/api/nonexistent`, `/robots.txt`, `/sitemap.xml` | **PASS** | `/api/catalog/time` trả `200` JSON `source: "server"`; `/api/partner/check-entitlement` trả `200` JSON `billingActive: false`; `/api/ai/natural-search` từ chối `400` khi thiếu `consentGiven: true` và trả `200` JSON grounded khi có đồng ý; `/api/nonexistent` trả `404` JSON (không trả SPA HTML) |
| Xem tạm toàn bộ dữ liệu tham khảo | Mở trang chủ mặc định (`showReferenceCatalog = true`) | **PASS (UI/code)** | Hiển thị đủ 229 khóa & 70 cơ sở tham khảo kèm banner vàng `"Đang mở xem tạm tất cả khóa học tham khảo (không cộng số tuyển thật)"` và nút `"Quay lại số liệu live"`; số tuyển thật vẫn tách riêng là `0` khi live rỗng |
| SEO Meta verification | `grep -c "google-site-verification" index.html` | **PASS** | Đúng 1 thẻ `QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c` |
| Production Firestore live check | Đối soát DB production & 2 phiên thật học viên/trường | **UNVERIFIED (Production)** | Chưa xác minh số lượng production; không tự deploy, không ghi/xóa dữ liệu live |
| Vercel Node runtime | `/api/*` trên deploy Vercel tĩnh | **UNVERIFIED (Deploy)** | `vercel.json` đã loại trừ `/api/` khỏi rewrite SPA; cần triển khai `server.ts` dạng Node service hoặc tách Serverless Functions (xem `/api/README.md`) |

---

## 5. Kịch bản E2E cần chạy trên Staging / Emulator có Java 21

| ID | Kịch bản | Kết quả mong đợi |
| --- | --- | --- |
| E2E-01 | Học viên lần đầu gửi đăng ký (ID mới chưa tồn tại) | Không gọi `getDoc` trước `setDoc`; tạo thành công ngay lần đầu; cùng mã sau tải lại |
| E2E-02 | Nhấn đúp / mất phản hồi mạng khi gửi đăng ký | Tái sử dụng content-bound `idempotencyKey`; không tạo trùng |
| E2E-03 | Gửi hồ sơ chính thức vào khóa `editorial_seed` / `demo` hoặc khóa đã đầy chỗ (`hold`/`enroll`) | Bị UI & rules từ chối; khóa đầy chỗ chỉ cho phép `waitlist` |
| E2E-04 | Trường khác (`mgr-ftu`) cố đọc hồ sơ gửi cho `ueh` | Bị rules từ chối (`PERMISSION_DENIED`) |
| E2E-05 | Phụ huynh A chia sẻ chọn lọc hồ sơ con cho trường rồi thu hồi | Trường chỉ thấy trường được chia sẻ; sau khi thu hồi mất quyền đọc ngay |
| E2E-06 | Chế độ xem tạm tham khảo vs live | Bấm `"Quay lại số liệu live"` đưa số hiển thị về đúng số Firestore live (`0` nếu live rỗng) |
| E2E-07 | Đồng hồ thiết bị lệch so với giờ máy chủ | `GET /api/catalog/time` hiệu chỉnh độ lệch `clockOffsetMsRef`; `ReconciliationPanel` hiển thị rõ nguồn đồng hồ (`máy chủ` vs `thiết bị`) |
| E2E-08 | Đổi tài khoản A → B trên cùng thiết bị | Xóa sạch state cá nhân của A trước khi nạp key `::uid::B` |
