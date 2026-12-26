# E2E_TEST_REPORT.md — Học Hành Asia (`v15.0.0-rc1`)

Date: `2026-12-26`  
Suite: `tests/e2e/app.spec.ts` (`8` specs)

## 1. Execution Status

| Check | Result | Notes |
| --- | --- | --- |
| `bun run test` (Node/Bun unit + integration) | **39 / 39 PASS** | Covers catalog counting, RBAC, booking locks, master data localization, diacritic-insensitive duplicates, CSV formula safety, PayOS HMAC-SHA256 `timingSafeEqual`, readiness, locked webhook, and bilingual AI/SEO handlers |
| `bunx playwright test --list` | **PASS (`8` specs discovered)** | Specs include homepage + Leaflet Map 360, `/api/health` + `/api/system/readiness` + locked PayOS webhook (`503`), driving booking center enforcement, partner portal & workspace 360, AI fallback, malformed URL 404, mobile `390x844`, and VI/EN switch |
| Live Browser Playwright Execution (`bunx playwright test`) | **NOT RUN (`NO_SYSTEM_CHROMIUM`)** | Chromium/Google Chrome is not installed in this container; must run in GitHub Actions CI |
| Live Local API & Bilingual SSR SEO Smoke (`curl`) | **PASS** | Verified against restarted dev server on `http://127.0.0.1:3000` |

## 2. Live `curl` Verification Summary

- `GET /api/health` → `200`, `version: "v15.0.0-rc1"`, `pilotStage: "production_readiness_candidate"`, `livePaymentsEnabled: false`
- `GET /api/system/readiness` → `200`, `13` services, `overallStatus: "UNVERIFIED"`, zero secrets exposed
- `POST /api/payments/payos-webhook` → `503 PAYMENTS_DISABLED`
- `GET /api/v6/taxonomy` → `200`
- `GET /sitemap.xml` → `82` `hreflang="en"` links
- `GET /robots.txt` → disallows `/cms`, `/api/`, `/ho-so-hoc-tap`
- `GET /` → `<html lang="vi">`, `og:locale="vi_VN"` (count `1`), `google-site-verification` count `1`
- `GET /?lang=en` → `<html lang="en">`, `og:locale="en_US"` (count `1`), English `<title>`, `hreflang="en" | "vi" | "x-default"`
