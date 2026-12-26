# VERCEL_SMOKE_TEST_REPORT.md — Học Hành Asia (`v15.0.0-rc1`)

Date: `2026-12-26`

## 1. Local Dev Server Smoke Test (`http://127.0.0.1:3000`) — Verified

| Endpoint / Route | Expected | Actual |
| --- | --- | --- |
| `GET /api/health` | `200`, `v15.0.0-rc1`, `livePaymentsEnabled: false` | **PASS** (`production_readiness_candidate`) |
| `GET /api/system/readiness` | `200`, `13` services, zero secrets | **PASS** (`overallStatus: UNVERIFIED`, `environmentMode: DEMO`) |
| `POST /api/payments/payos-webhook` | `503 PAYMENTS_DISABLED` | **PASS** (`HTTP_CODE=503`) |
| `GET /api/v6/taxonomy` | `200` | **PASS** (`HTTP_CODE=200`) |
| `GET /sitemap.xml` | XML with bilingual `hreflang` | **PASS** (`82` `hreflang="en"` links) |
| `GET /robots.txt` | Disallows `/cms`, `/api/`, `/ho-so-hoc-tap` | **PASS** |
| `GET /` | `<html lang="vi">`, 1x `og:locale="vi_VN"`, 1x `google-site-verification` | **PASS** |
| `GET /?lang=en` | `<html lang="en">`, 1x `og:locale="en_US"`, EN title, `hreflang` | **PASS** (fixed duplicate `og:locale` bug in `server.ts`) |

## 2. Vercel Staging / Production Deployment Status

- **Vercel Staging Live Verification**: **UNVERIFIED** (this container has `NO_GIT` and no Vercel deployment credentials).
- New Vercel serverless function wrappers added and ready for deployment:
  - `api/system/readiness.ts`
  - `api/payments/payos-webhook.ts`
