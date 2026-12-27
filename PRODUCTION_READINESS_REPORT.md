# Báo cáo Sẵn sàng Vận hành (Production Readiness Report) — Học Hành Asia (`v16.0.0-rc1`)

> **Ngày đo thực tế từ `GET /api/system/readiness`:** `2026-12-27`  
> **Phiên bản:** `v16.0.0-rc1` (`pilotStage: pre_commercial_rc`)  
> **Trạng thái thanh toán trực tiếp (`livePaymentsEnabled`):** **`false` (KHÓA CỨNG)**  
> **Tổng hợp 17 điểm kiểm soát:** **`READY: 5` · `NOT_CONFIGURED: 7` · `DEGRADED: 1` · `FAILED: 0` · `UNVERIFIED: 4`**  
> **Kết luận:** **CHƯA ĐẠT `Production Ready`**. Ứng dụng sẵn sàng ở mức *Pre-Commercial Release Candidate* để cấu hình dịch vụ và chạy nghiệm thu CI/Staging.

---

## 1. Bảng 17 điểm kiểm soát trực tiếp (`GET /api/system/readiness`)

| # | Checkpoint ID | Trạng thái | Ghi chú thực tế |
| ---: | --- | --- | --- |
| 1 | `application_build` | **READY** | Vite production build PASS (`1.41s`, `1787` modules), `tsc --noEmit` 0 lỗi |
| 2 | `auth` | **UNVERIFIED** | Firebase Auth config có mặt; chưa chạy kiểm thử đa tài khoản trên môi trường staging tách biệt |
| 3 | `database` | **UNVERIFIED** | Firestore DB ID cấu hình sẵn; chưa chạy live emulator (`NO_JAVA`) / staging write check |
| 4 | `storage` | **NOT_CONFIGURED** | Chưa gắn dịch vụ lưu trữ đối tượng/tài liệu production |
| 5 | `email` | **NOT_CONFIGURED** | Chưa cấu hình SMTP / nhà cung cấp email giao dịch |
| 6 | `payments` | **NOT_CONFIGURED** | PayOS production credentials chưa gắn; `LIVE_PAYMENTS_ENABLED=false` |
| 7 | `webhook` | **NOT_CONFIGURED** | Logic HMAC/idempotency/anti-downgrade hoàn tất (`40/40` unit test PASS), endpoint khóa cứng `503 PAYMENTS_DISABLED` |
| 8 | `ai` | **READY** | Server-side Gemini API key hiện có; có consent gate & rule-based fallback |
| 9 | `maps` | **READY** | Leaflet + OpenStreetMap thật tải lười, adapter hỗ trợ Google Maps nếu cấu hình |
| 10 | `rate_limiter` | **DEGRADED** | Chạy fallback bộ nhớ trong instance (chưa gắn Upstash Redis phân tán) |
| 11 | `security_rules` | **UNVERIFIED** | `eslint firestore.rules` exit `0`, static test PASS; live emulator bị chặn do `NO_JAVA` |
| 12 | `language_audit` | **READY** | Strict parity gate `25/25` ns, `470` keys, `0` errors (lưu ý: còn `2,269` dòng Category E trong mã legacy) |
| 13 | `seo` | **READY** | SSR meta VI/EN (`<html lang>`, 1x `og:locale`, 1x `google-site-verification`), `sitemap.xml` (`82` `hreflang="en"`), `robots.txt` |
| 14 | `backup` | **NOT_CONFIGURED** | Chưa cấu hình `BACKUP_BUCKET_URL` & lịch sao lưu tự động |
| 15 | `monitoring` | **NOT_CONFIGURED** | Chưa gắn dịch vụ quan sát lỗi/cảnh báo production (Sentry/OTel/Alerting) |
| 16 | `test_coverage` | **UNVERIFIED** | Unit test `40/40 PASS`; chưa chạy Chromium Playwright (`NO_SYSTEM_CHROMIUM`) và live Firestore Emulator (`NO_JAVA`) |
| 17 | `production_readiness` | **NOT_CONFIGURED** | Chờ hoàn tất setup dịch vụ ngoài, xác minh Vercel staging, và phê duyệt mở khóa Go-Live |

---

## 2. Trạng thái triển khai Vercel & CI
- **Vercel staging/production:** **`UNVERIFIED`** (container không có `.git/` nên chưa đẩy commit hay gọi thử 10 serverless endpoints trên domain Vercel thật).
- **GitHub Actions CI:** **`UNVERIFIED`** (cần push lên repo để xác nhận chạy thật với JDK 25 + Firestore Emulator + Chromium E2E).

---

## 3. Khóa an toàn thương mại
- Toàn bộ **8 cờ thương mại hóa** và **`LIVE_PAYMENTS_ENABLED`** vẫn bị khóa cứng **`false`**.
- `POST /api/payments/payos-webhook` trả về **`503 PAYMENTS_DISABLED`** trong mọi điều kiện chưa mở khóa và thiếu 3 khóa PayOS.
- Không có secret/API key nào bị rò rỉ trong `/api/health` hoặc `/api/system/readiness` (`hasLeak: false`).
