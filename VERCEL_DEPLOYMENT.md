# Vercel Deployment Guide — Học Hành Asia (`v7.0.0-rc1`)

## 1. Kiến trúc triển khai đồng bộ
Dự án hỗ trợ **hai chế độ chạy** dùng chung 100% logic tại `src/server/sharedHandlers.ts`:
- **Vercel (Frontend SPA + Serverless Functions):** `vercel.json` phục vụ bản build `dist/` và điều hướng:
  - `/api/catalog/time`, `/api/v6/taxonomy`, `/api/ai/learning-navigator`, `/api/ai/natural-search`, `/api/ai/skill-gap`, `/api/ai/mock-interview`, `/api/partner/check-entitlement` → các file trong `api/`.
  - `/sitemap.xml` → `/api/sitemap`
  - `/robots.txt` → `/api/robots`
  - Các route SPA khác (`/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai`, `/doi-tac`, `/dang-nhu-cau`, `/ho-so-hoc-tap`, …) → `/index.html` (loại trừ `/api/`).
- **Node.js / Cloud Run (`server.ts`):** `npm run build && npm start` (Express phục vụ cả API, SEO headers và bản build Vite).

---

## 2. Biến môi trường cần cấu hình trên Vercel (Environment Variables)
| Biến | Bắt buộc | Phạm vi | Ghi chú |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Khuyến nghị | Server only | Chỉ dùng trong Serverless Functions; nếu bỏ trống, `/api/ai/learning-navigator` tự động dùng fallback quy tắc minh bạch |
| `APP_URL` | Khuyến nghị | Server only | Ví dụ `https://hochanh.asia` để tạo URL canonical trong `/sitemap.xml` và `/robots.txt` |
| `VITE_FIREBASE_*` | Bắt buộc cho live data | Client | Cấu hình Firebase project của bạn (không commit secret private) |

> **Tuyệt đối không đặt `GEMINI_API_KEY` với tiền tố `VITE_`.**

---

## 3. Quy trình triển khai staging & kiểm chứng sau deploy
1. Import repository lên Vercel, đặt Build Command = `npm run build`, Output Directory = `dist`.
2. Cấu hình biến môi trường ở trên cho môi trường **Preview / Staging** trước.
3. Sau khi có URL staging, chạy smoke test:
   - `GET /api/catalog/time` → `200` (`source: "vercel_serverless"`)
   - `GET /api/v6/taxonomy` → `200` (`version: "v7.0.0-rc1"`, `livePaymentsEnabled: false`)
   - `POST /api/partner/check-entitlement` (`{"tier":"pro","resource":"program","currentUsage":1}`) → `200` (`billingActive: false`)
   - `POST /api/ai/learning-navigator` (không `consentGiven`) → `400`
   - `GET /robots.txt` → chứa `Disallow: /ho-so-hoc-tap`
   - `GET /sitemap.xml` → chứa `/doi-tac`, `/dang-nhu-cau`
   - `GET /api/nonexistent` → `404` JSON
4. Trước khi chuyển sang production: chạy `npm run test:rules` trên máy/CI có Java 21 và deploy `firestore.rules` + `firestore.indexes.json` theo quy trình kiểm soát.

---

## 4. Lưu ý vận hành quan trọng
- Rate limiter hiện là in-memory trên từng instance; khi traffic tăng cần bổ sung Upstash Redis / Vercel KV.
- Thẻ `<meta name="google-site-verification" content="QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c" />` đã có sẵn trong `index.html` (duy nhất 1 thẻ).
- **Trạng thái hiện tại:** đã đồng bộ mã nguồn serverless & `vercel.json`, **chưa deploy/verify trực tiếp trên Vercel staging**.
