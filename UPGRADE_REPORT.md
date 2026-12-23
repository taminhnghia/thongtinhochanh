# Upgrade Report — Học Hành Asia (`v7.0.0-rc1` → `v8.0.0-rc1`)

**Ngày báo cáo:** 2026-12-23  
**Nền tảng nguồn:** `v7.0.0-rc1`  
**Phiên bản mới:** `v8.0.0-rc1`  
**Nguyên tắc thực hiện:** Nâng cấp trực tiếp trên mã nguồn hiện có, không xóa dữ liệu, không tạo module trùng lặp, giữ nguyên VI/EN, `#/` routing cũ, `google-site-verification` (count = 1), `showReferenceCatalog = true` và khóa cứng 8 cờ billing (`livePaymentsEnabled = false`).

---

## 1. Hạng mục nâng cấp cốt lõi V7.1–V8.0
1. **Connected / Sandbox Repository Layer (`src/services/connectedMarketplaceService.ts`, `src/types/v8Types.ts`, `src/utils/dataQuality.ts`):** tách bạch rõ dữ liệu Firestore vs cục bộ, không tự upload `localStorage`, không báo gửi thành công khi lưu cục bộ.
2. **Connected Partner Onboarding & Partner Workspace Pro:** 12 loại hình đối tác (+2 legacy), lịch sử xét duyệt đầy đủ, chặn tự nâng quyền/tự gán `institutionId`, Workspace Pro 14 module + CRM 9 giai đoạn chỉ mở khi có `managedInstitutionId`.
3. **Two-Way Education RFQ Marketplace:** 9 loại nhu cầu, tách `requestPrivateContacts` khỏi `educationRequests` công khai, hộp thư RFQ đối tác, báo giá thật, chấp nhận/yêu cầu sửa/từ chối từ học viên.
4. **Unified Education Booking Engine:** 10 loại lịch hẹn, 7 loại tài nguyên, `runTransaction` + `resourceLocks` chống double-booking.
5. **Learning Wallet (Sandbox), Skill Graph & Governance Panels:** bổ sung ví kế hoạch 8 hạng mục, Skill Graph, Data Quality (7 trạng thái + CSV dry-run), Trust Center (8 tiêu chí độc lập gói trả phí), Commercial Activation (8 cờ khóa `false`) và Partner Review Queue trong Admin CMS.
6. **Điều hướng & Đồng bộ phiên bản:** Mega Menu 8 nhóm tiếng Việt, sửa `APP_RELEASE_TAG` trong `src/server/sharedHandlers.ts` khớp **`v8.0.0-rc1`**.

---

## 2. So sánh Build (`vite build`)
| Chỉ số | `v7.0.0-rc1` | `v8.0.0-rc1` | Thay đổi |
| --- | --- | --- | --- |
| Entry chunk `index-*.js` (raw) | `760.73 kB` | **`795.94 kB`** | `+35.21 kB` (thêm repository/types V8) |
| Entry chunk `index-*.js` (gzip) | `158.88 kB` | **`168.36 kB`** | `+9.48 kB` |
| `PartnerPortalHub` (raw / gzip) | `15.70 kB` | **`38.91 kB` / `8.63 kB`** | Nâng cấp Workspace Pro & 12 loại hình |
| `EducationRequestMarketplaceHub` (raw / gzip) | `16.78 kB` | **`28.99 kB` / `6.61 kB`** | Nâng cấp RFQ hai chiều & hộp thư đối tác |
| `AdminCms` (raw / gzip) | — | **`167.58 kB` / `31.68 kB`** | Thêm 4 tab quản trị mới |
| `DrivingAcademyHub` (raw / gzip) | — | **`36.09 kB` / `8.34 kB`** | Nối repository kết nối |

---

## 3. Lỗi nghiêm trọng phát hiện & đã khắc phục
1. **`firestore.rules` tham chiếu hàm chưa định nghĩa `isStaffOrAbove()`** trong `verificationRecords` (ESLint không bắt lỗi tên hàm chưa khai báo) → đã sửa thành `isSuperAdmin() || isEditor()`.
2. **Lệch tag phiên bản API `/api/v6/taxonomy`:** sau khi nâng `APP_VERSION` lên `v8.0.0-rc1`, `src/server/sharedHandlers.ts` vẫn giữ `APP_RELEASE_TAG = 'v7.0.0-rc1'` → phát hiện qua live `curl` smoke test và đã đồng bộ lên `v8.0.0-rc1`.

---

## 4. Hạng mục bị chặn / chưa kiểm chứng
- **`NO_JAVA`:** thiếu Java 21 nên chưa chạy được `npm run test:rules` trên live Firestore Emulator.
- **`NO_GIT`:** workspace không có `.git`.
- **Vercel Staging:** 9 serverless functions đã đồng bộ nhưng chưa deploy/verify trên URL Vercel staging thật.
- **E2E Firestore 2 phiên & dữ liệu live production:** cần kiểm thử trên môi trường Firebase staging/production thực.
