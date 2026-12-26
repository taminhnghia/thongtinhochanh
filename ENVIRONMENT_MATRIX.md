# ENVIRONMENT_MATRIX.md — Học Hành Asia (`v15.0.0-rc1`)

Last updated: `2026-12-26`  
Methodology: **Code First – Services Last – One-Time Setup – Go Live**

## 1. Environment Modes

| Dimension | `DEMO` (Local / Preview) | `STAGING` (Vercel Preview) | `PRODUCTION` (`hochanh.asia`) |
| --- | --- | --- | --- |
| `VITE_APP_ENV` | `demo` / `sandbox` | `staging` | `production` |
| Firebase Project | Default sandbox config (`firebase-applet-config.json`) | Dedicated staging Firebase project (6 `VITE_FIREBASE_*` keys) | Dedicated production Firebase project (6 `VITE_FIREBASE_*` keys) |
| Real Writes Without Override | Allowed in sandbox | Locked if partial override | **Strictly locked (`writesLocked: true`)** until all 6 `VITE_FIREBASE_*` keys are set |
| PayOS Live Payments | Locked OFF (`LIVE_PAYMENTS_ENABLED=false`) | Sandbox keys only (locked OFF by default) | Locked OFF until owner approval + all 3 PayOS keys + `LIVE_PAYMENTS_ENABLED=true` |
| Map Provider | OpenStreetMap + Leaflet (default free) | OSM or restricted `VITE_GOOGLE_MAPS_API_KEY` | Restricted `VITE_GOOGLE_MAPS_API_KEY` (HTTP referrer locked) or OSM |
| AI Services | Server-side `GEMINI_API_KEY` or rule-based fallback | Server-side `GEMINI_API_KEY` | Server-side `GEMINI_API_KEY` with quota + Redis cap |
| Rate Limiter | Single-instance in-memory | Upstash Redis REST (`https://`) | Upstash Redis REST (`https://`, atomic Lua EVAL) |
| Monitoring / Alerts | Local console only | Optional Sentry / Webhook | `SENTRY_DSN` + `ALERT_WEBHOOK_URL` recommended |

## 2. Environment Variable Reference (No Secrets Committed)

| Variable | Scope | Required For | Default When Unset |
| --- | --- | --- | --- |
| `VITE_APP_ENV` | Client/Server | Environment mode separation | `sandbox` / `DEMO` |
| `VITE_FIREBASE_API_KEY` | Client | Dedicated Firebase project | Sandbox fallback (`DEMO`); locks `PRODUCTION` writes |
| `VITE_FIREBASE_AUTH_DOMAIN` | Client | Dedicated Firebase Auth | Sandbox fallback (`DEMO`); locks `PRODUCTION` writes |
| `VITE_FIREBASE_PROJECT_ID` | Client | Dedicated Firestore project | Sandbox fallback (`DEMO`); locks `PRODUCTION` writes |
| `VITE_FIREBASE_STORAGE_BUCKET` | Client | Dedicated Firebase Storage | Sandbox fallback (`DEMO`); locks `PRODUCTION` writes |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Client | Dedicated Firebase Messaging | Sandbox fallback (`DEMO`); locks `PRODUCTION` writes |
| `VITE_FIREBASE_APP_ID` | Client | Dedicated Firebase App ID | Sandbox fallback (`DEMO`); locks `PRODUCTION` writes |
| `VITE_GOOGLE_MAPS_API_KEY` | Client | Optional Google Maps tiles/directions | OpenStreetMap + Leaflet |
| `VITE_ANALYTICS_ID` | Client | Optional web analytics | Disabled (`NOT CONFIGURED`) |
| `GEMINI_API_KEY` | **Server only** | AI Navigator, Skill Gap, Mock Interview, Natural Search | Rule-based fallback / `503 AI_NOT_CONFIGURED` |
| `UPSTASH_REDIS_REST_URL` | **Server only** | Distributed rate limiter | Single-instance in-memory (`DEMO`) |
| `UPSTASH_REDIS_REST_TOKEN` | **Server only** | Distributed rate limiter | Single-instance in-memory (`DEMO`) |
| `LIVE_PAYMENTS_ENABLED` | **Server only** | Master gate for PayOS webhook/orders | `false` (`503 PAYMENTS_DISABLED`) |
| `PAYOS_CLIENT_ID` | **Server only** | PayOS payment gateway | `NOT CONFIGURED` |
| `PAYOS_API_KEY` | **Server only** | PayOS payment gateway | `NOT CONFIGURED` |
| `PAYOS_CHECKSUM_KEY` | **Server only** | HMAC-SHA256 webhook verification | `NOT CONFIGURED` |
| `RESEND_API_KEY` | **Server only** | Transactional email (Resend/SMTP) | `NOT CONFIGURED` |
| `EMAIL_FROM` | **Server only** | Sender email address | `NOT CONFIGURED` |
| `SMS_API_KEY` | **Server only** | SMS notifications | `NOT CONFIGURED` |
| `OBJECT_STORAGE_BUCKET` | **Server only** | External document/media storage | `NOT CONFIGURED` |
| `SENTRY_DSN` | **Server only** | Error monitoring | `NOT CONFIGURED` |
| `ALERT_WEBHOOK_URL` | **Server only** | Operational alerts webhook | `NOT CONFIGURED` |
| `GOOGLE_SITE_VERIFICATION` | **Server only** | Optional Search Console meta fallback | Single existing tag preserved |

## 3. Runtime Safety Guarantees

- Live `/api/system/readiness` returns **statuses and required key names only** — never secret values, tokens, or connection strings.
- `POST /api/payments/payos-webhook` returns `503 PAYMENTS_DISABLED` whenever `LIVE_PAYMENTS_ENABLED !== 'true'` or any PayOS key is missing.
- When enabled, webhook signature verification strictly uses HMAC-SHA256 with `crypto.timingSafeEqual`.
