# Vercel Smoke Test Report — Học Hành Asia (`v12.0.0-rc1`)

> **Trạng thái trung thực:** **PASS trên Express cục bộ (`127.0.0.1:3000`)**. **CHƯA kiểm chứng trên URL Vercel staging thật** (Gate D vẫn `PARTIAL / UNVERIFIED`).

## 1. Cấu hình Vercel đã đồng bộ Bun (`vercel.json`)
- `installCommand`: **`"bun install --frozen-lockfile"`**
- `buildCommand`: **`"bun run build"`**
- `outputDirectory`: **`"dist"`**

## 2. Kết quả smoke test Express cục bộ (`2026-12-25`)
| Endpoint | Kết quả cục bộ | Vercel staging thật | Ghi chú |
| --- | --- | --- | --- |
| `GET /api/health` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v12.0.0-rc1"`, `pilotStage: "pilot_launch_candidate"`, `requestId: "API-MY3UOPTZ-36ZT"`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, `rateLimiterRuntimeStatus: "not_configured"`, `aiConfigured: true` |
| `GET /api/v6/taxonomy` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v12.0.0-rc1"` (`HH01–HH16`) |
| `GET /sitemap.xml` | **PASS (`200 OK`)** | UNVERIFIED | Đã có **`/lai-xe`**, **`/ngoai-ngu`**, **`/cong-nghe`**, **`/dao-tao-doanh-nghiep`** |
| `GET /robots.txt` | **PASS (`200 OK`)** | UNVERIFIED | Disallow `/cms`, `/api/`, `/ho-so-hoc-tap` |
| `google-site-verification` | **PASS (count = `1`)** | UNVERIFIED | Thẻ meta duy nhất trong cả `index.html` và `dist/index.html` |
| 4 AI endpoints (Redis atomic pipeline + `Retry-After` / `X-RateLimit-Mode`) | Mock unit test PASS (33/34) | UNVERIFIED | Cần smoke test lại sau khi gắn `UPSTASH_REDIS_REST_*` trên Vercel staging |

## 3. Việc cần làm một lần trước Go Live
Xem hướng dẫn đầy đủ tại **`ONE_TIME_SETUP.md`** (tách `VITE_APP_ENV`, optional `VITE_FIREBASE_*`, Upstash Redis REST, và JDK 25 trên GitHub Actions).
