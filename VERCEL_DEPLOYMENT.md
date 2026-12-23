# Vercel Deployment Guide — Học Hành Asia (`v8.0.0-rc1`)

## 1. Kiến trúc triển khai đồng bộ
Dự án dùng chung 100% logic tại `src/server/sharedHandlers.ts` cho hai runtime:
- **Vercel (Frontend SPA + Serverless Functions):** `vercel.json` phục vụ `dist/` và điều hướng:
  - `/api/catalog/time`, `/api/v6/taxonomy`, `/api/ai/learning-navigator`, `/api/ai/natural-search`, `/api/ai/skill-gap`, `/api/ai/mock-interview`, `/api/partner/check-entitlement` → các file mỏng trong `api/`.
  - `/sitemap.xml` → `/api/sitemap`
  - `/robots.txt` → `/api/robots`
  - Các route SPA (`/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai`, `/doi-tac`, `/dang-nhu-cau`, `/ho-so-hoc-tap`, …) → `/index.html` (loại trừ `/api/`).
- **Node.js / Cloud Run (`server.ts`):** `npm run build && npm start`.

---

## 2. Biến môi trường cần cấu hình trên Vercel
| Biến | Bắt buộc | Phạm vi | Ghi chú |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Khuyến nghị | Server only | Chỉ dùng trong Serverless Functions; không đặt tiền tố `VITE_` |
| `APP_URL` | Khuyến nghị | Server only | Ví dụ `https://hochanh.asia` để tạo canonical URL trong `/sitemap.xml` & `/robots.txt` |
| `VITE_FIREBASE_*` | Bắt buộc cho Connected Mode | Client | Cấu hình Firebase project (không commit secret private) |

---

## 3. Smoke test sau khi deploy Preview / Staging
1. Build Command: `npm run build` · Output Directory: `dist`.
2. Kiểm tra trên URL staging thực tế:
   - `GET /api/catalog/time` → `200` (`timezone: "Asia/Ho_Chi_Minh"`)
   - `GET /api/v6/taxonomy` → `200` (`version: "v8.0.0-rc1"`, 16 nhóm ngành, `livePaymentsEnabled: false`)
   - `POST /api/partner/check-entitlement` (`{"tier":"pro","resource":"program","currentUsage":2}`) → `200` (`billingActive: false`)
   - `POST /api/ai/learning-navigator` (không `consentGiven`) → `400`
   - `GET /robots.txt` → chứa `Disallow: /ho-so-hoc-tap`
   - `GET /sitemap.xml` → chứa `/lai-xe`, `/dang-nhu-cau`, `/doi-tac`
   - `GET /api/nonexistent` → `404` JSON
3. **Trước production:** bắt buộc chạy `npm run test:rules` trên máy/CI có **Java 21**, deploy `firestore.rules` (25 collections) và `firestore.indexes.json` (19 composite indexes).

---

## 4. Lưu ý vận hành
- Rate limiter hiện là in-memory trên từng instance; cần nâng cấp lên Upstash Redis / Vercel KV khi có traffic thật.
- Thẻ `<meta name="google-site-verification" content="QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c" />` được bảo toàn đúng 1 thẻ trong `index.html`.
- **Trạng thái hiện tại:** đã kiểm chứng live trên Express local (`v8.0.0-rc1`), **chưa deploy/verify trực tiếp trên URL Vercel staging**.
