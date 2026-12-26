# RELEASE_GATES.md — Học Hành Asia (`v15.0.0-rc1`)

| Gate | Requirement | Status | Evidence / Blocker |
| --- | --- | --- | --- |
| **Gate A** | Code Quality (`tsc`, `vite build`, unit tests, i18n strict gate) | **PASS** | `tsc --noEmit` 0 errors; `vite build` 1.55s; `39/39` unit tests PASS; `audit:i18n` `25/25` ns / `470` keys / `0` errors |
| **Gate B** | Firestore Emulator Security Rules Tests | **PARTIAL / BLOCKED LOCALLY** | ESLint + static guard test PASS; live emulator **SKIPPED** (`NO_JAVA` in container — must run on GitHub Actions Java 25) |
| **Gate C** | Browser E2E Acceptance Suite (Playwright) | **PARTIAL / BLOCKED LOCALLY** | `8` specs listed cleanly via `bunx playwright test --list`; browser execution blocked (`NO_SYSTEM_CHROMIUM`) |
| **Gate D** | Local Server & Serverless API Smoke Verification | **PASS (Local Dev) / UNVERIFIED (Vercel Staging)** | Live `curl` verified `/api/health`, `/api/system/readiness`, `POST /api/payments/payos-webhook` (`503`), `/api/v6/taxonomy` (`200`), `/sitemap.xml` (`82` EN hreflang), `/robots.txt`, `GET /` & `GET /?lang=en` (`og:locale` fixed) |
| **Gate E** | Master Data Verification & Commercial Activation | **NOT ACHIEVED (Honest Lock)** | `0` verified courses (`229` `REFERENCE`), all `8` commercial flags locked `false`, PayOS webhook locked `503 PAYMENTS_DISABLED` |
| **Gate F** | Full VI/EN UI Purity | **IN PROGRESS** | Dictionary parity `100%` (`0` errors); Category E literals reduced `2,628 → 2,400` (`-228`); remaining `2,400` tracked in `LANGUAGE_AUDIT_REPORT.md` |
