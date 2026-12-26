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
import { useLanguage } from '../i18n/LanguageContext';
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
import {
  addDaysVnIsoDate,
  formatVnDisplayDate,
  getTodayVnIsoDate,
  isValidFutureOrTodayVnDate,
} from '../utils/vnDateTime';

interface EducationBookingEnginePanelProps {
  userUid: string | null;
  managedInstitutionId?: string | null;
  defaultInstitutionId?: string;
  defaultInstitutionName?: string;
  defaultBookingType?: UnifiedBookingType;
  defaultResourceType?: BookingResourceType;
  heading?: string;
}

const BOOKING_TYPE_LABELS: Record<UnifiedBookingType, { vi: string; en: string }> = {
  consultation: { vi: 'Đặt lịch tư vấn', en: 'Consultation' },
  trial_class: { vi: 'Đặt lịch học thử', en: 'Trial class' },
  individual_class: { vi: 'Học cá nhân 1-1', en: '1-on-1 lesson' },
  group_class: { vi: 'Học nhóm', en: 'Group class' },
  driving_practice: { vi: 'Thực hành lái xe', en: 'Driving practice' },
  vocational_practice: { vi: 'Thực hành nghề tại xưởng', en: 'Vocational lab practice' },
  workshop: { vi: 'Chuyên đề trải nghiệm', en: 'Hands-on session' },
  campus_visit: { vi: 'Tham quan trường', en: 'Campus visit' },
  entrance_interview: { vi: 'Phỏng vấn đầu vào', en: 'Entrance interview' },
  aptitude_test: { vi: 'Kiểm tra năng lực', en: 'Placement test' },
};

const RESOURCE_TYPE_LABELS: Record<BookingResourceType, { vi: string; en: string }> = {
  instructor: { vi: 'Giảng viên', en: 'Instructor' },
  teacher: { vi: 'Giáo viên', en: 'Teacher' },
  classroom: { vi: 'Phòng học', en: 'Classroom' },
  practice_lab: { vi: 'Phòng thực hành / xưởng', en: 'Practice lab' },
  driving_vehicle: { vi: 'Xe tập lái', en: 'Training vehicle' },
  equipment: { vi: 'Thiết bị chuyên dụng', en: 'Equipment' },
  seat_pool: { vi: 'Số lượng chỗ học', en: 'Seat pool' },
};

