# ONE-TIME SETUP — Học Hành Asia (`v15.0.0-rc1`)

> Áp dụng nguyên tắc **Code First – Services Last – One-Time Setup – Go Live**. Xem ma trận đầy đủ tại **`ENVIRONMENT_MATRIX.md`** và danh sách kích hoạt thương mại tại **`COMMERCIAL_ACTIVATION_CHECKLIST.md`**. Toàn bộ mã nguồn, giao diện provider PayOS/Email/SMS/Storage/Maps/Redis/Monitoring, Production Control Center (`/api/system/readiness`), SEO song ngữ server-side, rule, schema và kiểm thử (`39/39` unit test) đã sẵn sàng ở mức **Production Readiness Candidate (`v15.0.0-rc1`)**. **Không lưu secret thật vào repository.**

## 1. Tách 4 môi trường (`VITE_APP_ENV`) & Firebase Authentication
- Đặt `VITE_APP_ENV` tương ứng trên từng environment: `demo`, `sandbox` (mặc định cục bộ), `staging` (Vercel Preview), `production` (Vercel Production).
- **Quy tắc an toàn `v13.0.0-rc1` (chống trộn 2 project Firebase):**
  - Bắt buộc khai báo **đủ trọn bộ 6 biến** `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID` (kèm tùy chọn `VITE_FIREBASE_DATABASE_ID`).
  - Hệ thống **không bao giờ trộn** trường của project override với `firebase-applet-config.json`.
  - Khi `VITE_APP_ENV="production"` mà thiếu/không đủ 6 biến trên, ứng dụng **tự khóa mọi thao tác ghi thật (`IS_REAL_WRITE_LOCKED = true`)** để bảo vệ dữ liệu.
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

## 3. Firebase Security Rules, I18N Gate, CI Emulator (JDK 25+) & Playwright E2E
- `.github/workflows/ci.yml` sử dụng **Bun `1.4.5 --frozen-lockfile` + Node.js `22.14.0` + Java 25** (`FIREBASE_EMULATOR_FAIL_ON_SKIP=true`), chạy **`bun run audit:i18n`** trước unit test và bổ sung job **`e2e`** chạy Playwright Chromium (`bun run test:e2e`, 8 tests).
- Kiểm thử cục bộ:
  ```bash
  bun run audit:i18n
  bun run test:rules
  bun run test:e2e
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

## 6. Bản đồ Giáo dục 360 (Leaflet + OpenStreetMap mặc định)
- Mặc định hệ thống dùng **Bản đồ Giáo dục 360 tương tác thật bằng Leaflet + OpenStreetMap** tải lười (`src/components/EducationMap360.tsx`), miễn phí, không cần key (`© OpenStreetMap contributors`).
- Nếu cần Google Maps Platform: tạo key trình duyệt `VITE_GOOGLE_MAPS_API_KEY` **bắt buộc khóa HTTP referrer** theo domain `https://hochanh.asia/*` và `https://*.vercel.app/*`.
- Bật quota/budget alert hàng ngày trên GCP Billing. Không tạo tọa độ hoặc địa chỉ giả cho cơ sở thật.

## 7. Distributed Rate Limiter (Upstash Redis REST — Atomic Lua)
- Tạo database Upstash Redis (region Singapore `ap-southeast-1` gần Việt Nam).
- Khai báo `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN` trên Vercel.
- Cả 4 endpoint AI gọi `await checkDistributedRateLimit(...)` qua **Lua script `EVAL` nguyên tử** (`INCR` + `EXPIRE`), kiểm tra từng phần tử pipeline, và áp dụng trần an toàn `Math.max(1, Math.min(4, Math.floor(maxRequests / 2)))` ở `degraded_fallback` (trả `Retry-After`, `X-RateLimit-Mode`, `X-RateLimit-Limit` khi `429`).
- `/api/health` tách rõ `rateLimiterMode` (`in_memory_instance` vs `upstash_redis_configured`) và `rateLimiterRuntimeStatus` (`not_configured` → `configured_unverified` → `connected` / `degraded_fallback`).

## 8. Thanh toán PayOS (KHÓA CỨNG TẮT trong `v14.0.0-rc1`)
- Toàn bộ 8 cờ thương mại hóa đang **khóa `false`** (`livePaymentsEnabled: false`).
- Chỉ sau khi đạt đủ điều kiện tại `COMMERCIAL_ACTIVATION_CHECKLIST.md` mới cấu hình `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` và webhook `https://hochanh.asia/api/payments/payos-webhook`.

## 9. Tên miền `hochanh.asia` & Vercel
- Vercel Project Settings đã khớp `vercel.json` (`installCommand: "bun install --frozen-lockfile"`, `buildCommand: "bun run build"`).
- Trỏ DNS bản ghi `A` / `CNAME` cho `hochanh.asia` và `www.hochanh.asia` theo hướng dẫn Vercel Domains, xác nhận HTTPS TLS tự động.
- Đặt `APP_URL="https://hochanh.asia"` và `VITE_PUBLIC_SITE_URL="https://hochanh.asia"`.
- Giữ duy nhất 1 thẻ `google-site-verification` trong `index.html`, submit `https://hochanh.asia/sitemap.xml` lên Google Search Console.

## 10. Monitoring, Backup & Phục hồi sự cố
- Log lỗi `handleFirestoreError` đã loại bỏ PII (`email`, `providerInfo`), chỉ giữ trạng thái xác thực và hậu tố UID đã che.
- Khai báo `SENTRY_DSN` / `ALERT_WEBHOOK_URL` nếu cần cảnh báo lỗi thời gian thực.
- Giám sát `/api/health` (`status: "ok"`, `version: "v14.0.0-rc1"`, `pilotStage: "bilingual_experience_candidate"`, `rateLimiterMode`, `rateLimiterRuntimeStatus`, `livePaymentsEnabled: false`).
- Khi sự cố release xảy ra: dùng **Vercel Instant Rollback** về bản deploy trước, và kiểm tra bản chụp dry-run `IMP-*` (đã cô lập theo `userUid + tenantId`) trước khi khôi phục dữ liệu.
- Xem chi tiết biến môi trường mẫu tại **`.env.example`**.
