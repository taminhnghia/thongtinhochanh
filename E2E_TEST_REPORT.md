# E2E & Connected Flow Test Report — Học Hành Asia (`v11.0.0-rc1`)

## 1. Các lỗi thực tế đã sửa trong `v11.0.0-rc1`
1. **CI/CD package manager mismatch:** `.github/workflows/ci.yml` và `vercel.json` đồng bộ **Bun `--frozen-lockfile`** khớp `bun.lock`.
2. **Đếm lặp Verified Provider:** `DataQualityCenterPanel.tsx` dùng `countUniqueEligibilityStats` đếm `institutionId` duy nhất.
3. **So sánh ngày đóng tuyển sinh thiếu giờ VN:** chuyển sang `parseToUtcMs` nửa mở `[openAt, closeAt)` theo `Asia/Ho_Chi_Minh`.
4. **Lịch thực hành lái xe:** thêm tải lại Firestore (`AsyncSessionEpoch`), sửa/đổi lịch, hủy, xóa, khóa double-click và chặn học viên tự hoàn thành buổi chính thức.
5. **URL không hợp lệ:** hiển thị `NotFoundView` (404) thay vì rơi về trang chủ.

## 2. Kết quả kiểm thử đã thực thi (`2026-12-25`)
| Kịch bản | Hình thức | Kết quả |
| --- | --- | --- |
| `countUniqueEligibilityStats` (unique `institutionId`, loại đơn vị xóa/demo, khóa ẩn) | Unit test 31 (`bun run test`) | **PASS** |
| Khung `[10:00, 18:00)` giờ VN (09:59 đóng, 12:00 mở, đúng 18:00 hết hạn) | Unit test 31 (`bun run test`) | **PASS** |
| `/ngoai-ngu`, `/cong-nghe`, `/dao-tao-doanh-nghiep`, trang `404` & `SIX_CORE_VERTICALS` | Unit test 31 (`bun run test`) | **PASS** |
| `checkDistributedRateLimit` báo `in_memory_instance` & giới hạn chính xác | Unit test 32 (`bun run test`) | **PASS** |
| JSON/CSV dry-run, URL không tự verified, 3-tier eligibility, interval overlap | Unit tests 1–30 (`bun run test`) | **PASS** |
| `/api/health`, `/api/v6/taxonomy`, `/sitemap.xml` (3 hub mới), `/robots.txt` | Live `curl` Express | **PASS** |

## 3. Các kịch bản CHƯA kiểm chứng thực tế
1. **GitHub Actions CI remote** (chưa push vì workspace không có `.git`).
2. **E2E 3 phiên độc lập** (học viên, đối tác, admin) trên Firestore thật cho RFQ, consent revoke, partner onboarding & booking concurrency.
3. **Vercel preview URL thật** (đủ 10 endpoint + AI fallback khi tạm tắt `GEMINI_API_KEY`).
