# Performance Report — Học Hành Asia (`v9.0.0-rc1`)

**Môi trường đo:** Container Linux build `vite v8.4.4` (`npm run build`), `1771 modules transformed`, thời gian build **`1.36s`**.

## 1. So sánh Bundle qua các phiên bản
| Chunk | `v7.0.0-rc1` | `v8.0.0-rc1` | `v9.0.0-rc1` (raw / gzip) |
| --- | --- | --- | --- |
| `index.html` | — | `7.67 kB` / `2.44 kB` | **`7.67 kB` / `2.44 kB`** |
| Entry `index-*.js` | `760.73 kB` / `158.88 kB` | `795.94 kB` / `168.36 kB` | **`800.30 kB` / `169.73 kB`** |
| `index-*.css` | — | `75.89 kB` / `14.35 kB` | **`77.06 kB` / `14.59 kB`** |
| `AdminCms-*.js` (lazy) | — | `167.58 kB` / `31.68 kB` | **`187.12 kB` / `35.97 kB`** |
| `PartnerPortalHub-*.js` (lazy) | `15.70 kB` | `38.91 kB` / `8.63 kB` | **`38.92 kB` / `8.63 kB`** |
| `EducationRequestMarketplaceHub-*.js` (lazy) | `16.78 kB` | `28.99 kB` / `6.61 kB` | **`28.99 kB` / `6.61 kB`** |
| `DrivingAcademyHub-*.js` (lazy) | — | `36.09 kB` / `8.34 kB` | **`36.09 kB` / `8.34 kB`** |
| `vendor-firebase-*.js` | — | `586.52 kB` / `175.42 kB` | **`586.52 kB` / `175.42 kB`** |
| `vendor-react-*.js` | — | `403.99 kB` / `122.75 kB` | **`403.99 kB` / `122.75 kB`** |
| `data-editorial-*.js` | — | `340.18 kB` / `83.72 kB` | **`340.18 kB` / `83.72 kB`** |

## 2. Đánh giá so với mục tiêu tham khảo
- **Entry gzip `< 150 kB`**: **Chưa đạt** (`169.73 kB`, vượt `19.73 kB` so với mục tiêu). Toàn bộ các phân hệ lớn (Admin CMS, Driving, Vocational, Professional, Certification, AI Navigator, Partner Portal, Request Marketplace, Library, Editorial) và dữ liệu lớn (`data-editorial`, `data-v6-ecosystem`, `data-career-market`, `data-library-books`, `data-learning-suite`) đã được tách chunk. Bước tối ưu tiếp theo là tách phần `CourseBoard`/filter/modal khỏi entry chunk.
- **Lighthouse Mobile (Performance ≥ 85, A11y ≥ 90, SEO ≥ 90, LCP ≤ 2.5s)**: **Chưa đo** trong container do không chạy headless Chrome/Lighthouse trên Vercel staging.
- **Cảnh báo Vite build:** `vite.config.ts:22:40` dùng `__dirname` (chưa chặn build, có thể chuyển sang `import.meta.dirname` ở vòng bảo trì sau).
