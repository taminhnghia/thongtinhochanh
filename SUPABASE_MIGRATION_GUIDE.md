# Hướng dẫn Migration & Rollback: Firebase → Supabase (`v17.0.0-rc1`)

> Nguyên tắc an toàn: **Không xóa dữ liệu Firebase cũ (`ai-studio-thngtinhchnhchuy-64d7eafb-bd7a-4b83-b613-e850aac61493`).** Chạy dry-run trước, đối soát sau, chỉ chuyển traffic khi đã nghiệm thu staging.

---

## 1. Ánh xạ dữ liệu (Firestore → PostgreSQL)

| Nguồn Firestore | Bảng PostgreSQL (Supabase) | Ghi chú bảo mật / toàn vẹn |
| --- | --- | --- |
| Firebase Auth users | `auth.users` + `profiles` + `user_roles` | Trigger `on_auth_user_created` tự gán quyền thấp nhất (`learner`). Super Admin chỉ claim 1 lần qua `super_admin_bootstrap` với email đã xác minh. |
| `institutions` | `institutions` | Giữ nguyên `id`; tách rõ `is_demo`, `verification_status`. |
| `courses` | `courses` | Giữ nguyên `id` & `institution_id`; constraint bắt buộc URL nguồn `https://` khi `verified`. |
| `registrations` | `registrations` | Tách ghi chú nội bộ sang `registration_internal_notes` có RLS riêng. |
| `editorialPosts` | `editorial_posts` | Đọc công khai bài đã xuất bản; sửa/xóa chỉ `editor`/`super_admin`. |
| `courseReviews` | `course_reviews` | Kiểm soát sở hữu theo `user_id` và trạng thái kiểm duyệt. |
| `childProfiles` / `applicationShares` | `child_profiles` / `application_shares` | Chỉ phụ huynh sở hữu hoặc người được chia sẻ hợp lệ truy cập. |
| `partnerApplications` / `partnerSubscriptions` | `partner_applications` / `partner_subscriptions` | Tenant-scoped theo `institution_id`. |
| `educationBookings` / `resourceLocks` | `education_bookings` / `resource_locks` | Khóa chống đặt trùng nguyên tử theo slot tài nguyên. |
| `drivingPracticeBookings` | `driving_practice_bookings` | Trigger khóa bất biến `booking_kind`, `institution_id`, `handled_by_uid`, `handled_at`; lịch chính thức bắt buộc có `institution_id`. |
| `educationRequests` / `requestPrivateContacts` / `educationProposals` | `education_requests` / `request_private_contacts` / `education_proposals` | Tách tuyệt đối liên hệ riêng tư khỏi nhu cầu công khai. |
| `learningPassports` / `learningWalletItems` / `verificationRecords` | `learning_passports` / `learning_wallet_items` / `verification_records` | Cô lập dữ liệu theo `user_id`. |
| `featureFlags` | `feature_flags` | Toàn bộ 8 cờ thương mại khởi tạo `FALSE`. |
| `paymentOrders` / webhook ledger | `payment_orders` / `payment_webhook_events` | RPC `process_payos_webhook_event()` chỉ cấp quyền `service_role`; chống trùng idempotency & đối chiếu số tiền. |
| Firebase Storage | 4 buckets (`public-catalog`, `course-media`, `partner-documents`, `learner-private`) | Policy MIME allowlist, giới hạn 5MB/10MB, chống path traversal qua `buildSafeStoragePath`. |
| `auditLogs` | `audit_logs` | Append-only, không ghi secret/PII thừa. |

---

## 2. Chạy Dry-Run migration (không ghi DB)

Kiểm tra danh mục tham chiếu cục bộ (đọc-chỉ):

```bash
bun run migrate:supabase:dry-run
```

Nếu bạn có tệp JSON export từ Firestore thật (ví dụ `exports/firestore-export.json`):

```bash
bunx tsx scripts/migrateFirebaseToSupabase.ts --dry-run --input exports/firestore-export.json
```

Kiểm tra báo cáo:
- Số lượng `institutions` và `courses` khớp với nguồn.
- `orphan courses skip` = 0 (nếu > 0 phải xử lý khóa ngoại `institution_id` trước).
- Không có bản ghi `isDemo = true` lọt vào môi trường Production.
- Script **tự từ chối** `--seed-demo` khi `VITE_APP_ENV=production`.

---

## 3. Kế hoạch nạp dữ liệu thật & đối soát

1. Sao lưu snapshot toàn bộ Firestore và xuất JSON an toàn (lưu ngoài repo Git).
2. Áp dụng 3 migration SQL trên project Supabase Staging/Production (`ap-southeast-1`).
3. Đối chiếu số lượng dòng giữa JSON nguồn và các bảng PostgreSQL (`institutions`, `courses`, `registrations`, `education_bookings`, `driving_practice_bookings`).
4. Yêu cầu người dùng đổi mật khẩu qua luồng **Quên mật khẩu** hoặc đăng nhập Google khi chuyển hệ thống Auth lần đầu (Supabase không nhập thẳng hash mật khẩu nội bộ của Firebase).
5. Kiểm tra thủ công 4 vai trò: `learner`, `school_manager`, `editor`, `super_admin` (`taminhnghia.com@gmail.com`).

---

## 4. Phương án Rollback tức thì

1. **Rollback tầng ứng dụng (nhanh nhất — dưới 2 phút):**
   - Trên Vercel Environment Variables của `hochanh.asia`, đổi:
     `VITE_BACKEND_PROVIDER="firebase"`
   - Redeploy bản hiện tại. Toàn bộ code Firebase cũ (`src/firebase.ts`, `firestore.rules`, `firebase-applet-config.json`) vẫn còn nguyên và hoạt động bình thường.
2. **Rollback tầng PostgreSQL (nếu cần hoàn tác schema):**
   - Luôn tạo **backup snapshot** Supabase trước.
   - Chạy `supabase/rollback/20261229000000_v17_rollback_down.sql` theo hướng dẫn an toàn trong file (chỉ dùng khi đã xác nhận không mất dữ liệu phát sinh mới).
