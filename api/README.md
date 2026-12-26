# Backend Runtime & Vercel Serverless Parity (`v15.0.0-rc1`)

Toàn bộ logic backend dùng chung được hợp nhất tại **`src/server/sharedHandlers.ts`** (kèm **`src/server/providerInterfaces.ts`**) và được tái sử dụng trực tiếp bởi cả:
1. **Express + Vite runtime (`server.ts`)** — chạy cục bộ / Cloud Run / Node.js server (`npm run dev`, `npm start`).
2. **12 endpoint đồng bộ Express ↔ Vercel Serverless Functions (`api/**`)** — wrapper mỏng gọi thẳng `sharedHandlers.ts` (không nhân đôi logic nghiệp vụ).

---

## 1. Danh sách 12 endpoint đồng bộ Express ↔ Vercel

| Route công khai | Method | Vercel Function | Handler dùng chung (`src/server/sharedHandlers.ts`) | Chức năng & Bảo vệ |
| --- | --- | --- | --- | --- |
| `/api/health` | `GET` | `api/health.ts` | `handleHealthCheck` | Trạng thái vận hành không lộ secret: `version: "v15.0.0-rc1"`, `pilotStage: "production_readiness_candidate"`, `environment`, `rateLimiterMode`, `rateLimiterRuntimeStatus`, `livePaymentsEnabled: false` |
| `/api/system/readiness` | `GET` | `api/system/readiness.ts` | `handleSystemReadiness` | Báo cáo sẵn sàng trung thực 13 dịch vụ (`READY` / `NOT CONFIGURED` / `DEMO` / `FAILED` / `UNVERIFIED`), không lộ secret |
| `/api/payments/payos-webhook` | `POST` | `api/payments/payos-webhook.ts` | `handlePayosWebhook` | Khóa cứng **`503 PAYMENTS_DISABLED`** khi `LIVE_PAYMENTS_ENABLED !== 'true'`; khi bật kiểm tra HMAC-SHA256 bằng `crypto.timingSafeEqual` |
| `/api/catalog/time` | `GET` | `api/catalog/time.ts` (+ alias `api/catalog-time.ts`) | `handleCatalogTime` | Đồng hồ server `Asia/Ho_Chi_Minh`, `Cache-Control: no-store` |
| `/api/v6/taxonomy` | `GET` | `api/v6/taxonomy.ts` (+ alias `api/v6-taxonomy.ts`) | `handleTaxonomy` | Hệ sinh thái 16 nhóm ngành `HH01–HH16` (có `name` + `nameEn`), `version: "v15.0.0-rc1"`, `livePaymentsEnabled: false` |
| `/api/ai/learning-navigator` | `POST` | `api/ai/learning-navigator.ts` | `handleAiLearningNavigator` | Song ngữ `locale: 'vi' \| 'en'`, `errorCode` ổn định, consent-gated (`CONSENT_REQUIRED`), **`await checkDistributedRateLimit`** (Redis Lua nguyên tử), fallback `rule_based_fallback` song ngữ |
| `/api/ai/natural-search` | `POST` | `api/ai/natural-search.ts` | `handleAiNaturalSearch` | Song ngữ `locale: 'vi' \| 'en'`, `errorCode` ổn định, consent-gated, **`await checkDistributedRateLimit`** |
| `/api/ai/skill-gap` | `POST` | `api/ai/skill-gap.ts` | `handleAiSkillGap` | Song ngữ `locale: 'vi' \| 'en'`, `buildSkillGapSchema(locale)`, `errorCode` ổn định, consent-gated, **`await checkDistributedRateLimit`** |
| `/api/ai/mock-interview` | `POST` | `api/ai/mock-interview.ts` | `handleAiMockInterview` | Song ngữ `locale: 'vi' \| 'en'`, `errorCode` ổn định, **`await checkDistributedRateLimit`**, timeout 25s |
| `/api/partner/check-entitlement` | `POST` | `api/partner/check-entitlement.ts` | `handlePartnerEntitlement` | Song ngữ `locale: 'vi' \| 'en'`, kiểm tra hạn mức gói (`billingActive: false`) |
| `/sitemap.xml` | `GET` | `api/sitemap.ts` (rewrite trong `vercel.json`) | `buildSitemapXml` | Sitemap động có `xmlns:xhtml` và cặp **`hreflang="vi" \| "en" \| "x-default"`** cho toàn bộ route công khai |
| `/robots.txt` | `GET` | `api/robots.ts` (rewrite trong `vercel.json`) | `buildRobotsTxt` | `Disallow: /cms`, `/api/`, `/ho-so-hoc-tap` |

Catch-all `ALL /api/*` trong `server.ts` được đặt **sau** toàn bộ route `/api/*` và trả JSON `404` (không bao giờ trả SPA HTML).

---

## 2. Cơ chế an toàn & Song ngữ dùng chung (`v14.0.0-rc1`)

- **API key chỉ ở server:** `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` chỉ đọc trên server (không bundle ra client).
- **Hợp đồng ngôn ngữ ổn định:** `normalizeServerLocale(req.body?.locale)` chuẩn hóa về `'vi' | 'en'` (mặc định `'vi'`). Lỗi trả kèm `errorCode` bất biến ngôn ngữ (`RATE_LIMITED`, `CONSENT_REQUIRED`, `VALIDATION_ERROR`, `AI_NOT_CONFIGURED`, `AI_EMPTY_RESPONSE`, `AI_TIMEOUT`, `AI_UPSTREAM_ERROR`).
- **Atomic Lua Distributed Rate Limiter:** cả 4 endpoint AI gọi **`await checkDistributedRateLimit(...)`** qua **Lua script `EVAL`** nguyên tử và hạ trần chi phí AI khi Redis `degraded_fallback` (`Retry-After`, `X-RateLimit-Mode`, `X-RateLimit-Limit`).
- **Testable Dependency Injection:** cả 4 AI handlers hỗ trợ `deps?: AiHandlerDeps` (`bun run test` — **37/37 PASS**).
- **Timeout guard:** giới hạn `25s`, trả HTTP `504` khi quá hạn.
- **Security headers (Express):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, và `X-Robots-Tag: noindex, nofollow` trên `/cms`, `/api/*`, `/ho-so-hoc-tap`.

---

## 3. Trạng thái kiểm chứng

- **Express (`server.ts`):** Đã kiểm chứng live `curl` trên `http://127.0.0.1:3000` (xem `VERCEL_SMOKE_TEST_REPORT.md` và `I18N_TEST_REPORT.md`).
- **Vercel Serverless Functions (`api/**`):** Đã triển khai mã nguồn đồng bộ và cấu hình `vercel.json`, **chưa smoke-test trên một deployment Vercel staging thực tế**.
