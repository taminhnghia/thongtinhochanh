import {
  CheckCircle2,
  ExternalLink,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatVnd } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

export interface TrialPassRecord {
  id: string;
  passCode: string;
  courseId: string;
  courseTitle: string;
  institutionName: string;
  campusAddress: string;
  learnerName: string;
  phone: string;
  preferredDate: string;
  escrowProtected: boolean;
  issuedAt: string;
}

interface TrialPassEscrowHubProps {
  courses: CourseWithDistance[];
  trialPasses: TrialPassRecord[];
  defaultLearnerName: string;
  onIssueTrialPass: (pass: TrialPassRecord) => void;
  onOpenCourseById: (courseId: string) => void;
}

function DeterministicQrSvg({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i += 1) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const grid: boolean[] = [];
    for (let i = 0; i < 49; i += 1) {
      const r = Math.floor(i / 7);
      const c = i % 7;
      const isCorner =
        (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      if (isCorner) {
        grid.push(true);
      } else {
        hash = Math.imul(hash ^ (i * 31 + 7), 16777619);
        grid.push((hash >>> 0) % 3 !== 0);
      }
    }
    return grid;
  }, [seed]);

  return (
    <svg
      viewBox="0 0 70 70"
      className="w-16 h-16 bg-white p-1 border border-[#CBD5E1] rounded shrink-0"
      aria-label={`Mã QR thẻ học thử ${seed}`}
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={(idx % 7) * 10}
            y={Math.floor(idx / 7) * 10}
            width="9"
            height="9"
            fill="#0F172A"
          />
        ) : null
      )}
    </svg>
  );
}

