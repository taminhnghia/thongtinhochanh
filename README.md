# Học Hành Asia (`v12.0.0-rc1` — Pilot Launch Candidate)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Unified Education Marketplace & Lifelong Learning Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, ngoại ngữ, công nghệ, đào tạo doanh nghiệp, chứng chỉ và hướng nghiệp trên hệ sinh thái **`HH01–HH16`**.

Phiên bản **`v12.0.0-rc1`** nâng cấp từ `v11.0.0-rc1` theo nguyên tắc **Code First – Services Last – One-Time Setup – Go Live**. **Chưa tuyên bố `Production Ready`** do Gates B/C/D/E còn hạng mục chưa kiểm chứng trên GitHub Actions (JDK 25), trình duyệt đa phiên và Vercel staging thật (xem `RELEASE_GATES.md`).

## Điểm mới chính trong V11.1–V12.0 (`v12.0.0-rc1`)
- **P0 — CI/CD JDK 25:** nâng Java 21 → **Java 25** trong `.github/workflows/ci.yml`, cố định **Bun `1.4.5 --frozen-lockfile`**, **Node `22.14.0`**, không skip kiểm thử Emulator.
- **P0 — Security Hardening & Tenant Isolation:**
  - `drivingPracticeBookings` (`firestore.rules` + `connectedMarketplaceService.ts` + `DrivingAcademyHub.tsx`): khóa bất biến `bookingKind` và `institutionId` với học viên; chỉ cho phép xóa trực tiếp `self_plan`; lịch chính thức bắt buộc luồng **`cancel_requested`** (lưu lịch sử & người xử lý); bổ sung quyền tenant-scoped **`school_manager`**.
  - `DataQualityCenterPanel.tsx` + `AdminCms.tsx`: cô lập lịch sử Dry-Run import (`IMP-*`) theo **`userUid + tenantId`**, tự xóa state khi đăng xuất/đổi tài khoản.
- **P0 — Distributed Rate Limiter (wired vào cả 4 AI API):** gọi `await checkDistributedRateLimit(...)` (Upstash Redis atomic `INCR` + `EXPIRE NX` pipeline, trả `Retry-After` + `X-RateLimit-Mode` khi `429`), tách rõ `configured_unverified` vs `connected` vs `degraded_fallback` trên `/api/health`.
- **P0 — Environment Separation:** thêm `src/utils/envConfig.ts` (`sandbox` / `staging` / `production` qua `VITE_APP_ENV`) và hỗ trợ optional `VITE_FIREBASE_*` override trong `src/firebase.ts` (fallback an toàn về `firebase-applet-config.json`).
- **P1 — Malformed URL Safety & Map Adapter:** bọc `try/catch` quanh `decodeURIComponent` (`src/utils/appRouting.ts` → 404 thay vì crash) và tạo `src/utils/mapProviderAdapter.ts` (OSM Leaflet mặc định vs Google Maps khi có key, không giả lập tọa độ).

## Lệnh kiểm tra cục bộ (Bun `1.4.5`)
```bash
bun run lint                               # tsc --noEmit (0 lỗi)
bun run test                               # 34/34 unit tests PASS
bun run build                              # vite build -> dist/ (entry 542.34 kB / gzip 121.46 kB)
bunx eslint firestore.rules                # exit 0
bunx tsx --test firestore.rules.test.ts    # 1 static PASS / 1 live SKIP (NO_JAVA)
```

## Bộ tài liệu `v12.0.0-rc1`
- **Cấu hình một lần:** `ONE_TIME_SETUP.md` · `.env.example` · `api/README.md`
- **Báo cáo Release Gates:** `RELEASE_GATES.md` · `PRODUCTION_READINESS.md` · `CHANGELOG.md` · `SECURITY_TEST_REPORT.md` · `E2E_TEST_REPORT.md` · `VERCEL_SMOKE_TEST_REPORT.md`
- **Tài liệu nền:** `DATA_SOURCE_REGISTRY.md` · `PARTNER_ONBOARDING_GUIDE.md` · `COMMERCIAL_ACTIVATION_CHECKLIST.md` · `PILOT_OPERATIONS.md`
