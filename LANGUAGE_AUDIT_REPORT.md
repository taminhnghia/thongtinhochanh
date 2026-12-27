# Báo cáo Kiểm toán Ngôn ngữ (Language Audit Report) — Học Hành Asia (`v16.0.0-rc1`)

> **Ngày đo thực tế:** `2026-12-27`  
> **Công cụ:** `bun run audit:i18n` (`scripts/auditLanguage.ts`, không nới lỏng rule, không thêm allowlist giả)  
> **Kết luận trung thực:** Kiến trúc từ điển song ngữ **`25 / 25` namespace, `470` khóa đối xứng 1:1** đạt **`0` lỗi strict gate**. Giao diện cốt lõi và các module ưu tiên đã song ngữ hóa, nhưng **vẫn còn `2,269` dòng Category E** ở các module legacy/admin chưa di trú hết — **chưa tuyên bố 100% thuần song ngữ trên toàn bộ ứng dụng**.

---

## 1. Tiến độ giảm Category E (thực đo)

| Mốc phiên bản | Namespaces | Keys đối xứng | Strict errors | Category A (VI hợp lệ) | Category B (Tên riêng) | Category C (Dữ liệu gốc/server) | Category E (Còn tồn đọng) | Chênh lệch E |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `v14.0.0-rc1` | 25/25 | 470 | 0 | — | — | — | `2,628` | baseline |
| `v15.0.0-rc1` | 25/25 | 470 | 0 | `931` | `3` | `11` | `2,400` | `-228` |
| **`v16.0.0-rc1`** | **25/25** | **470** | **0** | **`1,072`** | **`3`** | **`11`** | **`2,269`** | **`-131`** (tổng **`-359`**) |

- Tổng số file quét có ký tự tiếng Việt: **`69`**
- Tổng số dòng chứa ký tự tiếng Việt: **`3,355`**

---

## 2. Các module đã hoàn tất song ngữ trong `v16.0.0-rc1`
- `src/components/B2BTrainingHub.tsx` — viết lại thuần VI/EN với `useLanguage()` và `formatVndByLocale()`.
- `src/components/AffiliatePortalHub.tsx` — viết lại thuần VI/EN, nhãn mô phỏng/demo trung thực, chuẩn hóa link `/truong/:id?ref=`.
- `src/components/SchoolSubpage.tsx` — viết lại toàn bộ JSX sang song ngữ VI/EN, sửa lỗi badge `verified !== false` → `verified === true`, chuẩn hóa share URL `/truong/:id`.
- `src/components/PilotOperationsPanel.tsx` — nâng cấp nhãn bảng điều khiển 17 điểm `READY / NOT_CONFIGURED / DEGRADED / FAILED / UNVERIFIED`.

*(Các module đã song ngữ hóa ở V14–V15 được giữ nguyên: `Header`, `MobileBottomNav`, `CourseBoard`, `EducationMap360`, `LanguageAcademyHub`, `DigitalAcademyHub`, `CorporateAcademyHub`, `CommercialActivationPanel`, `DataQualityCenterPanel`, `TrustCenterPanel`, `ReconciliationPanel`, `EducationBookingEnginePanel`, `EducationRequestMarketplaceHub`, `NotFoundView`, `ErrorBoundary`, `HeroMasthead`, `EcosystemIntentStrip`, `DynamicAcademyShell`, `EditorialBottomSection`.)*

---

## 3. Top 15 file còn tồn đọng Category E (`v16.0.0-rc1`)

| # | File | Tổng dòng VI | A | B | C | **E còn lại** |
| ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 | `src/components/AdminCms.tsx` | 237 | 44 | 0 | 1 | **192** |
| 2 | `src/components/CourseModals.tsx` | 193 | 6 | 0 | 0 | **187** |
| 3 | `src/components/SchoolStorefrontHub.tsx` | 173 | 5 | 0 | 1 | **167** |
| 4 | `src/components/SchoolGrowthTools.tsx` | 134 | 1 | 0 | 3 | **130** |
| 5 | `src/App.tsx` | 133 | 13 | 0 | 0 | **120** |
| 6 | `src/components/PartnerPortalHub.tsx` | 125 | 12 | 0 | 1 | **112** |
| 7 | `src/components/DrivingAcademyHub.tsx` | 127 | 41 | 0 | 0 | **86** |
| 8 | `src/components/LiveTeachingStudioModal.tsx` | 73 | 0 | 0 | 0 | **73** |
| 9 | `src/components/LearnerToolsModal.tsx` | 72 | 0 | 0 | 0 | **72** |
| 10 | `src/components/EditorialJournalismHub.tsx` | 102 | 44 | 0 | 0 | **58** |
| 11 | `src/components/ReaderUtilitySuiteHub.tsx` | 68 | 14 | 0 | 0 | **54** |
| 12 | `src/components/LearningPassportHub.tsx` | 69 | 23 | 0 | 0 | **46** |
| 13 | `src/components/TuitionSponsorHub.tsx` | 47 | 1 | 0 | 0 | **46** |
| 14 | `src/components/SmartCalendarHub.tsx` | 42 | 0 | 0 | 0 | **42** |
| 15 | `src/components/UtilityToolboxModal.tsx` | 42 | 0 | 0 | 0 | **42** |

---

## 4. Lộ trình dọn sạch Category E tiếp theo (V17)
1. **Nhóm P0 (trải nghiệm học viên):** `CourseModals.tsx` (187), `App.tsx` (120), `DrivingAcademyHub.tsx` (86), `LearningPassportHub.tsx` (46), `LearnerToolsModal.tsx` (72).
2. **Nhóm P1 (đối tác & trường học):** `SchoolStorefrontHub.tsx` (167), `SchoolGrowthTools.tsx` (130), `PartnerPortalHub.tsx` (112), `LiveTeachingStudioModal.tsx` (73).
3. **Nhóm P2 (CMS nội bộ & tiện ích biên tập):** `AdminCms.tsx` (192), `EditorialJournalismHub.tsx` (58), `ReaderUtilitySuiteHub.tsx` (54), `TuitionSponsorHub.tsx` (46), `SmartCalendarHub.tsx` (42), `UtilityToolboxModal.tsx` (42).
4. **Dữ liệu gốc:** Tiếp tục bổ sung `titleEn` / `descriptionEn` cho 229 khóa học tham chiếu và 70 cơ sở (hiện bảo toàn nguyên bản gốc tiếng Việt và ghi chú trung thực khi thiếu bản dịch).
