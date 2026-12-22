# Học Hành Asia (`v6.0.0-rc1`)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Unified Education Super Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, bồi dưỡng nghiệp vụ chuyên môn, tra cứu chứng chỉ và định hướng lộ trình học tập với AI phía máy chủ.

Phiên bản `v6.0.0-rc1` nâng cấp trực tiếp trên codebase React + TypeScript + Vite + Express + Firebase hiện có, **không xóa dữ liệu**, **giữ nguyên routing `#/` cũ**, song ngữ **VI/EN** và toàn bộ tính năng trước đó.

## Hệ sinh thái 16 nhóm ngành (`HH01–HH16`)
Quản trị động từ **Admin CMS → Hệ sinh thái (`ecosystem`)** mà không cần sửa source code:
- `HH01` School · `HH02` University · `HH03` Driving · `HH04` Vocational
- `HH05` Professional · `HH06` Service · `HH07` Digital · `HH08` Language
- `HH09` Certification · `HH10` Business · `HH11` Kids · `HH12` Life Skills
- `HH13` Study Abroad · `HH14` Global Career · `HH15` Corporate · `HH16` Workshop

## Phân hệ chính trong V6.0
| Đường dẫn | Phân hệ | Mô tả chính |
| --- | --- | --- |
| `/` | Trang chủ & Cổng tuyển sinh | 10 nhu cầu học thực tế, Mega Menu `Hệ sinh thái`, bộ lọc địa lý/bán kính, so sánh 2–4 khóa học (kèm bóc tách phí phát sinh & hoàn phí) |
| `/lai-xe` | Driving Academy | Tra cứu hạng bằng & chi phí tham khảo, luyện thi lý thuyết, mô phỏng phản xạ tình huống, đặt lịch thực hành cá nhân (theo UID) + xuất `.ics` |
| `/hoc-nghe` | Vocational Academy | 12 nhóm nghề thực hành, lọc theo ngân sách/từ khóa, chi tiết kỹ năng đầu ra & thiết bị, liên kết AI Career Navigator |
| `/nghiep-vu` | Professional Academy | 12 lĩnh vực nghiệp vụ, phân biệt rõ 4 cấp pháp lý: kỹ năng, chứng nhận hoàn thành, chứng chỉ chuyên môn, chứng chỉ hành nghề |
| `/chung-chi` | Certification Center | Tra cứu điều kiện/thời hạn/gia hạn, đối soát mã chứng chỉ nội bộ nền tảng, xuất `.ics` nhắc hạn (không giả lập chứng chỉ nhà nước) |
| `/lo-trinh-ai` | AI Learning Navigator | Biểu mẫu mục tiêu → gọi Gemini phía máy chủ (`gemini-helium`, `store: false`, bắt buộc đồng ý) → lộ trình 7 bước phân nhãn `Đã xác minh` / `Tham khảo` / `Chưa cập nhật` |
| `/ho-so-hoc-tap` | Learning Passport 360 | Hồ sơ học tập cá nhân, bản in tóm tắt CV, adapter tích hợp `ViecAI` / `NEXO ERP` / `VinaOffice` (bắt buộc đồng ý người dùng) |

## Chế độ xem tạm (Preview) & Trung thực dữ liệu
- Biến `showReferenceCatalog` hiện mặc định **`true`** theo yêu cầu mở tạm toàn bộ dữ liệu tham khảo để xem trước (`229` khóa học, `70` đơn vị đào tạo).
- Banner màu hổ phách luôn hiển thị rõ nguồn biên tập/tham khảo kèm nút **`Quay lại số liệu live`**.
- Số liệu **Live Firestore** vẫn giữ nguyên tắc trung thực tuyệt đối: trả `0` nếu Firestore rỗng, không gộp dữ liệu tham khảo vào tổng tuyển sinh thật.
- **Monetization Sandbox**: `livePaymentsEnabled` luôn bị khóa **`false`** (tất cả 9 cờ doanh thu đang tắt).

## Chạy cục bộ
```bash
npm install
npm run dev      # Express + Vite middlewares tại http://localhost:3000
npm test         # 22 unit test Node/tsx (tests/catalogAndGuards.test.ts)
npm run lint     # tsc --noEmit
npm run build    # vite build -> dist/
npx eslint firestore.rules
```

## Biến môi trường (xem `.env.example`)
- `GEMINI_API_KEY`: khóa Gemini dùng **phía máy chủ** cho `/api/ai/*` (không expose ra client).
- `APP_URL`: URL gốc công khai để tạo `/sitemap.xml` và `/robots.txt`.
- `GOOGLE_SITE_VERIFICATION`: mã xác minh Search Console (đã gắn thẻ meta trong `index.html`).

## Lưu ý môi trường sandbox
- **Live Firestore Emulator (`npm run test:rules`)**: bị chặn do container thiếu Java 21 (`NO_JAVA`).
- **Git branch (`v6.0`)**: workspace không có thư mục `.git` nên không thể tạo nhánh trực tiếp trong sandbox.
- **Chưa xác minh số lượng production**: chưa đối soát dữ liệu thực tế trên dự án Firebase production.
