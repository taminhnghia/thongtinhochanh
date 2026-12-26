# Học Hành Asia (`v13.0.0-rc1` — Pilot Acceptance Candidate)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Unified Education Marketplace & Lifelong Learning Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, ngoại ngữ, công nghệ, đào tạo doanh nghiệp, chứng chỉ và hướng nghiệp trên hệ sinh thái **`HH01–HH16`**.

Phiên bản **`v13.0.0-rc1`** nâng cấp từ `v12.0.0-rc1` theo nguyên tắc **Code First – Services Last – One-Time Setup – Go Live**. **Chưa tuyên bố `Production Ready`** do Gates B/C/D/E còn hạng mục chưa kiểm chứng trên GitHub Actions (JDK 25 + Playwright Chromium), trình duyệt đa phiên Firestore thật và Vercel staging thật (xem `RELEASE_GATES.md`).

## Điểm mới chính trong V12.1–V13.0 (`v13.0.0-rc1`)
- **P0 — Driving Academy Booking Engine:** bắt buộc chọn trung tâm hợp lệ (`institutionId`) khi gửi `booking_request`; giao dịch nguyên tử **`resourceLocks` + `educationBookings` + `drivingPracticeBookings`** (`seat_pool`, `instructor`, `driving_vehicle`); hàng đợi điều phối lịch lái xe tenant-scoped trong `PartnerPortalHub.tsx` (xác nhận, từ chối, đổi lịch, phân công GV/xe, duyệt hủy, hoàn thành); siết `firestore.rules` với `isValidDrivingHistoryAppend()`.
- **P0 — Security & Environment Separation:** tách 4 môi trường `demo`/`sandbox`/`staging`/`production`; bắt buộc đủ 6 biến `VITE_FIREBASE_*` khi override (không trộn 2 project Firebase); khóa ghi thật tự động trên `production` khi thiếu cấu hình; gỡ PII (`email`, `providerInfo`) khỏi log lỗi `handleFirestoreError`.
- **P0 — Atomic Lua Redis & AI Handler Hardening:** Lua `EVAL` nguyên tử, kiểm tra từng phần tử pipeline, trần chi phí AI ở `degraded_fallback` (`X-RateLimit-Limit`), và unit test cho cả 4 AI API handlers.
- **P1 — Bản đồ Giáo dục 360 (Leaflet + OSM) & Workspace 360:** bản đồ tương tác thật tải lười (gom cụm theo zoom, chỉ vẽ tọa độ hợp lệ, đồng bộ lọc & chỉ đường ngoài); nâng cấp `LearningPassportHub.tsx` 4 tab gọn nhẹ.
- **P0 — Playwright E2E & CI:** thêm `playwright.config.ts`, `tests/e2e/app.spec.ts` (7 kịch bản Chromium) và job `e2e` trong `.github/workflows/ci.yml`.

## Lệnh kiểm tra cục bộ (Bun `1.4.5`)
```bash
bun run lint                               # tsc --noEmit (0 lỗi)
bun run test                               # 35/35 unit tests PASS
bun run build                              # vite build -> dist/ (entry 545.50 kB / gzip 122.38 kB)
bunx eslint firestore.rules                # exit 0
bunx tsx --test firestore.rules.test.ts    # 1 static PASS / 1 live SKIP (NO_JAVA)
bunx playwright test --list                # 7 E2E tests discovered (NO_SYSTEM_CHROMIUM in container)
```

## Bộ tài liệu `v13.0.0-rc1`
- **Cấu hình một lần:** `ONE_TIME_SETUP.md` · `.env.example` · `api/README.md`
- **Báo cáo Release Gates:** `RELEASE_GATES.md` · `PRODUCTION_READINESS.md` · `CHANGELOG.md` · `SECURITY_TEST_REPORT.md` · `E2E_TEST_REPORT.md` · `VERCEL_SMOKE_TEST_REPORT.md`
- **Tài liệu nền:** `DATA_SOURCE_REGISTRY.md` · `PARTNER_ONBOARDING_GUIDE.md` · `COMMERCIAL_ACTIVATION_CHECKLIST.md` · `PILOT_OPERATIONS.md`
