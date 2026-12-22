# Backend Runtime & Vercel Adapter Notes

`server.ts` is the canonical Express + Vite backend runtime for Học Hành Asia and provides:

- `GET /api/catalog/time` — Trusted server clock (`Asia/Ho_Chi_Minh`)
- `POST /api/partner/check-entitlement` — Partner tier entitlement evaluation (`billingActive: false`)
- `POST /api/ai/natural-search` — Consent-gated Gemini (`gemini-helium`, `store: false`) natural-language search filter parser
- `POST /api/ai/skill-gap` — Consent-gated skill-gap advisor
- `POST /api/ai/interview-feedback` — Interview feedback endpoint
- `GET /sitemap.xml` & `GET /robots.txt` — Dynamic official SEO endpoints
- Catch-all `ALL /api/*` returning JSON `404` (never SPA HTML)

## Deployment Parity Caveat

`vercel.json` currently excludes `/api/` from the SPA rewrite (`source: "/((?!api/).*)"`) so unknown API routes do not return `index.html`. However, **static Vite deploys on Vercel do NOT automatically execute `server.ts`**.

To serve `/api/*`, `/sitemap.xml`, and `/robots.txt` on Vercel, deploy either:
1. A Node.js host running `npm run build && npm start` (`node server.ts` or compiled `tsx server.ts`), OR
2. Thin Vercel Serverless Functions inside `api/` that reuse the pure helpers in `src/utils/partnerPlans.ts` and `src/utils/naturalSearchParser.ts`.

Status in V5.0 RC1: Express runtime verified locally; **Vercel serverless runtime NOT yet verified against a staging deployment**.