const STATUS_LABELS: Record<UnifiedBookingStatus, { vi: string; en: string; cls: string }> = {
  requested: { vi: 'Chờ xác nhận', en: 'Requested', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  confirmed: { vi: 'Đã xác nhận', en: 'Confirmed', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  rescheduled: { vi: 'Đã đổi lịch', en: 'Rescheduled', cls: 'bg-blue-50 text-[#0B3B8C] border-blue-200' },
  cancelled: { vi: 'Đã hủy', en: 'Cancelled', cls: 'bg-slate-100 text-[#64748B] border-slate-200' },
  completed: { vi: 'Hoàn thành', en: 'Completed', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
};

export default function EducationBookingEnginePanel({
  userUid,
  managedInstitutionId,
  defaultInstitutionId = 'general_center',
  defaultInstitutionName,
  defaultBookingType = 'consultation',
  defaultResourceType = 'instructor',
  heading,
}: EducationBookingEnginePanelProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [bookings, setBookings] = useState<EducationBookingRecord[]>([]);
  const [mode, setMode] = useState<StorageMode>('sandbox');
  const [syncStatus, setSyncStatus] = useState<DataSyncStatus>('idle');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const [institutionId, setInstitutionId] = useState(managedInstitutionId || defaultInstitutionId);
  const [institutionName, setInstitutionName] = useState(
    defaultInstitutionName || (isEn ? 'Partner training center' : 'Trung tâm đào tạo đối tác')
  );
  const [bookingType, setBookingType] = useState<UnifiedBookingType>(defaultBookingType);
  const [resourceType, setResourceType] = useState<BookingResourceType>(defaultResourceType);
  const [resourceId, setResourceId] = useState('res_01');
  const [resourceLabel, setResourceLabel] = useState(
    isEn ? 'Standard resource slot' : 'Khung tài nguyên tiêu chuẩn'
  );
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
      setFeedback({
        type: 'err',
        text: isEn
          ? 'Please choose today or a future date (Vietnam timezone GMT+7).'
          : 'Vui lòng chọn ngày từ hôm nay trở đi theo múi giờ Việt Nam.',
      });
      return;
    }
    if (!resourceId.trim() || !institutionId.trim()) {
      setFeedback({
        type: 'err',
        text: isEn
          ? 'Please enter both institution ID and resource ID.'
          : 'Vui lòng nhập mã đơn vị và mã tài nguyên cần đặt.',
      });
      return;
    }
    setSyncStatus('pending');
    const res = await createTransactionalBookingRepo(userUid, {
      institutionId: institutionId.trim().replace(/[^a-zA-Z0-9_-]/g, '_'),
      institutionName: institutionName.trim() || (isEn ? 'Training provider' : 'Đơn vị đào tạo'),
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
            {heading ||
              (isEn
                ? 'Unified Booking & Resource Conflict Guard'
                : 'Đặt lịch thống nhất & Kiểm tra xung đột tài nguyên')}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isEn
              ? 'Supports 10 booking types & 7 resource types with atomic Firestore transaction locks (resourceLocks).'
              : 'Hỗ trợ 10 loại lịch hẹn & 7 loại tài nguyên. Kiểm tra trùng lịch nguyên tử bằng giao dịch Firestore (resourceLocks).'}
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
            {mode === 'connected'
              ? isEn
                ? 'Connected · Firestore'
                : 'Đã kết nối · Firestore'
              : isEn
              ? 'Local demo mode (unlocked)'
              : 'Chế độ thử cục bộ (chưa khóa tài nguyên)'}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'loading' ? 'animate-spin' : ''}`} />
            {isEn ? 'Reload' : 'Tải lại'}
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

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0]"
      >
        <label className="block font-medium text-[#334155]">
          {isEn ? 'Booking type' : 'Loại lịch hẹn'}
          <select
            value={bookingType}
            onChange={(e) => setBookingType(e.target.value as UnifiedBookingType)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          >
            {(Object.entries(BOOKING_TYPE_LABELS) as Array<[UnifiedBookingType, { vi: string; en: string }]>).map(
              ([k, label]) => (
                <option key={k} value={k}>
                  {isEn ? label.en : label.vi}
                </option>
              )
            )}
          </select>
        </label>
        <label className="block font-medium text-[#334155]">
          {isEn ? 'Resource type' : 'Tài nguyên cần đặt'}
          <select
            value={resourceType}
            onChange={(e) => setResourceType(e.target.value as BookingResourceType)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          >
            {(Object.entries(RESOURCE_TYPE_LABELS) as Array<[BookingResourceType, { vi: string; en: string }]>).map(
              ([k, label]) => (
                <option key={k} value={k}>
                  {isEn ? label.en : label.vi}
                </option>
              )
            )}
          </select>
        </label>
        <label className="block font-medium text-[#334155]">
          {isEn ? 'Resource ID (car/room/staff)' : 'Mã tài nguyên (xe/phòng/GV)'}
          <input
            type="text"
            value={resourceId}
            onChange={(e) => setResourceId(e.target.value)}
            placeholder={isEn ? 'e.g. car_b2_05' : 'Ví dụ: xe_b2_05'}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white font-mono"
            required
          />
        </label>
        <label className="block font-medium text-[#334155]">
          {isEn ? 'Resource label' : 'Tên hiển thị tài nguyên'}
          <input
            type="text"
            value={resourceLabel}
            onChange={(e) => setResourceLabel(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          />
        </label>
        <label className="block font-medium text-[#334155]">
          {isEn ? 'Institution ID' : 'Mã đơn vị đào tạo'}
          <input
            type="text"
            value={institutionId}
            onChange={(e) => setInstitutionId(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white font-mono"
            required
          />
        </label>
        <label className="block font-medium text-[#334155]">
          {isEn ? 'Institution name' : 'Tên cơ sở đào tạo'}
          <input
            type="text"
            value={institutionName}
            onChange={(e) => setInstitutionName(e.target.value)}
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          />
        </label>
        <label className="block font-medium text-[#334155]">
          {isEn ? 'Date (GMT+7)' : 'Ngày (giờ VN)'}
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
          {isEn ? 'Time slot' : 'Khung giờ'}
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
          {isEn ? 'Seats' : 'Số chỗ'}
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
          {isEn ? 'Booking note' : 'Ghi chú đặt lịch'}
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isEn
                ? 'Specific request for the coordinator...'
                : 'Yêu cầu cụ thể gửi tới bộ phận điều phối...'
            }
            className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white"
          />
        </label>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={syncStatus === 'pending'}
            className="w-full h-9 px-4 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white font-semibold disabled:opacity-60 cursor-pointer"
          >
            {syncStatus === 'pending'
              ? isEn
                ? 'Checking slot…'
                : 'Đang kiểm tra lịch…'
              : isEn
              ? 'Submit booking request'
              : 'Gửi yêu cầu đặt lịch'}
          </button>
        </div>
      </form>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <span className="font-semibold text-[#0F172A]">
            {isEn ? 'Bookings' : 'Danh sách lịch đặt'} ({bookings.length})
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0B3B8C]" />
            {isEn
              ? 'Only the managing institution can confirm official slots'
              : 'Chỉ đơn vị quản lý mới xác nhận lịch chính thức'}
          </span>
        </div>
        {bookings.length === 0 ? (
          <p className="text-xs text-[#64748B] py-4 text-center border border-dashed border-[#CBD5E1] rounded-lg">
            {isEn ? 'No booking requests yet.' : 'Chưa có yêu cầu đặt lịch nào.'}
          </p>
        ) : (
          <div className="divide-y divide-[#F1F5F9] border border-[#E2E8F0] rounded-lg">
            {bookings.map((b) => {
              const st = STATUS_LABELS[b.status];
              return (
                <div
                  key={b.id}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-[#0B3B8C]">{b.bookingCode}</span>
                      <strong className="text-[#0F172A]">
                        {isEn
                          ? BOOKING_TYPE_LABELS[b.bookingType].en
                          : BOOKING_TYPE_LABELS[b.bookingType].vi}
                      </strong>
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-medium ${st.cls}`}>
                        {isEn ? st.en : st.vi}
                      </span>
                      {b.storageMode === 'sandbox' && (
                        <span className="text-[11px] text-amber-800">
                          {isEn ? '(local)' : '(cục bộ)'}
                        </span>
                      )}
                    </div>
                    <div className="text-[#475569] flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatVnDisplayDate(b.date)} · {b.timeSlot}
                      </span>
                      <span>
                        ·{' '}
                        {isEn
                          ? RESOURCE_TYPE_LABELS[b.resourceType].en
                          : RESOURCE_TYPE_LABELS[b.resourceType].vi}
                        : {b.resourceLabel}
                      </span>
                      <span>· {b.institutionName}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {managedInstitutionId &&
                      managedInstitutionId === b.institutionId &&
                      b.status === 'requested' && (
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(b, 'confirmed')}
                          className="px-2.5 py-1 rounded bg-emerald-700 text-white font-medium cursor-pointer"
                        >
                          {isEn ? 'Confirm' : 'Xác nhận'}
                        </button>
                      )}
                    {managedInstitutionId &&
                      managedInstitutionId === b.institutionId &&
                      b.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(b, 'completed')}
                          className="px-2.5 py-1 rounded bg-[#0B3B8C] text-white font-medium cursor-pointer"
                        >
                          {isEn ? 'Complete' : 'Hoàn thành'}
                        </button>
                      )}
                    {b.status === 'requested' && b.storageMode === 'connected' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(b, 'cancelled')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#CBD5E1] text-[#475569] hover:text-[#DC2626] cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" />
                        {isEn ? 'Cancel' : 'Hủy'}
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
