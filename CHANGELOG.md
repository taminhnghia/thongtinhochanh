# Changelog

## `v6.0.0-rc1` (22/12/2026) — Unified Education Super Platform
- **Hệ sinh thái 16 nhóm ngành (`HH01–HH16`)**: bổ sung danh mục đa cấp, thuộc tính động và bộ lọc trong `src/data/v6EcosystemData.ts`, mở rộng động từ **Admin CMS → Hệ sinh thái** (`EcosystemGovernancePanel.tsx`).
- **Driving Academy (`/lai-xe`)**: phân tích chi phí từng hạng bằng, luyện thi lý thuyết có nguồn/phiên bản/cảnh báo không phải đề chính thức, mô phỏng phản xạ tình huống, quản lý lịch tập lái theo UID + tải nhắc lịch `.ics`.
- **Vocational Academy (`/hoc-nghe`)**: 12 nhóm nghề thực hành kèm chi tiết đầu ra, thời lượng, thiết bị, yêu cầu đầu vào và liên kết định hướng AI.
- **Professional Academy (`/nghiep-vu`)**: 12 nhóm nghiệp vụ phân tách rõ 4 cấp pháp lý (kỹ năng, chứng nhận hoàn thành, chứng chỉ chuyên môn, chứng chỉ hành nghề).
- **Certification Center (`/chung-chi`)**: tra cứu lịch/thời hạn/gia hạn, đối soát mã chứng chỉ phát hành trong nền tảng, tải `.ics` nhắc hạn; tuyệt đối không mô phỏng chứng chỉ nhà nước.
- **AI Learning Navigator (`/lo-trinh-ai`)**: endpoint `POST /api/ai/learning-navigator` (Gemini `gemini-helium`, `store: false`, bắt buộc `consentGiven: true`) trả lộ trình 7 bước, chỉ gợi ý `suggestedCourseIds` từ catalog truyền lên và phân nhãn `verified` / `reference` / `outdated_or_unverified`.
- **Learning Passport 360 (`/ho-so-hoc-tap`)**: nâng cấp bản in tóm tắt CV và adapter tích hợp tách rời (`ViecAI`, `NEXO ERP`, `VinaOffice`) đều yêu cầu đồng ý người dùng.
- **So sánh khóa học 2–4 khóa**: nâng giới hạn khay so sánh lên 4 khóa, bổ sung đối chiếu học phí niêm yết, ghi chú phí phát sinh (`extraFeesNote`) và chính sách hoàn phí (`feeRefundPolicy`).
- **Trang chủ & Navigation**: thêm `EcosystemIntentStrip` với 10 nhu cầu học thực tế + Mega Menu `Hệ sinh thái` gọn trên `Header.tsx`.
- **API & Server**: thêm `GET /api/v6/taxonomy`, `POST /api/ai/learning-navigator`, Vercel serverless handlers (`/api/catalog-time.ts`, `/api/v6-taxonomy.ts`), cập nhật `/sitemap.xml` bổ sung 5 route mới và **di chuyển catch-all 404 `/api/*` xuống sau toàn bộ endpoint API** để tránh chặn nhầm 404.
- **Bảo mật & Rules**: mở rộng không phá hủy `firestore.rules`, `firebase-blueprint.json`, `firestore.indexes.json` cho `educationCategories`, `drivingPracticeBookings`, `learningPassports`, `verificationRecords`, `featureFlags` (khóa `livePaymentsEnabled == false`).
- **Tương thích helpers**: bổ sung `downloadCustomIcs` trong `src/utils/exportTools.ts`, sửa tham số `readScopedStorage`/`writeScopedStorage` trong `DrivingAcademyHub.tsx`, dùng field sẵn có trong `CompareBar.tsx` để `tsc --noEmit` đạt 0 lỗi.
- **Kiểm thử**: mở rộng bộ unit test từ 19 lên **22/22 pass**.

## `v5.0.0-rc1`
- Tách bạch rõ nguồn live / biên tập / demo; chuẩn hóa bộ đếm `matchesCatalogFilter` và thời gian máy chủ (`/api/catalog/time`).
- Bổ sung hồ sơ gia đình (nhiều phụ huynh, nhiều con, chia sẻ có chọn lọc & thu hồi quyền), CRM mở rộng RBAC, waitlist vs hold, idempotency ràng buộc nội dung.
- Bổ sung `/api/partner/check-entitlement` (`billingActive: false`), `/api/ai/natural-search` (consent bắt buộc), dry-run migration (`scripts/migrateCatalogDryRun.ts`).
- Giữ nguyên chế độ mở tạm toàn bộ dữ liệu tham khảo (`showReferenceCatalog = true`) theo yêu cầu người dùng.

## `v4.1.1`
- Tách nhỏ `isValidCourse` trong `firestore.rules` để tránh lỗi `Expression is too complex`.
- Sửa luồng tạo hồ sơ lần đầu (không `getDoc` trước `setDoc` trên ID chưa tồn tại).
- Loại bỏ fallback `INITIAL_COURSES` khi Firestore rỗng và gỡ mọi chỉ số mô phỏng (`mostViewed` theo index).
- Bỏ cắt ngọn khi đếm khóa/trường (test 2001 khóa / 1001 trường).
- Cách ly client storage theo UID (`accountStorage.ts`).
- Tích hợp thẻ xác minh Google Search Console (`google-site-verification`) vào `index.html`.
