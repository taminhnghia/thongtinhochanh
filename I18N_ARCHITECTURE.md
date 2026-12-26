# Kiến trúc Đa ngôn ngữ (I18N Architecture) — Học Hành Asia (`v14.0.0-rc1`)

> **Mục tiêu:** Chuẩn hóa nền tảng sang hai ngôn ngữ độc lập **Tiếng Việt thuần (`vi`, mặc định)** và **Tiếng Anh thuần (`en`)**, loại bỏ hoàn toàn cơ chế fallback chéo giữa hai ngôn ngữ trong từ điển giao diện và đồng bộ song ngữ từ trình duyệt đến SEO, bộ định dạng `Intl`, và 4 endpoint AI phía máy chủ.

---

## 1. Cấu trúc 25 Namespace Type-Safe (`src/i18n/`)

| File | Vai trò |
| --- | --- |
| `src/i18n/types.ts` | Định nghĩa `AppLanguage` (`'vi' \| 'en'`), 25 namespace bắt buộc, và kiểu kiểm tra key lồng nhau (`TranslationKey`). |
| `src/i18n/locales/vi.ts` | Nguồn sự thật Tiếng Việt gốc và mặc định (đủ 25 namespace, 470 khóa). |
| `src/i18n/locales/en.ts` | Bản dịch Tiếng Anh đối xứng 1:1 với `vi.ts` (đủ 25 namespace, 470 khóa). |
| `src/i18n/LanguageContext.tsx` | Provider quản lý `lang`, lưu lựa chọn cục bộ, đồng bộ `<html lang="...">`, bảo toàn đường dẫn/tìm kiếm khi chuyển ngôn ngữ. |
| `src/i18n/formatters.ts` | Bộ định dạng `Intl` theo `vi-VN` / `en-US`, múi giờ chuẩn `Asia/Ho_Chi_Minh`, **không quy đổi tiền tệ VND** khi đổi sang EN. |
| `src/i18n/localizedText.ts` | Hàm `resolveLocalizedField()` trả `{ text, isTranslated, notice? }` để hiển thị trung thực trạng thái bản dịch của dữ liệu biên tập/catalog. |
| `src/i18n/index.ts` | Entry barrel xuất hook, helper và types thống nhất. |

**25 Namespace chuẩn:**
`common`, `navigation`, `home`, `courses`, `institutions`, `driving`, `vocational`, `professional`, `languages`, `digital`, `corporate`, `map`, `booking`, `learner`, `passport`, `partner`, `admin`, `crm`, `payments`, `ai`, `errors`, `notifications`, `reports`, `legal`, `seo`.

---

## 2. Nguyên tắc "Không Fallback Chéo Ngôn Ngữ" (No Cross-Language Fallback)

- Hàm `translateKey(lang, key, params)` chỉ tra cứu đúng từ điển của `lang` hiện tại (`vi` → `viDict`, `en` → `enDict`).
- Tuyệt đối **không** lấy chuỗi Tiếng Việt để lấp vào chỗ trống khi người dùng chọn `en` (và ngược lại).
- Nếu thiếu khóa trong một ngôn ngữ, cổng kiểm tra `bun run audit:i18n` sẽ **fail ngay lập tức** trong CI trước khi phát hành.
- Nội suy tham số (`{{count}}`, `{{name}}`, ...) được kiểm tra đồng bộ tập biến giữa `vi.ts` và `en.ts`.
- Đối với dữ liệu danh mục/biên tập chưa có bản dịch EN đầy đủ (ví dụ `VOCATIONAL_TRACKS`, `PROFESSIONAL_TRACKS`, `CERTIFICATION_CATALOG`), `resolveLocalizedField()` trả `isTranslated: false` và UI hiển thị ghi chú trung thực thay vì âm thầm coi là đã dịch.

---

## 3. Pre-Hydration & Định dạng Quốc tế (`Intl`)

- **`index.html`:** Chạy script nhỏ trước khi React hydrate để đọc ngôn ngữ đã lưu / query `?lang=` và gán ngay `<html lang="vi">` hoặc `<html lang="en">`, giảm hiện tượng nháy ngôn ngữ.
- **`src/i18n/formatters.ts`:**
  - Ngày/giờ cố định theo múi giờ **`Asia/Ho_Chi_Minh`**.
  - Tiền tệ hiển thị đúng **VND** ở cả `vi` và `en` (chỉ thay đổi quy tắc định dạng dấu phân cách/nhãn, tuyệt đối không tự quy đổi tỷ giá giả).
- **`src/utils/distance.ts`, `src/utils/vnDateTime.ts`, `src/utils/exportTools.ts`:** nhận tham số `lang: AppLanguage = 'vi'` để xuất định dạng thời gian, khoảng cách và file lịch `.ics` đúng ngôn ngữ.

---

## 4. Hợp đồng Song ngữ AI & Backend (`src/server/sharedHandlers.ts`)

Cả 4 endpoint AI (`/api/ai/learning-navigator`, `/api/ai/natural-search`, `/api/ai/skill-gap`, `/api/ai/mock-interview`) và `/api/partner/check-entitlement` hỗ trợ:
- Tham số đầu vào `locale: 'vi' | 'en'` (chuẩn hóa bởi `normalizeServerLocale`, mặc định `'vi'`).
- System prompt, schema đầu ra (`buildSkillGapSchema(locale)`), bản dự phòng `buildRuleBasedLearningPlan(..., locale)` và thông điệp lỗi thuần `vi` hoặc thuần `en`.
- **`errorCode` ổn định** độc lập ngôn ngữ: `RATE_LIMITED`, `CONSENT_REQUIRED`, `VALIDATION_ERROR`, `AI_NOT_CONFIGURED`, `AI_EMPTY_RESPONSE`, `AI_TIMEOUT`, `AI_UPSTREAM_ERROR`.

---

## 5. SEO Song ngữ & Sitemap `hreflang`

- **`src/App.tsx`:** Đồng bộ động `document.title`, `meta[name="description"]`, `og:title`, `og:description`, `og:locale` (`vi_VN` / `en_US`), thẻ `canonical`, và bộ ba `link[rel="alternate"][hreflang="vi"|"en"|"x-default"]`.
- **`/sitemap.xml` (`buildSitemapXml`):** Khai báo namespace `xmlns:xhtml="http://www.w3.org/1999/xhtml"` và gắn cặp `hreflang="vi"`, `hreflang="en"`, `hreflang="x-default"` cho từng đường dẫn công khai.
- **Giữ nguyên 1 thẻ `google-site-verification`** duy nhất trong `index.html`.

---

## 6. Cổng Kiểm Tra Tự Động (`scripts/auditLanguage.ts`)

- Lệnh: **`bun run audit:i18n`** (đã gắn vào `.github/workflows/ci.yml` trước bước unit test).
- Phần **strict gate (chặn lỗi CI)**: kiểm tra đủ 25/25 namespace, đối xứng khóa 1:1, đối xứng biến nội suy, quét rò rỉ ký tự/từ Tiếng Việt trong `en.ts` và quét từ mượn ngoại lai không cần thiết trong `vi.ts`.
- Phần **informational residual scan**: quét thống kê thật số file/dòng còn chuỗi literal Tiếng Việt trong `src/components/`, `src/App.tsx`, `src/server/` để theo dõi minh bạch tiến độ di trú (không bao giờ che giấu hoặc làm giả tỷ lệ 100%).

Tham khảo từ điển thuật ngữ chuẩn tại **`GLOSSARY_VI_EN.md`**.
