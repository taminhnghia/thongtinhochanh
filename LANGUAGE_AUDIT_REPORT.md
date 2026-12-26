# Báo cáo Kiểm toán Ngôn ngữ (Language Audit Report) — Học Hành Asia (`v14.0.0-rc1`)

> **Tuyên bố trung thực:** Bộ từ điển lõi 25 namespace đã đạt **100% đối xứng 1:1 (470/470 khóa, 0 lỗi strict gate)**. Tuy nhiên, toàn bộ mã nguồn **CHƯA đạt 100% thuần song ngữ trên mọi module legacy** — báo cáo này ghi nhận đầy đủ và trung thực số liệu quét thực tế từ `bun run audit:i18n`.

---

## 1. Kết quả Strict Dictionary Parity & Purity Gate (`bun run audit:i18n`)

- **Trạng thái:** **PASS (exit 0)**
- **Namespaces đã xác minh:** **`25 / 25`**
- **Tổng số khóa đối xứng 1:1 (`vi.ts` ↔ `en.ts`):** **`470`**
- **Lỗi thiếu khóa / lệch nội suy / rò rỉ VI trong `en.ts` / từ mượn không cần thiết trong `vi.ts`:** **`0`**

---

## 2. Kết quả Quét Tồn Dư Thực Tế (Informational Residual Scan)

> Lưu ý: Số liệu dưới đây bao gồm **cả các nhánh điều kiện song ngữ `isEn ? '...' : '...'` có chủ đích** lẫn **chuỗi Tiếng Việt cứng trong các module quản trị/biên tập legacy chưa di trú hết**.

- **Số file có literal Tiếng Việt:** **`68`**
- **Tổng số dòng chứa literal Tiếng Việt:** **`3275`**

### Top 15 file có số dòng chứa literal Tiếng Việt cao nhất

| Hạng | File | Số dòng có text VI | Ghi chú phân loại |
| --- | --- | --- | --- |
| 1 | `AdminCms.tsx` | 235 | Module quản trị legacy chưa di trú toàn bộ |
| 2 | `CourseModals.tsx` | 193 | Modal chi tiết/đăng ký khóa học legacy |
| 3 | `SchoolStorefrontHub.tsx` | 173 | Trang cửa hàng trường đối tác legacy |
| 4 | `SchoolGrowthTools.tsx` | 134 | Công cụ tăng trưởng trường học legacy |
| 5 | `App.tsx` | 133 | Gồm nhánh `isEn` song ngữ + metadata/nội dung biên tập cũ |
| 6 | `DrivingAcademyHub.tsx` | 127 | Đã song ngữ header/tab/badge/hủy/ICS; còn form/copy phụ |
| 7 | `PartnerPortalHub.tsx` | 125 | Đã song ngữ header/tab/RBAC/CRM heading; còn bảng/form phụ |
| 8 | `EditorialJournalismHub.tsx` | 102 | Phân hệ báo chí biên tập legacy (dữ liệu nguồn VI) |
| 9 | `EducationRequestMarketplaceHub.tsx` | 95 | Chợ nhu cầu học tập legacy |
| 10 | `sharedHandlers.ts` | 77 | Chủ yếu là nhánh `vi` hợp lệ song song với nhánh `en` |
| 11 | `LiveTeachingStudioModal.tsx` | 73 | Modal phòng học trực tuyến legacy |
| 12 | `LearnerToolsModal.tsx` | 72 | Bộ công cụ học viên phụ legacy |
| 13 | `LearningPassportHub.tsx` | 69 | Đã song ngữ header/4 tab/AI navigator card; còn mục phụ |
| 14 | `ReaderUtilitySuiteHub.tsx` | 68 | Tiện ích người đọc legacy |
| 15 | `CareerTransitionHub.tsx` | 63 | Hub chuyển đổi nghề nghiệp legacy |

---

## 3. Phân nhóm Trạng thái Di trú Thực tế

### Nhóm A — Đã chuyển đổi thuần VI/EN (UI & Luồng chính)
- Bộ lõi `src/i18n/` (25 namespace, 470 khóa), `LanguageContext`, `formatters`, `localizedText`, `GLOSSARY_VI_EN.md`.
- Khung điều hướng & trang công khai: `Header.tsx` (switcher `data-testid="header-lang-vi"` / `"header-lang-en"`), `MobileBottomNav.tsx`, `NotFoundView.tsx`, `ErrorBoundary.tsx`, `EcosystemIntentStrip.tsx`, `DynamicAcademyShell.tsx`, `HeroMasthead.tsx`, `EditorialBottomSection.tsx`, `CourseBoard.tsx`, `EducationMap360.tsx`.
- Các học viện chuyên biệt thuần VI/EN: `LanguageAcademyHub.tsx`, `DigitalAcademyHub.tsx`, `CorporateAcademyHub.tsx`.
- Các hub AI & backend song ngữ: `AiLearningNavigatorHub.tsx`, `AiSkillGapHub.tsx`, `AiMockInterviewHub.tsx`, `PilotOperationsPanel.tsx`, toàn bộ 4 AI handlers + `handlePartnerEntitlement` + `buildSitemapXml` trong `src/server/sharedHandlers.ts`.
- Tiện ích định dạng: `distance.ts`, `vnDateTime.ts`, `exportTools.ts`.

### Nhóm B — Đã song ngữ vỏ UI, dữ liệu tham chiếu gốc còn Tiếng Việt (hiển thị ghi chú trung thực khi chọn EN)
- `VocationalAcademyHub.tsx` (`VOCATIONAL_TRACKS`)
- `ProfessionalAcademyHub.tsx` (`PROFESSIONAL_TRACKS`)
- `CertificationCenterHub.tsx` (`CERTIFICATION_CATALOG`)
- `DrivingAcademyHub.tsx`, `LearningPassportHub.tsx`, `PartnerPortalHub.tsx` (header, tabs, trạng thái/badges/RBAC/ICS đã song ngữ; một số form phụ vẫn còn chuỗi VI cần di trú ở vòng tiếp theo).

### Nhóm C — Module Legacy chưa di trú hoàn toàn
- `AdminCms.tsx`, `CourseModals.tsx`, `SchoolStorefrontHub.tsx`, `SchoolGrowthTools.tsx`, `EditorialJournalismHub.tsx`, `EducationRequestMarketplaceHub.tsx`, `LiveTeachingStudioModal.tsx`, `LearnerToolsModal.tsx`, `ReaderUtilitySuiteHub.tsx`, `CareerTransitionHub.tsx` và một số dữ liệu biên tập/catalog tĩnh (`229/229` khóa học, `70/70` đơn vị vẫn ở trạng thái `reference`).

---

## 4. Lộ trình khắc phục tồn dư cho V14.1+
1. Di trú dần nhóm C ưu tiên theo luồng người dùng thật: `CourseModals.tsx` → `EducationRequestMarketplaceHub.tsx` → `DrivingAcademyHub.tsx` (form phụ) → `PartnerPortalHub.tsx` (bảng/form phụ) → `AdminCms.tsx`.
2. Bổ sung trường song ngữ chính thức (`titleEn`, `summaryEn`, ...) cho dữ liệu catalog khi chuyển đổi từ `reference` sang `verified`.
3. Tách riêng chỉ số "chuỗi VI nằm trong nhánh `vi` hợp lệ" khỏi "chuỗi VI cứng chưa có nhánh `en`" trong `scripts/auditLanguage.ts` để theo dõi nợ dịch chính xác hơn.
