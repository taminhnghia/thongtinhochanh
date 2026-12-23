import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  createTransactionalBookingRepo,
  loadEducationBookingsRepo,
  updateBookingStatusRepo,
} from '../services/connectedMarketplaceService';
import type {
  BookingResourceType,
  DataSyncStatus,
  EducationBookingRecord,
  StorageMode,
  UnifiedBookingStatus,
  UnifiedBookingType,
} from '../types/v8Types';
import { addDaysVnIsoDate, formatVnDisplayDate, getTodayVnIsoDate, isValidFutureOrTodayVnDate } from '../utils/vnDateTime';

interface EducationBookingEnginePanelProps {
  userUid: string | null;
  managedInstitutionId?: string | null;
  defaultInstitutionId?: string;
  defaultInstitutionName?: string;
  defaultBookingType?: UnifiedBookingType;
  defaultResourceType?: BookingResourceType;
  heading?: string;
}

const BOOKING_TYPE_LABELS: Record<UnifiedBookingType, string> = {
  consultation: 'Đặt lịch tư vấn',
  trial_class: 'Đặt lịch học thử',
  individual_class: 'Học cá nhân 1-1',
  group_class: 'Học nhóm',
  driving_practice: 'Thực hành lái xe',
  vocational_practice: 'Thực hành nghề tại xưởng',
  workshop: 'Workshop trải nghiệm',
  campus_visit: 'Tham quan trường',
  entrance_interview: 'Phỏng vấn đầu vào',
  aptitude_test: 'Kiểm tra năng lực',
};

const RESOURCE_TYPE_LABELS: Record<BookingResourceType, string> = {
  instructor: 'Giảng viên',
  teacher: 'Giáo viên',
  classroom: 'Phòng học',
  practice_lab: 'Phòng thực hành / xưởng',
  driving_vehicle: 'Xe tập lái',
  equipment: 'Thiết bị chuyên dụng',
  seat_pool: 'Số lượng chỗ học',
};

