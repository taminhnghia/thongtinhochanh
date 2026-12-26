# Học Hành Asia (`v11.0.0-rc1` — Unified Education Marketplace RC1)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Unified Education Marketplace & Lifelong Learning Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, ngoại ngữ, công nghệ, đào tạo doanh nghiệp, chứng chỉ và hướng nghiệp trên hệ sinh thái **`HH01–HH16`**.

Phiên bản **`v11.0.0-rc1`** nâng cấp từ `v10.0.0-rc1` theo nguyên tắc **Code First – Services Last – One-Time Setup – Go Live**. **Chưa tuyên bố `Production Ready`** do Gates B/C/D/E còn hạng mục chưa kiểm chứng trên GitHub Actions, trình duyệt đa phiên và Vercel staging thật (xem `RELEASE_GATES.md`).

## Điểm mới chính trong V10.1–V11.0 (`v11.0.0-rc1`)
- **P0 — CI/CD đồng bộ Bun (`bun.lock`):** sửa `.github/workflows/ci.yml` (`oven-sh/setup-bun@v2`, `bun install --frozen-lockfile`, giữ Node.js 22 + Java 21 cho Firebase Emulator) và `vercel.json` (`installCommand` + `buildCommand` dùng Bun).
- **P0 — Sửa lỗi nghiệp vụ cốt lõi:**
  - `DataQualityCenterPanel.tsx`: sửa bộ đếm **Verified Provider** đếm theo **`institutionId` duy nhất** (`countUniqueEligibilityStats`), không đếm lặp theo khóa học.
  - `src/utils/dataQuality.ts`: nâng cấp kiểm tra **`[openAt, closeAt)` chính xác theo giờ Việt Nam (`Asia/Ho_Chi_Minh`)** và loại bỏ đơn vị đã xóa/ngừng hoạt động/demo khỏi luồng đủ điều kiện tuyển sinh.
  - `DrivingAcademyHub.tsx` + `connectedMarketplaceService.ts` + `firestore.rules`: đồng bộ tải lại/sửa/hủy/xóa lịch thực hành lái xe trên Firestore (có `AsyncSessionEpoch` & khóa double-click), và **chặn cứng học viên tự xác nhận hoàn thành lịch chính thức (`center_confirmed` / `booking_request`) ở cả client lẫn Security Rules**.
- **P1 — Đủ 6 Learning Hubs chuyên biệt + 404:** bổ sung `/ngoai-ngu` (`LanguageAcademyHub`), `/cong-nghe` (`DigitalAcademyHub`), `/dao-tao-doanh-nghiep` (`CorporateAcademyHub`) và trang **`404` (`NotFoundView`)** cho đường dẫn không hợp lệ; cập nhật Mega Menu & `sitemap.xml`.
- **Distributed Rate Limiter & Persistent Dry-Run History:** thêm adapter Upstash Redis REST (`checkDistributedRateLimit` trong `src/server/sharedHandlers.ts`, fallback an toàn `in_memory_instance` báo trung thực ở `/api/health`) và lưu bền vững lịch sử bản chụp Dry-Run import `IMP-*` trong `localStorage`.
- **One-Time Setup:** tạo mới **`ONE_TIME_SETUP.md`** và hoàn thiện **`.env.example`** (không chứa secret; **8 cờ thương mại hóa tiếp tục khóa `false`**).

## Lệnh kiểm tra cục bộ (Bun `1.4.5`)
```bash
bun run lint              # tsc --noEmit (0 lỗi)
bun run test              # 32/32 unit tests PASS
bun run build             # vite build -> dist/ (entry 540.44 kB / gzip 120.73 kB)
bunx eslint firestore.rules
```

## Bộ tài liệu `v11.0.0-rc1`
- **Tài liệu mới V10.1–V11.0:** `ONE_TIME_SETUP.md` · `.env.example`
- **Tài liệu vận hành & kiểm chứng:** `RELEASE_GATES.md` · `PRODUCTION_READINESS.md` · `CHANGELOG.md` · `UPGRADE_REPORT.md` · `SECURITY_TEST_REPORT.md` · `E2E_TEST_REPORT.md` · `PERFORMANCE_REPORT.md` · `DATA_VERIFICATION_REPORT.md` · `VERCEL_SMOKE_TEST_REPORT.md` · `PILOT_OPERATIONS.md`
- **Tài liệu nền:** `DATA_SOURCE_REGISTRY.md` · `PARTNER_ONBOARDING_GUIDE.md` · `COMMERCIAL_ACTIVATION_CHECKLIST.md` · `api/README.md`
