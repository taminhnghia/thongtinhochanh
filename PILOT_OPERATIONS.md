# Pilot Operations Guide — Học Hành Asia (`v10.0.0-rc1`)

## 1. Công cụ quản trị pilot (`AdminCms.tsx → pilot_ops`)
Thành phần **`src/components/PilotOperationsPanel.tsx`** (chỉ hiển thị cho `super_admin` và `editor`) cung cấp:
- **Chỉ số pilot thực tế** (`computePilotKpis`): đối tác đã xác minh / chờ duyệt, khóa học xác minh / tham khảo, RFQ phản hồi / tổng (`N/A` khi mẫu số bằng 0), booking xác nhận / hoàn thành, và số lỗi đồng bộ + sự cố. **Không có KPI giả.**
- **Mục tiêu kế hoạch pilot đề xuất (`PILOT_PLAN_TARGETS` — gắn rõ `isAchieved: false`, CHƯA đạt):**
  - `30` đơn vị đào tạo xác minh (thực tế hiện tại: `0`)
  - `150` khóa học xác minh (thực tế hiện tại: `0`)
  - `500` người dùng pilot (chưa đo trên production)
  - `100` RFQ thật (chưa ghi nhận pilot thực tế)
- **6 ngành trọng tâm (`SIX_CORE_VERTICALS`):** Driving, Vocational, Professional, Language, Digital, Corporate (ánh xạ trên **`HH01–HH16`**).
- **8 hạng mục thương mại hóa (`COMMERCIAL_TIER_BLUEPRINT`):** hiển thị rõ toàn bộ đang bị khóa **`enabled: false`** (`livePaymentsEnabled: false`, chi tiết xem `COMMERCIAL_ACTIVATION_CHECKLIST.md`).
- **Đối soát Master Data, nhật ký sự cố `INC-*`, kiểm kê 16 module & xuất CSV/JSON** (gắn tag `v10.0.0-rc1`).

## 2. Quy trình vận hành sự cố & Rollback
1. **Phát hiện sự cố**: kiểm tra `/api/health` (`status: "ok"`, `version: "v10.0.0-rc1"`, `requestId`, `aiConfigured`, `livePaymentsEnabled: false`, `rateLimiterMode`) và đối chiếu `X-Request-Id` trong structured JSON logs của Express/Vercel.
2. **Sự cố ghi dữ liệu Connected Mode**: hệ thống giữ nguyên `mode: 'connected'`, trả `ok: false`, `errorCode` (`OFFLINE`, `PERMISSION_DENIED`, `CONFLICT_RESOURCE_SLOT`, `BOOKING_EXPIRED`, `CAPACITY_EXCEEDED`, `RESOURCE_UNAVAILABLE`) và **không âm thầm chuyển sang Sandbox**.
3. **Rollback an toàn**:
   - **Dữ liệu nhập thử:** hoàn tác ngay từ bản chụp `IMP-*` trong `DataQualityCenterPanel.tsx`.
   - **Triển khai Vercel:** dùng **Instant Rollback** trong Vercel Dashboard nếu bản build mới có sự cố.
   - **Firestore Rules:** khôi phục bản `firestore.rules` đã qua emulator test và deploy lại có kiểm soát.
   - **8 cờ thương mại hóa** luôn giữ `false` trong suốt giai đoạn pilot.
