# ONE-TIME SETUP — Học Hành Asia (`v12.0.0-rc1`)

> Áp dụng nguyên tắc **Code First – Services Last – One-Time Setup – Go Live**. Toàn bộ mã nguồn, rule, schema, API handler, CI/CD (`bun.lock` + **JDK 25**) và bản dựng đã sẵn sàng ở mức **Pilot Launch Candidate (`v12.0.0-rc1`)**. Chủ dự án chỉ cần cấu hình **một lần** danh sách dịch vụ bên dưới trước khi mở Pilot/Production thật. **Không lưu secret thật vào repository.**

## 1. Tách 3 môi trường (`VITE_APP_ENV`) & Firebase Authentication
- Đặt `VITE_APP_ENV` tương ứng trên từng environment: `sandbox` (mặc định cục bộ), `staging` (Vercel Preview), `production` (Vercel Production).
- Khuyến nghị tách project Firebase riêng cho `staging` / `production` qua nhóm biến `VITE_FIREBASE_*` (nếu không truyền đủ 4 biến lõi, `src/firebase.ts` tự fallback an toàn về `firebase-applet-config.json`).
- Bật **Google Sign-In** trong Firebase Console → Authentication → Sign-in method.
- Thêm domain vào Authorized domains: `hochanh.asia`, `www.hochanh.asia`, `*.vercel.app` (preview) và localhost khi dev.
- Đảm bảo kiểm tra `email_verified == true` trước khi cấp quyền `school_manager` / `editor` / `super_admin`.

## 2. Cloud Firestore Database
- Xác nhận database ID đang dùng khớp `firebase-applet-config.json` (hoặc `VITE_FIREBASE_DATABASE_ID` nếu triển khai project riêng).
- Deploy composite indexes:
  ```bash
  firebase deploy --only firestore:indexes
  ```
- Bật **Point-in-Time Recovery (PITR)** và lịch backup xuất định kỳ sang Cloud Storage bucket riêng trước khi có người dùng thật.

## 3. Firebase Security Rules & CI Emulator (JDK 25+)
- Kiểm thử bắt buộc qua GitHub Actions (`.github/workflows/ci.yml` đã nâng từ Java 21 lên **Java 25** vì `firebase-tools` yêu cầu JDK 25+, kết hợp **Bun `1.4.5 --frozen-lockfile` + Node.js `22.14.0`**):
  ```bash
  bun run test:rules
  ```
- Deploy rules sau khi CI PASS 100%:
  ```bash
  firebase deploy --only firestore:rules
  ```
- Thiết lập vai trò ban đầu tại collection `userRoles/{uid}` (tuyệt đối không cấp `super_admin` từ client).

## 4. Gemini AI API (Server-side only)
- Khai báo **`GEMINI_API_KEY`** trong Vercel Project Settings → Environment Variables (tuyệt đối **KHÔNG** dùng prefix `VITE_`).
- Kiểm tra `/api/health` trả `aiConfigured: true` (hoặc xác nhận fallback `rule_based_fallback` hoạt động sạch khi tạm tắt key).

## 5. Dịch vụ Email giao dịch (Tùy chọn)
- Tạo API key Resend/SMTP, xác thực DNS (SPF, DKIM, DMARC) cho `hochanh.asia`.
- Khai báo `RESEND_API_KEY` và `EMAIL_FROM="no-reply@hochanh.asia"` (server-side only).

## 6. Bản đồ (OSM Leaflet mặc định vs Google Maps Platform tùy chọn)
- Mặc định hệ thống dùng **OpenStreetMap + Leaflet** miễn phí (`osm_leaflet_default`, xem `src/utils/mapProviderAdapter.ts`).
- Nếu cần Google Maps Platform: tạo key trình duyệt `VITE_GOOGLE_MAPS_API_KEY` **bắt buộc khóa HTTP referrer** theo domain `https://hochanh.asia/*` và `https://*.vercel.app/*`.
- Bật quota/budget alert hàng ngày trên GCP Billing. Không tạo tọa độ hoặc địa chỉ giả cho cơ sở thật.

## 7. Distributed Rate Limiter (Upstash Redis REST)
- Tạo database Upstash Redis (region Singapore `ap-southeast-1` gần Việt Nam).
- Khai báo `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN` trên Vercel.
- Cả 4 endpoint AI đều đã đấu nối `await checkDistributedRateLimit(...)` (atomic `INCR` + `EXPIRE NX` pipeline, trả `Retry-After` và `X-RateLimit-Mode` khi `429`).
- `/api/health` tách rõ `rateLimiterMode` (`in_memory_instance` vs `upstash_redis_configured`) và `rateLimiterRuntimeStatus` (`not_configured` → `configured_unverified` → `connected` khi gọi thành công / `degraded_fallback` khi gián đoạn).

## 8. Thanh toán PayOS (KHÓA CỨNG TẮT trong `v12.0.0-rc1`)
- Toàn bộ 8 cờ thương mại hóa đang **khóa `false`** (`livePaymentsEnabled: false`).
- Chỉ sau khi đạt đủ điều kiện tại `COMMERCIAL_ACTIVATION_CHECKLIST.md` mới cấu hình `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` và webhook `https://hochanh.asia/api/payments/payos-webhook`.

## 9. Tên miền `hochanh.asia` & Vercel
- Vercel Project Settings đã khớp `vercel.json` (`installCommand: "bun install --frozen-lockfile"`, `buildCommand: "bun run build"`).
- Trỏ DNS bản ghi `A` / `CNAME` cho `hochanh.asia` và `www.hochanh.asia` theo hướng dẫn Vercel Domains, xác nhận HTTPS TLS tự động.
- Đặt `APP_URL="https://hochanh.asia"` và `VITE_PUBLIC_SITE_URL="https://hochanh.asia"`.
- Giữ duy nhất 1 thẻ `google-site-verification` trong `index.html`, submit `https://hochanh.asia/sitemap.xml` lên Google Search Console.

## 10. Monitoring, Backup & Phục hồi sự cố
- Khai báo `SENTRY_DSN` / `ALERT_WEBHOOK_URL` nếu cần cảnh báo lỗi thời gian thực.
- Giám sát `/api/health` (`status: "ok"`, `version: "v12.0.0-rc1"`, `pilotStage: "pilot_launch_candidate"`, `rateLimiterMode`, `rateLimiterRuntimeStatus`, `livePaymentsEnabled: false`).
- Khi sự cố release xảy ra: dùng **Vercel Instant Rollback** về bản deploy trước, và kiểm tra bản chụp dry-run `IMP-*` (đã cô lập theo `userUid + tenantId`) trước khi khôi phục dữ liệu.
- Xem chi tiết biến môi trường mẫu tại **`.env.example`**.
