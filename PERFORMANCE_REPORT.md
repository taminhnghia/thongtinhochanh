# Performance Report — Học Hành Asia (`v11.0.0-rc1`)

**Môi trường đo:** Container Linux build `vite` (`npm run build`), thời gian build **`1.50s`**, **0 cảnh báo `__dirname`**, **0 chunk `> 700 kB`**.

| Chunk | `v9.0.0-rc1` (raw / gzip) | `v10.0.0-rc1` (raw / gzip) | **`v11.0.0-rc1` (raw / gzip)** |
| --- | --- | --- | --- |
| **Entry `index-*.js`** | `800.30 kB` / `169.73 kB` | `535.65 kB` / `119.61 kB` | **`540.44 kB` / `120.73 kB`** |
| `AdminCms-*.js` (lazy) | `187.12 kB` / `35.97 kB` | `199.81 kB` / `38.74 kB` | **`199.93 kB` / `38.83 kB`** |
| `DrivingAcademyHub-*.js` (lazy) | `36.09 kB` / `8.34 kB` | `36.18 kB` / `8.39 kB` | **`41.96 kB` / `9.69 kB`** |
| `connectedMarketplaceService-*.js` (lazy) | — | `28.42 kB` / `9.12 kB` | **`33.06 kB` / `10.14 kB`** |
| `vendor-icons-*.js` | — | `47.96 kB` / `16.68 kB` | **`49.11 kB` / `16.97 kB`** |
| `vendor-react-*.js` | `403.99 kB` / `122.75 kB` | `403.99 kB` / `122.75 kB` | **`403.99 kB` / `122.75 kB`** |
| `vendor-firebase-*.js` | `586.52 kB` / `175.42 kB` | `586.52 kB` / `175.42 kB` | **`586.52 kB` / `175.42 kB`** |
| `data-editorial-*.js` | `340.18 kB` / `83.72 kB` | `340.18 kB` / `83.72 kB` | **`340.18 kB` / `83.72 kB`** |

- **Entry gzip `< 150 kB`:** **ĐẠT** (**`120.73 kB` gzip**, dư `29.27 kB` so với ngưỡng `150 kB`) dù đã bổ sung 3 Learning Hubs mới (`/ngoai-ngu`, `/cong-nghe`, `/dao-tao-doanh-nghiep`) và trang `404` (tất cả đều `React.lazy`).
- **Lighthouse Mobile:** **Chưa đo** trong container do chưa deploy Vercel preview thật.
