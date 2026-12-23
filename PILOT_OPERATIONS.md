# Pilot Operations Guide — Học Hành Asia (`v9.0.0-rc1`)

## 1. Công cụ quản trị pilot (`AdminCms.tsx → pilot_ops`)
Thành phần **`src/components/PilotOperationsPanel.tsx`** (chỉ hiển thị cho `super_admin` và `editor`) cung cấp:
- **Chỉ số pilot thực tế** (tính bởi `src/utils/pilotMetrics.ts` → `computePilotKpis`): đối tác đã xác minh / chờ duyệt, khóa học xác minh / tham khảo, RFQ phản hồi / tổng (`N/A` khi mẫu số bằng 0), booking xác nhận / hoàn thành, và số lỗi đồng bộ + sự cố. **Không có KPI giả.**
- **Đối soát Master Data**: tổng số khóa học/đơn vị, tách bạch `verified` vs `reference`, số bản ghi thiếu `officialSourceUrl`, học phí, thời lượng, chứng chỉ.
- **Theo dõi lỗi & sự cố**: hiển thị trực tiếp lỗi từ Connected Mode (kèm `errorCode`), ghi nhận phản hồi/sự cố vận hành theo mã `INC-*` trong phiên quản trị.
- **Kiểm kê mức độ sẵn sàng module (V8.4)**: bảng 16 module phân loại `fully_connected`, `partially_connected`, `sandbox_only`, `blocked`.
- **Xuất báo cáo**: tải trực tiếp file **CSV** (`hochanh-pilot-kpi-YYYY-MM-DD.csv`) và **JSON** (`hochanh-pilot-report-YYYY-MM-DD.json`).

## 2. Quy trình vận hành sự cố & Rollback
1. **Phát hiện sự cố**: kiểm tra `/api/health` (`status: "ok"`, `version: "v9.0.0-rc1"`, `requestId`, `aiConfigured`, `livePaymentsEnabled: false`) và đối chiếu `X-Request-Id` trong structured JSON logs của Express/Vercel.
2. **Sự cố ghi dữ liệu Connected Mode**: hệ thống giữ nguyên `mode: 'connected'`, trả `ok: false`, `errorCode` (`OFFLINE`, `PERMISSION_DENIED`, `CONFLICT_RESOURCE_SLOT`, `BOOKING_EXPIRED`, `CAPACITY_EXCEEDED`, `RESOURCE_UNAVAILABLE`) và **không âm thầm chuyển sang Sandbox**.
3. **Rollback an toàn**:
   - Không chạy migration phá hủy dữ liệu.
   - Khi có lỗi bản build mới trên Vercel, thực hiện **Instant Rollback** về deployment trước đó trong Vercel Dashboard.
   - Khi phát hiện lỗi rules, khôi phục bản `firestore.rules` đã qua emulator test và deploy lại có kiểm soát.
   - **8 cờ thương mại hóa** luôn giữ `false` trong suốt giai đoạn pilot.
