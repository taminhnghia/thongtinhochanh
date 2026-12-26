import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  FileText,
  Pencil,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DRIVING_LICENSE_CLASSES,
  DRIVING_PRACTICE_QUESTIONS,
  DRIVING_SIMULATION_SCENARIOS,
} from '../data/v6EcosystemData';
import { CourseWithDistance } from './CourseBoard';
import { DrivingPracticeBooking, Institution } from '../types/education';
import { useLanguage } from '../i18n/LanguageContext';
import { formatVnd } from '../utils/distance';
import { downloadCustomIcs } from '../utils/exportTools';
import { readScopedStorage, writeScopedStorage } from '../utils/accountStorage';
import { addDaysVnIsoDate, formatVnDisplayDate, getTodayVnIsoDate, isValidFutureOrTodayVnDate } from '../utils/vnDateTime';
import type { BookingKind } from '../types/v7Types';
import { AsyncSessionEpoch } from '../utils/submissionGuard';
import {
  deleteDrivingPracticeConnectedRepo,
  loadDrivingPracticeConnectedRepo,
  saveDrivingPracticeConnectedRepo,
  updateDrivingPracticeConnectedRepo,
} from '../services/connectedMarketplaceService';

interface DrivingAcademyHubProps {
  allCourses: CourseWithDistance[];
  institutions?: Institution[];
  userUid: string | null;
  onBackToPortal: () => void;
  onSelectCourse: (course: CourseWithDistance) => void;
  onOpenAiNavigator: (presetGoal?: string) => void;
}

type DrivingTab = 'licenses' | 'theory' | 'simulation' | 'practice' | 'centers';
const PRACTICE_KEY = 'hha_v6_driving_practice_v1';

