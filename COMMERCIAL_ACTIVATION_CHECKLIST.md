# COMMERCIAL_ACTIVATION_CHECKLIST.md — Học Hành Asia (`v15.0.0-rc1`)

All **8 commercial flags** and `LIVE_PAYMENTS_ENABLED` are **strictly locked OFF (`false`)** in `v15.0.0-rc1`.

## Pre-Activation Checklist (Must Complete Before Flipping Any Flag)

- [ ] **1. Legal & Compliance Sign-Off**
  - Terms of Service, Privacy Policy, Refund & Dispute Policy reviewed and published in VI & EN.
  - Driving license and regulatory reference disclaimers verified against official Vietnamese authority notices.
- [ ] **2. Infrastructure & Security**
  - Dedicated `PRODUCTION` Firebase project provisioned with all 6 `VITE_FIREBASE_*` keys.
  - GitHub Actions CI green on Java 25 (live Firestore Emulator Rules tests PASS) and Chromium (8 Playwright E2E specs PASS).
  - Upstash Redis REST configured (`https://`) and reporting `connected` in `/api/health`.
  - Error monitoring (`SENTRY_DSN` / `ALERT_WEBHOOK_URL`) configured and tested.
- [ ] **3. PayOS Payment Gateway (Server-Side Only)**
  - `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, and `PAYOS_CHECKSUM_KEY` configured in server environment (never `VITE_*`).
  - Sandbox webhook tested with HMAC-SHA256 signature verification (`crypto.timingSafeEqual`).
  - Idempotency key & unique `orderCode` reconciliation verified against test orders.
  - Owner explicitly approves flipping `LIVE_PAYMENTS_ENABLED=true`.
- [ ] **4. Verified Supply & Support Readiness**
  - Pilot target achieved with real signed partner agreements and `https://` official `sourceUrl` records (currently `0` verified courses).
  - Transactional email (`RESEND_API_KEY` + `EMAIL_FROM`) verified for enrollment & receipt notifications.
  - Admin CMS Production Control Center shows no `FAILED` services.

## Commercial Feature Flags (Current State)

| Flag | Current State |
| --- | --- |
| `livePaymentsEnabled` | `false` (LOCKED) |
| `subscriptionBillingEnabled` | `false` (LOCKED) |
| `commissionEnabled` | `false` (LOCKED) |
| `leadBillingEnabled` | `false` (LOCKED) |
| `premiumListingEnabled` | `false` (LOCKED) |
| `partnerAdsEnabled` | `false` (LOCKED) |
| `aiPremiumEnabled` | `false` (LOCKED) |
| `corporateBillingEnabled` | `false` (LOCKED) |
