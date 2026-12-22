# Data Dictionary — Học Hành Asia (`v6.0.0-rc1`)

## 1. Mức độ tin cậy dữ liệu (`DataTrustTier`)
| Giá trị | Ý nghĩa hiển thị | Quy tắc sử dụng |
| --- | --- | --- |
| `verified` | Đã xác minh | Chỉ dùng khi bản ghi đã được duyệt từ nguồn chính thức/Firestore hợp lệ |
| `editorial_reference` / `reference` | Biên tập / Tham khảo | Không cộng vào số liệu tuyển sinh thật; luôn gắn nhãn cảnh báo |
| `outdated_or_unverified` | Chưa cập nhật / Chưa xác minh | Cần đối soát lại trực tiếp với đơn vị đào tạo trước khi quyết định |

## 2. Hệ sinh thái 16 nhóm ngành (`educationCategories` / `EducationCategoryRecord`)
- `id`: `HH01`–`HH16` (có thể thêm mã mới từ CMS).
- `slug`, `name`, `nameEn`, `group`: định danh đường dẫn, nhãn song ngữ và nhóm phân loại (`academic`, `mobility`, `vocational`, `professional`, `digital`, `language`, `certification`, `business`, `kids`, `life`, `global`, `corporate`).
- `subcategories[]`: danh mục cấp 2.
- `dynamicAttributes[]`: thuộc tính đặc thù ngành.
- `filterKeys[]`: khóa bộ lọc riêng theo ngành.
- `routeView`: đích điều hướng nội bộ khi nhấn.
- `enabled`: bật/tắt hiển thị động trên CMS.

## 3. Khóa học (`CourseProgram` / `courses`)
- `id`, `code`, `title`, `institutionId`, `category`, `city`, `address`, `isOnline`.
- `tuitionVnd`, `tuitionKnown`, `tuitionNote`, `extraFeesNote`, `feeRefundPolicy`.
- `startDate`, `scheduleText`, `timeSlot`, `duration`, `certificateName`.
- `approvalStatus`, `windowStartIso`, `windowEndIso`, `windowVerifiedBy`, `isPaused`.
- *Lưu ý V6.0*: không có trường `extraFeeVnd` hay `refundPolicy`; khay so sánh đọc trực tiếp `extraFeesNote` và `feeRefundPolicy`.

## 4. Driving Academy (`DrivingLicenseClass`, `drivingPracticeBookings`)
- `DrivingLicenseClass`: `code`, `vehicleGroup`, `isUpgrade`, `tuitionRefMinVnd`, `tuitionRefMaxVnd`, `extraFeesRefVnd[]`, `requiredDocuments[]`, `regulationRef`, `version`, `effectiveDate`, `approvalStatus`, `trustTier`.
- `DrivingPracticeBooking` (`/drivingPracticeBookings`): lưu lịch tập lái theo `ownerUid`, gồm `licenseCode`, `centerName`, `date`, `timeSlot`, `hours`, `instructorNote`, `status` (`scheduled` | `completed`). Index tổng hợp đã khai báo trong `firestore.indexes.json`.

## 5. Vocational Academy (`VocationalTrack`)
- 12 nhóm nghề: `id`, `name`, `group`, `practiceHoursRef`, `tuitionRangeRef`, `skillsOutput[]`, `equipmentList[]`, `entryRequirements`, `certificateType`, `careerPaths[]`, `trustTier`.

## 6. Professional Academy (`ProfessionalTrack`)
- 12 lĩnh vực: phân biệt rõ 4 cấp `legalTier`:
  1. `skill_training` — Đào tạo kỹ năng
  2. `completion_certificate` — Chứng nhận hoàn thành
  3. `professional_certificate` — Chứng chỉ chuyên môn
  4. `practicing_license` — Chứng chỉ hành nghề (theo quy định pháp luật)

## 7. Certification Center (`CertificationCatalogItem`, `verificationRecords`)
- `id`, `name`, `issuer`, `issuerGroup` (`quoc-te` | `quoc-gia` | `chuyen-nganh`), `prerequisites`, `validityText`, `renewalRule`, `scopeOfUse`, `upcomingExamWindow`, `officialVerifyNote`.
- Không mô phỏng mã/chứng chỉ cơ quan nhà nước; công cụ tra cứu chỉ đối soát bản ghi thuộc nền tảng.

## 8. Hồ sơ gia đình & Chia sẻ tuyển sinh (`ChildProfile`, `ApplicationShare`)
- Tách biệt theo UID phụ huynh, hỗ trợ nhiều phụ huynh / nhiều con.
- `ApplicationShare`: chỉ chia sẻ các trường được phụ huynh tích chọn, hỗ trợ thu hồi quyền (`revoked`).

## 9. Learning Passport 360 (`learningPassports`) & Adapters
- Lưu hồ sơ học tập/mục tiêu/chứng chỉ nền tảng gắn `ownerUid`.
- `IntegrationAdapterStatus`: `viecai`, `nexo-erp`, `vinaoffice` — tất cả đặt `requiresUserConsent: true`, trạng thái tách rời để sẵn sàng đấu nối sau.

## 10. Cờ thương mại hóa (`featureFlags` / `MonetizationFeatureFlags`)
- `environment`: `'vercel_sandbox'` (hiện tại).
- `livePaymentsEnabled`: **`false`** (được khóa cứng cả trong code lẫn `firestore.rules`).
- 9 cờ tính năng: `commission`, `leadFee`, `partnerSubscription`, `sponsoredListing`, `premiumLearning`, và các cờ phụ — tất cả mặc định `enabled: false`.
