# Vercel Smoke Test Report — Học Hành Asia (`v10.0.0-rc1`)

> **Kết luận trung thực:** **PASS trên máy chủ Express cục bộ** (dùng chung handler `src/server/sharedHandlers.ts`). **CHƯA kiểm chứng trên URL Vercel staging thật** do container không có quyền triển khai/credentials Vercel — vì vậy **Gate D** vẫn giữ trạng thái **`PARTIAL / UNVERIFIED`**.

## 1. Danh mục 10 Serverless Endpoints & kết quả kiểm thử
| # | Endpoint | Phương thức | Express cục bộ (`127.0.0.1:3000`) | Vercel staging thật | Ghi chú |
| --- | --- | --- | --- | --- | --- |
| 1 | `/api/health` | `GET` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v10.0.0-rc1"`, `pilotStage: "operational_rc"`, `livePaymentsEnabled: false`, `aiConfigured: true`, `rateLimiterMode: "in_memory_instance"`, không lộ secret |
| 2 | `/api/catalog/time` | `GET` | **PASS (`200 OK`)** | UNVERIFIED | `timezone: "Asia/Ho_Chi_Minh"`, `source: "server"` |
| 3 | `/api/v6/taxonomy` | `GET` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v10.0.0-rc1"` (16 nhóm ngành `HH01–HH16`) |
| 4 | `/api/partner/check-entitlement` | `POST` | **PASS (`200 OK`)** | UNVERIFIED | Input `{"tier":"pro","resource":"program","currentUsage":2}` → `{"allowed":true,"tier":"pro","limit":30,"current":2,"billingActive":false}` |
| 5 | `/api/ai/learning-navigator` | `POST` | Chưa gọi HTTP trực tiếp lượt này | UNVERIFIED | Dùng chung `sharedHandlers.ts`, kiểm tra fallback quy tắc khi thiếu `GEMINI_API_KEY` |
| 6 | `/api/ai/natural-search` | `POST` | Chưa gọi HTTP trực tiếp lượt này | UNVERIFIED | Parser cục bộ đã pass unit test |
| 7 | `/api/ai/skill-gap` | `POST` | Chưa gọi HTTP trực tiếp lượt này | UNVERIFIED | Guard `GEMINI_API_KEY` server-only |
| 8 | `/api/ai/mock-interview` | `POST` | Chưa gọi HTTP trực tiếp lượt này | UNVERIFIED | Guard `GEMINI_API_KEY` server-only |
| 9 | `/sitemap.xml` | `GET` | Đã kiểm tra baseline trước đó | UNVERIFIED | Cần smoke-test lại trên Vercel domain thật |
| 10 | `/robots.txt` | `GET` | Đã kiểm tra baseline trước đó | UNVERIFIED | Xác nhận disallow `/cms`, `/api`, `/ho-so-hoc-tap` |
| — | `/api/nonexistent` | `GET` | **PASS (`404 JSON`)** | UNVERIFIED | Trả `{"error":"API endpoint không tồn tại."}` |

## 2. Headers bảo mật & Observability đã xác nhận trên Express
- **`X-Request-Id`:** xác nhận có mặt trên response (mẫu đo thực tế: `API-MY3TAW8F-DOG8`).
- **`X-Robots-Tag`:** `noindex, nofollow` trên `/api/health`.
- **`google-site-verification` trong `/index.html`:** đúng **`1`** thẻ (đã kiểm tra bằng `grep -c`).
- **Structured JSON API logging:** bật trên Express; không ghi API key hay thông tin cá nhân nhạy cảm.
- **Rate limiter:** đang chạy chế độ **`in_memory_instance`** (cần nâng cấp Redis/Upstash KV khi scale nhiều instance serverless).

## 3. Checklist biến môi trường & kiểm chứng bắt buộc trên Vercel Staging
- [ ] `GEMINI_API_KEY` chỉ khai báo server-side trên Vercel Project Settings (tuyệt đối không dùng prefix `VITE_`)
- [ ] Kiểm thử lại nhánh fallback AI khi **tạm tắt `GEMINI_API_KEY`** trên môi trường preview
- [ ] Gọi đủ 10 endpoints trên URL preview/staging `https://<project>.vercel.app` và lưu mã HTTP + `X-Request-Id`
- [ ] Xác nhận `GET /api/health` trả `livePaymentsEnabled: false` và `version: "v10.0.0-rc1"`
- [ ] Xác nhận `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` và `X-Robots-Tag: noindex, nofollow` cho `/cms`, `/api`, `/ho-so-hoc-tap`
- [ ] Chạy Lighthouse Mobile trên URL staging thật (mục tiêu: `Performance ≥ 85`, `A11y ≥ 90`, `SEO ≥ 90`, `LCP ≤ 2.5s`)
