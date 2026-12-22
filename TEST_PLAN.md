# Test Plan & Verification Report — Học Hành Asia (`v7.0.0-rc1`)

## 1. Kiểm thử tự động đã chạy & ĐẠT
| Lệnh | Kết quả | Ghi chú |
| --- | --- | --- |
| `npm test` (`tests/catalogAndGuards.test.ts`) | **PASS (24/24, 0 fail, 0 skipped, 1701.67 ms)** | Bao gồm test adapter `roar-coffee`, logic ngày VN, taxonomy, phân tách live vs reference, entitlement sandbox |
| `npx eslint firestore.rules` | **PASS (exit 0)** | Rules hợp lệ cú pháp cho toàn bộ 18 collections (15 cũ + 3 mới) |
| `npm run lint` (`tsc --noEmit`) | **PASS (0 lỗi)** | Sau khi sửa 8 lỗi prop/type trong `src/App.tsx` |
| `npm run build` (`vite build`) | **PASS (1.45s)** | Entry chunk `index-*.js`: `760.73 kB` (gzip `158.88 kB`) |

---

## 2. Live HTTP Smoke Test trên Express (`http://127.0.0.1:3000`)
Thực hiện bằng `curl` ngày 2026-12-22 sau khi `restart_dev_server`:

| Endpoint & Kịch bản | HTTP | Kết quả xác minh |
| --- | --- | --- |
| `GET /api/catalog/time` | `200` | `timezone: "Asia/Ho_Chi_Minh"`, `source: "server"` |
| `GET /api/v6/taxonomy` | `200` | `version: "v7.0.0-rc1"`, `categories: 16`, `livePaymentsEnabled: false`, `aiConfigured: true` |
| `POST /api/partner/check-entitlement` (`tier: "pro"`, `resource: "program"`, `currentUsage: 2`) | `200` | `allowed: true`, `limit: 30`, `current: 2`, `billingActive: false` |
| `POST /api/partner/check-entitlement` (`tier: "unknown_tier"`) | `400` | `{"error":"Gói đối tác không hợp lệ."}` |
| `POST /api/ai/learning-navigator` (không có `consentGiven`) | `400` | Chặn đúng yêu cầu đồng ý người dùng |
| `POST /api/ai/learning-navigator` (`consentGiven: true`) | `200` | `mode: "ai_live"`, `aiAvailable: true`, ghi chú rõ catalog rỗng nên không bịa khóa học |
| `POST /api/ai/natural-search` (`consentGiven: true`) | `200` | Trả về bộ lọc chuẩn hóa, ghi chú rõ `catalogSummary` rỗng |
| `POST /api/ai/skill-gap` (`profileText` < 20 ký tự) | `400` | Validation đầu vào hoạt động đúng |
| `POST /api/ai/mock-interview` (`roleOrCourse: "Barista"`) | `504` | Timeout guard 25s ngắt an toàn (`"AI tạo câu hỏi quá thời gian chờ."`) |
| `GET /api/nonexistent` | `404` | Trả JSON lỗi, không trả SPA HTML |
| `GET /robots.txt` | `200` | Có `Disallow: /cms`, `/api/`, `/ho-so-hoc-tap` |
| `GET /sitemap.xml` | `200` | Chứa đầy đủ `/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai`, `/dang-nhu-cau`, `/doi-tac` |
| `GET /ho-so-hoc-tap` (headers) | `200` | Có `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` |
| `GET /api/v6/taxonomy` (headers) | `200` | Có `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` |
| `index.html` (`google-site-verification`) | `count = 1` | Bảo toàn đúng 1 thẻ meta xác minh Search Console |

---

## 3. Chưa chạy được / Chưa kiểm chứng
1. **`npm run test:rules` trên Firestore Emulator thật:** **BLOCKED (`NO_JAVA`)** — container không có Java 21. Cần chạy trong CI hoặc máy trạm có Java 21 trước khi deploy production.
2. **Vercel Serverless Functions trên môi trường staging thật:** **Chưa kiểm chứng** — mới xác minh mã nguồn dùng chung và live trên Express.
3. **Rule-based fallback end-to-end khi `GEMINI_API_KEY` trống:** đã kiểm chứng bằng code review & `buildRuleBasedLearningPlan`, nhưng trên server hiện `aiConfigured: true` nên smoke test `/api/ai/learning-navigator` đi nhánh `ai_live`.
4. **Kiểm thử giao diện trực quan / đa trình duyệt & E2E Firestore 2 phiên (học viên ↔ trường):** cần thực hiện trên staging.
5. **Tạo Git commit / branch:** **BLOCKED (`NO_GIT`)** — workspace không chứa `.git`.
