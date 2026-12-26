# Học Hành Asia (`v15.0.0-rc1` — Production Readiness Candidate)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Unified Education Marketplace & Lifelong Learning Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, ngoại ngữ, công nghệ, đào tạo doanh nghiệp, chứng chỉ và hướng nghiệp trên hệ sinh thái **`HH01–HH16`**.

Phiên bản **`v15.0.0-rc1`** nâng cấp từ `v14.0.0-rc1` theo nguyên tắc **Code First – Services Last – One-Time Setup – Go Live**. **Chưa tuyên bố Commercial GA** do các mục chưa kiểm chứng bên ngoài (Java 25 Firestore Emulator, Chromium E2E trong CI, Vercel staging, project Firebase production riêng, `0` khóa học xác minh và `2,400` dòng tồn dư Category E — xem `RELEASE_GATES.md`, `PRODUCTION_READINESS.md`, `ENVIRONMENT_MATRIX.md` và `LANGUAGE_AUDIT_REPORT.md`).

## Điểm mới chính trong `v15.0.0-rc1`
- **Production Control Center & Provider Readiness:** thêm `GET /api/system/readiness` (13 dịch vụ, không lộ secret) và `POST /api/payments/payos-webhook` (HMAC-SHA256 `timingSafeEqual`, khóa cứng `503 PAYMENTS_DISABLED`).
- **Master Data Localization & Governance:** phân tầng `DEMO` / `REFERENCE` / `VERIFIED` / `ARCHIVED`, phát hiện trùng lặp bỏ dấu tiếng Việt, báo cáo độ đầy đủ và xuất CSV chống formula-injection.
- **Server-Side Bilingual SEO:** `GET /?lang=en` trả `<html lang="en">`, 1 thẻ `og:locale="en_US"`, `<title>` tiếng Anh, `canonical` và `hreflang="vi"|"en"|"x-default"`.
- **Chất lượng & Kiểm thử:** `bun run audit:i18n` (`25/25` ns, `470` khóa, `0` lỗi; `E: 2,628 → 2,400`), **`39/39` unit test PASS**, `tsc --noEmit` & `vite build` PASS.

## Lệnh kiểm tra cục bộ (Bun `1.4.5`)
```bash
bun run lint                               # tsc --noEmit (0 lỗi)
bun run audit:i18n                         # 25/25 namespaces, 470 keys, 0 strict errors
bun run test                               # 37/37 unit tests PASS
bun run build                              # vite build -> dist/ (2.18s)
bunx eslint firestore.rules                # exit 0
bunx tsx --test firestore.rules.test.ts    # 1 static PASS / 1 live SKIP (NO_JAVA)
bunx playwright test --list                # 8 E2E tests discovered (NO_SYSTEM_CHROMIUM)
```

## Bộ tài liệu `v14.0.0-rc1`
- **Đa ngôn ngữ (V14):** `I18N_ARCHITECTURE.md` · `LANGUAGE_AUDIT_REPORT.md` · `I18N_TEST_REPORT.md` · `GLOSSARY_VI_EN.md`
- **Cấu hình một lần:** `ONE_TIME_SETUP.md` · `.env.example` · `api/README.md`
- **Báo cáo Release Gates:** `RELEASE_GATES.md` · `PRODUCTION_READINESS.md` · `CHANGELOG.md` · `VERCEL_SMOKE_TEST_REPORT.md`
- **Tài liệu nền:** `DATA_SOURCE_REGISTRY.md` · `PARTNER_ONBOARDING_GUIDE.md` · `COMMERCIAL_ACTIVATION_CHECKLIST.md` · `PILOT_OPERATIONS.md`
