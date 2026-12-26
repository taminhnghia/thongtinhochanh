# Vercel Smoke Test Report — Học Hành Asia (`v13.0.0-rc1`)

> **Trạng thái trung thực:** **PASS trên Express cục bộ (`127.0.0.1:3000`)**. **CHƯA kiểm chứng trên URL Vercel staging thật** (Gate D vẫn `PARTIAL / UNVERIFIED`).

## 1. Cấu hình Vercel đã đồng bộ Bun (`vercel.json`)
- `installCommand`: **`"bun install --frozen-lockfile"`**
- `buildCommand`: **`"bun run build"`**
- `outputDirectory`: **`"dist"`**

## 2. Kết quả smoke test Express cục bộ (`2026-12-25`)
| Endpoint | Kết quả cục bộ | Vercel staging thật | Ghi chú |
| --- | --- | --- | --- |
| `GET /api/health` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v13.0.0-rc1"`, `pilotStage: "pilot_acceptance_candidate"`, `requestId: "API-MY3V70EP-IUIH"`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, `rateLimiterRuntimeStatus: "not_configured"`, `aiConfigured: true` |
| `GET /api/v6/taxonomy` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v13.0.0-rc1"` (`HH01–HH16`) |
| `GET /sitemap.xml` | **PASS (`200 OK`)** | UNVERIFIED | Đã có `/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/ngoai-ngu`, `/cong-nghe`, `/dao-tao-doanh-nghiep`, `/chung-chi`, `/lo-trinh-ai`, `/dang-nhu-cau` |
| `GET /robots.txt` | **PASS (`200 OK`)** | UNVERIFIED | Disallow `/cms`, `/api/`, `/ho-so-hoc-tap` |
| `google-site-verification` | **PASS (count = `1`)** | UNVERIFIED | Thẻ meta duy nhất trên `/` (`index.html`) |
| 4 AI endpoints (Lua atomic Redis + degraded cap + `Retry-After` / `X-RateLimit-Mode` / `X-RateLimit-Limit`) | Unit test PASS (35/35) | UNVERIFIED | Cần smoke test lại sau khi gắn `UPSTASH_REDIS_REST_*` trên Vercel staging |
| Production build & lazy Leaflet chunk | **PASS (`1.72s`)** | UNVERIFIED | Entry `545.50 kB` (`122.38 kB` gzip); `EducationMap360` tách riêng `163.87 kB` (`48.09 kB` gzip) + CSS `15.09 kB` (`6.36 kB` gzip) |

## 3. Việc cần làm một lần trước Go Live
Xem hướng dẫn đầy đủ tại **`ONE_TIME_SETUP.md`** (4 môi trường `VITE_APP_ENV`, đủ bộ 6 biến `VITE_FIREBASE_*` cho `production`, Upstash Redis REST, JDK 25 & Playwright `e2e` trên GitHub Actions).
