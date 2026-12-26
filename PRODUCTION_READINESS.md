# PRODUCTION_READINESS.md — Học Hành Asia (`v15.0.0-rc1`)

Overall classification: **Production Readiness Candidate (`v15.0.0-rc1`) — NOT Commercial GA**  
Date: `2026-12-26`

## 1. Verified Ready (Code & Local Runtime)

- **Build & Type Safety**: `tsc --noEmit` (`lint_applet`) PASS, `vite build` (`compile_applet` & `bun run build`) PASS (`1.55s`).
- **Unit & Integration Tests**: `bun run test` — **39 / 39 PASS** (including master data tiers, diacritic-insensitive duplicate detection, CSV formula injection neutralization, PayOS HMAC-SHA256 `timingSafeEqual`, readiness endpoint, locked webhook handler, and bilingual SEO/AI handlers).
- **Language Dictionary Audit**: `bun run audit:i18n` — **PASS (0 strict errors)**, `25/25` namespaces, `470` parity keys. Residual Category E UI literals reduced from `2,628` → `2,400` (`-228`).
- **Static Firestore Rules & ESLint**: `bunx eslint firestore.rules` PASS; `firestore.rules.test.ts` static guards **1 pass / 1 skipped** (live emulator requires Java 25).
- **Server-Side Bilingual SEO**: Verified live via `curl`:
  - `GET /` → `<html lang="vi">`, single `og:locale="vi_VN"`, single `google-site-verification`.
  - `GET /?lang=en` → `<html lang="en">`, single `og:locale="en_US"`, English `<title>`, `hreflang="vi" | "en" | "x-default"`.
  - `GET /sitemap.xml` → `82` `hreflang="en"` alternate entries.
- **Commercial Readiness Interfaces**:
  - `GET /api/health` → `200`, `version: "v15.0.0-rc1"`, `pilotStage: "production_readiness_candidate"`, `livePaymentsEnabled: false`.
  - `GET /api/system/readiness` → `200`, 13 services reported honestly with zero secrets leaked.
  - `POST /api/payments/payos-webhook` → `503 PAYMENTS_DISABLED` (strictly locked OFF).
- **Master Data Governance**:
  - `229` courses / `70` institutions / `HH01–HH16` preserved with 4-tier classification (`DEMO` / `REFERENCE` / `VERIFIED` / `ARCHIVED`), duplicate detection, completeness tracking, and formula-safe CSV/JSON export.
  - **Honest baseline**: `verifiedCourses = 0`, `referenceCourses = 229`.

## 2. Explicit Blockers Before Commercial Go-Live

| Blocker | Status in This Container | Required Action |
| --- | --- | --- |
| Live Firestore Emulator (`firestore.rules.test.ts`) | **SKIPPED (`NO_JAVA`)** | Run in GitHub Actions with Java 25 + Bun frozen lockfile |
| Full Browser E2E (`playwright test`) | **LISTED ONLY (`NO_SYSTEM_CHROMIUM`)** | Run 8 Playwright E2E specs in CI with Chromium |
| Git history / push (`git`) | **UNAVAILABLE (`NO_GIT`)** | Commit and push outside sandbox to trigger CI & Vercel deploy |
| Dedicated Production Firebase Project | **NOT CONFIGURED (`DEMO`)** | Set all 6 `VITE_FIREBASE_*` env vars (see `ENVIRONMENT_MATRIX.md`) |
| Vercel Staging Live Verification | **UNVERIFIED** | Deploy and smoke-test all serverless routes on Vercel preview/prod |
| Commercial Partner Data Verification | **`0` verified courses** | Onboard & verify real institutions with `https://` source URLs |
| Remaining Category E UI Localization | **`2,400` lines remaining** | Finish migrating secondary hubs & Admin CMS sub-tabs |
| External Commercial Services | **All locked OFF (`false`)** | Configure PayOS/Email/SMS/Storage/Redis/Sentry during One-Time Setup |
