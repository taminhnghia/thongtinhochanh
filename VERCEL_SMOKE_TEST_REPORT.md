# Vercel Smoke Test Report — Học Hành Asia (`v14.0.0-rc1`)

> **Trạng thái trung thực:** **PASS trên Express cục bộ (`127.0.0.1:3000`)**. **CHƯA kiểm chứng trên URL Vercel staging thật** (Gate D vẫn `PARTIAL / UNVERIFIED`).

## 1. Cấu hình Vercel đã đồng bộ Bun (`vercel.json`)
- `installCommand`: **`"bun install --frozen-lockfile"`**
- `buildCommand`: **`"bun run build"`**
- `outputDirectory`: **`"dist"`**

## 2. Kết quả smoke test Express cục bộ (`2026-12-26`)
| Endpoint | Kết quả cục bộ | Vercel staging thật | Ghi chú |
| --- | --- | --- | --- |
| `GET /api/health` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v14.0.0-rc1"`, `pilotStage: "bilingual_experience_candidate"`, `requestId: "API-MY46WCPG-8DKC"`, `timezone: "Asia/Ho_Chi_Minh"`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, `rateLimiterRuntimeStatus: "not_configured"`, `aiConfigured: true` |
| `GET /api/v6/taxonomy` | **PASS (`200 OK`)** | UNVERIFIED | `version: "v14.0.0-rc1"` (`HH01–HH16`, gồm `name` và `nameEn`) |
| `GET /sitemap.xml` | **PASS (`200 OK`)** | UNVERIFIED | Có `xmlns:xhtml="http://www.w3.org/1999/xhtml"` và cặp `hreflang="vi" \| "en" \| "x-default"` |
| `GET /robots.txt` | **PASS (`200 OK`)** | UNVERIFIED | Disallow `/cms`, `/api/`, `/ho-so-hoc-tap` |
| `POST /api/ai/learning-navigator` (`locale: "en"`, `consentGiven: false`) | **PASS (`400`)** | UNVERIFIED | `errorCode: "CONSENT_REQUIRED"`, thông điệp thuần Tiếng Anh |
| `POST /api/ai/learning-navigator` (`locale: "vi"`, `consentGiven: false`) | **PASS (`400`)** | UNVERIFIED | `errorCode: "CONSENT_REQUIRED"`, thông điệp thuần Tiếng Việt |
| `google-site-verification` | **PASS (count = `1`)** | UNVERIFIED | Thẻ meta duy nhất trên `/` (`index.html`) |
| Production build & unit tests | **PASS (`2.18s`, `37/37`)** | UNVERIFIED | `1785` modules transformed; `bun run audit:i18n` PASS (`25/25`, `470` keys, `0` strict errors) |

## 3. Việc cần làm một lần trước Go Live
Xem hướng dẫn đầy đủ tại **`ONE_TIME_SETUP.md`** (4 môi trường `VITE_APP_ENV`, đủ bộ 6 biến `VITE_FIREBASE_*` cho `production`, Upstash Redis REST, `audit:i18n` + JDK 25 + Playwright `e2e` trên GitHub Actions).
