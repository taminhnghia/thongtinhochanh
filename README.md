# Học Hành Asia (`v8.0.0-rc1`)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Connected Education Marketplace & Unified Education Super Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, bồi dưỡng nghiệp vụ chuyên môn, chứng chỉ, kết nối đối tác đào tạo và phát triển nghề nghiệp suốt đời.

Phiên bản **`v8.0.0-rc1`** nâng cấp trực tiếp từ nền `v7.0.0-rc1` trên codebase React + TypeScript + Vite + Express + Firebase + Vercel Serverless Functions hiện có — **không xây dựng lại, không tạo module trùng lặp, không xóa dữ liệu, giữ nguyên routing `#/` cũ, song ngữ VI/EN, `google-site-verification` (1 thẻ) và khóa cứng toàn bộ 8 cờ thanh toán (`livePaymentsEnabled = false`)**.

## Điểm mới chính trong V7.1–V8.0 (`v8.0.0-rc1`)
- **Connected / Sandbox Repository Layer** (`src/services/connectedMarketplaceService.ts`): chuyển dữ liệu nghiệp vụ cần chia sẻ giữa các tài khoản sang Firestore với nhãn rõ ràng (`connected` / `sandbox`), không tự động đẩy dữ liệu `localStorage` lên cloud, không báo "đã gửi tới đối tác/admin" khi lưu cục bộ.
- **Connected Partner Onboarding & Partner Workspace Pro** (`/doi-tac`): 12 loại hình đối tác (+2 khóa tương thích ngược), lịch sử xét duyệt đầy đủ, không tự nâng quyền phía client; mở khóa Workspace Pro (14 module, CRM 9 giai đoạn, Booking Engine) chỉ khi được admin gán `managedInstitutionId`.
- **Two-Way Education RFQ Marketplace** (`/dang-nhu-cau`): 9 loại nhu cầu học tập, **tách riêng `requestPrivateContacts` khỏi metadata công khai `educationRequests`**, hộp thư RFQ & báo giá thật từ đối tác, hành động học viên chấp nhận / yêu cầu sửa / từ chối, cooldown 15s và gắn cờ phản ánh.
- **Unified Education Booking Engine**: 10 loại lịch hẹn, 7 loại tài nguyên, sử dụng **Firestore `runTransaction` + `resourceLocks`** chống double-booking.
- **Learning Wallet (Sandbox Only) & Skill Graph**: lập kế hoạch ngân sách học tập 8 hạng mục trong `/ho-so-hoc-tap` (không phải ví điện tử, không nạp/rút tiền).
- **Admin CMS Governance**: bổ sung 4 tab mới (`partner_queue`, `data_quality` 7 trạng thái + CSV dry-run import, `trust_center` 8 tiêu chí độc lập gói trả phí, `commercial` khóa 8 cờ billing `false`).
- **Hệ sinh thái 8 nhóm trong Mega Menu**: từ `1. Học Hành Discovery — Khám phá` đến `8. Học Hành Career — Nghề nghiệp`, giữ nguyên 16 nhóm ngành `HH01–HH16`.
- **Firestore Security Hardening**: sửa lỗi hàm chưa định nghĩa `isStaffOrAbove()` trong `verificationRecords`, khóa cứng 8 cờ thương mại hóa, nâng cấp tổng cộng **25 collections** & **19 composite indexes**.

## Chế độ xem tạm (Preview) & Trung thực dữ liệu
- Biến `showReferenceCatalog` giữ mặc định **`true`** để xem trước toàn bộ dữ liệu tham khảo (`229` khóa học, `70` đơn vị đào tạo) kèm nhãn cảnh báo.
- Số liệu **Live Firestore** tách biệt tuyệt đối (trả `0` khi rỗng, không bịa đánh giá/tỷ lệ việc làm/đề thi chính thức).
- **Thương mại hóa:** tất cả **8 cờ billing đều khóa `false`** (`billingActive: false`).

## Kiểm tra & Chạy cục bộ
```bash
npm install
npm run dev               # Express + Vite middlewares tại http://localhost:3000
npm test                  # 26/26 unit tests Node/tsx (tests/catalogAndGuards.test.ts)
npm run lint              # tsc --noEmit (0 lỗi)
npm run build             # vite build -> dist/ (chunk chính 795.94 kB / gzip 168.36 kB)
npx eslint firestore.rules
```

## Bộ tài liệu kỹ thuật (11 tài liệu chuẩn)
- `README.md` · `CHANGELOG.md` · `UPGRADE_REPORT.md` · `PRODUCTION_READINESS.md`
- `VERCEL_DEPLOYMENT.md` · `DATA_DICTIONARY.md` · `TEST_PLAN.md`
- **`SECURITY_MODEL.md`** · **`MARKETPLACE_WORKFLOW.md`** · **`PARTNER_OPERATIONS.md`** · **`COMMERCIAL_ACTIVATION.md`**
- Tham khảo thêm: `ECOSYSTEM_INTEGRATION.md`, `SEO_GUIDE.md`, `api/README.md`.

## Lưu ý môi trường sandbox
- **Live Firestore Emulator (`npm run test:rules`):** bị chặn do thiếu Java 21 (`NO_JAVA`).
- **Git (`NO_GIT`):** workspace không có thư mục `.git`.
- **Vercel staging:** chưa deploy/kiểm thử trực tiếp trên URL Vercel staging thật.
