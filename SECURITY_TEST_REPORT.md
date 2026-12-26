# SECURITY_TEST_REPORT.md — Học Hành Asia (`v15.0.0-rc1`)

Date: `2026-12-26`

## 1. Automated Security Verification

| Control | Test / Tool | Result |
| --- | --- | --- |
| Firestore Rules Syntax & Lint | `bunx eslint firestore.rules` | **PASS** |
| Firestore Rules Static Adversarial Guards | `bunx tsx --test firestore.rules.test.ts` | **1 pass / 1 skipped** (live emulator **SKIPPED** — `NO_JAVA` in container) |
| PayOS Webhook Master Lock | `POST /api/payments/payos-webhook` (live `curl` + unit test) | **PASS (`503 PAYMENTS_DISABLED`)** |
| PayOS HMAC-SHA256 Verification (`timingSafeEqual`) | `tests/catalogAndGuards.test.ts` | **PASS** (valid, tampered amount, wrong secret, invalid hex, empty signature) |
| Zero Secret Leakage (`/api/system/readiness`, `/api/health`) | Live `curl` + unit test | **PASS** (no API keys, tokens, or connection strings returned) |
| CSV Formula-Injection Neutralization (`=`, `+`, `-`, `@`) | `tests/catalogAndGuards.test.ts` | **PASS** (`csvSafeCell` prefixes dangerous cells with `'`) |
| Production Firebase Override Write Lock | `tests/catalogAndGuards.test.ts` | **PASS** (locks writes when any of the 6 `VITE_FIREBASE_*` keys is missing) |
| Malformed Percent-Encoding URL Guard | `tests/catalogAndGuards.test.ts` | **PASS** (returns clean 404 route instead of throwing `URIError`) |

## 2. Open Security Verification Items

- Run live Firestore Emulator adversarial suite (`firestore.rules.test.ts`) in GitHub Actions with **Java 25**.
- Configure dedicated `PRODUCTION` Firebase project + Authorized Domains + Upstash Redis REST (`https://`) before commercial launch.
- Keep `LIVE_PAYMENTS_ENABLED=false` until owner approval and sandbox webhook verification complete.
