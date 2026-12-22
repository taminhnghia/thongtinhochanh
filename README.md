# Học Hành Asia (`v7.0.0-rc1`)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Unified Education Super Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, bồi dưỡng nghiệp vụ chuyên môn, tra cứu chứng chỉ, kết nối đối tác đào tạo và định hướng nghề nghiệp suốt đời.

Phiên bản **`v7.0.0-rc1`** nâng cấp trực tiếp từ nền `v6.0.0-rc1` trên codebase React + TypeScript + Vite + Express + Firebase + Vercel Serverless Functions hiện có — **không xây dựng lại từ đầu, không xóa dữ liệu, giữ nguyên routing `#/` cũ, song ngữ VI/EN và `google-site-verification`**.

## Hệ sinh thái 16 nhóm ngành (`HH01–HH16`)
Quản trị động từ **Admin CMS → Hệ sinh thái (`ecosystem`)**:
- `HH01` School · `HH02` University · `HH03` Driving · `HH04` Vocational
- `HH05` Professional · `HH06` Service · `HH07` Digital · `HH08` Language
- `HH09` Certification · `HH10` Business · `HH11` Kids · `HH12` Life Skills
- `HH13` Study Abroad · `HH14` Global Career · `HH15` Corporate · `HH16` Workshop

## Phân hệ chính trong V7.0
| Đường dẫn | Phân hệ | Điểm mới chính |
| --- | --- | --- |
| `/` | Trang chủ & Cổng tuyển sinh | Ô tìm kiếm `"Bạn muốn học gì hôm nay?"`, Mega Menu gồm cả `/dang-nhu-cau` & `/doi-tac`, bộ lọc địa lý/đơn vị hành chính có phiên bản (`2026.1-vn-ref`) |
| `/lai-xe` | Driving Academy Pro | Ngày hợp lệ theo múi giờ Việt Nam, phân tách `self_plan` / `booking_request` / `center_confirmed`, thông tin giảng viên/xe tập, xuất `.ics` |
| `/hoc-nghe` | Vocational Academy Pro | Chạy trên `DynamicAcademyShell`, so sánh 2–3 ngành nghề & công cụ tính ngân sách học nghề |
| `/nghiep-vu` | Professional Academy | Chạy trên `DynamicAcademyShell`, tìm kiếm & lọc tỉnh thành, đối chiếu 4 cấp pháp lý chứng chỉ |
| `/chung-chi` | Certification Trust Center | Chạy trên `DynamicAcademyShell`, ngày nhắc hạn hợp lệ theo giờ VN, **không giả lập `Verified`** chỉ từ ô nhập mã |
| `/lo-trinh-ai` | AI Career Intelligence | 10 chế độ định hướng, gọi `/api/ai/learning-navigator` phía máy chủ (consent-gated) kèm fallback `Khung theo quy tắc (không dùng AI)` minh bạch |
| `/doi-tac` | Education Partner Portal | 6 loại hình đối tác, quy trình xét duyệt `pending_review`, 3 gói sandbox (`billingActive: false`), cô lập theo tenant/UID |
| `/dang-nhu-cau` | Education Request Marketplace | 5 mẫu nhu cầu, chống spam 15 giây, công tắc `contactConsentShared` rõ ràng, báo cáo phản ánh |
| `/ho-so-hoc-tap` | Learning Passport 360 Pro | 4 adapter hệ sinh thái (**ViecAI, NEXO ERP, VinaOffice, ROAR Coffee**), tách tự khai báo vs xác minh, đặt `noindex, nofollow` |

## Chế độ xem tạm (Preview) & Trung thực dữ liệu
- Biến `showReferenceCatalog` giữ mặc định **`true`** theo yêu cầu mở tạm toàn bộ dữ liệu tham khảo để xem trước (`229` khóa học, `70` đơn vị đào tạo).
- Số liệu **Live Firestore** vẫn tách biệt tuyệt đối: trả `0` khi rỗng, không cộng dữ liệu tham khảo vào tổng tuyển sinh thật.
- **Thương mại hóa:** `livePaymentsEnabled` luôn bị khóa **`false`** (`billingActive: false`).

## Kiểm tra & Chạy cục bộ
```bash
npm install
npm run dev               # Express + Vite middlewares tại http://localhost:3000
npm test                  # 24/24 unit tests Node/tsx (tests/catalogAndGuards.test.ts)
npm run lint              # tsc --noEmit (0 lỗi)
npm run build             # vite build -> dist/ (chunk chính 760.73 kB / gzip 158.88 kB)
npx eslint firestore.rules
```

## Tài liệu liên quan
- `CHANGELOG.md` · `UPGRADE_REPORT.md` · `DATA_DICTIONARY.md` · `TEST_PLAN.md`
- `VERCEL_DEPLOYMENT.md` · `PRODUCTION_READINESS.md` · `ECOSYSTEM_INTEGRATION.md` · `api/README.md`

## Lưu ý môi trường sandbox
- **Live Firestore Emulator (`npm run test:rules`):** bị chặn do container thiếu Java 21 (`NO_JAVA`).
- **Git (`NO_GIT`):** workspace không có thư mục `.git` nên không tạo commit/nhánh trực tiếp trong sandbox.
- **Vercel staging:** mã nguồn serverless đã đồng bộ nhưng chưa kiểm thử trên URL Vercel staging thực.