export default function TrialPassEscrowHub({
  courses,
  trialPasses,
  defaultLearnerName,
  onIssueTrialPass,
  onOpenCourseById,
}: TrialPassEscrowHubProps) {
  const [courseQuery, setCourseQuery] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    courses[0]?.id || ''
  );
  const [learnerName, setLearnerName] = useState(defaultLearnerName);
  const [phone, setPhone] = useState('');
  const [preferredDate, setPreferredDate] = useState('2027-01-12');
  const [errorMsg, setErrorMsg] = useState('');
  const [justIssued, setJustIssued] = useState<TrialPassRecord | null>(null);

  const filteredCourses = useMemo(() => {
    const q = courseQuery.trim().toLowerCase();
    if (!q) return courses.slice(0, 12);
    return courses
      .filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          (c.institution?.shortName || '').toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [courses, courseQuery]);

  const selectedCourse =
    courses.find((c) => c.id === selectedCourseId) || courses[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    if (learnerName.trim().length < 2) {
      setErrorMsg('Vui lòng nhập họ tên học viên để cấp thẻ học thử.');
      return;
    }
    if (!/^[0-9+\s.-]{9,14}$/.test(phone.trim())) {
      setErrorMsg('Vui lòng nhập số điện thoại hợp lệ (9–11 chữ số).');
      return;
    }

    setErrorMsg('');
    const passCode = `TP-2027-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const record: TrialPassRecord = {
      id: `tp-${Date.now()}`,
      passCode,
      courseId: selectedCourse.id,
      courseTitle: selectedCourse.title,
      institutionName:
        selectedCourse.institution?.shortName || selectedCourse.campusName,
      campusAddress: `${selectedCourse.address}, ${selectedCourse.district}, ${selectedCourse.city}`,
      learnerName: learnerName.trim(),
      phone: phone.trim(),
      preferredDate,
      escrowProtected: true,
      issuedAt: `${String(now.getDate()).padStart(2, '0')}/${String(
        now.getMonth() + 1
      ).padStart(2, '0')}/${now.getFullYear()}`,
    };
    onIssueTrialPass(record);
    setJustIssued(record);
    setPhone('');
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Compact Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#DC2626]">
              Bảo chứng học phí 100% · Thẻ dự thính chính thức 0đ
            </div>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              Cấp Thẻ Học Thử 1 Buổi 0đ (Trial Pass QR) &amp; Bảo vệ Cọc
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#334155]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-4 h-4 text-[#0B3B8C]" />
              Hoàn 100% cọc nếu hoãn khai giảng
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-[#DC2626]" />
              Đúng giảng viên &amp; học phí niêm yết
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          {/* Left: Issue Form */}
          <div className="lg:col-span-7 p-4 sm:p-6 space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="trial-course-search"
                className="block text-xs font-semibold text-[#334155]"
              >
                1. Chọn khóa học thật muốn học thử 1 buổi 0đ ({courses.length} lớp đang tuyển)
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="trial-course-search"
                  type="text"
                  value={courseQuery}
                  onChange={(e) => setCourseQuery(e.target.value)}
                  placeholder="Lọc nhanh tên khóa, trường (VD: UEH, KHTN, IELTS, Python...)"
                  className="w-full h-10 pl-9 pr-3 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                />
              </div>
              <select
                aria-label="Chọn khóa học dự thính"
                value={selectedCourse?.id || ''}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full h-10 px-3 text-sm font-medium text-[#0F172A] border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
              >
                {filteredCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.institution?.shortName || c.city}] {c.title} — {formatVnd(c.tuitionVnd)}
                  </option>
                ))}
              </select>
            </div>

            {selectedCourse && (
              <div className="p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-[#0F172A] truncate">
                    {selectedCourse.title}
                  </div>
                  <div className="text-[#475569] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                    <span className="truncate">
                      {selectedCourse.address}, {selectedCourse.district}, {selectedCourse.city}
                    </span>
                  </div>
                  <div className="text-[#0B3B8C] font-medium">
                    Lịch lớp: {selectedCourse.scheduleText} · Học phí chuẩn:{' '}
                    {formatVnd(selectedCourse.tuitionVnd)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCourseById(selectedCourse.id)}
                  className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                >
                  Xem đề cương
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Họ tên học viên *
                  </label>
                  <input
                    type="text"
                    value={learnerName}
                    onChange={(e) => setLearnerName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Số điện thoại nhận QR *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="090x xxx xxx"
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Ngày dự thính mong muốn
                  </label>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:border-[#0B3B8C]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#DC2626]">{errorMsg}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-xs text-[#64748B]">
                  Thẻ 0đ chỉ áp dụng dự thính 1 buổi chính khóa — không phát sinh phí ẩn.
                </p>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#0B3B8C] hover:bg-[#082B66] rounded-md transition-colors cursor-pointer inline-flex items-center gap-2"
                >
                  <QrCode className="w-4 h-4" />
                  Cấp Thẻ Học Thử 0đ ngay
                </button>
              </div>
            </form>

            {justIssued && (
              <div className="p-3.5 bg-[#EFF6FF] border border-[#BFDBFE] rounded-lg flex items-center gap-3.5">
                <DeterministicQrSvg seed={justIssued.passCode} />
                <div className="min-w-0 flex-1 text-xs space-y-0.5">
                  <div className="font-bold text-[#0B3B8C] uppercase tracking-wider">
                    Đã cấp thẻ thành công · Mã {justIssued.passCode}
                  </div>
                  <div className="font-serif text-sm font-bold text-[#0F172A] truncate">
                    {justIssued.courseTitle}
                  </div>
                  <div className="text-[#334155]">
                    Học viên: <strong>{justIssued.learnerName}</strong> · Ngày dự thính:{' '}
                    <span className="font-mono">{justIssued.preferredDate}</span>
                  </div>
                  <div className="text-[#475569] truncate">
                    Xuất trình mã QR này tại bàn ghi danh: {justIssued.campusAddress}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right: Escrow Terms + My Issued Trial Passes */}
          <div className="lg:col-span-5 p-4 sm:p-6 bg-[#FAFBFD] space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2.5">
                Cơ chế Bảo chứng Học phí (Tuition Escrow)
              </h4>
              <ol className="space-y-2 text-xs text-[#334155]">
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#0B3B8C] shrink-0">01.</span>
                  <span>
                    <strong>Học thử 1 buổi chính thức 0đ:</strong> Trải nghiệm giảng viên, phòng học &amp; giáo trình thật trước khi đóng học phí toàn khóa.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#0B3B8C] shrink-0">02.</span>
                  <span>
                    <strong>Bảo vệ cọc giữ chỗ 100%:</strong> Nếu lớp dời lịch khai giảng quá 14 ngày hoặc sai giảng viên cam kết, hoàn 100% cọc trong 48 giờ làm việc.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#0B3B8C] shrink-0">03.</span>
                  <span>
                    <strong>Khóa mức học phí niêm yết:</strong> Cam kết không tăng học phí giữa khóa và xuất hóa đơn/biên lai chính quy của nhà trường.
                  </span>
                </li>
              </ol>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0]">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] inline-flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-[#DC2626]" />
                  Thẻ Học Thử của tôi ({trialPasses.length})
                </h4>
              </div>

              {trialPasses.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4 text-center border border-dashed border-[#CBD5E1] rounded-md">
                  Chưa có thẻ nào. Chọn khóa học bên trái để nhận mã QR dự thính 0đ ngay.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                  {trialPasses.map((pass) => (
                    <div
                      key={pass.id}
                      className="p-2.5 bg-white border border-[#E2E8F0] rounded-lg flex items-center gap-3"
                    >
                      <DeterministicQrSvg seed={pass.passCode} />
                      <div className="min-w-0 flex-1 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#0B3B8C]">
                            {pass.passCode}
                          </span>
                          <span className="text-[11px] text-[#64748B] tabular-nums">
                            {pass.preferredDate}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenCourseById(pass.courseId)}
                          className="font-semibold text-[#0F172A] hover:text-[#DC2626] truncate block text-left w-full mt-0.5 cursor-pointer"
                        >
                          {pass.courseTitle}
                        </button>
                        <div className="text-[11px] text-[#64748B] truncate">
                          {pass.institutionName} · Bảo chứng Escrow
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
