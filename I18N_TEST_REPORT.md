# Báo cáo Kiểm thử Đa ngôn ngữ (I18N Test Report) — Học Hành Asia (`v16.0.0-rc1`)

> **Ngày xác minh:** `2026-12-27`  
> **Trạng thái:** **`v16.0.0-rc1` (Pre-Commercial Release Candidate)** — Tất cả kiểm tra cục bộ chạy được trong container đều **PASS**. Các kiểm tra đòi hỏi hạ tầng ngoài (`NO_JAVA`, `NO_GIT`, `NO_SYSTEM_CHROMIUM`, Vercel staging) được ghi rõ **UNVERIFIED / SKIP**.

---

## 1. Kết quả kiểm thử đã chạy thực tế

| Hạng mục | Lệnh / Công cụ | Kết quả | Chi tiết |
| --- | --- | --- | --- |
| Compilation | `compile_applet` | **PASS** | `Build succeeded - the applet is compiled` |
| TypeScript Strict | `lint_applet` (`tsc --noEmit`) | **PASS** | `0` lỗi |
| I18N Parity & Residual Audit | `bun run audit:i18n` | **PASS (exit 0)** | `25 / 25` namespaces, `470` keys, `0` strict errors; `A=1072`, `B=3`, `C=11`, **`E=2269`** (giảm `131` dòng so với V15 `2400`) |
| Unit Tests | `bun run test` | **PASS (`40 / 40`)** | `0` fail, `2525.02ms` (gồm unit test V14 i18n parity/no-fallback + 4 AI handlers song ngữ + V16 PayOS hardened webhook) |
| Production Build | `bun run build` | **PASS (`1.41s`)** | `1787` modules transformed |
| Firestore Rules Lint | `bunx eslint firestore.rules` | **PASS (exit 0)** | Không thay đổi rules so với baseline |
| Firestore Rules Test | `bunx tsx --test firestore.rules.test.ts` | **1 PASS / 1 SKIP** | Static PASS; Live Emulator SKIP (`NO_JAVA`) |
| Playwright Test List | `bunx playwright test --list` | **PASS (`8 tests`)** | Gồm test chuyển đổi VI/EN giữ nguyên route và từ khóa tìm kiếm |

---

## 2. Xác minh SSR / SEO song ngữ trực tiếp (`http://127.0.0.1:3000`)

| Request | HTTP | `<html lang>` | `og:locale` (số lượng thẻ) | `google-site-verification` |
| --- | ---: | --- | --- | ---: |
| `GET /` | `200` | `vi` | `vi_VN` (`1`) | `1` |
| `GET /?lang=en` | `200` | `en` | `en_US` (`1`) | `1` |
| `GET /sitemap.xml` | `200` | — | `82` thẻ `hreflang="en"` | — |
| `GET /api/v6/taxonomy` | `200` | — | `version: "v16.0.0-rc1"`, có `name` & `nameEn` | — |

---

## 3. Lỗi I18N / UI đã phát hiện và sửa trong `v16.0.0-rc1`
1. `SchoolSubpage.tsx`: `estimateCommuteText(distanceKm, lang)` truyền sai kiểu → sửa thành `estimateCommuteText(distanceKm, false, lang)`.
2. `SchoolSubpage.tsx`: `institution.verified !== false` hiển thị nhầm nhãn xác thực cho cơ sở chưa xác minh → sửa thành `institution.verified === true`.
3. `SchoolSubpage.tsx`: chuẩn hóa URL chia sẻ từ `/#/truong/:id` sang `/truong/:id`.
4. `B2BTrainingHub.tsx` & `AffiliatePortalHub.tsx`: chuyển toàn bộ giao diện và định dạng tiền tệ sang `useLanguage()` / `formatVndByLocale()`.

---

## 4. Hạng mục chưa kiểm chứng (Trung thực)
- **Playwright Chromium chạy thực tế trên trình duyệt:** Chưa chạy do **`NO_SYSTEM_CHROMIUM`**.
- **2,269 dòng Category E** ở các module legacy/CMS chưa di trú xong (chi tiết tại `LANGUAGE_AUDIT_REPORT.md`).
- **Firestore Emulator live:** Bị chặn do **`NO_JAVA`**.
- **Vercel staging / GitHub Actions remote:** Chưa chạy do **`NO_GIT`**.
