# Danh mục Kiểm tra Trước Go-Live (Go-Live Checklist) — Học Hành Asia (`v16.0.0-rc1`)

> **Quy tắc bắt buộc:** Chỉ đánh dấu `[x]` khi có bằng chứng kiểm thử thật. Mục chưa kiểm chứng phải để `[ ]`.

---

## A. Chất lượng mã & Ngôn ngữ
- [x] Đồng bộ phiên bản `v16.0.0-rc1` trên app, API, test và tài liệu.
- [x] `tsc --noEmit` đạt `0` lỗi và `bun run build` thành công (`1.41s`).
- [x] `bun run test` đạt `40 / 40 PASS` (gồm 9 kịch bản bảo mật PayOS webhook).
- [x] `bun run audit:i18n` strict parity gate đạt `25/25` namespace, `470` khóa, `0` lỗi.
- [ ] Xử lý dứt điểm `2,269` dòng Category E còn lại trong các module legacy/CMS (`AdminCms`, `CourseModals`, `SchoolStorefrontHub`, `SchoolGrowthTools`, `App`, `PartnerPortalHub`, ...).

## B. Bảo mật & Quyền truy cập
- [x] Khóa cứng `LIVE_PAYMENTS_ENABLED=false` và 8 cờ thương mại hóa `false`.
- [x] PayOS webhook từ chối `503 PAYMENTS_DISABLED` khi chưa mở khóa.
- [x] `GET /api/health` và `GET /api/system/readiness` không làm lộ secret (`hasLeak: false`).
- [x] `eslint firestore.rules` PASS & static test PASS (`16` kịch bản đối kháng).
- [ ] Chạy xanh **Firestore Emulator live** với JDK 25 trên GitHub Actions CI (`NO_JAVA` trong container này).
- [ ] Chuyển idempotency ledger của webhook từ in-memory sang cơ sở dữ liệu bền vững trước khi thu tiền thật.
- [ ] Kiểm thử chéo RBAC với tài khoản độc lập (học viên, đối tác A, đối tác B, quản trị viên).

## C. Hạ tầng & Dịch vụ ngoài
- [ ] Push code lên GitHub & xác nhận GitHub Actions CI xanh toàn bộ (`verify` + `rules` + `e2e`).
- [ ] Chạy xanh `8/8` Playwright Chromium E2E trên CI (`NO_SYSTEM_CHROMIUM` trong container này).
- [ ] Triển khai Vercel staging & smoke-test đủ 10 serverless endpoints (`UNVERIFIED`).
- [ ] Gắn Upstash Redis (`rate_limiter` → `READY`).
- [ ] Gắn Storage, Email/SMTP, Backup (`BACKUP_BUCKET_URL`), và Monitoring/Alerting.
- [ ] Thiết lập lịch backup tự động & diễn tập restore thành công 1 lần.

## D. Dữ liệu thật & Thương mại hóa
- [ ] Có đối tác đào tạo thật đã xác minh (`institutionId` duy nhất, `sourceUrl` `https://` hợp lệ) và khóa học đạt cấp **`VERIFIED`** (hiện `0` khóa `VERIFIED`, `229` khóa `REFERENCE`).
- [ ] Hoàn thành kiểm thử PayOS sandbox + đối soát giao dịch đầu-cuối.
- [ ] Chủ sở hữu ký phê duyệt mở từng cờ thương mại hóa và `LIVE_PAYMENTS_ENABLED=true`.
