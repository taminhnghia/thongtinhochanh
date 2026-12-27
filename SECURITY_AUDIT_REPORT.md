# Báo cáo Kiểm toán Bảo mật (Security Audit Report) — Học Hành Asia (`v16.0.0-rc1`)

> **Ngày kiểm toán:** `2026-12-27`  
> **Phạm vi:** Payment webhook engine, API handlers, môi trường/bí mật, Firestore Rules, XSS/CSV injection, PII handling, và trung thực dữ liệu.

---

## 1. Các biện pháp bảo mật đã triển khai & xác minh

| Hạng mục | Cơ chế bảo vệ | Trạng thái |
| --- | --- | --- |
| **Khóa tổng thanh toán** | `LIVE_PAYMENTS_ENABLED !== 'true'` hoặc thiếu bất kỳ khóa nào trong 3 khóa PayOS → `503 PAYMENTS_DISABLED` | **PASS** (unit test + live `curl`) |
| **Xác thực Webhook PayOS** | HMAC-SHA256 canonicalized (`k=v&...`) so sánh bằng `crypto.timingSafeEqual`; từ chối format hex sai / thiếu chữ ký / sai secret (`401 INVALID_WEBHOOK_SIGNATURE`) | **PASS** (unit test) |
| **Kiểm tra dữ liệu & đối soát** | `orderCode` phải là số nguyên dương an toàn (`400 INVALID_ORDER_CODE`), `amount` hữu hạn ≥ 0 (`400 INVALID_AMOUNT`), đối chiếu `expectedAmountVnd` (`409 AMOUNT_MISMATCH`) | **PASS** (unit test) |
| **Chống replay & sai thứ tự** | Bộ nhớ idempotency giới hạn `MAX_LEDGER_ENTRIES = 5_000` (`200 DUPLICATE_IGNORED`); bậc trạng thái đơn điệu `PENDING(0) < CANCELLED/EXPIRED(1) < PAID(2)` ngăn tụt hạng `PAID` (`200 OUT_OF_ORDER_IGNORED`) | **PASS** (unit test) |
| **Nhật ký kiểm toán không PII** | `getPaymentAuditLogSummary()` chỉ lưu `eventId`, `orderCode`, `outcome`, `nextState`, timestamp — không lưu secret, chữ ký thô hay email người mua | **PASS** (unit test) |
| **Chống lộ biến bí mật** | `GET /api/health` và `GET /api/system/readiness` chỉ trả trạng thái cấu hình boolean/enum (`hasLeak: false` khi kiểm tra live & unit test) | **PASS** |
| **Tách biệt môi trường Firebase** | `src/utils/envConfig.ts` yêu cầu đủ 6 biến `VITE_FIREBASE_*` khi override; tự khóa ghi thật ở `production` nếu thiếu cấu hình riêng | **PASS** (unit test) |
| **Chống CSV Formula Injection** | `csvSafeCell()` thoát ký tự `=`, `+`, `-`, `@` trong cả `masterDataLocalization.ts` và xuất CSV của `PilotOperationsPanel.tsx` | **PASS** (unit test) |
| **Trung thực nhãn xác thực** | Đã sửa `SchoolSubpage.tsx` (`institution.verified !== false` → `institution.verified === true`) để tránh hiển thị nhầm nhãn xác thực | **PASS** |
| **Firestore Security Rules** | `eslint firestore.rules` exit `0`; static test khớp 16 kịch bản đối kháng (`isValidDrivingHistoryAppend`, khóa `bookingKind`, tenant scope, cấm client tự đặt `handledByUid`/`handledAtIso`) | **PASS (static)** / **UNVERIFIED (live emulator — `NO_JAVA`)** |

---

## 2. Rủi ro & giới hạn cần xử lý trước Go-Live thương mại
1. **Rate limiter phân tán (`DEGRADED`):** hiện chạy bộ nhớ trong từng instance server; cần gắn Upstash Redis (`UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`) để khóa chi phí AI & chống flood đồng bộ giữa các serverless instances.
2. **Sổ cái idempotency webhook hiện nằm trong bộ nhớ:** trước khi bật `LIVE_PAYMENTS_ENABLED=true`, cần nối bảng giao dịch bền vững (Firestore transaction / PostgreSQL unique constraint) thay cho Map in-memory để chịu được cold-start/restart nhiều instance.
3. **Kiểm thử Firestore Rules trên emulator thật:** bắt buộc chạy xanh trên GitHub Actions (JDK 25) trước khi phát hành.
4. **Kiểm thử phân quyền E2E thực tế:** kiểm tra chéo các tài khoản độc lập (learner, partner A, partner B, admin) để xác nhận cô lập tenant tuyệt đối.
5. **Giám sát lỗi & cảnh báo:** gắn Sentry/monitoring và cảnh báo cho mã lỗi `401/409/5xx` trên webhook và AI proxy.
