# Test Plan & Verification Report — Học Hành Asia (`v8.0.0-rc1`)

## 1. Kiểm thử tự động đã chạy & ĐẠT (`v8.0.0-rc1`)
| Lệnh / Công cụ | Kết quả | Ghi chú |
| --- | --- | --- |
| `npm test` (`tests/catalogAndGuards.test.ts`) | **PASS (26/26, 0 fail, 0 skipped, 2274.37 ms)** | Bổ sung 2 test V8: khóa 8 cờ thương mại + `buildResourceLockId` + Trust Center độc lập gói trả phí, và báo cáo Data Quality 7 trạng thái + CSV dry-run validation/duplicate detection |
| `npx eslint firestore.rules` | **PASS (exit 0)** | Hợp lệ cú pháp cho toàn bộ **25 collections** |
| `compile_applet` | **PASS** | Build succeeded |
| `lint_applet` (`tsc --noEmit`) | **PASS (0 lỗi)** | Không có lỗi TypeScript toàn dự án |
| `npm run build` (`vite build`) | **PASS (2.01s, 1769 modules)** | `index-*.js`: `795.94 kB` (gzip `168.36 kB`); `index.html`: `7.67 kB` (gzip `2.44 kB`) |

---

## 2. Live HTTP Smoke Test trên Express (`http://127.0.0.1:3000`)
Thực hiện bằng `curl` ngày 2026-12-23 sau khi cập nhật `APP_RELEASE_TAG = 'v8.0.0-rc1'` và `restart_dev_server`:

| Endpoint | HTTP | Kết quả xác minh |
| --- | --- | --- |
| `GET /api/v6/taxonomy` | `200` | `version: "v8.0.0-rc1"`, 16 nhóm ngành `HH01–HH16`, `livePaymentsEnabled: false` |
| `GET /api/catalog/time` | `200` | `timezone: "Asia/Ho_Chi_Minh"`, `source: "server"` |
| `POST /api/partner/check-entitlement` (`pro`, `program`, `2`) | `200` | `allowed: true`, `limit: 30`, `current: 2`, `billingActive: false` |
| `GET /robots.txt` | `200` | Có `Disallow: /cms`, `/api/`, `/ho-so-hoc-tap` |
| `GET /sitemap.xml` | `200` | Chứa `/lai-xe`, `/dang-nhu-cau`, `/doi-tac` |
| `index.html` (`google-site-verification`) | `count = 1` | Bảo toàn duy nhất 1 thẻ xác minh Search Console |

*(Các kiểm thử `/api/ai/*` validation/consent/timeout 504 đã pass trên `v7.0.0-rc1` và handler không thay đổi logic AI trong V8.)*

---

## 3. Bộ test Firestore Rules (`firestore.rules.test.ts`)
Đã bổ sung kiểm thử cho V8:
- Khóa 8 cờ thương mại trong `featureFlags`.
- Chặn client tự duyệt `partnerApplications` / tự liên kết `institutionId`.
- Cô lập `requestPrivateContacts` theo consent.
- Cô lập chéo `educationProposals` giữa 2 đối tác.
- Chặn học viên tự xác nhận `educationBookings` (`confirmed`).
- Chặn xung đột khóa `resourceLocks` đang `held`.
- Cô lập `learningWalletItems` theo `ownerUid`.

> **Trạng thái thực thi:** **BLOCKED (`NO_JAVA`)** — container không có Java 21 để khởi động Firestore Emulator (`npm run test:rules`).

---

## 4. Hạng mục chưa kiểm chứng / Bị chặn
1. **`npm run test:rules` (Live Firestore Emulator):** **BLOCKED (`NO_JAVA`)** — bắt buộc chạy trên CI/máy có Java 21 trước khi deploy rules thật.
2. **Vercel Staging URL:** chưa deploy & smoke-test trực tiếp 9 Serverless Functions trên Vercel staging.
3. **E2E Firestore 2 phiên (học viên ↔ đối tác ↔ admin):** cần kiểm thử thực tế luồng tạo RFQ → đồng ý chia sẻ liên hệ → báo giá → booking chống trùng → kích hoạt đối tác.
4. **Git commit / nhánh:** **BLOCKED (`NO_GIT`)** — workspace không có `.git`.
5. **Fallback AI khi thiếu `GEMINI_API_KEY` qua HTTP:** container hiện có cấu hình key nên nhánh `rule_based_fallback` mới xác minh qua code & unit test.
