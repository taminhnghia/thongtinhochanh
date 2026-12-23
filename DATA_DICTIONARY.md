# Data Dictionary — Học Hành Asia (`v8.0.0-rc1`)

Tổng cộng **25 collections** được kiểm soát trong `firestore.rules`, **19 composite indexes** trong `firestore.indexes.json` và đồng bộ với `firebase-blueprint.json`.

## 1. Kiểu chế độ lưu trữ & đồng bộ (`src/types/v8Types.ts`)
- `StorageMode`: `'connected'` (Firestore) | `'sandbox'` (cục bộ có nhãn rõ, không gửi tới đối tác/admin).
- `DataSyncStatus`: `'idle'` | `'loading'` | `'pending'` | `'success'` | `'failed'` | `'offline'`.
- `RepositoryResult<T>`: wrapper trả về `data`, `mode`, `status`, `error`, `syncedAtIso`.

## 2. Mức độ tin cậy & 7 trạng thái quản trị dữ liệu (`DataGovernanceStatus`)
- Tin cậy: `verified`, `editorial_reference` / `reference`, `outdated_or_unverified`.
- Quản trị (`DataQualityCenterPanel.tsx`): `reference`, `draft`, `pending_verification`, `verified`, `published`, `expired`, `archived`.

## 3. Hệ sinh thái, Đơn vị hành chính & Khóa học
- `educationCategories`: 16 nhóm ngành `HH01–HH16` (mở rộng động từ Admin CMS).
- `ADMIN_DIVISIONS_VERSION`: `'2026.1-vn-ref'` (8 tỉnh/thành mẫu có phiên bản).
- `courses`: học phí minh bạch, lịch khai giảng, trạng thái duyệt, khoảng thời gian tuyển sinh `[openAt, closeAt)` theo `Asia/Ho_Chi_Minh`.

## 4. Collections cốt lõi (15 collections nền V4–V6)
- `users`, `userRoles`, `institutions`, `courses`, `registrations`, `registrationInternalNotes`, `auditLogs`, `editorialPosts`, `courseReviews`, `childProfiles`, `applicationShares`, `partnerSubscriptions`, `educationCategories`, `drivingPracticeBookings`, `learningPassports`, `verificationRecords`, `featureFlags` *(lưu ý: 17 block trước `educationRequests`, tất cả đều được bảo toàn và sửa lỗi `isStaffOrAbove()` → `isSuperAdmin() || isEditor()` trên `verificationRecords`)*.

## 5. Collections Marketplace & Connected V7–V8 (8 collections)
| Collection | Vai trò & Trường chính | Cô lập / Quy tắc chính |
| --- | --- | --- |
| `partnerApplications` | Hồ sơ đối tác (`ownerUid`, `partnerType` 12 loại + 2 legacy, `status`: `submitted`/`pending_review`/`docs_requested`/`verified`/`workspace_active`/`rejected`, `linkedInstitutionId`, `history[]`) | Không tự duyệt hoặc tự gán `institutionId` phía client |
| `educationRequests` | Siêu dữ liệu RFQ công khai (`ownerUid`, `requestKind` 9 loại, `categoryId`, `city`, `budgetRange`, `status`, `contactConsentShared`, `flagged`) | **Không lưu SĐT/email** tại bản ghi công khai |
| `requestPrivateContacts` | **Liên hệ riêng tư tách riêng** (`requestId`, `ownerUid`, `contactName`, `phone`, `email`, `note`, `consentShared`) | Chỉ chủ sở hữu, admin/editor, hoặc đối tác đã được chủ yêu cầu đồng ý đọc |
| `educationProposals` | Đề xuất/báo giá thật của đối tác (`requestId`, `requestOwnerUid`, `partnerUid`, `institutionId`, `summary`, `tuitionEstimateNote`, `status`: `sent`/`accepted`/`revision_requested`/`declined`) | Cô lập chéo giữa các đối tác |
| `educationBookings` | Đặt lịch hợp nhất (`ownerUid`, `institutionId`, `bookingType` 10 loại, `resourceType` 7 loại, `resourceId`, `date`, `timeSlot`, `status`: `requested`/`confirmed`/`rescheduled`/`cancelled`/`completed`) | Học viên không tự chuyển sang `confirmed` |
| `resourceLocks` | Khóa chống trùng lịch (`buildResourceLockId(institutionId, resourceType, resourceId, date, timeSlot)`, `status`: `held`/`released`, `ownerUid`) | Ghi trong Firestore `runTransaction`; chặn ghi đè khóa đang `held` |
| `learningWalletItems` | Mục kế hoạch chi phí cá nhân **sandbox** (`ownerUid`, `entryType` 8 loại, `amountVnd`, `note`) | Chỉ `ownerUid` đọc/ghi; không chứa dữ liệu ngân hàng/thanh toán thật |
| `educationOpportunities` | Cơ hội nghề nghiệp / học bổng gắn với lộ trình phát triển | Đọc công khai bản ghi hợp lệ, chỉ staff quản trị ghi |

## 6. Partner CRM 9 giai đoạn (`PartnerCrmStage`)
`new_lead` → `contacted` → `qualified` → `consultation` → `trial_class` → `application` → `enrollment` → `learning` → `completed`.

## 7. Cờ thương mại hóa (`CommercialFeatureFlags` / `featureFlags`)
Tất cả **8 cờ đều khóa cứng `false`** (`livePaymentsEnabled`, `subscriptionBillingEnabled`, `commissionEnabled`, `leadBillingEnabled`, `premiumListingEnabled`, `partnerAdsEnabled`, `aiPremiumEnabled`, `corporateBillingEnabled`).
