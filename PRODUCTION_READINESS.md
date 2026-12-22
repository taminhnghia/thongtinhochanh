# Production Readiness Checklist (`v6.0.0-rc1`)

> **Trạng thái tổng quan:** `RC1 — Đạt kiểm tra build, TypeScript, ESLint rules, 22/22 unit test & HTTP smoke test dev; CHƯA đủ điều kiện bật thanh toán thật hoặc xác minh live production.`

## 1. Hạng mục ĐÃ ĐẠT (Verified)
- [x] `compile_applet` (`vite build`): **PASS** (`2.72s`, xuất `dist/` sạch).
- [x] `lint_applet` (`tsc --noEmit`): **PASS** (0 lỗi TypeScript).
- [x] `npx eslint firestore.rules`: **PASS** (exit 0).
- [x] `npm test` (`tests/catalogAndGuards.test.ts`): **22/22 PASS** (0 fail, 0 skipped).
- [x] Dev server smoke test (`http://127.0.0.1:3000`):
  - [x] `GET /api/v6/taxonomy` → **HTTP 200** (`v6.0.0-rc1`, `HH01–HH16`, `livePaymentsEnabled: false`).
  - [x] `POST /api/ai/learning-navigator` (không `consentGiven`) → **HTTP 400**.
  - [x] `POST /api/ai/learning-navigator` (`consentGiven: true`) → **HTTP 200** JSON lộ trình grounded từ Gemini (`gemini-helium`, `store: false`), gắn nhãn `verified: false` trung thực cho dữ liệu tham khảo.
  - [x] `GET /api/catalog/time` → **HTTP 200**.
  - [x] `GET /api/nonexistent` → **HTTP 404** JSON.
  - [x] `GET /sitemap.xml` → chứa đầy đủ `/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai`.
- [x] Thẻ `<meta name="google-site-verification" content="QmehEpRVrVxhfMzg8RODfAbrpuTrPwI1wDe1eXZJu0c" />` còn nguyên trong `index.html` (số lần xuất hiện = `1`).
- [x] Không bịa đặt đánh giá, tỷ lệ có việc làm, đề thi lái xe chính thức hay chứng chỉ cơ quan nhà nước.
- [x] Monetization khóa cứng **`livePaymentsEnabled: false`** ở cả ứng dụng lẫn `firestore.rules`.

## 2. Blocker & Giới hạn chưa kiểm chứng (Cần xử lý ngoài sandbox)
- [ ] **`BLOCKED (NO_JAVA)` — Live Firestore Emulator (`npm run test:rules`)**: Container hiện tại không có Java 21 nên chưa chạy kiểm thử giao dịch thực tế trên emulator đối với 16+ kịch bản rules. Cần chạy trên CI hoặc máy có Java 21 trước khi deploy rules.
- [ ] **Git branch `v6.0` chưa tạo được**: Workspace hiện không có thư mục `.git` (`NO_GIT`). Cần commit/tag thủ công trên repo GitHub gốc `https://github.com/taminhnghia/thongtinhochanh.git`.
- [ ] **Chưa xác minh số lượng production**: Chưa kết nối/đối soát trực tiếp dữ liệu live trong Firestore production.
- [ ] **Port các route Node `/api/ai/*`, `/api/partner/*`, `/sitemap.xml` sang Vercel Serverless** (nếu deploy thuần Vercel không kèm backend Node `server.ts`) và map rewrite `/api/catalog/time` ↔ `/api/catalog-time`.
- [ ] **Chế độ mở tạm xem trước (`showReferenceCatalog = true`)**: Đang bật theo yêu cầu để người dùng xem toàn bộ `229` khóa & `70` đơn vị tham khảo. Trước khi mở tuyển sinh chính thức, cân nhắc chuyển mặc định về `false` khi đã có dữ liệu live đã duyệt.

## 3. Kế hoạch rollback
1. Khôi phục `src/` về bản `v5.0.0-rc1` đã lưu trên GitHub (các collection Firestore V6.0 đều mang tính bổ sung không phá hủy, không ghi đè hay xóa collection cũ).
2. Không deploy `firestore.rules` mới trước khi `npm run test:rules` chạy xanh trên môi trường có Java 21.
3. Giữ nguyên `livePaymentsEnabled: false` trong toàn bộ giai đoạn kiểm thử beta.