const STATUS_LABELS: Record<UnifiedBookingStatus, { label: string; cls: string }> = {
  requested: { label: 'Chờ xác nhận', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { label: 'Đã xác nhận', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rescheduled: { label: 'Đã đổi lịch', cls: 'bg-blue-50 text-[#0B3B8C] border-blue-200' },
  cancelled: { label: 'Đã hủy', cls: 'bg-slate-100 text-[#64748B] border-slate-200' },
  completed: { label: 'Hoàn thành', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
};

export default function EducationBookingEnginePanel({
  userUid,
  managedInstitutionId,
  defaultInstitutionId = 'general_center',
  defaultInstitutionName = 'Trung tâm đào tạo đối tác',
  defaultBookingType = 'consultation',
  defaultResourceType = 'instructor',
  heading = 'Đặt lịch thống nhất & Kiểm tra xung đột tài nguyên',
}: EducationBookingEnginePanelProps) {
  const [bookings, setBookings] = useState<EducationBookingRecord[]>([]);
  const [mode, setMode] = useState<StorageMode>('sandbox');
  const [syncStatus, setSyncStatus] = useState<DataSyncStatus>('idle');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const [institutionId, setInstitutionId] = useState(managedInstitutionId || defaultInstitutionId);
  const [institutionName, setInstitutionName] = useState(defaultInstitutionName);
  const [bookingType, setBookingType] = useState<UnifiedBookingType>(defaultBookingType);
  const [resourceType, setResourceType] = useState<BookingResourceType>(defaultResourceType);
  const [resourceId, setResourceId] = useState('res_01');
  const [resourceLabel, setResourceLabel] = useState('Khung tài nguyên tiêu chuẩn');
  const [date, setDate] = useState(() => addDaysVnIsoDate(2));
  const [timeSlot, setTimeSlot] = useState('09:00 – 11:00');
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [note, setNote] = useState('');

  const refresh = useCallback(async () => {
    setSyncStatus('loading');
    const res = await loadEducationBookingsRepo(userUid, managedInstitutionId);
    setBookings(res.data);
    setMode(res.mode);
    setSyncStatus(res.status);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.message });
    }
  }, [userUid, managedInstitutionId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidFutureOrTodayVnDate(date)) {
      setFeedback({ type: 'err', text: 'Vui lòng chọn ngày từ hôm nay trở đi theo múi giờ Việt Nam.' });
      return;
    }
    if (!resourceId.trim() || !institutionId.trim()) {
      setFeedback({ type: 'err', text: 'Vui lòng nhập mã đơn vị và mã tài nguyên cần đặt.' });
      return;
    }
    setSyncStatus('pending');
    const res = await createTransactionalBookingRepo(userUid, {
      institutionId: institutionId.trim().replace(/[^a-zA-Z0-9_-]/g, '_'),
      institutionName: institutionName.trim() || 'Đơn vị đào tạo',
      bookingType,
      resourceType,
      resourceId: resourceId.trim(),
      resourceLabel: resourceLabel.trim() || resourceId.trim(),
      date,
      timeSlot,
      seatsRequested: Math.max(1, Math.min(200, Number(seatsRequested) || 1)),
      note: note.trim().slice(0, 300),
    });
    setMode(res.mode);
    setSyncStatus(res.status);
    if (res.ok && res.data) {
      setBookings((prev) => [res.data!, ...prev]);
      setNote('');
      setFeedback({
        type: res.mode === 'connected' ? 'ok' : 'warn',
        text: res.message,
      });
    } else {
      setFeedback({ type: 'err', text: res.message });
    }
  };

  const handleStatusChange = async (b: EducationBookingRecord, next: UnifiedBookingStatus) => {
    setSyncStatus('pending');
    const res = await updateBookingStatusRepo(b, next);
    setSyncStatus(res.status);
    if (res.ok) {
      setBookings((prev) => prev.map((item) => (item.id === b.id ? { ...item, status: next } : item)));
      setFeedback({ type: 'ok', text: res.message });
    } else {
      setFeedback({ type: 'err', text: res.message });
    }
  };

  return (
    <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div>
          <h3 className="font-serif text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#0B3B8C]" />
            {heading}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Hỗ trợ 10 loại lịch hẹn &amp; 7 loại tài nguyên. Kiểm tra trùng lịch nguyên tử bằng Firestore transaction (resourceLocks).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] font-semibold px-2.5 py-1 rounded border ${
              mode === 'connected'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-900 border-amber-200'
            }`}
          >
            {mode === 'connected' ? 'Connected Mode · Firestore' : 'Sandbox cục bộ (chưa khóa tài nguyên)'}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'loading' ? 'animate-spin' : ''}`} />
            Tải lại
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2 text-xs px-3 py-2.5 rounded-lg border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'warn'
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0]">
        <label className="block font-medium text-[#334155]">
          Loại lịch hẹn
          <select
            value={bookingType}
            onChange={(e) => setBookingType(e.target.value as UnifiedBookingType)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          >
            {(Object.entries(BOOKING_TYPE_LABELS) as Array<[UnifiedBookingType, string]>).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block font-medium text-[#334155]">
          Tài nguyên cần đặt
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as BookingResourceType)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          >
            {(Object.entries(RESOURCE_TYPE_LABELS) as Array<[BookingResourceType, string]>).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="block font-medium text-[#334155]">
          Mã tài nguyên (xe/phòng/GV)
          <input
            type="text"
            value={resourceId}
            onChange={(e) => setResourceId(e.target.value)}
            placeholder="Ví dụ: xe_b2_05"
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white font-mono"
            required
          />
        </label>
        <label className="block font-medium text-[#334155]">
          Tên hiển thị tài nguyên
          <input
            type="text"
            value={resourceLabel}
            onChange={(e) => setResourceLabel(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          />
        </label>
        <label className="block font-medium text-[#334155]">
          Mã đơn vị đào tạo
          <input
            type="text"
            value={institutionId}
            onChange={(e) => setInstitutionId(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white font-mono"
            required
          />
        </label>
        <label className="block font-medium text-[#334155]">
          Tên cơ sở đào tạo
          <input
            type="text"
            value={institutionName}
            onChange={(e) => setInstitutionName(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          />
        </label>
        <label className="block font-medium text-[#334155]">
          Ngày (giờ VN)
          <input
            type="date"
            min={getTodayVnIsoDate()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
            required
          />
        </label>
        <label className="block font-medium text-[#334155]">
          Khung giờ
          <select
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          >
            <option>07:30 – 09:30</option>
            <option>09:00 – 11:00</option>
            <option>13:30 – 15:30</option>
            <option>15:30 – 17:30</option>
            <option>18:30 – 20:30</option>
          </select>
        </label>
        <label className="block font-medium text-[#334155]">
          Số chỗ
          <input
            type="number"
            min={1}
            max={200}
            value={seatsRequested}
            onChange={(e) => setSeatsRequested(Number(e.target.value) || 1)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white font-mono"
          />
        </label>
        <label className="block font-medium text-[#334155] sm:col-span-2">
          Ghi chú đặt lịch
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Yêu cầu cụ thể gửi tới bộ phận điều phối..."
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={syncStatus === 'pending'}
            className="w-full h-9 px-4 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white font-semibold disabled:opacity-60 cursor-pointer"
          >
            {syncStatus === 'pending' ? 'Đang kiểm tra lịch…' : 'Gửi yêu cầu đặt lịch'}
          </button>
        </div>
      </form>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[#475569]">
          <span className="font-semibold text-[#0F172A]">
            Danh sách lịch đặt ({bookings.length})
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0B3B8C]" />
            Chỉ đơn vị quản lý mới xác nhận lịch chính thức
          </span>
        </div>
        {bookings.length === 0 ? (
          <p className="text-xs text-[#64748B] py-4 text-center border border-dashed border-[#CBD5E1] rounded-lg">
            Chưa có yêu cầu đặt lịch nào.
          </p>
        ) : (
          <div className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-lg">
            {bookings.map((b) => {
              const st = STATUS_LABELS[b.status];
              return (
                <div key={b.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-[#0B3B8C]">{b.bookingCode}</span>
                      <strong className="text-[#0F172A]">{BOOKING_TYPE_LABELS[b.bookingType]}</strong>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-medium ${st.cls}`}>
                        {st.label}
                      </span>
                      {b.storageMode === 'sandbox' && (
                        <span className="text-[11px] text-amber-800">(cục bộ)</span>
                      )}
                    </div>
                    <div className="text-[#475569] flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatVnDisplayDate(b.date)} · {b.timeSlot}
                      </span>
                      <span>· {RESOURCE_TYPE_LABELS[b.resourceType]}: {b.resourceLabel}</span>
                      <span>· {b.institutionName}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {managedInstitutionId && managedInstitutionId === b.institutionId && b.status === 'requested' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(b, 'confirmed')}
                        className="px-2.5 py-1 rounded bg-emerald-700 text-white font-medium cursor-pointer"
                      >
                        Xác nhận
                      </button>
                    )}
                    {managedInstitutionId && managedInstitutionId === b.institutionId && b.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(b, 'completed')}
                        className="px-2.5 py-1 rounded bg-[#0B3B8C] text-white font-medium cursor-pointer"
                      >
                        Hoàn thành
                      </button>
                    )}
                    {b.status === 'requested' && b.storageMode === 'connected' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(b, 'cancelled')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#CBD5E1] text-[#475569] hover:text-[#DC2626] cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" />
                        Hủy
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
