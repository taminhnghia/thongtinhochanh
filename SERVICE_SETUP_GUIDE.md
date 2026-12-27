# Hướng dẫn Thiết lập Dịch vụ Một lần (Service Setup Guide) — Học Hành Asia (`v16.0.0-rc1`)

> Nguyên tắc: **Code First – Services Last – One-Time Setup – Go Live.**  
> Mọi tên biến môi trường và phân loại `[REQUIRED] / [OPTIONAL] / [DEMO] / [STAGING] / [PRODUCTION] / [PUBLIC] / [SERVER-ONLY]` được đồng bộ tại `.env.example`.

---

## 1. Thứ tự thiết lập khuyến nghị

| Bước | Dịch vụ | Biến môi trường chính | Ghi chú |
| ---: | --- | --- | --- |
| 1 | **Firebase Project tách biệt Staging & Production** | `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` | Phải điền **đủ trọn bộ 6 biến** khi override; triển khai `firestore.rules` sau khi emulator PASS |
| 2 | **Upstash Redis (chống lạm dụng phân tán)** | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Đưa `rate_limiter` từ `DEGRADED` lên `READY` |
| 3 | **AI Server-side (`@google/genai`)** | `GEMINI_API_KEY` | `[SERVER-ONLY]`, không bao giờ gắn tiền tố `VITE_` |
| 4 | **Email giao dịch (Resend / Postmark / SMTP)** | `EMAIL_PROVIDER`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | Dùng cho xác nhận đặt lịch & thông báo đối tác |
| 5 | **Lưu trữ tệp (R2 / S3 / Firebase Storage)** | `STORAGE_BUCKET`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY` | Lưu hồ sơ đối tác & tài liệu học tập riêng tư |
| 6 | **Sao lưu tự động (Backup)** | `BACKUP_BUCKET_URL` | Lịch snapshot hàng ngày + diễn tập khôi phục định kỳ |
| 7 | **Giám sát lỗi (Monitoring)** | `MONITORING_DSN` (hoặc Sentry/OTel) | Cảnh báo lỗi `5xx`, `401`, `409` và độ trễ API |
| 8 | **Google Maps Platform (Tùy chọn)** | `VITE_GOOGLE_MAPS_API_KEY` | Không bắt buộc; mặc định đã chạy Leaflet + OpenStreetMap thật |
| 9 | **PayOS Production (CHỈ Ở BƯỚC CUỐI)** | `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`, `LIVE_PAYMENTS_ENABLED` | Giữ `LIVE_PAYMENTS_ENABLED="false"` cho tới khi chủ sở hữu phê duyệt Go-Live |

---

## 2. Xác minh sau mỗi lần gắn dịch vụ
1. Triển khai lại (hoặc restart dev server) và mở **`GET /api/health`**.
2. Mở **`GET /api/system/readiness`** (hoặc tab **Production Control Center** trong Admin CMS) để kiểm tra checkpoint tương ứng chuyển sang `READY`.
3. Xác nhận **không có secret nào** xuất hiện trong JSON phản hồi hoặc bundle client (`dist/assets/*.js`).
4. Với PayOS sandbox:
   - Thử gửi chữ ký sai → kỳ vọng `401 INVALID_WEBHOOK_SIGNATURE`.
   - Thử gửi sai số tiền → kỳ vọng `409 AMOUNT_MISMATCH`.
   - Thử gửi lại payload cũ → kỳ vọng `200 DUPLICATE_IGNORED`.
   - Thử gửi `CANCELLED` sau `PAID` → kỳ vọng `200 OUT_OF_ORDER_IGNORED` (giữ nguyên `PAID`).
