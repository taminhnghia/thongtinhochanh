# TEST_PLAN — ThôngTinHọcHành / Học Hành Asia (`v4.0.0`)

Mục tiêu: Kiểm chứng đầy đủ tính chính xác số liệu, cách ly tài khoản, an toàn bảo mật Firestore Rules, độ tin cậy đăng ký idempotent, định tuyến chia sẻ và AI backend trên **dữ liệu tổng hợp (synthetic)** — **tuyệt đối không dùng dữ liệu người dùng thật**.

---

## 1. Tài khoản kiểm thử tổng hợp (Synthetic Test Roles)

| Vai trò | UID giả lập | Email giả lập | `email_verified` | Quyền phạm vi |
| --- | --- | --- | --- | --- |
| Guest | *(chưa đăng nhập)* | — | — | Xem danh mục đã duyệt, giữ bản nháp đăng ký trong bộ nhớ |
| Learner A | `learner-a` | `learner-a@example.test` | `true` | Tạo/xem/hủy phiếu của chính `learner-a` |
| Learner B | `learner-b` | `learner-b@example.test` | `true` | Không đọc/sửa được phiếu của `learner-a` |
| Spoofed Admin | `spoof` | `tmn26101980@gmail.com` | `false` | Bị từ chối quyền quản trị vì chưa xác minh email |
| School Manager UEH | `mgr-ueh` | `mgr-ueh@example.test` | `true` | Chỉ quản lý khóa & lead của `managedInstitutionId: "ueh"` |
| Editor | `editor-1` | `editor@example.test` | `true` | Duyệt khóa, xem/cập nhật ghi chú nội bộ & audit log |
| Super Admin | `admin-1` | `tmn26101980@gmail.com` | `true` | Toàn quyền CMS & đối soát |

---

## 2. Thiết lập & Dọn dẹp Emulator Fixture

```bash
# Yêu cầu: Java 17+, Firebase CLI, @firebase/rules-unit-testing
npm install -D @firebase/rules-unit-testing
npm run test:rules
```

- Project ID cô lập: `demo-hochanh-rules-test` (không bao giờ trỏ vào production).
- `testEnv.withSecurityRulesDisabled(...)` nạp dữ liệu mẫu: `institutions/ueh`, `courses/course-approved`, `courses/course-draft`, `registrations/reg-learner-a`, `registrationInternalNotes/reg-learner-a`, `auditLogs/log-1`.
- Trong `finally`, luôn gọi `await testEnv.cleanup()` để xóa sạch bộ nhớ/dữ liệu tạm sau mỗi lần chạy.

---

## 3. Ma trận kịch bản kiểm thử

### A. Unit Tests tự động (`npm test` — ĐÃ CHẠY & PASS 8/8)
1. **Đếm phân cấp**: 1 trường / 2 cơ sở / 1 chương trình / 2 đợt mở / 3 lớp → đóng 1 đợt → đóng cả 2 đợt.
2. **Loại trừ & khung thời gian**: Loại `draft`, `demo`, ID trùng, `deleted`, `hidden`; kiểm chứng biên `[openAt, closeAt)` theo `Asia/Ho_Chi_Minh`.
3. **81 khóa duyệt + 2 nháp**: Đếm đúng `81`, không lộ nháp; tìm kiếm không dấu tìm thấy khóa `#81`.
4. **Không bịa số**: Tỷ lệ mẫu số `0` → `"Chưa đủ dữ liệu"`; học phí chưa xác nhận không hiện `"Miễn phí"`; thiếu quota → `"Liên hệ trường"`; outcome chưa kiểm duyệt trả `null`.
5. **Epoch đổi tài khoản**: Response chậm của Account A bị hủy khi phiên đã chuyển sang Account B.
6. **Idempotency chống double-click**: Tái sử dụng cùng key khi retry thất bại; xóa key sau khi thành công.
7. **Giao dịch giữ/trả ghế cuối**: Tư vấn không trừ ghế; 2 yêu cầu tranh ghế cuối chỉ 1 được xác nhận; hủy trả đúng 1 ghế duy nhất.
8. **Shareable URL & hash cũ**: Parse `/truong/:id`, `/chuong-trinh/:id`, `/dot/:id`, `/cong-truong/:id`, `#/` legacy, và query bộ lọc.

### B. Kiểm thử Firestore Rules (`firestore.rules.test.ts` — STATIC PASS 1/1; EMULATOR SKIP)
- Kiểm tra tĩnh 16 case đối kháng (Dirty Dozen + 4 case v4.0.0: cách ly `/registrationInternalNotes`, chặn đăng ký khóa `draft/pending/rejected`, `/auditLogs` append-only, chặn guest list `/registrations`).
- **Cần chạy trên môi trường có Java**: Case live emulator xác thực trực tiếp `assertSucceeds` / `assertFails` đối với `learner-a`, `learner-b`, `spoof`, `admin-1`.

### C. Kiểm thử tích hợp thủ công / E2E trên Staging (Chưa chạy tự động)
| ID | Kịch bản | Kết quả mong đợi |
| --- | --- | --- |
| E2E-01 | Mở trang ẩn danh (chưa chọn vị trí) | Không tự gán Quận 1, không hiện khoảng cách km giả; banner hiện đúng số lượng đã tải/nguồn dữ liệu. |
| E2E-02 | Gửi form đăng ký khi chưa đăng nhập | Giữ nguyên bản nháp trong bộ nhớ, hiển thị yêu cầu đăng nhập, **không** xác nhận thành công giả hay lưu vào `localStorage`. |
| E2E-03 | Đăng nhập Learner A, gửi đăng ký (bấm đúp 2 lần nhanh) | Chỉ tạo **1** document Firestore với cùng `idempotencyKey` / doc ID, chỉ hiện xác nhận khi server trả về ID. |
| E2E-04 | Đổi tài khoản sang Learner B trên cùng trình duyệt | Danh sách `registrations` của Learner A biến mất ngay lập tức; nếu có bản ghi cũ trong `localStorage`, `SavedDrawer` chỉ hiện thông báo read-only. |
| E2E-05 | Learner A mở xem chi tiết phiếu | Không thấy `staffNote` nội bộ (luôn `''`); không đọc được `/registrationInternalNotes/{regId}`. |
| E2E-06 | School Manager UEH mở Admin CMS | Chỉ thấy khóa/lead/ghi chú nội bộ của `ueh`; thử cập nhật khóa trường khác bị từ chối rõ ràng. |
| E2E-07 | Gửi AI Skill Gap không tích ô đồng ý | Nút gửi bị khóa hoặc server trả `HTTP 400` với thông báo rõ ràng; không gửi nội dung CV đi. |
| E2E-08 | Tải trực tiếp URL `/truong/ueh`, `/chuong-trinh/...`, `/sitemap.xml` | Mở đúng view, cập nhật `<title>`/`<meta>`; `/sitemap.xml` trả XML hợp lệ (trên deployment có Node `server.ts` hoặc serverless function). |
| E2E-09 | Ngắt mạng khi tải catalog / hủy phiếu | Hiện trạng thái lỗi + nút Thử lại (**không** hiện `0` khóa); hủy phiếu lỗi thì giữ nguyên phiếu trên UI. |
| E2E-10 | Admin mở tab **Đối soát dữ liệu** | Hiện rõ nguồn dữ liệu, thời điểm snapshot `Asia/Ho_Chi_Minh`, bảng breakdown loại trừ; khi không ở chế độ live Firestore hiện cảnh báo `"Chưa xác minh số lượng production"`. |
