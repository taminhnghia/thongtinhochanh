# Vercel Smoke Test Report — Học Hành Asia (`v11.0.0-rc1`)

> **Trạng thái trung thực:** **PASS trên Express cục bộ (`127.0.0.1:3000`)**. **CHƯA kiểm chứng trên URL Vercel preview thật** (Gate D vẫn `PARTIAL / UNVERIFIED`).

## 1. Cấu hình Vercel đã đồng bộ Bun (`vercel.json`)
- `installCommand`: **`"bun install --frozen-lockfile"`**
- `buildCommand`: **`"bun run build"`**
- `outputDirectory`: **`"dist"`**

## 2. Kết quả smoke test Express cục bộ (`2026-12-25`)
| Endpoint | Kết quả cục bộ | Vercel preview thật | Ghi chú |
| --- | --- | --- | --- |
| `GET /api/health` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v11.0.0-rc1"`, `X-Request-Id: API-MY3U9ATQ-KV7D`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, `aiConfigured: true`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` |
| `GET /api/v6/taxonomy` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v11.0.0-rc1"` (`HH01–HH16`) |
| `GET /sitemap.xml` | **PASS (`200 OK`)** | UNVERIFIED | Đã có **`/ngoai-ngu`**, **`/cong-nghe`**, **`/dao-tao-doanh-nghiep`** |
| `GET /robots.txt` | **PASS (`200 OK`)** | UNVERIFIED | Disallow `/cms`, `/api/`, `/ho-so-hoc-tap` |
| `google-site-verification` | **PASS (count = `1`)** | UNVERIFIED | Thẻ meta duy nhất trong `/index.html` |
| 4 AI endpoints & `/api/catalog/time` & `/api/partner/check-entitlement` | Đã unit-test / baseline trước | UNVERIFIED | Cần chạy smoke test lại sau khi deploy preview URL |

## 3. Việc cần làm một lần trước Go Live
Xem hướng dẫn đầy đủ tại **`ONE_TIME_SETUP.md`** (đặc biệt `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` để kích hoạt distributed rate limiter trên Vercel serverless).
