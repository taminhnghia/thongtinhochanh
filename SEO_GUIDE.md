# Hướng dẫn Tối ưu SEO & Đăng ký Google Search Console

Ứng dụng **ThôngTinHọcHành** đã hoàn tất tối ưu SEO kỹ thuật (Meta tags, OpenGraph/Twitter Cards, Schema.org `@graph` gồm `WebSite`, `Organization`, `WebApplication`, `FAQPage`, JSON-LD động theo từng khóa học/trường, `robots.txt`, `sitemap.xml` có `<lastmod>`/`<changefreq>`/`<priority>`, chặn lập chỉ mục `/cms` và `/api/*`, và SSR metadata cho bot tìm kiếm).

> **Lưu ý:** Trợ lý AI không thể đăng nhập trực tiếp vào tài khoản Google cá nhân của bạn để xác minh quyền sở hữu trên Google Search Console. Bạn chỉ cần làm 3 bước ngắn bên dưới (khoảng 3 phút).

## Bước 1 — Chọn tên miền chính thức
- Khi dùng bản chia sẻ thử nghiệm (`https://ais-pre-ruvjz6f7p7kgmgedkeveys-148302933215.asia-northeast1.run.app`), bạn có thể kiểm tra bằng **URL Inspection** nhưng nên ưu tiên đăng ký SEO lâu dài cho **tên miền chính thức sau khi Publish** (VD: `https://thongtinhochanh.vn`).
- Đặt biến môi trường `APP_URL` thành URL production chính thức (không có dấu `/` ở cuối) để `canonical`, `og:url`, `robots.txt` và `sitemap.xml` luôn đồng bộ đúng tên miền `https://`.

## Bước 2 — Xác minh quyền sở hữu trên Google Search Console
1. Truy cập **https://search.google.com/search-console** và chọn **Add property** → **URL prefix** (nhập URL `https://...` chính thức của bạn).
2. Chọn phương thức **HTML tag** và copy mã `content="..."` trong thẻ `<meta name="google-site-verification" content="..." />`.
3. Dán mã đó vào biến môi trường **`GOOGLE_SITE_VERIFICATION`** trên server (hoặc panel Secrets / Environment Variables). Server (`server.ts`) đã tích hợp sẵn việc tự động chèn thẻ `<meta name="google-site-verification">` vào `<head>` mà không cần sửa code.
   - *(Hoặc)* Tải file xác minh `googleXXXX.html` của Google đặt vào thư mục `/public/`, build lại rồi nhấn **Verify**.
   - *(Hoặc)* Nếu dùng tên miền riêng, chọn xác minh qua bản ghi **DNS TXT** (bền vững nhất).

## Bước 3 — Gửi Sitemap & Kiểm tra Rich Results
1. Sau khi Verify thành công, mở mục **Sitemaps** ở menu trái.
2. Nhập `sitemap.xml` (đường dẫn đầy đủ: `<TEN_MIEN>/sitemap.xml`) rồi nhấn **Submit**.
   - Hiện tại sitemap tự động xuất **301 URL** công khai hợp lệ (`/` + `/cong-truong` + 70 trang `/truong/:id` + 229 trang `/chuong-trinh/:id`).
3. Kiểm tra dữ liệu có cấu trúc tại **https://search.google.com/test/rich-results** với trang chủ, 1 trang trường (`/truong/ueh`) và 1 trang khóa học (`/chuong-trinh/...`).
4. Kiểm tra `robots.txt` tại `<TEN_MIEN>/robots.txt` (đảm bảo `Disallow: /cms`, `Disallow: /api/` và trỏ đúng `Sitemap:`).
5. **Lưu ý khi deploy Vercel tĩnh:** `vercel.json` hiện phục vụ SPA tĩnh nên không chạy Express `/sitemap.xml`, `/robots.txt` động hay SSR meta. Nên deploy kèm Node server (`node server.ts` trên Cloud Run / VPS / Render) để bot Google, Facebook và Zalo đọc đầy đủ metadata động và sitemap.
