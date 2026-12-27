# Từ điển Dữ liệu Chủ (Master Data Dictionary) — Học Hành Asia (`v16.0.0-rc1`)

> **Nguồn sự thật:** `src/types/education.ts`, `src/utils/masterDataLocalization.ts`, `src/data/v6EcosystemData.ts`, và `firestore.rules`.  
> **Quy mô catalog hiện tại (trung thực):** `70` cơ sở đào tạo (`INSTITUTIONS`), `229` khóa học tham chiếu (`INITIAL_COURSES`), **`0` khóa học xác minh chính thức (`VERIFIED`)**.

---

## 1. Phân tầng dữ liệu 4 cấp (áp dụng thống nhất)

| Cấp độ | Điều kiện xác định | Hiển thị & Tin cậy |
| --- | --- | --- |
| **`DEMO`** | `isDemo === true` | Chỉ dùng minh họa chức năng; không tính vào KPI thật |
| **`REFERENCE`** | Dữ liệu biên tập/tham chiếu hoặc thiếu `https:// sourceUrl` / chưa duyệt | Ghi nhãn tham khảo rõ ràng; không hiển thị dấu tích xác thực |
| **`VERIFIED`** | `dataSource === 'firestore'`, `approvalStatus === 'approved'`, `verificationStatus === 'verified'`, và có `sourceUrl` bắt đầu bằng `https://` | Được phép tính vào KPI xác minh & hiển thị nhãn xác thực |
| **`ARCHIVED`** | `isDeleted === true` | Ẩn khỏi danh mục công khai, giữ lại cho lịch sử kiểm toán |

---

## 2. Danh mục 18 thực thể dữ liệu chủ

| # | Thực thể | Collection / Nguồn chính | Khóa chính & Liên kết quan trọng | Trường quản trị & đa ngôn ngữ |
| ---: | --- | --- | --- | --- |
| 1 | **Institution** (Cơ sở đào tạo) | `institutions` / `INSTITUTIONS` | `id`, `city`, `district`, `lat/lng` | `verified`, `verificationStatus`, `sourceUrl`, `accreditation`, `isDemo`, `isDeleted` |
| 2 | **CourseProgram** (Khóa học) | `courses` / `INITIAL_COURSES` | `id`, `code`, `institutionId`, `categoryId` (`HH01–HH16`) | `titleEn`, `summaryEn`, `tuitionVnd`, `tuitionKnown`, `startDate`, `dataSource`, `approvalStatus`, `verificationStatus`, `sourceUrl` |
| 3 | **EcosystemCategory** (Taxonomy) | `EDUCATION_ECOSYSTEM_CATEGORIES` | `id` (`HH01`–`HH16`), `slug`, `group` | `name`, `nameEn`, `description` |
| 4 | **AdminDivision** (Địa giới hành chính) | `ADMIN_DIVISIONS` | `code`, `parentCode`, `level` | `version` (`ADMIN_DIVISIONS_VERSION`), `name`, `nameEn` |
| 5 | **UserProfile** (Hồ sơ người dùng) | `users` | `uid` (khớp `request.auth.uid`) | `role` (`learner`, `school_manager`, `admin`), `emailVerified`, `institutionId` |
| 6 | **PartnerApplication** (Hồ sơ đối tác) | `partnerApplications` | `id`, `ownerUid`, `institutionId` | `status`, `sourceUrl`, `reviewedByUid`, `reviewedAtIso` |
| 7 | **EducationBooking** (Đặt lịch/tài nguyên) | `educationBookings` | `id`, `userId`, `institutionId`, `resourceType` | `slotDate`, `timeSlot`, `status`, `handledByUid`, `history[]` |
| 8 | **ResourceLock** (Khóa chống đặt trùng) | `resourceLocks` | Deterministic bucket ID (`30` phút/bucket) | `institutionId`, `resourceType`, `resourceId`, `bookingId` |
| 9 | **DrivingPracticeBooking** (Lịch học lái xe) | `drivingPracticeBookings` | `id`, `userId`, `institutionId` (bắt buộc với `booking_request`) | `bookingKind`, `status`, `instructorId`, `vehicleId`, `history[]` (append-only ≤ 25) |
| 10 | **Enrollment / Waitlist** (Đăng ký/chờ) | `enrollments` | `id`, `userId`, `courseId`, `institutionId` | `idempotencyKey`, `eligibilityTier`, `status`, `createdAtIso` |
| 11 | **CampusVisitBooking** (Hẹn tham quan) | `campusVisits` | `id`, `bookingCode`, `institutionId` | `visitorName`, `phone`, `visitDate`, `mode` |
| 12 | **SchoolQuestion** (Hỏi đáp trường) | `schoolQuestions` | `id`, `institutionId` | `authorName`, `question`, `reply`, `createdAt` |
| 13 | **VerifiedReview** (Đánh giá xác minh) | `reviews` | `id`, `courseId`, `institutionId`, `userId` | Chỉ mở khi `canSubmitVerifiedReview()` đạt điều kiện |
| 14 | **B2BTrainingRfq** (Yêu cầu đào tạo DN) | `b2bRfqs` | `id`, `companyName`, `categoryId` | `status`, `headcount`, `budgetVnd`, `responses[]` |
| 15 | **AffiliateReferral** (Giới thiệu đối tác) | `affiliateLinks` / local demo | `refCode`, `institutionId` | Gắn nhãn mô phỏng/demo khi chưa mở thanh toán live |
| 16 | **FamilyProfile** (Hồ sơ gia đình) | `familyProfiles` | `id`, `parentUids[]`, `childId` | Chia sẻ theo từng trường được chọn & thu hồi tức thời |
| 17 | **PaymentOrder / WebhookAudit** | Server ledger (`providerInterfaces.ts`) | `orderCode` (safe positive int), `idempotencyKey` | `state` (`PENDING`, `CANCELLED`, `EXPIRED`, `PAID`), `amountVnd`, audit log không PII |
| 18 | **SystemReadinessCheckpoint** | `GET /api/system/readiness` | `id` (`17` điểm cố định) | `status` (`READY` / `NOT_CONFIGURED` / `DEGRADED` / `FAILED` / `UNVERIFIED`) |

---

## 3. Quy tắc toàn vẹn & chống trùng
- **Đếm đối tác xác minh:** luôn đếm **`institutionId` duy nhất**, không nhân lặp theo số khóa học.
- **Phát hiện khóa trùng (`detectDuplicateCourses`):** chuẩn hóa NFD bỏ dấu tiếng Việt (`đ/Đ → d`) + ghép `institutionId` + `startDate`.
- **Xuất CSV an toàn:** toàn bộ ô văn bản phải đi qua `csvSafeCell()` để vô hiệu hóa công thức bảng tính.
- **Tiền tệ & múi giờ:** chỉ lưu/hiển thị VND (không tự quy đổi ngoại tệ) và chuẩn hóa mốc thời gian theo `Asia/Ho_Chi_Minh`.
