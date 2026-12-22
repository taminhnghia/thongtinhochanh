# Upgrade Report — Học Hành Asia (`v6.0.0-rc1`)

**Ngày cập nhật:** 22/12/2026  
**Phiên bản:** `v6.0.0-rc1` (nâng cấp từ `v5.0.0-rc1` / `v4.1.1`)  
**Website:** `https://hochanh.asia`  
**Trạng thái số liệu thật:** **Chưa xác minh số lượng production** (giữ nguyên tắc `0` nếu live Firestore rỗng; đang bật xem trước tạm `showReferenceCatalog = true` theo yêu cầu).

## 1. Tóm tắt triển khai V6.0
1. **Hệ sinh thái 16 nhóm ngành (`HH01–HH16`)**: `src/data/v6EcosystemData.ts`, quản trị động tại tab `Hệ sinh thái` trong `AdminCms.tsx` (`EcosystemGovernancePanel.tsx`).
2. **Các phân hệ chuyên biệt (lazy-loaded)**:
   - `/lai-xe` — `DrivingAcademyHub.tsx` (`32.35 kB` / gzip `7.52 kB`)
   - `/hoc-nghe` — `VocationalAcademyHub.tsx` (`11.27 kB` / gzip `2.99 kB`)
   - `/nghiep-vu` — `ProfessionalAcademyHub.tsx` (`6.99 kB` / gzip `2.23 kB`)
   - `/chung-chi` — `CertificationCenterHub.tsx` (`9.77 kB` / gzip `2.91 kB`)
   - `/lo-trinh-ai` — `AiLearningNavigatorHub.tsx` (`13.05 kB` / gzip `3.75 kB`)
   - `/ho-so-hoc-tap` — nâng cấp `LearningPassportHub.tsx` (Learning Passport 360 + adapters `ViecAI`, `NEXO ERP`, `VinaOffice`)
3. **Trang chủ & So sánh**: `EcosystemIntentStrip.tsx` (10 nhu cầu học thực tế + Mega Menu trên `Header.tsx`), khay `CompareBar.tsx` hỗ trợ **2–4 khóa** kèm phí phát sinh & chính sách hoàn phí.
4. **Backend & API**: thêm `GET /api/v6/taxonomy`, `POST /api/ai/learning-navigator` (Gemini `gemini-helium`, `store: false`, consent bắt buộc), bổ sung `/lai-xe`, `/hoc-nghe`, `/nghiep-vu`, `/chung-chi`, `/lo-trinh-ai` vào `/sitemap.xml`, và sửa vị trí catch-all `app.all('/api/*')` trong `server.ts` xuống sau toàn bộ API route.
5. **Vercel & Master Data**: thêm `/api/catalog-time.ts`, `/api/v6-taxonomy.ts`, mở rộng không phá hủy `firestore.rules`, `firebase-blueprint.json`, `firestore.indexes.json` (`livePaymentsEnabled == false`).

## 2. Sửa lỗi kỹ thuật trong lượt hoàn tất V6.0
- Thêm `downloadCustomIcs` trong `src/utils/exportTools.ts` và cập nhật `DrivingAcademyHub.tsx`, `CertificationCenterHub.tsx` (khắc phục lỗi sai số tham số & thuộc tính `item.code`).
- Sửa `readScopedStorage`/`writeScopedStorage` truyền đủ `window.localStorage` trong `DrivingAcademyHub.tsx`.
- Dùng đúng field `extraFeesNote`, `tuitionNote`, `feeRefundPolicy` có sẵn trên `CourseProgram` trong `CompareBar.tsx`.
- Di chuyển `app.all('/api/*')` xuống sau các route V6.0 trong `server.ts` sau khi smoke test phát hiện HTTP 404.

## 3. Kết quả build & bundle `dist/` (Vite `v8.4.4`, `2.72s`)
| Chunk | Kích thước | Gzip |
| --- | ---: | ---: |
| `dist/index.html` | `7.40 kB` | `2.38 kB` |
| `dist/assets/index-BjA1i05x.css` | `73.67 kB` | `13.92 kB` |
| `dist/assets/ProfessionalAcademyHub-CZtmkkkE.js` | `6.99 kB` | `2.23 kB` |
| `dist/assets/CertificationCenterHub-CkRfOo8i.js` | `9.77 kB` | `2.91 kB` |
| `dist/assets/VocationalAcademyHub-dTJmGPW-.js` | `11.27 kB` | `2.99 kB` |
| `dist/assets/AiLearningNavigatorHub-C7xVe2xU.js` | `13.05 kB` | `3.75 kB` |
| `dist/assets/DrivingAcademyHub-9yFJIGHj.js` | `32.35 kB` | `7.52 kB` |
| `dist/assets/AdminCms-Nnt-3dvP.js` | `140.37 kB` | `26.75 kB` |
| `dist/assets/data-editorial-AkL7AXf4.js` | `340.18 kB` | `83.72 kB` |
| `dist/assets/vendor-react-DBfbh8-g.js` | `403.99 kB` | `122.75 kB` |
| `dist/assets/vendor-firebase-qoXF3Bev.js` | `586.52 kB` | `175.42 kB` |
| `dist/assets/index-DnqM7Rjx.js` | `891.36 kB` | `198.69 kB` |

## 4. Hạng mục chưa kiểm chứng
- **Live Firestore Emulator (`npm run test:rules`)**: `BLOCKED (NO_JAVA)` — container không có Java 21.
- **Git branch `v6.0`**: workspace không có thư mục `.git` (`NO_GIT`).
- **Số liệu production thực tế**: chưa đối soát dữ liệu live trên Firebase production.
