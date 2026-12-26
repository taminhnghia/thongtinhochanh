# Học Hành Asia (`v14.0.0-rc1` — Bilingual Experience Candidate)

> **Tagline:** Học đúng hướng. Mở lối tương lai.  
> **Website:** `https://hochanh.asia`  
> **Repository tham chiếu:** `https://github.com/taminhnghia/thongtinhochanh.git`

Học Hành Asia là nền tảng **Unified Education Marketplace & Lifelong Learning Platform** phục vụ học tập suốt đời, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, ngoại ngữ, công nghệ, đào tạo doanh nghiệp, chứng chỉ và hướng nghiệp trên hệ sinh thái **`HH01–HH16`**.

Phiên bản **`v14.0.0-rc1`** nâng cấp từ `v13.0.0-rc1` với kiến trúc song ngữ **Tiếng Việt (`vi`, mặc định) / Tiếng Anh (`en`) 25 namespace** theo nguyên tắc **Code First – Services Last – One-Time Setup – Go Live**. **Chưa tuyên bố `Production Ready`** do Gates B/C/D/E còn hạng mục chưa kiểm chứng trên GitHub Actions, Firestore thật, Vercel staging và còn tồn dư chuỗi VI ở một số module legacy (xem `RELEASE_GATES.md` và `LANGUAGE_AUDIT_REPORT.md`).

## Điểm mới chính trong V13.1–V14.0 (`v14.0.0-rc1`)
- **P0 — 25-Namespace Type-Safe I18N Core:** 470 khóa đối xứng 1:1 VI ↔ EN, **không fallback chéo**, bộ định dạng `Intl` (`Asia/Ho_Chi_Minh`, không quy đổi VND), script pre-hydration `<html lang>`, và `GLOSSARY_VI_EN.md`.
- **P0 — Song ngữ hóa Giao diện & Học viện:** chuyển đổi ngôn ngữ tức thời tại `Header.tsx`, viết lại thuần VI/EN `LanguageAcademyHub`, `DigitalAcademyHub`, `CorporateAcademyHub`, song ngữ hóa UI tại các học viện/hub cốt lõi (kèm ghi chú trung thực cho dữ liệu tham chiếu gốc).
- **P0 — AI Language Intelligence & Bilingual SEO:** cả 4 AI handlers + `handlePartnerEntitlement` nhận `locale: 'vi' | 'en'` và trả `errorCode` ổn định; đồng bộ `og:locale`, `canonical` và `hreflang="vi"|"en"|"x-default"` trên DOM và `/sitemap.xml`.
- **P0 — Language Quality Gate & Tests:** thêm **`bun run audit:i18n`** (`scripts/auditLanguage.ts`) gắn vào CI, nâng unit test lên **`37/37 PASS`** và Playwright test list lên **`8 tests`**.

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
