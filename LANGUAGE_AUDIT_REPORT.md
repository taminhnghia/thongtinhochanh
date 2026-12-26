# LANGUAGE_AUDIT_REPORT.md — Học Hành Asia (`v15.0.0-rc1`)

Audit command: `bun run audit:i18n` (`scripts/auditLanguage.ts`)  
Status: **PASS (0 strict dictionary parity/purity errors)** — Residual Category E UI literals remain tracked honestly below.

## 1. Strict Dictionary Gate

| Check | Result |
| --- | --- |
| Namespaces verified | `25 / 25` |
| Parity keys verified (VI ↔ EN) | `470` |
| Missing keys / placeholder mismatches | `0` |
| EN-leak / VI-loanword strict dictionary errors | `0` |

## 2. Classified Residual Vietnamese Literal Scan (`src/components`, `src/App.tsx`, `src/server`)

| Metric | V15.0 Initial Snapshot | V15.0 Final Snapshot | Delta |
| --- | ---: | ---: | ---: |
| Files scanned with Vietnamese literals | `69` | `69` | `0` |
| Total lines containing Vietnamese text | `3,344` | `3,345` | `+1` |
| **A** — Valid bilingual VI branches (`isEn ? ... : ...`) | `702` | `931` | **`+229`** |
| **B** — Proper names / brand / cities | `3` | `3` | `0` |
| **C** — Original source / server copy | `11` | `11` | `0` |
| **E** — Potential untranslated UI | `2,628` | `2,400` | **`-228`** |

## 3. Modules Fully Localized to VI/EN in V15.0

- `src/components/PilotOperationsPanel.tsx` (upgraded to Production Control Center `v15.0.0-rc1`)
- `src/components/CommercialActivationPanel.tsx`
- `src/components/DataQualityCenterPanel.tsx`
- `src/components/TrustCenterPanel.tsx`
- `src/components/ReconciliationPanel.tsx`
- `src/components/EducationBookingEnginePanel.tsx`
- `src/components/EducationRequestMarketplaceHub.tsx` (including templates, 9 request kinds, learner form & partner inbox)
- Partial shell localization: `src/components/AdminCms.tsx` (auth gate, breadcrumb, sidebar, Production Control Center tab label) and `src/components/DrivingAcademyHub.tsx` (jurisdiction/version/official-verification notice).

## 4. Remaining Top 15 Category E Files (Honest Backlog)

1. `src/components/AdminCms.tsx`: `E=192` (`A=44, C=1`)
2. `src/components/CourseModals.tsx`: `E=187` (`A=6`)
3. `src/components/SchoolStorefrontHub.tsx`: `E=167` (`A=5, C=1`)
4. `src/components/SchoolGrowthTools.tsx`: `E=130` (`A=1, C=3`)
5. `src/App.tsx`: `E=120` (`A=13`)
6. `src/components/PartnerPortalHub.tsx`: `E=112` (`A=12, C=1`)
7. `src/components/DrivingAcademyHub.tsx`: `E=86` (`A=41`)
8. `src/components/LiveTeachingStudioModal.tsx`: `E=73`
9. `src/components/LearnerToolsModal.tsx`: `E=72`
10. `src/components/EditorialJournalismHub.tsx`: `E=58` (`A=44`)
11. `src/components/ReaderUtilitySuiteHub.tsx`: `E=54` (`A=14`)
12. `src/components/SchoolSubpage.tsx`: `E=54`
13. `src/components/B2BTrainingHub.tsx`: `E=50`
14. `src/components/LearningPassportHub.tsx`: `E=46` (`A=23`)
15. `src/components/AffiliatePortalHub.tsx`: `E=46` (`A=1`)

> Note: This project does **not** claim 100% UI translation purity until all Category E items across legacy secondary hubs and Admin CMS sub-tabs are migrated to `useLanguage()` / dictionary keys.