export default function DrivingAcademyHub({
  allCourses,
  institutions = [],
  userUid,
  onBackToPortal,
  onSelectCourse,
  onOpenAiNavigator,
}: DrivingAcademyHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<DrivingTab>('licenses');
  const [selectedCode, setSelectedCode] = useState<string>('B');
  const [vehicleFilter, setVehicleFilter] = useState<'all' | 'Xe máy' | 'Ô tô' | 'Nâng hạng / Xe tải'>('all');

  // Theory quiz state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Hazard simulation state
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [simRunning, setSimRunning] = useState(false);
  const [simElapsed, setSimElapsed] = useState(0);
  const [simResult, setSimResult] = useState<{ score: number; label: string; timeSec: number } | null>(null);
  const simTimerRef = useRef<number | null>(null);

  // Practice bookings (UID-scoped + Firestore cross-device reload with account-switch epoch guard)
  type ExtendedBooking = DrivingPracticeBooking & {
    bookingKind?: BookingKind;
    instructorName?: string;
    vehicleLabel?: string;
  };
  const [bookings, setBookings] = useState<ExtendedBooking[]>([]);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceLoadError, setPracticeLoadError] = useState<string | null>(null);
  const [practiceSubmitting, setPracticeSubmitting] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [practiceDate, setPracticeDate] = useState(() => addDaysVnIsoDate(3));
  const [practiceSlot, setPracticeSlot] = useState('07:30 – 09:30');
  const [practiceHours, setPracticeHours] = useState(2);
  const [practiceCenter, setPracticeCenter] = useState('');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState('');
  const [practiceInstructor, setPracticeInstructor] = useState('');
  const [practiceVehicle, setPracticeVehicle] = useState('Xe tập lái số tự động / số sàn (xác nhận với trung tâm)');
  const [practiceKind, setPracticeKind] = useState<'self_plan' | 'booking_request'>('self_plan');
  const [practiceNote, setPracticeNote] = useState('');
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [practiceSyncNotice, setPracticeSyncNotice] = useState<string | null>(null);
  const inFlightPracticeRef = useRef(false);
  const sessionEpochRef = useRef(new AsyncSessionEpoch());

  const persistBookings = useCallback(
    (next: ExtendedBooking[]) => {
      setBookings(next);
      if (userUid) {
        writeScopedStorage(
          typeof window !== 'undefined' ? window.localStorage : null,
          PRACTICE_KEY,
          userUid,
          next
        );
      }
    },
    [userUid]
  );

  const reloadPracticeBookings = useCallback(async () => {
    const token = sessionEpochRef.current.advance();
    if (!userUid) {
      setBookings([]);
      setPracticeLoadError(null);
      setPracticeLoading(false);
      return;
    }
    const localStored = readScopedStorage<ExtendedBooking[]>(
      typeof window !== 'undefined' ? window.localStorage : null,
      PRACTICE_KEY,
      userUid,
      []
    );
    if (sessionEpochRef.current.isCurrent(token)) {
      setBookings(Array.isArray(localStored) ? localStored : []);
    }
    setPracticeLoading(true);
    setPracticeLoadError(null);
    const res = await loadDrivingPracticeConnectedRepo(userUid);
    if (!sessionEpochRef.current.isCurrent(token)) return;
    setPracticeLoading(false);
    if (res.mode === 'sandbox') {
      return;
    }
    if (!res.ok) {
      setPracticeLoadError(`${res.message}${res.requestId ? ` (${res.requestId})` : ''}`);
      return;
    }
    if (res.data.length > 0 || !Array.isArray(localStored) || localStored.length === 0) {
      persistBookings(res.data);
    } else {
      // Merge server records while keeping local unsynced drafts visible without pushing silently
      const serverIds = new Set(res.data.map((r) => r.id));
      const localOnly = localStored.filter((item) => !serverIds.has(item.id));
      setBookings([...res.data, ...localOnly]);
    }
    setPracticeSyncNotice(res.message);
  }, [userUid, persistBookings]);

  useEffect(() => {
    setEditingBookingId(null);
    void reloadPracticeBookings();
  }, [reloadPracticeBookings]);

  useEffect(() => {
    return () => {
      if (simTimerRef.current !== null) window.clearInterval(simTimerRef.current);
    };
  }, []);

  const filteredLicenses = useMemo(
    () =>
      vehicleFilter === 'all'
        ? DRIVING_LICENSE_CLASSES
        : DRIVING_LICENSE_CLASSES.filter((l) => l.vehicleGroup === vehicleFilter),
    [vehicleFilter]
  );

  const selectedLicense =
    DRIVING_LICENSE_CLASSES.find((l) => l.code === selectedCode) || DRIVING_LICENSE_CLASSES[0];

  const extraFeesTotal = selectedLicense.extraFeesRefVnd.reduce((s, f) => s + f.estimateVnd, 0);

  const drivingRelatedCourses = useMemo(
    () =>
      allCourses.filter((c) => {
        const text = `${c.title} ${c.summary} ${c.subcategory}`.toLowerCase();
        return text.includes('lái xe') || text.includes('bằng lái') || text.includes('ô tô') || text.includes('gplx');
      }),
    [allCourses]
  );

  // Ordered candidate institutions for official driving booking requests (driving-related first).
  const bookingCenterOptions = useMemo(() => {
    const drivingInstIds = new Set(drivingRelatedCourses.map((c) => c.institutionId));
    const map = new Map<string, Institution>();
    institutions.forEach((inst) => map.set(inst.id, inst));
    drivingRelatedCourses.forEach((c) => {
      if (c.institution && !map.has(c.institution.id)) {
        map.set(c.institution.id, c.institution);
      }
    });
    return Array.from(map.values()).sort((a, b) => {
      const aDrv = drivingInstIds.has(a.id) || /lái xe|giao thông|sát hạch/i.test(`${a.name} ${a.shortName}`);
      const bDrv = drivingInstIds.has(b.id) || /lái xe|giao thông|sát hạch/i.test(`${b.name} ${b.shortName}`);
      if (aDrv !== bDrv) return aDrv ? -1 : 1;
      if (Boolean(a.verified) !== Boolean(b.verified)) return a.verified ? -1 : 1;
      return a.name.localeCompare(b.name, 'vi');
    });
  }, [institutions, drivingRelatedCourses]);

  const activeScenario = DRIVING_SIMULATION_SCENARIOS[scenarioIdx] || DRIVING_SIMULATION_SCENARIOS[0];

  const startSimulation = () => {
    if (simTimerRef.current !== null) window.clearInterval(simTimerRef.current);
    setSimResult(null);
    setSimElapsed(0);
    setSimRunning(true);
    const startMs = Date.now();
    simTimerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startMs) / 1000;
      if (elapsed >= activeScenario.durationSec) {
        if (simTimerRef.current !== null) window.clearInterval(simTimerRef.current);
        setSimRunning(false);
        setSimElapsed(activeScenario.durationSec);
        setSimResult({ score: 0, label: 'Chưa bấm phanh phản xạ trong khung thời gian', timeSec: activeScenario.durationSec });
      } else {
        setSimElapsed(elapsed);
      }
    }, 80);
  };

  const triggerBrakeReaction = () => {
    if (!simRunning) return;
    if (simTimerRef.current !== null) window.clearInterval(simTimerRef.current);
    setSimRunning(false);
    const t = Math.round(simElapsed * 10) / 10;
    const { optimalWindowStartSec: s, optimalWindowEndSec: e } = activeScenario;
    if (t >= s && t <= e) {
      const norm = (t - s) / Math.max(0.1, e - s);
      const score = norm <= 0.45 ? 5 : norm <= 0.75 ? 4 : 3;
      setSimResult({ score, label: 'Phản xạ đúng thời điểm quan sát nguy hiểm', timeSec: t });
    } else if (t < s) {
      setSimResult({ score: 0, label: 'Phản xạ quá sớm (tình huống chưa xuất hiện)', timeSec: t });
    } else {
      setSimResult({ score: 1, label: 'Phản xạ trễ — cần giảm tốc sớm hơn', timeSec: t });
    }
  };

  const resetPracticeForm = () => {
    setEditingBookingId(null);
    setPracticeDate(addDaysVnIsoDate(3));
    setPracticeSlot('07:30 – 09:30');
    setPracticeHours(2);
    setPracticeCenter('');
    setSelectedInstitutionId('');
    setPracticeInstructor('');
    setPracticeVehicle('Xe tập lái số tự động / số sàn (xác nhận với trung tâm)');
    setPracticeKind('self_plan');
    setPracticeNote('');
    setPracticeError(null);
  };

  const handleStartEditBooking = (b: ExtendedBooking) => {
    setEditingBookingId(b.id);
    setSelectedCode(b.licenseCode);
    setPracticeDate(b.date);
    setPracticeSlot(b.timeSlot);
    setPracticeHours(b.hours);
    setPracticeCenter(b.centerName === 'Chưa chọn cơ sở cụ thể' ? '' : b.centerName);
    setSelectedInstitutionId(b.institutionId || '');
    setPracticeInstructor(b.instructorName || '');
    setPracticeVehicle(b.vehicleLabel || 'Xe tập lái số tự động / số sàn (xác nhận với trung tâm)');
    setPracticeKind(b.bookingKind === 'booking_request' ? 'booking_request' : 'self_plan');
    setPracticeNote(b.instructorNote || '');
    setPracticeError(null);
  };

  const handleAddBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (inFlightPracticeRef.current) return;
    if (!isValidFutureOrTodayVnDate(practiceDate)) {
      setPracticeError(`Vui lòng chọn ngày từ hôm nay trở đi (${formatVnDisplayDate(getTodayVnIsoDate())}, giờ Việt Nam).`);
      return;
    }
    const chosenInstitution =
      !editingBookingId && practiceKind === 'booking_request'
        ? bookingCenterOptions.find((inst) => inst.id === selectedInstitutionId)
        : undefined;
    if (!editingBookingId && practiceKind === 'booking_request' && !chosenInstitution) {
      setPracticeError(
        'Vui lòng chọn một trung tâm đào tạo hợp lệ trước khi gửi yêu cầu đặt lịch chính thức.'
      );
      return;
    }
    inFlightPracticeRef.current = true;
    setPracticeSubmitting(true);
    setPracticeError(null);

    try {
      const normalizedHours = Math.max(1, Math.min(8, Number(practiceHours) || 1));
      const normalizedCenter = chosenInstitution
        ? chosenInstitution.name
        : practiceCenter.trim() || 'Chưa chọn cơ sở cụ thể';
      const normalizedInstitutionId = chosenInstitution?.id || undefined;
      const normalizedInstructor = practiceInstructor.trim() || undefined;
      const normalizedVehicle = practiceVehicle.trim() || undefined;
      const normalizedNote = practiceNote.trim() || undefined;

      if (editingBookingId) {
        const target = bookings.find((b) => b.id === editingBookingId);
        if (!target) {
          resetPracticeForm();
          return;
        }
        const nextList = bookings.map((item) =>
          item.id === editingBookingId
            ? {
                ...item,
                date: practiceDate,
                timeSlot: practiceSlot,
                hours: normalizedHours,
                centerName: normalizedCenter,
                instructorName: normalizedInstructor,
                vehicleLabel: normalizedVehicle,
                instructorNote: normalizedNote,
              }
            : item
        );
        persistBookings(nextList);
        const updRes = await updateDrivingPracticeConnectedRepo(
          userUid,
          editingBookingId,
          target.bookingKind || 'self_plan',
          {
            date: practiceDate,
            timeSlot: practiceSlot,
            hours: normalizedHours,
            centerName: normalizedCenter,
            instructorName: normalizedInstructor,
            vehicleLabel: normalizedVehicle,
            instructorNote: normalizedNote,
          }
        );
        setPracticeSyncNotice(
          updRes.ok
            ? updRes.message
            : `Đã cập nhật cục bộ trên thiết bị. ${updRes.message}`
        );
        resetPracticeForm();
        return;
      }

      const record: ExtendedBooking = {
        id: `dp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        licenseCode: selectedLicense.code,
        date: practiceDate,
        timeSlot: practiceSlot,
        hours: normalizedHours,
        centerName: normalizedCenter,
        institutionId: normalizedInstitutionId,
        instructorName: normalizedInstructor,
        vehicleLabel: normalizedVehicle,
        bookingKind: practiceKind,
        instructorNote: normalizedNote,
        status: 'scheduled',
        createdAtIso: new Date().toISOString(),
      };
      persistBookings([record, ...bookings]);
      setPracticeNote('');

      const syncRes = await saveDrivingPracticeConnectedRepo(userUid, {
        id: record.id,
        licenseCode: record.licenseCode,
        date: record.date,
        timeSlot: record.timeSlot,
        hours: record.hours,
        centerName: record.centerName,
        institutionId: normalizedInstitutionId,
        instructorName: record.instructorName,
        vehicleLabel: record.vehicleLabel,
        bookingKind: practiceKind,
        instructorNote: record.instructorNote,
        createdAtIso: record.createdAtIso,
      });
      if (!syncRes.ok && syncRes.errorCode === 'CONFLICT_RESOURCE_SLOT') {
        persistBookings(bookings);
        setPracticeError(syncRes.message);
        return;
      }
      setPracticeSyncNotice(
        syncRes.ok
          ? syncRes.message
          : syncRes.mode === 'connected'
          ? `Không gửi được tới trung tâm (${syncRes.errorCode || 'ERR'}): ${syncRes.message}`
          : `Đã lưu cục bộ trên thiết bị (Sandbox). ${syncRes.message}`
      );
    } finally {
      inFlightPracticeRef.current = false;
      setPracticeSubmitting(false);
    }
  };

  const handleToggleSelfComplete = async (b: ExtendedBooking) => {
    if (inFlightPracticeRef.current) return;
    if ((b.bookingKind || 'self_plan') !== 'self_plan') {
      setPracticeSyncNotice('Học viên không thể tự xác nhận hoàn thành buổi tập chính thức hoặc yêu cầu đang chờ trung tâm.');
      return;
    }
    inFlightPracticeRef.current = true;
    const nextStatus = b.status === 'completed' ? 'scheduled' : 'completed';
    try {
      persistBookings(bookings.map((item) => (item.id === b.id ? { ...item, status: nextStatus } : item)));
      const res = await updateDrivingPracticeConnectedRepo(userUid, b.id, b.bookingKind || 'self_plan', {
        status: nextStatus,
      });
      if (res.mode === 'connected' && !res.ok) {
        setPracticeSyncNotice(`Lỗi đồng bộ (${res.errorCode || 'ERR'}): ${res.message}`);
      }
    } finally {
      inFlightPracticeRef.current = false;
    }
  };

  const handleCancelBooking = async (b: ExtendedBooking) => {
    if (inFlightPracticeRef.current) return;
    inFlightPracticeRef.current = true;
    const isSelfPlan = (b.bookingKind || 'self_plan') === 'self_plan';
    const nextStatus = isSelfPlan ? 'cancelled' : 'cancel_requested';
    const nowIso = new Date().toISOString();
    const nextHistory = [
      ...(Array.isArray(b.statusHistory) ? b.statusHistory : []),
      {
        atIso: nowIso,
        actorUid: userUid || 'local',
        status: nextStatus as ExtendedBooking['status'],
        note: isSelfPlan ? 'Học viên hủy lịch tự lập' : 'Học viên gửi yêu cầu hủy lịch chính thức',
      },
    ].slice(-25);
    try {
      persistBookings(
        bookings.map((item) =>
          item.id === b.id
            ? {
                ...item,
                status: nextStatus,
                ...(nextStatus === 'cancel_requested'
                  ? { cancelRequestedByUid: userUid || 'local', cancelRequestedAtIso: nowIso }
                  : {}),
                statusHistory: nextHistory,
              }
            : item
        )
      );
      const res = await updateDrivingPracticeConnectedRepo(
        userUid,
        b.id,
        b.bookingKind || 'self_plan',
        {
          status: nextStatus,
          existingHistory: b.statusHistory,
        }
      );
      setPracticeSyncNotice(
        res.ok
          ? res.message
          : nextStatus === 'cancel_requested'
          ? `Đã lưu yêu cầu hủy cục bộ (chưa đồng bộ trung tâm). ${res.message}`
          : `Đã hủy cục bộ. ${res.message}`
      );
    } finally {
      inFlightPracticeRef.current = false;
    }
  };

  const handleDeleteBooking = async (b: ExtendedBooking) => {
    if (inFlightPracticeRef.current) return;
    if ((b.bookingKind || 'self_plan') !== 'self_plan') {
      setPracticeSyncNotice(
        'Không thể xóa trực tiếp lịch chính thức / yêu cầu đã gửi. Vui lòng dùng nút "Yêu cầu hủy" để lưu lịch sử.'
      );
      return;
    }
    inFlightPracticeRef.current = true;
    try {
      persistBookings(bookings.filter((item) => item.id !== b.id));
      const res = await deleteDrivingPracticeConnectedRepo(userUid, b.id, b.bookingKind || 'self_plan');
      if (res.mode === 'connected') {
        setPracticeSyncNotice(res.message);
      }
    } finally {
      inFlightPracticeRef.current = false;
    }
  };

  const totalCompletedHours = bookings
    .filter((b) => b.status === 'completed')
    .reduce((sum, b) => sum + b.hours, 0);

  const quizScore = DRIVING_PRACTICE_QUESTIONS.reduce(
    (s, q) => s + (answers[q.id] === q.correctIndex ? 1 : 0),
    0
  );

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <button
        type="button"
        onClick={onBackToPortal}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        {isEn ? 'Back to homepage' : 'Quay lại trang chủ'}
      </button>

      <header className="pb-5 border-b border-[#E2E8F0]">
        <p className="text-xs font-semibold text-[#DC2626]">
          {isEn
            ? 'HH03 · Driving Academy · Editorial reference'
            : 'HH03 · Phân hệ Đào tạo Lái xe · Tham khảo biên tập'}
        </p>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#0F172A] mt-1 text-balance">
          {isEn ? 'Driving Academy — Hoc Hanh Asia' : 'Học viện Lái xe — Học Hành Asia'}
        </h1>
        <p className="text-sm text-[#475569] mt-2 max-w-3xl leading-relaxed">
          {isEn
            ? 'Compare motorcycle and car license classes, estimate total costs, practice reference theory questions, test hazard reaction timing, and manage practice schedules.'
            : 'So sánh hạng giấy phép lái xe máy và ô tô, dự toán tổng chi phí thực tế, luyện tập câu hỏi lý thuyết, mô phỏng phản xạ tình huống và quản lý lịch học thực hành cá nhân.'}
        </p>
        <p className="mt-3 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3.5 py-2 flex items-start gap-2 max-w-3xl">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
          <span>
            {isEn ? (
              <>
                <strong>Jurisdiction:</strong> Vietnam · <strong>Reference version:</strong> v2026.1-ref (updated 2026-12) ·{' '}
                <strong>Legal status:</strong> Editorial reference only — not official exams or binding legal advice. Always verify current regulations and fees against official licensing authorities (Ministry of Public Security / Department of Transport circulars) and authorized driving schools before enrolling.
              </>
            ) : (
              <>
                <strong>Phạm vi áp dụng:</strong> Việt Nam · <strong>Phiên bản tham khảo:</strong> v2026.1-ref (cập nhật 12/2026) ·{' '}
                <strong>Trạng thái pháp lý:</strong> Tài liệu tham khảo biên tập — không phải đề thi chính thức hay văn bản pháp quy hiện hành. Vui lòng đối chiếu trực tiếp quy định mới nhất từ cơ quan quản lý sát hạch cấp phép và cơ sở đào tạo được công nhận trước khi nộp hồ sơ.
              </>
            )}
          </span>
        </p>
        {practiceSyncNotice && (
          <p className="mt-2 text-xs text-[#0B3B8C] bg-[#EEF4FF] border border-[#BFDBFE] rounded-lg px-3.5 py-2">
            {practiceSyncNotice}
          </p>
        )}
      </header>

      <div
        role="tablist"
        aria-label={isEn ? 'Driving academy sections' : 'Mục lục học lái xe'}
        className="flex items-center gap-5 border-b border-[#E2E8F0] overflow-x-auto no-scrollbar mt-4"
      >
        {(
          [
            ['licenses', isEn ? 'Licenses & Costs' : 'Hạng bằng & Chi phí'],
            ['theory', isEn ? 'Theory Practice (ref)' : 'Luyện lý thuyết (tham khảo)'],
            ['simulation', isEn ? 'Hazard Simulation' : 'Mô phỏng phản xạ'],
            ['practice', isEn ? `Practice Schedule (${bookings.length})` : `Lịch thực hành (${bookings.length})`],
            ['centers', isEn ? `Related Centers (${drivingRelatedCourses.length})` : `Trung tâm liên quan (${drivingRelatedCourses.length})`],
          ] as Array<[DrivingTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`relative py-3 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              activeTab === id
                ? 'text-[#0B3B8C] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#DC2626]'
                : 'text-[#64748B] hover:text-[#0F172A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'licenses' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg w-fit">
              {(['all', 'Xe máy', 'Ô tô', 'Nâng hạng / Xe tải'] as const).map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setVehicleFilter(group)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                    vehicleFilter === group
                      ? 'bg-white text-[#0B3B8C] font-semibold shadow-2xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {group === 'all' ? 'Tất cả' : group}
                </button>
              ))}
            </div>

            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] bg-white rounded-xl overflow-hidden">
              {filteredLicenses.map((item) => {
                const active = item.code === selectedLicense.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setSelectedCode(item.code)}
                    className={`w-full text-left px-4 py-3.5 cursor-pointer transition-colors ${
                      active ? 'bg-[#EEF4FF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-serif text-base font-bold text-[#0F172A]">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[#0B3B8C] tabular-nums shrink-0">
                        ≥{item.minAge} tuổi
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] mt-1 tabular-nums">
                      {item.vehicleGroup} · Học phí tham khảo {formatVnd(item.tuitionRefMinVnd)} – {formatVnd(item.tuitionRefMaxVnd)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4">
              <div>
                <p className="text-xs text-[#64748B]">
                  Phiên bản {selectedLicense.version} · Hiệu lực tham khảo {selectedLicense.effectiveDate} · Chờ duyệt pháp lý
                </p>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-1">
                  {selectedLicense.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenAiNavigator(`Lộ trình học lái xe hạng ${selectedLicense.code}`)}
                className="px-3.5 py-2 text-xs font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer whitespace-nowrap"
              >
                Lập lộ trình bằng AI
              </button>
            </div>

            <p className="text-sm text-[#334155] leading-relaxed">{selectedLicense.scopeSummary}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-[#F1F5F9] text-sm tabular-nums">
              <div>
                <div className="text-xs text-[#64748B]">Tuổi tối thiểu</div>
                <div className="font-mono font-bold text-[#0F172A] mt-0.5">{selectedLicense.minAge} tuổi</div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Lý thuyết (tk)</div>
                <div className="font-mono font-bold text-[#0F172A] mt-0.5">{selectedLicense.typicalHoursTheory} giờ</div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Thực hành (tk)</div>
                <div className="font-mono font-bold text-[#0F172A] mt-0.5">{selectedLicense.typicalHoursPractice} {selectedLicense.vehicleGroup === 'Xe máy' || selectedLicense.isUpgrade ? 'giờ' : 'km'}</div>
              </div>
              <div>
                <div className="text-xs text-[#64748B]">Tổng ước tính</div>
                <div className="font-mono font-bold text-[#DC2626] mt-0.5">
                  ~{formatVnd(selectedLicense.tuitionRefMinVnd + extraFeesTotal)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <h3 className="font-sans text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-[#0B3B8C]" />
                  Các khoản chi phí phát sinh dự kiến
                </h3>
                <ul className="mt-2.5 divide-y divide-[#F1F5F9] text-xs text-[#334155]">
                  {selectedLicense.extraFeesRefVnd.map((fee) => (
                    <li key={fee.label} className="py-2 flex items-center justify-between gap-2 tabular-nums">
                      <span>{fee.label}</span>
                      <strong className="font-mono text-[#0F172A]">
                        {fee.estimateVnd > 0 ? formatVnd(fee.estimateVnd) : 'Theo xác nhận'}
                      </strong>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-sans text-sm font-bold text-[#0F172A] flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#0B3B8C]" />
                  Hồ sơ đăng ký chuẩn bị
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#334155]">
                  {selectedLicense.requiredDocuments.map((doc) => (
                    <li key={doc} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0 mt-0.5" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-xs text-[#64748B] border-t border-[#F1F5F9] pt-3">
              Nguồn &amp; lưu ý quy định: {selectedLicense.regulationRef}
            </p>
          </div>
        </div>
      )}

      {activeTab === 'theory' && (
        <div className="mt-6 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E2E8F0] rounded-xl px-4 py-3 text-xs text-[#475569]">
            <span>
              Bộ câu hỏi luyện tập tham khảo ({DRIVING_PRACTICE_QUESTIONS.length} câu mẫu) · Phiên bản v2026.1-ref · Trạng thái duyệt: <strong>Chờ đối soát quy chuẩn</strong>
            </span>
            {quizSubmitted && (
              <span className="font-mono font-bold text-[#0B3B8C] tabular-nums">
                Kết quả: {quizScore}/{DRIVING_PRACTICE_QUESTIONS.length} câu đúng
              </span>
            )}
          </div>

          {DRIVING_PRACTICE_QUESTIONS.map((q, idx) => {
            const picked = answers[q.id];
            return (
              <div key={q.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                <div className="text-xs text-[#64748B]">
                  Câu {idx + 1} · {q.category} · Áp dụng: {q.licenseScope.join(', ')} · {q.version}
                </div>
                <p className="text-sm font-semibold text-[#0F172A] leading-relaxed">{q.question}</p>
                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = picked === optIdx;
                    const isCorrect = quizSubmitted && optIdx === q.correctIndex;
                    const isWrongPick = quizSubmitted && isPicked && optIdx !== q.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`w-full text-left px-3.5 py-2.5 text-xs sm:text-sm rounded-lg border transition-colors cursor-pointer disabled:cursor-default ${
                          isCorrect
                            ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold'
                            : isWrongPick
                            ? 'border-[#DC2626] bg-[#FEF2F2] text-[#991B1B]'
                            : isPicked
                            ? 'border-[#0B3B8C] bg-[#EEF4FF] text-[#0B3B8C] font-medium'
                            : 'border-[#E2E8F0] hover:border-[#94A3B8] text-[#334155]'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <p className="text-xs text-[#475569] bg-[#F8FAFC] rounded-lg px-3 py-2 border border-[#E2E8F0]">
                    <strong>Giải thích:</strong> {q.explanation} ({q.source})
                  </p>
                )}
              </div>
            );
          })}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuizSubmitted(true)}
              className="px-5 py-2.5 text-sm font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer"
            >
              Chấm điểm bài luyện tập
            </button>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setQuizSubmitted(false);
              }}
              className="px-4 py-2.5 text-sm font-medium border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] rounded-lg cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Làm lại
            </button>
          </div>
        </div>
      )}

      {activeTab === 'simulation' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-2.5">
            {DRIVING_SIMULATION_SCENARIOS.map((sc, idx) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  if (simTimerRef.current !== null) window.clearInterval(simTimerRef.current);
                  setSimRunning(false);
                  setSimElapsed(0);
                  setSimResult(null);
                  setScenarioIdx(idx);
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  scenarioIdx === idx
                    ? 'border-[#0B3B8C] bg-[#EEF4FF]'
                    : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                }`}
              >
                <div className="text-xs text-[#64748B]">{sc.environment}</div>
                <div className="font-serif text-base font-bold text-[#0F172A] mt-1">{sc.title}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 bg-[#0F172A] text-white rounded-xl p-6 space-y-5">
            <div>
              <p className="text-xs text-slate-300">{activeScenario.source} · {activeScenario.version}</p>
              <h2 className="font-serif text-xl font-bold mt-1">{activeScenario.title}</h2>
              <p className="text-sm text-slate-300 mt-1">{activeScenario.hazardSummary}</p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-300">
                <span>Tiến trình mô phỏng</span>
                <span>{simElapsed.toFixed(1)}s / {activeScenario.durationSec.toFixed(1)}s</span>
              </div>
              <div className="relative h-3 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-amber-400/35"
                  style={{
                    left: `${(activeScenario.optimalWindowStartSec / activeScenario.durationSec) * 100}%`,
                    width: `${((activeScenario.optimalWindowEndSec - activeScenario.optimalWindowStartSec) / activeScenario.durationSec) * 100}%`,
                  }}
                />
                <div
                  className="h-full bg-[#38BDF8] transition-all duration-75"
                  style={{ width: `${Math.min(100, (simElapsed / activeScenario.durationSec) * 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Khi bắt đầu chạy, hãy bấm <strong>Xử lý / Rà phanh</strong> đúng khoảnh khắc phát hiện nguy cơ (vùng sáng vàng trên thanh là khung phản xạ mục tiêu để luyện tập).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startSimulation}
                className="px-4 py-2.5 text-sm font-semibold bg-[#0B3B8C] hover:bg-[#1D4ED8] text-white rounded-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <Play className="w-4 h-4" />
                {simRunning ? 'Chạy lại tình huống' : 'Bắt đầu tình huống'}
              </button>
              <button
                type="button"
                disabled={!simRunning}
                onClick={triggerBrakeReaction}
                className="px-5 py-2.5 text-sm font-semibold bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-40 text-white rounded-lg cursor-pointer"
              >
                Xử lý / Rà phanh
              </button>
            </div>

            {simResult && (
              <div className="bg-slate-800/80 border border-slate-700 rounded-lg p-4 text-sm space-y-1">
                <div className="font-mono font-bold text-amber-300 tabular-nums">
                  Điểm luyện tập: {simResult.score}/5 · Phản xạ tại {simResult.timeSec.toFixed(1)}s
                </div>
                <div className="text-slate-100">{simResult.label}</div>
                <div className="text-xs text-slate-300 pt-1">Mẹo an toàn: {activeScenario.safetyTip}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'practice' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddBooking}
            className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3.5 h-fit"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                {editingBookingId ? 'Chỉnh sửa lịch thực hành' : 'Đặt lịch thực hành cá nhân'}
              </h2>
              {editingBookingId && (
                <button
                  type="button"
                  onClick={resetPracticeForm}
                  className="text-xs text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                >
                  Hủy sửa
                </button>
              )}
            </div>
            {!userUid && (
              <p className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
                Bạn đang chưa đăng nhập — lịch sẽ chỉ giữ tạm trong phiên này để bảo vệ riêng tư.
              </p>
            )}
            <label className="block text-xs font-medium text-[#334155]">
              Hạng bằng
              <select
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
                disabled={Boolean(editingBookingId)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white disabled:opacity-60"
              >
                {DRIVING_LICENSE_CLASSES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-[#334155]">
                Ngày tập
                <input
                  type="date"
                  min={getTodayVnIsoDate()}
                  value={practiceDate}
                  onChange={(e) => setPracticeDate(e.target.value)}
                  className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  required
                />
              </label>
              <label className="block text-xs font-medium text-[#334155]">
                Số giờ
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={practiceHours}
                  onChange={(e) => setPracticeHours(Number(e.target.value))}
                  className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm tabular-nums"
                  required
                />
              </label>
            </div>
            <label className="block text-xs font-medium text-[#334155]">
              Loại lịch
              <select
                value={practiceKind}
                onChange={(e) => setPracticeKind(e.target.value as 'self_plan' | 'booking_request')}
                disabled={Boolean(editingBookingId)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white disabled:opacity-60"
              >
                <option value="self_plan">Lịch tự lập cá nhân</option>
                <option value="booking_request">Yêu cầu đặt lịch (chờ trung tâm xác nhận)</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              Ca tập
              <select
                value={practiceSlot}
                onChange={(e) => setPracticeSlot(e.target.value)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
              >
                <option value="07:30 – 09:30">07:30 – 09:30</option>
                <option value="09:30 – 11:30">09:30 – 11:30</option>
                <option value="13:30 – 15:30">13:30 – 15:30</option>
                <option value="16:00 – 18:00">16:00 – 18:00</option>
                <option value="18:30 – 20:30">18:30 – 20:30</option>
              </select>
            </label>
            {practiceKind === 'booking_request' && !editingBookingId ? (
              <label className="block text-xs font-medium text-[#334155]">
                Trung tâm đào tạo nhận yêu cầu *
                <select
                  value={selectedInstitutionId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedInstitutionId(id);
                    const matched = bookingCenterOptions.find((i) => i.id === id);
                    setPracticeCenter(matched ? matched.name : '');
                  }}
                  required
                  className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
                >
                  <option value="">-- Chọn cơ sở đào tạo hợp lệ --</option>
                  {bookingCenterOptions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name} ({inst.district || inst.city}){inst.verified ? ' · Đã xác minh' : ' · Tham khảo'}
                    </option>
                  ))}
                </select>
                {bookingCenterOptions.length === 0 && (
                  <span className="mt-1 block text-[11px] text-[#B45309]">
                    Hiện chưa có cơ sở đào tạo nào trong danh mục để gửi yêu cầu chính thức. Vui lòng chuyển sang &ldquo;Lịch tự lập cá nhân&rdquo;.
                  </span>
                )}
              </label>
            ) : (
              <label className="block text-xs font-medium text-[#334155]">
                Cơ sở / Sân tập
                <input
                  type="text"
                  value={practiceCenter}
                  onChange={(e) => setPracticeCenter(e.target.value)}
                  className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  placeholder="Tên sân tập / trung tâm dự kiến"
                />
              </label>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-[#334155]">
                Giáo viên (nếu biết)
                <input
                  type="text"
                  value={practiceInstructor}
                  onChange={(e) => setPracticeInstructor(e.target.value)}
                  className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                  placeholder="Tên thầy/cô hướng dẫn"
                />
              </label>
              <label className="block text-xs font-medium text-[#334155]">
                Phương tiện đào tạo
                <input
                  type="text"
                  value={practiceVehicle}
                  onChange={(e) => setPracticeVehicle(e.target.value)}
                  className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                />
              </label>
            </div>
            <label className="block text-xs font-medium text-[#334155]">
              Ghi chú kỹ năng cần ôn
              <input
                type="text"
                value={practiceNote}
                onChange={(e) => setPracticeNote(e.target.value)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
                placeholder="Ví dụ: Ghép ngang, đề-pa lên dốc..."
              />
            </label>
            {practiceError && (
              <p className="text-xs text-[#DC2626] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {practiceError}
              </p>
            )}
            <button
              type="submit"
              disabled={practiceSubmitting}
              className="w-full py-2.5 text-sm font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer disabled:opacity-60"
            >
              {practiceSubmitting
                ? 'Đang lưu…'
                : editingBookingId
                ? 'Cập nhật lịch thực hành'
                : 'Lưu lịch thực hành'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-[#0F172A]">
                <Clock className="w-4 h-4 text-[#0B3B8C]" />
                <span>Tổng giờ đã hoàn thành:</span>
                <strong className="font-mono text-[#0B3B8C] tabular-nums">{totalCompletedHours} giờ</strong>
              </div>
              <button
                type="button"
                onClick={() => void reloadPracticeBookings()}
                disabled={practiceLoading}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B3B8C] hover:underline cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${practiceLoading ? 'animate-spin' : ''}`} />
                {practiceLoading ? 'Đang đồng bộ…' : 'Tải lại từ Firestore'}
              </button>
            </div>

            {practiceLoadError && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-red-700 flex items-center justify-between gap-2">
                <span>Lỗi tải lịch từ Firestore: {practiceLoadError}</span>
                <button
                  type="button"
                  onClick={() => void reloadPracticeBookings()}
                  className="font-semibold underline cursor-pointer shrink-0"
                >
                  Thử lại
                </button>
              </div>
            )}

            {bookings.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-sm text-[#64748B]">
                Chưa có buổi thực hành nào được lên lịch. Hãy tạo buổi đầu tiên để theo dõi tiến độ và xuất nhắc lịch (.ics).
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] bg-white rounded-xl overflow-hidden">
                {bookings.map((b) => {
                  const isSelfPlan = (b.bookingKind || 'self_plan') === 'self_plan';
                  return (
                    <div key={b.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] tabular-nums">
                          <span>
                            {isEn ? 'Class' : 'Hạng'} {b.licenseCode} · {formatVnDisplayDate(b.date, lang)} · {b.timeSlot} · {b.hours} {isEn ? 'hrs' : 'giờ'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-medium ${
                              b.bookingKind === 'center_confirmed'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : b.bookingKind === 'booking_request'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-[#F1F5F9] text-[#334155] border border-[#CBD5E1]'
                            }`}
                          >
                            {b.bookingKind === 'center_confirmed'
                              ? isEn ? 'Center confirmed' : 'Trung tâm đã xác nhận'
                              : b.bookingKind === 'booking_request'
                              ? isEn ? 'Booking request' : 'Yêu cầu đặt lịch'
                              : isEn ? 'Personal plan' : 'Lịch tự lập'}
                          </span>
                          {b.status === 'cancel_requested' && (
                            <span className="px-2 py-0.5 rounded font-medium bg-orange-50 text-orange-800 border border-orange-200">
                              {isEn ? 'Cancellation pending review' : 'Chờ trung tâm duyệt hủy'}
                            </span>
                          )}
                          {b.status === 'cancelled' && (
                            <span className="px-2 py-0.5 rounded font-medium bg-red-50 text-red-700 border border-red-200">
                              {isEn ? 'Cancelled' : 'Đã hủy'}
                            </span>
                          )}
                          {b.status === 'completed' && (
                            <span className="px-2 py-0.5 rounded font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {isEn ? 'Completed' : 'Đã hoàn thành'}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-[#0F172A] mt-0.5">{b.centerName}</div>
                        {(b.instructorName || b.vehicleLabel) && (
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            {[
                              b.instructorName && `${isEn ? 'Instructor' : 'Giảng viên'}: ${b.instructorName}`,
                              b.vehicleLabel && `${isEn ? 'Vehicle' : 'Xe'}: ${b.vehicleLabel}`,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        )}
                        {b.instructorNote && (
                          <div className="text-xs text-[#475569] mt-0.5">{b.instructorNote}</div>
                        )}
                        {(b.cancelRequestedAtIso || b.handledByUid || (b.statusHistory && b.statusHistory.length > 0)) && (
                          <div className="text-[11px] text-[#64748B] mt-1">
                            {b.cancelRequestedAtIso && (
                              <span>
                                {isEn ? 'Cancellation requested at ' : 'Yêu cầu hủy lúc '}
                                {new Date(b.cancelRequestedAtIso).toLocaleString(isEn ? 'en-GB' : 'vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                                {b.handledByUid ? ' · ' : ''}
                              </span>
                            )}
                            {b.handledByUid && (
                              <span>{isEn ? 'Handled by:' : 'Người xử lý:'} {b.handledByUid}</span>
                            )}
                            {!b.cancelRequestedAtIso && !b.handledByUid && b.statusHistory && b.statusHistory.length > 0 && (
                              <span>
                                {isEn
                                  ? `History: ${b.statusHistory.length} updates`
                                  : `Lịch sử: ${b.statusHistory.length} mốc cập nhật`}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {isSelfPlan ? (
                          <button
                            type="button"
                            disabled={b.status === 'cancelled'}
                            onClick={() => void handleToggleSelfComplete(b)}
                            className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer disabled:opacity-40 ${
                              b.status === 'completed'
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                                : 'border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            {b.status === 'completed'
                              ? isEn ? 'Reopen' : 'Mở lại'
                              : isEn ? 'Mark completed' : 'Đánh dấu xong'}
                          </button>
                        ) : (
                          <span
                            title={
                              isEn
                                ? 'Only the training center or an administrator can confirm completion of an official session.'
                                : 'Chỉ trung tâm đào tạo hoặc quản trị viên mới có thể xác nhận hoàn thành buổi tập chính thức.'
                            }
                            className="px-2.5 py-1.5 text-[11px] font-medium rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                          >
                            {b.status === 'completed'
                              ? isEn ? 'Completed by center' : 'Trung tâm đã chốt xong'
                              : isEn ? 'Awaiting center confirmation' : 'Chờ trung tâm xác nhận'}
                          </span>
                        )}
                        {b.status === 'scheduled' && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEditBooking(b)}
                              aria-label={isEn ? 'Edit practice schedule' : 'Sửa lịch thực hành'}
                              className="p-2 text-[#475569] hover:text-[#0B3B8C] hover:bg-[#EEF4FF] rounded-md cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCancelBooking(b)}
                              aria-label={
                                isSelfPlan
                                  ? isEn ? 'Cancel practice session' : 'Hủy buổi tập'
                                  : isEn ? 'Request official cancellation' : 'Yêu cầu hủy buổi tập chính thức'
                              }
                              title={
                                isSelfPlan
                                  ? isEn ? 'Cancel personal plan' : 'Hủy lịch tự lập'
                                  : isEn ? 'Submit cancellation request (keeps center history)' : 'Gửi yêu cầu hủy (giữ lịch sử cho trung tâm)'
                              }
                              className={`inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md cursor-pointer ${
                                isSelfPlan
                                  ? 'text-[#B45309] hover:bg-amber-50'
                                  : 'text-orange-800 bg-orange-50 border border-orange-200 hover:bg-orange-100'
                              }`}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              {!isSelfPlan && <span>{isEn ? 'Request cancellation' : 'Yêu cầu hủy'}</span>}
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            downloadCustomIcs(
                              {
                                title: isEn
                                  ? `Driving practice class ${b.licenseCode}`
                                  : `Thực hành lái xe hạng ${b.licenseCode}`,
                                institutionName: b.centerName,
                                startDate: b.date,
                                scheduleText: b.timeSlot,
                                address: b.centerName,
                                description:
                                  b.instructorNote ||
                                  (isEn ? 'Personal driving practice (Hoc Hanh Asia)' : 'Buổi tập lái xe cá nhân (Học Hành Asia)'),
                                filenameSlug: isEn
                                  ? `driving-practice-${b.licenseCode}`
                                  : `thuc-hanh-lai-xe-${b.licenseCode}`,
                              },
                              lang
                            )
                          }
                          aria-label={isEn ? 'Download .ics reminder' : 'Tải nhắc lịch .ics'}
                          className="p-2 text-[#0B3B8C] hover:bg-[#EEF4FF] rounded-md cursor-pointer"
                        >
                          <Calendar className="w-4 h-4" />
                        </button>
                        {isSelfPlan && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteBooking(b)}
                            aria-label={isEn ? 'Delete personal plan' : 'Xóa lịch tự lập'}
                            title={
                              isEn
                                ? 'Only personal plans can be deleted directly'
                                : 'Chỉ xóa trực tiếp được lịch tự lập cá nhân'
                            }
                            className="p-2 text-[#64748B] hover:text-[#DC2626] rounded-md cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'centers' && (
        <div className="mt-6 space-y-4">
          {drivingRelatedCourses.length === 0 ? (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-2">
              <ShieldCheck className="w-6 h-6 text-[#0B3B8C] mx-auto" />
              <p className="text-sm font-semibold text-[#0F172A]">
                Chưa có trung tâm lái xe đối tác được xác minh trong danh mục hiện tại.
              </p>
              <p className="text-xs text-[#64748B] max-w-xl mx-auto">
                Hệ thống không tự tạo khóa học lái xe giả lập. Khi các trường lái hoàn tất hồ sơ pháp lý và xác minh, khóa học chính thức sẽ hiển thị ngay tại đây.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {drivingRelatedCourses.map((c) => (
                <div key={c.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#64748B]">
                      {c.institution?.shortName || c.campusName} · {c.district}
                    </div>
                    <h3 className="font-serif text-lg font-bold text-[#0F172A] mt-1">{c.title}</h3>
                    <p className="text-xs text-[#475569] mt-1 line-clamp-2">{c.summary}</p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#F1F5F9]">
                    <span className="font-mono text-sm font-bold text-[#0B3B8C] tabular-nums">
                      {c.tuitionVnd > 0 ? formatVnd(c.tuitionVnd) : 'Liên hệ trường'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectCourse(c)}
                      className="text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
                    >
                      Xem chi tiết →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
