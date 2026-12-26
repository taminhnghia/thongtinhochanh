# Báo cáo Kiểm thử Đa ngôn ngữ (I18N Test Report) — Học Hành Asia (`v14.0.0-rc1`)

> **Ngày xác minh:** `2026-12-26`  
> **Trạng thái:** **`v14.0.0-rc1` (Bilingual Experience Candidate)** — Tất cả kiểm tra cục bộ chạy được trong container đều **PASS**. Các kiểm tra đòi hỏi hạ tầng bên ngoài (`NO_JAVA`, `NO_GIT`, `NO_SYSTEM_CHROMIUM`, Vercel staging) được ghi rõ **UNVERIFIED / SKIP / BLOCKED**.

---

## 1. Bảng kết quả kiểm thử đã chạy thực tế

| Hạng mục | Lệnh / Công cụ | Kết quả | Chi tiết |
| --- | --- | --- | --- |
| Build & Compilation | `compile_applet` | **PASS** | `Build succeeded - the applet is compiled` |
| TypeScript Check | `lint_applet` (`tsc --noEmit`) | **PASS** | `0` lỗi sau khi sửa 3 lỗi kiểu dữ liệu (`EducationMap360.tsx`, `tests/catalogAndGuards.test.ts`) |
| I18N Parity & Purity Gate | `bun run audit:i18n` | **PASS (exit 0)** | `25 / 25` namespaces, `470` khóa đối xứng 1:1, `0` lỗi strict gate. Residual scan: `68` file / `3275` dòng chứa literal VI |
| Unit Tests | `bun run test` | **PASS (`37/37`)** | `0` fail, `3326.58ms`; gồm 2 test mới cho V14 (25 namespace/parity/no-fallback/`Intl`/`resolveLocalizedField` + 4 AI handlers song ngữ, fallback, entitlement, `hreflang` sitemap) |
| Firestore Rules Lint | `bunx eslint firestore.rules` | **PASS (exit 0)** | Không thay đổi rules so với baseline `v13.0.0-rc1` |
| Firestore Rules Test | `bunx tsx --test firestore.rules.test.ts` | **1 PASS / 1 SKIP** | Static PASS; Live Emulator **SKIP** (`FIRESTORE_EMULATOR_HOST not set — Java 25 runtime unavailable in this container`) |
| Production Bundle | `bun run build` (`vite build`) | **PASS (`2.18s`)** | `1785` modules transformed; `dist/index.html 8.11 kB` |
| Playwright Discovery | `bunx playwright test --list` | **PASS (`8 tests`)** | Gồm test mới chuyển đổi ngôn ngữ VI/EN (`header-lang-en` / `header-lang-vi`) giữ nguyên route và trạng thái tìm kiếm |

---

## 2. Kết quả Live Smoke Check (`http://127.0.0.1:3000`)

| Endpoint | HTTP | Kết quả xác minh |
| --- | --- | --- |
| `GET /api/health` | `200` | `status: "ok"`, `version: "v14.0.0-rc1"`, `pilotStage: "bilingual_experience_candidate"`, `timezone: "Asia/Ho_Chi_Minh"`, `aiConfigured: true`, `livePaymentsEnabled: false`, `rateLimiterMode: "in_memory_instance"`, `rateLimiterRuntimeStatus: "not_configured"` |
| `GET /api/v6/taxonomy` | `200` | `version: "v14.0.0-rc1"` (`HH01–HH16`, có `name` và `nameEn`) |
| `GET /sitemap.xml` | `200` | Có `xmlns:xhtml="http://www.w3.org/1999/xhtml"` và cặp `hreflang="vi"`, `hreflang="en"`, `hreflang="x-default"` |
| `GET /robots.txt` | `200` | `Disallow: /cms`, `/api/`, `/ho-so-hoc-tap`, trỏ `Sitemap:` hợp lệ |
| `POST /api/ai/learning-navigator` (`locale: "en"`, `consentGiven: false`) | `400` | `{"errorCode":"CONSENT_REQUIRED","error":"Please confirm your consent before sending your learning goal to the server-side AI service."}` |
| `POST /api/ai/learning-navigator` (`locale: "vi"`, `consentGiven: false`) | `400` | `{"errorCode":"CONSENT_REQUIRED","error":"Cần xác nhận đồng ý gửi mục tiêu học tập tới dịch vụ AI phía máy chủ."}` |
| `GET /` (`google-site-verification`) | `200` | Đúng **`1`** thẻ meta `google-site-verification` |

---

## 3. Lỗi đã phát hiện và khắc phục trong vòng kiểm thử
1. `EducationMap360.tsx(283)`: so sánh `providerStatus.provider === 'google'` sai union type → sửa thành `'google_maps_configured'`.
2. `tests/catalogAndGuards.test.ts`: khóa `'courses.coursesCount'` → sửa thành `'institutions.coursesCount'`; thuộc tính `resolved.available` → sửa thành `resolved.isTranslated`.
3. `AiSkillGapHub.tsx`: bổ sung hook `useLanguage()` (`const { lang } = useLanguage(); const isEn = lang === 'en';`) trước khi truyền `locale: lang`.

---

## 4. Hạng mục CHƯA kiểm chứng (Không được giả định PASS)
- **Live Firestore Emulator (`bun run test:rules`):** Bị chặn do **`NO_JAVA`** (container không có JDK 25).
- **GitHub Actions CI remote (`verify` + `e2e`):** Chưa chạy do **`NO_GIT`** (workspace không có `.git`).
- **Playwright Chromium thực thi thật (8 tests):** Bị chặn do **`NO_SYSTEM_CHROMIUM`** trong container.
- **Vercel staging URL thật & Upstash Redis thật:** Chưa triển khai/gắn credentials thực tế.
- **Kiểm tra thuần song ngữ 100% ở các module legacy (Nhóm C):** Xem chi tiết trung thực tại `LANGUAGE_AUDIT_REPORT.md`.
