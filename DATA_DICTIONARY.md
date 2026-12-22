# Data Dictionary — Học Hành Asia (`v7.0.0-rc1`)

## 1. Mức độ tin cậy dữ liệu (`DataTrustTier`)
| Giá trị | Ý nghĩa hiển thị | Quy tắc sử dụng |
| --- | --- | --- |
| `verified` | Đã xác minh | Chỉ dùng khi bản ghi được duyệt từ nguồn chính thức/Firestore hợp lệ |
| `editorial_reference` / `reference` | Biên tập / Tham khảo | Không cộng vào số liệu tuyển sinh thật; luôn gắn nhãn cảnh báo |
| `outdated_or_unverified` | Chưa cập nhật / Chưa xác minh | Cần đối soát lại trực tiếp với đơn vị đào tạo |

## 2. Hệ sinh thái 16 nhóm ngành (`educationCategories` / `EducationCategoryRecord`)
- `id`: `HH01`–`HH16` (mở rộng động từ Admin CMS).
- `slug`, `name`, `nameEn`, `group`, `subcategories[]`, `dynamicAttributes[]`, `filterKeys[]`, `routeView`, `enabled`.

## 3. Đơn vị hành chính có phiên bản (`src/data/adminDivisions.ts`)
- `ADMIN_DIVISIONS_VERSION`: `'2026.1-vn-ref'`
- Danh sách 8 tỉnh/thành mẫu kèm quận/phường tham khảo phục vụ lọc địa lý nhất quán trên các Academy hub và Partner Portal.

## 4. Khóa học (`CourseProgram` / `courses`)
- `id`, `code`, `title`, `institutionId`, `category`, `city`, `address`, `isOnline`.
- `tuitionVnd`, `tuitionKnown`, `tuitionNote`, `extraFeesNote`, `feeRefundPolicy`.
- `startDate`, `scheduleText`, `timeSlot`, `duration`, `certificateName`, `approvalStatus`, `windowStartIso`, `windowEndIso`, `windowVerifiedBy`, `isPaused`.

## 5. Driving Academy Pro (`EnhancedDrivingPracticeBooking` / `drivingPracticeBookings`)
- Cô lập theo `ownerUid`.
- `bookingKind`: `'self_plan'` | `'booking_request'` | `'center_confirmed'`.
- Trường bổ sung V6.2: `instructorName`, `vehicleLabel`, ngày hợp lệ theo `Asia/Ho_Chi_Minh` (`src/utils/vnDateTime.ts`).

## 6. Vocational / Professional / Certification
- **Vocational (`VocationalTrack`)**: 12 nhóm nghề, so sánh 2–3 ngành & tính ngân sách học phí.
- **Professional (`ProfessionalTrack`)**: 12 lĩnh vực, phân biệt 4 cấp pháp lý (`skill_training`, `completion_certificate`, `professional_certificate`, `practicing_license`).
- **Certification Trust Center**: ngày nhắc hạn theo giờ VN, chỉ đối soát bản ghi thuộc nền tảng (không giả lập `Verified` từ ô nhập mã).

## 7. Collections mới trong V7.0 (`firestore.rules`, `firestore.indexes.json`, `firebase-blueprint.json`)
### `educationRequests` (`/dang-nhu-cau`)
- Nhu cầu học tập do học viên đăng (`ownerUid`), gồm: `categoryId`, `title`, `city`, `budgetRange`, `deliveryFormat`, `status`, `contactConsentShared` (boolean — chỉ chia sẻ thông tin liên hệ khi bật đồng ý), `flagged` (cờ phản ánh).
- Chống spam phía client bằng cooldown 15 giây; quyền đọc/ghi siết chặt theo `ownerUid` / nhân sự duyệt.

### `educationProposals`
- Đề xuất phản hồi của đối tác đào tạo cho một `educationRequest` (`requestId`, `partnerUid`, `institutionId`, `summary`, `tuitionEstimateNote`, `status`).
- Cô lập theo `partnerUid`/`institutionId` và chủ sở hữu nhu cầu.

### `partnerApplications` (`/doi-tac`)
- Hồ sơ đăng ký đối tác đào tạo (`ownerUid`, `partnerType` thuộc 6 loại hình, `organizationName`, `provinceCode`, `verificationStatus: 'pending_review' | ...`, `selectedSandboxTier: 'partner_basic' | 'partner_pro' | 'partner_enterprise'`, `billingActive: false`).

## 8. Marketplace 360 (`MarketplaceStageId` trong `src/types/v7Types.ts`)
- Theo dõi 8 giai đoạn khép kín; đánh giá xác thực chỉ mở khi `canSubmitVerifiedReview(stage)` trả `true` (đã xác nhận học/hoàn thành giai đoạn hợp lệ).

## 9. Learning Passport 360 Pro & Adapters (`IntegrationAdapterStatus`)
- 4 adapter tách rời (đều đặt `requiresUserConsent: true`): `viecai`, `nexo-erp`, `vinaoffice`, **`roar-coffee`**.
- Tách rõ `self_declared` vs `verified_platform` và hỗ trợ thu hồi quyền chia sẻ.

## 10. Cờ thương mại hóa (`MonetizationFeatureFlags`)
- `livePaymentsEnabled`: luôn khóa **`false`**; toàn bộ cờ tính năng thương mại mặc định tắt (`billingActive: false`).
