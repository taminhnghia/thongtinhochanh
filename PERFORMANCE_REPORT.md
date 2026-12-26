# Performance Report — Học Hành Asia (`v10.0.0-rc1`)

**Môi trường đo:** Container Linux build `vite` (`npm run build`), `1771 modules transformed`, thời gian build **`1.34s`** (không còn cảnh báo `__dirname` hay cảnh báo chunk `> 700 kB`).

## 1. So sánh Bundle qua các phiên bản (Tối ưu lớn ở `v10.0.0-rc1`)
| Chunk | `v7.0.0-rc1` | `v8.0.0-rc1` | `v9.0.0-rc1` (raw / gzip) | **`v10.0.0-rc1` (raw / gzip)** |
| --- | --- | --- | --- | --- |
| `index.html` | — | `7.67 kB` / `2.44 kB` | `7.67 kB` / `2.44 kB` | **`7.67 kB` / `2.44 kB`** |
| **Entry `index-*.js`** | `760.73 kB` / `158.88 kB` | `795.94 kB` / `168.36 kB` | `800.30 kB` / `169.73 kB` | **`535.65 kB` / `119.61 kB`** |
| `index-*.css` | — | `75.89 kB` / `14.35 kB` | `77.06 kB` / `14.59 kB` | **`77.62 kB` / `14.70 kB`** |
| `AdminCms-*.js` (lazy) | — | `167.58 kB` / `31.68 kB` | `187.12 kB` / `35.97 kB` | **`199.81 kB` / `38.74 kB`** |
| `PartnerPortalHub-*.js` (lazy) | `15.70 kB` | `38.91 kB` / `8.63 kB` | `38.92 kB` / `8.63 kB` | **`38.97 kB` / `8.66 kB`** |
| `EducationRequestMarketplaceHub-*.js` (lazy) | `16.78 kB` | `28.99 kB` / `6.61 kB` | `28.99 kB` / `6.61 kB` | **`29.09 kB` / `6.64 kB`** |
| `DrivingAcademyHub-*.js` (lazy) | — | `36.09 kB` / `8.34 kB` | `36.09 kB` / `8.34 kB` | **`36.18 kB` / `8.39 kB`** |
| `connectedMarketplaceService-*.js` (lazy) | — | — | — | **`28.42 kB` / `9.12 kB`** |
| `vendor-firebase-*.js` | — | `586.52 kB` / `175.42 kB` | `586.52 kB` / `175.42 kB` | **`586.52 kB` / `175.42 kB`** |
| `vendor-react-*.js` | — | `403.99 kB` / `122.75 kB` | `403.99 kB` / `122.75 kB` | **`403.99 kB` / `122.75 kB`** |
| `data-editorial-*.js` | — | `340.18 kB` / `83.72 kB` | `340.18 kB` / `83.72 kB` | **`340.18 kB` / `83.72 kB`** |

## 2. Thay đổi tối ưu đã thực hiện trong `v10.0.0-rc1`
- **Lazy-load 15 sub-hub phụ** trong `src/App.tsx` (bọc `<Suspense>`): `AffiliatePortalHub`, `AiMockInterviewHub`, `AiSkillGapHub`, `B2BTrainingHub`, `ExamCalendarHub`, `FlashScholarshipHub`, `KnowledgeSkillHub`, `LearningPassportHub`, `MentorBookingHub`, `MiniLmsHub`, `MockTestVaultHub`, `OnlineEventsHub`, `StudyCommunityHub`, `TuitionBenchmarkHub`, `TuitionSponsorHub`.
- **Chuẩn hóa `vite.config.ts`:** thay `__dirname` bằng `import.meta.dirname` → hết cảnh báo native configLoader của Vite.

## 3. Đánh giá so với mục tiêu tham khảo
- **Entry gzip `< 150 kB`**: **ĐẠT** (**`119.61 kB` gzip** — giảm **`50.12 kB` gzip / `264.65 kB` raw (`-29.5%`)** so với `v9.0.0-rc1`, dư `30.39 kB` so với ngưỡng `150 kB`).
- **Lighthouse Mobile (`Performance ≥ 85`, `A11y ≥ 90`, `SEO ≥ 90`, `LCP ≤ 2.5s`)**: **Chưa đo** trong container do không có headless Chrome/Lighthouse trên Vercel staging.
