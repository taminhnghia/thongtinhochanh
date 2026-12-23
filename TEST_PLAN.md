# Test Plan & Verification Report — Học Hành Asia (`v9.0.0-rc1`)

## 1. Lệnh đã chạy & Kết quả (`2026-12-23`)
| Lệnh / Kiểm tra | Kết quả | Chi tiết |
| --- | --- | --- |
| `npm test` | **PASS (28/28, 0 fail, 0 skipped)** | Gồm 2 test mới V8.3 (interval overlap, 30-min bucket locks, multi-resource, VN expiration) và V8.6–V8.7 (`/api/health` không lộ secret, zero-fake pilot KPIs, module inventory) |
| `npx eslint firestore.rules` | **PASS (exit 0)** | Lint tĩnh 25 collections (không thay thế Emulator test) |
| `compile_applet` | **PASS** | Build succeeded |
| `lint_applet` (`tsc --noEmit`) | **PASS (0 lỗi)** | Sau khi sửa 2 type mismatch trong `src/utils/pilotMetrics.ts` |
| `npm run build` | **PASS (1.36s, 1771 modules)** | Entry `800.30 kB` / gzip `169.73 kB` |
| `curl -isS http://127.0.0.1:3000/api/health` | **PASS (`200 OK`)** | Có `X-Request-Id`, `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `version: "v9.0.0-rc1"`, `livePaymentsEnabled: false` |
| `curl -sS http://127.0.0.1:3000/api/v6/taxonomy` | **PASS (`200`)** | `version: "v9.0.0-rc1"` |
| `grep -c QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c index.html` | **PASS (`1`)** | Bảo toàn đúng 1 thẻ xác minh |
| `npx tsx` audit `INITIAL_COURSES` & `INSTITUTIONS` | **PASS** | `229` courses (`0` verified, `229` missing `officialSourceUrl`), `70` institutions (`0` verified) |

## 2. Chưa chạy được / Bị chặn
- **`npm run test:rules` (Live Firestore Emulator):** **BLOCKED (`NO_JAVA`)** — bắt buộc chạy trên CI có Java 21 (`.github/workflows/ci.yml`).
- **Vercel staging smoke test, E2E 3 phiên & Lighthouse Mobile:** chưa có môi trường staging/Chrome headless trong container.
- **Git commit / branch:** **BLOCKED (`NO_GIT`)**.
