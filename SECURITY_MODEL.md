# Security Model — Học Hành Asia (`v8.0.0-rc1`)

## 1. Nguyên tắc bảo mật cốt lõi
1. **Default Deny:** `firestore.rules` từ chối mọi truy cập mặc định (`match /{document=**}`), chỉ mở theo từng collection có kiểm tra vai trò, quyền sở hữu (`ownerUid` / `learnerUid`), ràng buộc `institutionId` và lược đồ dữ liệu.
2. **Không tự nâng quyền phía client:** Người dùng không thể tự ghi `userRoles`, tự đổi `partnerApplications.status` sang `approved`/`workspace_active`, tự gắn `managedInstitutionId`, tự xác nhận `educationBookings.status` sang `confirmed`, hoặc tự đặt `verified` cho trường/chứng chỉ.
3. **API Key chỉ tồn tại phía máy chủ:** `GEMINI_API_KEY` tuyệt đối không mang tiền tố `VITE_` và chỉ được đọc trong `src/server/sharedHandlers.ts` (Express & Vercel Serverless Functions).
4. **Chế độ Connected vs Sandbox trung thực:** Không tự động đẩy dữ liệu cá nhân từ `localStorage` lên cloud nếu chưa có đồng ý. Không bao giờ hiển thị "đã gửi tới đối tác/admin" nếu dữ liệu chỉ lưu cục bộ.

## 2. Sửa lỗi bảo mật quan trọng trong V8.0
- **Khắc phục hàm chưa định nghĩa `isStaffOrAbove()`** trong collection `verificationRecords` (`firestore.rules`), thay bằng `isSuperAdmin() || isEditor()`.
- **Khóa cứng 8 cờ thương mại hóa** ngay trong `featureFlags` rules (ngoài khóa mặc định trong code).

## 3. Phân quyền RBAC & Cô lập Multi-Tenant (25 collections trong `firestore.rules`)
| Nhóm collection | Cơ chế cô lập chính |
| --- | --- |
| `users`, `userRoles` | Chỉ chủ tài khoản hoặc `super_admin`; cấm client tự nâng role |
| `institutions`, `courses`, `educationCategories` | Đọc công khai bản ghi hợp lệ; ghi yêu cầu staff hoặc nhân sự đúng `institutionId` |
| `registrations`, `registrationInternalNotes` | Học viên đọc hồ sơ của mình (`learnerUid`); trường chỉ đọc đúng `institutionId`; ghi chú nội bộ ẩn khỏi học viên |
| `childProfiles`, `applicationShares` | Phụ huynh kiểm soát toàn quyền; chia sẻ chọn lọc trường dữ liệu & thu hồi bất kỳ lúc nào |
| `partnerApplications` | Học viên/đối tác chỉ tạo `submitted`/`pending_review` của chính `ownerUid`, không tự duyệt hoặc tự gán `institutionId`; chỉ `super_admin` / `editor` được chuyển sang `verified` / `workspace_active` |
| `educationRequests` | Siêu dữ liệu công khai (không chứa SĐT/email) cho cộng đồng & đối tác đã kích hoạt; cấm spam & cho phép gắn cờ phản ánh |
| `requestPrivateContacts` | **Tách riêng khỏi metadata công khai.** Chỉ chủ yêu cầu (`ownerUid`), nhân sự admin/editor, hoặc đối tác đã được chủ yêu cầu bật đồng ý chia sẻ (`contactConsentShared`) đọc được |
| `educationProposals` | Cô lập theo `partnerUid`/`institutionId` và `requestOwnerUid`; đối tác khác không thể xem chéo báo giá |
| `educationBookings` | Chủ booking (`ownerUid`) chỉ tạo trạng thái `requested`; chỉ nhân sự đúng `institutionId` hoặc admin/editor mới xác nhận/hoàn thành |
| `resourceLocks` | Khóa tài nguyên xác định (`buildResourceLockId`) chạy trong Firestore `runTransaction` để chống double-booking; không cho ghi đè khóa đang `held` |
| `learningWalletItems` | Chỉ chủ tài khoản (`ownerUid`) đọc/ghi; công cụ lập kế hoạch ngân sách sandbox, không chứa số thẻ/tài khoản ngân hàng |
| `featureFlags` | Chặn tuyệt đối bật bất kỳ cờ nào trong 8 cờ thanh toán/thương mại thật |
| `verificationRecords`, `auditLogs`, `courseReviews`, `partnerSubscriptions`, `drivingPracticeBookings`, `learningPassports`, `educationOpportunities`, `editorialPosts` | Giữ nguyên quy tắc cô lập tenant/UID, chống giả mạo đánh giá xác thực (`canSubmitVerifiedReview`) và bảo toàn lịch sử kiểm toán |

## 4. Bảo mật Backend & Headers (`server.ts`, `src/server/sharedHandlers.ts`)
- Security headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
- Chống index dữ liệu nhạy cảm: `X-Robots-Tag: noindex, nofollow` trên `/cms`, `/api/*`, `/ho-so-hoc-tap`; `robots.txt` chặn `/cms`, `/api/`, `/ho-so-hoc-tap`.
- Rate limiting (sliding window in-memory trên từng instance; cần nâng cấp Redis/KV khi scale), timeout 25s cho AI endpoints, validation đầu vào nghiêm ngặt và `consentGiven: true` bắt buộc trước khi gửi dữ liệu lên Gemini.

## 5. Giới hạn cần kiểm chứng trước production
- `firestore.rules.test.ts` đã bổ sung kiểm thử V8 cho khóa cờ thương mại, chống tự duyệt đối tác, tách `requestPrivateContacts`, cô lập báo giá chéo, chống tự xác nhận booking, xung đột `resourceLocks` và cô lập ví học tập — **nhưng bị chặn chạy live emulator trong container do `NO_JAVA`**. Bắt buộc chạy `npm run test:rules` trên CI có Java 21 trước khi deploy rules thật.
