# TEST_PLAN — ThôngTinHọcHành / Học Hành Asia (`v4.1.1`)

Mục tiêu bản `v4.1.1`: bảo đảm **số liệu thật, không bịa/không cắt cụt**, **hồ sơ học viên đến đúng trường không lỗi lần đầu**, **cách ly tài khoản A → B**, và **không trả SPA HTML cho route `/api/*`**. Kiểm thử chỉ dùng **dữ liệu tổng hợp (synthetic)** và emulator độc lập (`demo-hochanh-rules-test`) — tuyệt đối không deploy hay xóa dữ liệu production.

---

## 1. Môi trường & Phiên bản đã ghi nhận

- Node.js: `v22.24.0`
- npm: `10.9.9`
- `firebase-tools`: `16.0.1` (`devDependencies`)
- `@firebase/rules-unit-testing`: đã cài trong `devDependencies`
- Java trong container AI Studio: **Không có (`NO_JAVA`)** → Chạy CI bằng Java 21 (`temurin`) qua `.github/workflows/ci.yml`
- Firestore Emulator config: `/firebase.json` (project `demo-hochanh-rules-test`, port `127.0.0.1:8080`, `singleProjectMode: true`)
- Git history: thư mục workspace không chứa `.git` (không có git commit log tại chỗ; diff được thống kê theo tệp chỉnh sửa)

---

## 2. Tài khoản kiểm thử tổng hợp (Synthetic Test Roles)

| Vai trò | UID giả lập | Email giả lập | `email_verified` | Quyền phạm vi |
| --- | --- | --- | --- | --- |
| Guest | *(chưa đăng nhập)* | — | — | Xem danh mục đã duyệt; không ghi dữ liệu cá nhân vào storage dùng chung |
| Learner A | `learner-a` | `learner-a@example.test` | `true` | Tạo/xem/hủy phiếu của chính `learner-a` |
| Learner B | `learner-b` | `learner-b@example.test` | `true` | Không đọc/sửa/khôi phục được phiếu của `learner-a` |
| Spoofed Admin | `spoof` | `tmn26101980@gmail.com` | `false` | Bị từ chối quyền quản trị vì chưa xác minh email |
| School Manager UEH | `mgr-ueh` | `mgr-ueh@example.test` | `true` | Chỉ xem/cập nhật khóa & hồ sơ của `managedInstitutionId: "ueh"` |
| School Manager FTU | `mgr-ftu` | `mgr-ftu@example.test` | `true` | Không đọc được hồ sơ gửi cho `ueh` |
| Editor | `editor-1` | `editor@example.test` | `true` | Duyệt khóa, xem/cập nhật ghi chú nội bộ & audit log |
| Super Admin | `admin-1` | `tmn26101980@gmail.com` | `true` | Toàn quyền CMS & đối soát |

---

## 3. Lệnh tái hiện kiểm thử

```bash
# 1. Kiểm tra cú pháp Firestore rules
npx eslint firestore.rules

# 2. TypeScript strict check
npm run lint

# 3. Unit & integration tests (14/14 ca)
npm test

# 4. Build production bundle
npm run build

# 5. Kiểm thử 16+ ca bảo mật thực trên Firestore Emulator (yêu cầu Java 21)
CI=true npm run test:rules
```

- Khi `CI=true` hoặc `REQUIRE_EMULATOR=1` mà thiếu `FIRESTORE_EMULATOR_HOST`, `firestore.rules.test.ts` **báo lỗi cứng (FAIL)** thay vì âm thầm skip.

---

## 4. Ma trận kết quả `v4.1.1`

| Hạng mục | Lệnh / Kịch bản | Trạng thái | Ghi chú thực tế |
| --- | --- | --- | --- |
| Rules syntax | `npx eslint firestore.rules` | **PASS** | Exit 0, 0 lỗi, 0 cảnh báo sau khi tách `isValidCourse` thành 7 helper nhỏ |
| Rules Emulator (16+ case thực) | `npm run test:rules` | **BLOCKED (NO_JAVA)** | Container thiếu Java (`Error: Could not spawn java -version. Please make sure Java is installed and on your system PATH.`). Đã thêm `.github/workflows/ci.yml` dùng Java 21 |
| Unit & integration tests | `npm test` | **PASS (14/14)** | Bao phủ: hierarchy counting, `[openAt, closeAt)` ICT, 81+2 draft, no-fake-rate/tuition/seat, epoch A→B, double-click idempotency, last-seat atomic, URL routing, radius filter, create-first registration & retry recovery, strict `missingApproval`/`missingWindow`, `0` khóa với trường có sẵn, `2001` khóa / `1001` trường, UID-scoped storage A→B, kiểm chứng `INITIAL_COURSES` không còn `mostViewed` giả |
| TypeScript check | `npm run lint` (`tsc --noEmit`) | **PASS** | Sau khi sửa narrowing kiểu `recovered` trong `src/utils/submissionGuard.ts` |
| Production build | `npm run build` | **PASS** | Xem log kiểm chứng trong `UPGRADE_REPORT.md` |
| Smoke test server Express | `/`, `/robots.txt`, `/sitemap.xml`, `/api/nonexistent`, `POST /api/ai/skill-gap` | **PASS** | `/api/*` trả JSON 404/400, không trả SPA HTML |
| Production Firestore live check | Đối soát trực tiếp DB production & 2 phiên thật học viên/trường | **UNVERIFIED (Production)** | Không tự deploy, không đọc/ghi/xóa dữ liệu production trong phiên này |

---

## 5. Kịch bản E2E cần chạy trên Staging / Emulator có Java 21

| ID | Kịch bản | Kết quả mong đợi |
| --- | --- | --- |
| E2E-01 | Học viên lần đầu gửi đăng ký (ID mới chưa tồn tại) | Không gọi `getDoc` trước `setDoc`; tạo thành công ngay lần đầu; cùng mã sau tải lại |
| E2E-02 | Nhấn đúp / mất phản hồi mạng khi gửi đăng ký | Tái sử dụng cùng `idempotencyKey` (UID-scoped ID); không tạo trùng; khôi phục đúng bản ghi cùng UID |
| E2E-03 | Trường khác (`mgr-ftu`) cố đọc hồ sơ gửi cho `ueh` | Bị rules từ chối (`PERMISSION_DENIED`) |
| E2E-04 | Phân biệt 5 loại yêu cầu | `consult`, `callback`, `trial`, `hold`, `enroll` lưu đúng field `intent` và `reason` |
| E2E-05 | Firestore live trả `0` khóa dù có sẵn trường | Trang chủ hiển thị đúng `0`, **không** tự thay bằng `INITIAL_COURSES`; chỉ mở danh mục biên tập tham khảo khi bấm nút riêng |
| E2E-06 | Qua mốc `openAt` / `closeAt` khi để mở tab không thao tác | `catalogClockIso` tự cập nhật mỗi 60s và khi `visibilitychange` |
| E2E-07 | Đổi tài khoản A → B trên cùng thiết bị | Toàn bộ `registrations`, `eventRegs`, `issuedCerts`, `flashClaims`, `b2bRequests`, `visitBookings`, `mentorBookings`, `appliedJobIds`, `trialPasses`, `savedCourseIds`, `followedSchoolIds` của A bị xóa sạch ngay trước khi nạp key `::uid::B` |
| E2E-08 | Truy cập `/api/nonexistent` trên Vercel / Node | Không trả SPA HTML; `vercel.json` loại trừ `/api/` khỏi rewrite |
