# Hướng dẫn triển khai Vercel (`v6.0.0-rc1`)

## 1. Cấu hình hiện tại (`vercel.json`)
```json
{
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
```
- Frontend build thành SPA tĩnh vào `dist/` (xây dựng bằng `vite build`).
- Mọi đường dẫn không bắt đầu bằng `/api/` rewrite về `/index.html` để hỗ trợ URL sạch (`/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai`, `/ho-so-hoc-tap`, ...).

## 2. Serverless Functions đã bổ sung trong `/api/`
- `/api/catalog-time.ts`: trả giờ máy chủ (`serverNowIso`, `timezone: 'Asia/Ho_Chi_Minh'`).
- `/api/v6-taxonomy.ts`: trả taxonomy `HH01–HH16` và trạng thái sandbox (`livePaymentsEnabled: false`).

## 3. Lưu ý quan trọng giữa Node `server.ts` và Vercel
Các route sau hiện đang chạy trong Express `server.ts` (dev/Node container):
- `POST /api/ai/learning-navigator`
- `POST /api/ai/natural-search`
- `POST /api/ai/skill-gap`
- `POST /api/ai/mock-interview`
- `POST /api/partner/check-entitlement`
- `GET /sitemap.xml` và `GET /robots.txt` động

Khi triển khai lên **Vercel thuần static + serverless**:
- Cần chuyển thêm các route AI/partner trên thành Vercel Serverless Functions trong `/api/*` (hoặc chạy Node backend `server.ts` trên Cloud Run/VPS và trỏ proxy `/api/*`).
- Route `/api/catalog-time` và `/api/v6-taxonomy` đã sẵn sàng dạng serverless; lưu ý đường dẫn rewrite client nếu cần map `/api/catalog/time` → `/api/catalog-time` và `/api/v6/taxonomy` → `/api/v6-taxonomy` trong `vercel.json` trước khi go-live Vercel.

## 4. Biến môi trường cần cấu hình trên Vercel Dashboard
| Biến | Bắt buộc | Ghi chú |
| --- | --- | --- |
| `GEMINI_API_KEY` | Khi bật AI | Chỉ đặt ở Server Environment Variables, **không** dùng tiền tố `VITE_` |
| `APP_URL` | Khuyến nghị | `https://hochanh.asia` |
| `GOOGLE_SITE_VERIFICATION` | Đã có trong HTML | Giá trị hiện tại: `QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c` |

## 5. Ràng buộc an toàn trước khi public
- Giữ `livePaymentsEnabled: false` (chưa bật cổng thanh toán thật).
- Không tự động seed dữ liệu mẫu lên Firestore production.
- Kiểm tra lại `firestore.rules` trên máy có Java 21 bằng `npm run test:rules` trước khi deploy rules.
