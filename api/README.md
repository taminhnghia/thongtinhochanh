# Backend Runtime & Vercel Serverless Parity (`v13.0.0-rc1`)

Toàn bộ logic backend dùng chung được hợp nhất tại **`src/server/sharedHandlers.ts`** và được tái sử dụng trực tiếp bởi cả:
1. **Express + Vite runtime (`server.ts`)** — chạy cục bộ / Cloud Run / Node.js server (`npm run dev`, `npm start`).
2. **10 endpoint đồng bộ Express ↔ Vercel Serverless Functions (`api/**`)** — wrapper mỏng gọi thẳng `sharedHandlers.ts` (không nhân đôi logic nghiệp vụ).

---

## 1. Danh sách 10 endpoint đồng bộ Express ↔ Vercel

| Route công khai | Method | Vercel Function | Handler dùng chung (`src/server/sharedHandlers.ts`) | Chức năng & Bảo vệ |
| --- | --- | --- | --- | --- |
| `/api/health` | `GET` | `api/health.ts` | `handleHealthCheck` | Trạng thái vận hành không lộ secret: `version: "v13.0.0-rc1"`, `pilotStage: "pilot_acceptance_candidate"`, `environment`, `rateLimiterMode`, `rateLimiterRuntimeStatus` (`not_configured` / `configured_unverified` / `connected` / `degraded_fallback`), `livePaymentsEnabled: false` |
| `/api/catalog/time` | `GET` | `api/catalog/time.ts` (+ alias `api/catalog-time.ts`) | `handleCatalogTime` | Đồng hồ server `Asia/Ho_Chi_Minh`, `Cache-Control: no-store` |
| `/api/v6/taxonomy` | `GET` | `api/v6/taxonomy.ts` (+ alias `api/v6-taxonomy.ts`) | `handleTaxonomy` | Hệ sinh thái 16 nhóm ngành `HH01–HH16`, `version: "v13.0.0-rc1"`, `livePaymentsEnabled: false`, trạng thái `aiConfigured` |
| `/api/ai/learning-navigator` | `POST` | `api/ai/learning-navigator.ts` | `handleAiLearningNavigator` | Consent-gated (`consentGiven: true`), **`await checkDistributedRateLimit`** (Redis Lua nguyên tử + cost cap ở degraded mode), timeout 25s, fallback `rule_based_fallback` minh bạch |
| `/api/ai/natural-search` | `POST` | `api/ai/natural-search.ts` | `handleAiNaturalSearch` | Consent-gated, **`await checkDistributedRateLimit`**, phân tích ngôn ngữ tự nhiên sang bộ lọc catalog |
| `/api/ai/skill-gap` | `POST` | `api/ai/skill-gap.ts` | `handleAiSkillGap` | Consent-gated, **`await checkDistributedRateLimit`**, yêu cầu ≥ 20 ký tự mô tả CV/JD |
| `/api/ai/mock-interview` | `POST` | `api/ai/mock-interview.ts` | `handleAiMockInterview` | **`await checkDistributedRateLimit`**, timeout 25s |
| `/api/partner/check-entitlement` | `POST` | `api/partner/check-entitlement.ts` | `handlePartnerEntitlement` | Kiểm tra hạn mức gói `free`/`pro`/`business`/`enterprise` (`billingActive: false`) |
| `/sitemap.xml` | `GET` | `api/sitemap.ts` (rewrite trong `vercel.json`) | `buildSitemapXml` | Sitemap động gồm cả `/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai`, `/doi-tac`, `/dang-nhu-cau`, `/ngoai-ngu`, `/cong-nghe`, `/dao-tao-doanh-nghiep` |
| `/robots.txt` | `GET` | `api/robots.ts` (rewrite trong `vercel.json`) | `buildRobotsTxt` | `Disallow: /cms`, `/api/`, `/ho-so-hoc-tap` |

Catch-all `ALL /api/*` trong `server.ts` được đặt **sau** toàn bộ route `/api/*` và trả JSON `404` (không bao giờ trả SPA HTML).

---

## 2. Cơ chế an toàn dùng chung (`v13.0.0-rc1`)

- **API key chỉ ở server:** `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` chỉ đọc trên server (không bundle ra client).
- **Atomic Lua Distributed Rate Limiter:** cả 4 endpoint AI gọi **`await checkDistributedRateLimit(...)`** sử dụng **Lua script `EVAL`** nguyên tử (`INCR` + `EXPIRE` trong cùng lệnh, không để sót key vô hạn TTL). Kiểm tra từng phần tử của pipeline response (từ chối `.error`, null, JSON lỗi, số không hữu hạn).
- **Degraded-mode AI cost cap:** khi Redis đã cấu hình nhưng gián đoạn/outage, hệ thống hạ trần `effectiveLimit = Math.max(1, Math.min(4, Math.floor(maxRequests / 2)))` và trả đủ `Retry-After`, `X-RateLimit-Mode`, `X-RateLimit-Limit` khi `429`.
- **Tách bạch `configured` vs `connected`:** `/api/health` trả `configured_unverified` cho tới khi có ít nhất 1 lệnh gọi Redis thành công trong runtime (`connected`).
- **Testable Dependency Injection:** cả 4 AI handlers hỗ trợ `deps?: AiHandlerDeps` (`{ fetchImpl?, aiClient? }`) phục vụ kiểm thử đơn vị xác định (`bun run test` — **35/35 PASS**).
- **Timeout guard:** bao bọc lời gọi AI bằng giới hạn `25s`, trả HTTP `504` khi quá hạn thay vì treo kết nối.
- **Security headers (Express):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, và `X-Robots-Tag: noindex, nofollow` trên `/cms`, `/api/*`, `/ho-so-hoc-tap`.

---

## 3. Trạng thái kiểm chứng

- **Express (`server.ts`):** Đã kiểm chứng live `curl` trên `http://127.0.0.1:3000` (xem `VERCEL_SMOKE_TEST_REPORT.md`).
- **Vercel Serverless Functions (`api/**`):** Đã triển khai mã nguồn đồng bộ và cấu hình `vercel.json`, **chưa smoke-test trên một deployment Vercel staging thực tế**.
