# Báo cáo Kiểm thử E2E & API (E2E Test Report) — Học Hành Asia (`v16.0.0-rc1`)

> **Ngày kiểm thử:** `2026-12-27`  
> **Môi trường:** Container Node `v22.24.0` / Bun `1.4.5` (`http://127.0.0.1:3000`, sau `restart_dev_server`)

---

## 1. Playwright E2E Suite (`tests/e2e/app.spec.ts`)
- **Trạng thái discovery (`bunx playwright test --list`):** **PASS — `8` kịch bản được nhận diện** (suite `Học Hành Asia V16.0 — Browser E2E Acceptance Suite`).
- **Trạng thái thực thi Chromium thật:** **SKIPPED / BLOCKED (`NO_SYSTEM_CHROMIUM`)** — container không cài sẵn Chromium/Chrome, không tuyên bố PASS giả.

Danh sách 8 kịch bản đã sẵn sàng chạy trên GitHub Actions CI (`e2e` job):
1. `homepage loads cleanly with zero console errors, search/filter & Education Map 360 sync`
2. `health check & 17-point system readiness APIs report v16.0.0-rc1 and commercial payments locked false`
3. `driving academy booking request enforces required training center selection (institutionId)`
4. `partner portal & learning workspace 360 render honestly with RBAC gate`
5. `AI Learning Navigator works cleanly in rule-based fallback mode when AI is unconfigured`
6. `malformed URL & unknown route render clean 404 without crashing`
7. `mobile responsive viewport (390x844) renders without horizontal overflow`
8. `bilingual VI/EN switch updates html[lang], UI copy & preserves current route and search state`

---

## 2. Live HTTP / API Smoke Checks (`curl` trên `http://127.0.0.1:3000`)

| Endpoint | HTTP | Kết quả thực đo |
| --- | ---: | --- |
| `GET /api/health` | `200` | `status: "ok"`, `version: "v16.0.0-rc1"`, `pilotStage: "pre_commercial_rc"`, `livePaymentsEnabled: false`, `aiConfigured: true`, `rateLimiterRuntimeStatus: "not_configured"` |
| `GET /api/system/readiness` | `200` | `version: "v16.0.0-rc1"`, `livePaymentsEnabled: false`, **`17` checkpoints**, `summaryCounts: { READY: 5, NOT_CONFIGURED: 7, DEGRADED: 1, FAILED: 0, UNVERIFIED: 4 }`, `webhookAuditCount: 0`, `hasLeak: false` |
| `POST /api/payments/payos-webhook` | `503` | `{"accepted":false,"errorCode":"PAYMENTS_DISABLED","error":"Live payments are strictly locked off until owner approval and production configuration."}` |
| `GET /api/v6/taxonomy` | `200` | `version: "v16.0.0-rc1"`, danh mục `HH01–HH16` có `name` và `nameEn` |
| `GET /sitemap.xml` | `200` | `82` thẻ `hreflang="en"` |
| `GET /robots.txt` | `200` | `Disallow: /cms`, `/api/`, `/ho-so-hoc-tap`, trỏ `Sitemap:` hợp lệ |
| `GET /` | `200` | `<html lang="vi">`, `1x og:locale="vi_VN"`, `1x google-site-verification` |
| `GET /?lang=en` | `200` | `<html lang="en">`, `1x og:locale="en_US"`, `1x google-site-verification` |

---

## 3. Unit & Rules Verification
- `bun run test`: **`40 / 40 PASS`** (`2525.02ms`), gồm test xác minh PayOS webhook HMAC-SHA256, `orderCode`, đối soát số tiền, idempotency replay, chống tụt hạng out-of-order, và non-PII audit log.
- `bunx eslint firestore.rules`: **PASS (exit 0)**.
- `bunx tsx --test firestore.rules.test.ts`: **1 PASS / 1 SKIP** (live emulator skipped do `NO_JAVA`).

---

## 4. Hạng mục chưa kiểm chứng (Cần CI/Staging thật)
- E2E nhiều tài khoản độc lập (learner / partner / admin) trên Firebase Auth & Firestore thật.
- 10 serverless endpoints trên URL Vercel staging thật (`UNVERIFIED`, do `NO_GIT`).
- Playwright Chromium trace & screenshot trên CI GitHub Actions.
