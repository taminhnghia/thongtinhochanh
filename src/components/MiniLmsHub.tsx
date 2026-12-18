import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { CertificateRecord, LmsEnrollmentState } from '../types/education';

interface MiniLmsHubProps {
  enrollments: LmsEnrollmentState[];
  learnerName: string;
  onUpdateEnrollments: (next: LmsEnrollmentState[]) => void;
  onIssueCertificate: (cert: CertificateRecord) => void;
  onOpenCertificateVerify: () => void;
}

export default function MiniLmsHub({
  enrollments,
  learnerName,
  onUpdateEnrollments,
  onIssueCertificate,
  onOpenCertificateVerify,
}: MiniLmsHubProps) {
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState(
    enrollments[0]?.id || ''
  );
  const [qrInput, setQrInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [previewSessionId, setPreviewSessionId] = useState<string | null>(null);

  const activeClass = useMemo(
    () =>
      enrollments.find((e) => e.id === selectedEnrollmentId) || enrollments[0],
    [enrollments, selectedEnrollmentId]
  );

  if (!activeClass) return null;

  const totalSessions = activeClass.sessions.length;
  const attendedCount = activeClass.sessions.filter((s) => s.attended).length;
  const assignmentsDone = activeClass.sessions.filter((s) => s.assignmentDone).length;
  const attendancePct = Math.round((attendedCount / Math.max(1, totalSessions)) * 100);
  const eligibleForCertificate = attendancePct >= 80;

  const markSessionAttended = (sessionId: string, viaLabel: string) => {
    const nowText = new Date().toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const next = enrollments.map((enr) => {
      if (enr.id !== activeClass.id) return enr;
      return {
        ...enr,
        sessions: enr.sessions.map((s) =>
          s.id === sessionId
            ? { ...s, attended: true, attendedAt: s.attendedAt || nowText }
            : s
        ),
      };
    });

    onUpdateEnrollments(next);
    setStatusMessage({
      tone: 'ok',
      text: `Điểm danh thành công ${viaLabel} lúc ${nowText}. Tiến độ lớp đã được cập nhật!`,
    });
  };

  const handleQrSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = qrInput.trim().toUpperCase();
    if (!cleaned) return;
    const match = activeClass.sessions.find(
      (s) => s.checkInCode.toUpperCase() === cleaned
    );
    if (!match) {
      setStatusMessage({
        tone: 'err',
        text: `Không tìm thấy mã điểm danh "${cleaned}" trong lớp hiện tại. Thử mã hiển thị ngay trên buổi học (VD: ${
          activeClass.sessions.find((s) => !s.attended)?.checkInCode ||
          activeClass.sessions[0]?.checkInCode
        }).`,
      });
      return;
    }
    markSessionAttended(match.id, `Buổi ${match.sessionNumber} (${match.checkInCode})`);
    setQrInput('');
  };

  const toggleAssignment = (sessionId: string) => {
    const next = enrollments.map((enr) => {
      if (enr.id !== activeClass.id) return enr;
      return {
        ...enr,
        sessions: enr.sessions.map((s) =>
          s.id === sessionId ? { ...s, assignmentDone: !s.assignmentDone } : s
        ),
      };
    });
    onUpdateEnrollments(next);
  };

  const handleIssueQrCertificate = () => {
    if (!eligibleForCertificate) return;
    const code = `TTHH-${activeClass.institutionShortName
      .replace(/[^A-Z0-9]/gi, '')
      .slice(0, 4)
      .toUpperCase()}-${String(Date.now()).slice(-5)}`;

    const holder = learnerName || activeClass.learnerName || 'Học viên ThôngTinHọcHành';
    const grade =
      attendancePct === 100 && assignmentsDone === totalSessions
        ? 'Xuất sắc'
        : 'Giỏi';

    const cert: CertificateRecord = {
      code,
      holderName: holder,
      courseTitle: activeClass.courseTitle,
      institutionShortName: activeClass.institutionShortName,
      issueDate: new Date().toLocaleDateString('vi-VN'),
      grade,
      status: 'Hợp lệ',
    };

    onIssueCertificate(cert);
    onUpdateEnrollments(
      enrollments.map((enr) =>
        enr.id === activeClass.id
          ? { ...enr, certificateIssuedCode: code }
          : enr
      )
    );
    setStatusMessage({
      tone: 'ok',
      text: `Đã cấp chứng chỉ QR điện tử mã ${code} (Xếp loại ${grade})! Bạn có thể tra cứu xác thực ngay trong công cụ Chứng chỉ QR.`,
    });
  };

  const nextUnattendedSession = activeClass.sessions.find((s) => !s.attended);

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] bg-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0B3B8C] flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-[#DC2626]" />
              Mini-LMS · Điểm danh QR &amp; Tiến độ Lớp học
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-1 text-balance">
              Theo dõi chuyên cần, học liệu từng buổi &amp; tự động cấp chứng chỉ QR điện tử
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
              Nhập hoặc quét mã QR giảng viên cung cấp tại lớp để ghi nhận chuyên cần. Hoàn thành từ 80% số buổi học sẽ tự động mở khóa chứng chỉ QR xác thực toàn quốc.
            </p>
          </div>

          {/* Class Switcher */}
          <div className="flex flex-wrap gap-1.5 shrink-0">
            {enrollments.map((enr) => {
              const active = enr.id === activeClass.id;
              return (
                <button
                  key={enr.id}
                  type="button"
                  onClick={() => {
                    setSelectedEnrollmentId(enr.id);
                    setStatusMessage(null);
                    setPreviewSessionId(null);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                      : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0B3B8C]'
                  }`}
                >
                  {enr.institutionShortName} · {enr.courseTitle.slice(0, 26)}…
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Class Summary + Progress Bar */}
        <div className="p-5 sm:p-6 bg-[#F8FAFC] border-b border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs text-[#64748B]">
              <strong className="text-[#0B3B8C]">{activeClass.institutionShortName}</strong>
              <span aria-hidden="true"> · </span>
              <span>Giảng viên: {activeClass.instructorName}</span>
            </p>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5">
              {activeClass.courseTitle}
            </h3>
            <p className="text-xs text-[#475569] mt-1">{activeClass.scheduleText}</p>

            <div className="mt-3.5">
              <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                <span className="font-semibold text-[#0F172A]">
                  Chuyên cần: {attendedCount}/{totalSessions} buổi ({attendancePct}%) · Bài tập:{' '}
                  {assignmentsDone}/{totalSessions}
                </span>
                <span className="font-semibold text-[#0B3B8C]">
                  Mốc cấp chứng chỉ: 80%
                </span>
              </div>
              <div className="h-2 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    eligibleForCertificate ? 'bg-[#0B3B8C]' : 'bg-[#DC2626]'
                  }`}
                  style={{ width: `${attendancePct}%` }}
                />
              </div>
            </div>
          </div>

          {/* QR Check-in Box */}
          <form
            onSubmit={handleQrSubmit}
            className="lg:col-span-5 p-4 bg-white border border-[#E2E8F0] rounded-xl space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F172A] inline-flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-[#0B3B8C]" />
                Điểm danh bằng mã QR buổi học
              </span>
              {nextUnattendedSession && (
                <button
                  type="button"
                  onClick={() => setQrInput(nextUnattendedSession.checkInCode)}
                  className="font-mono text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
                >
                  Dùng mã {nextUnattendedSession.checkInCode}
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder={
                  nextUnattendedSession
                    ? `Nhập mã VD: ${nextUnattendedSession.checkInCode}`
                    : 'Đã hoàn thành tất cả buổi học'
                }
                className="flex-1 h-10 px-3 text-xs font-mono uppercase bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Điểm danh
              </button>
            </div>
          </form>
        </div>

        {/* Status Toast */}
        {statusMessage && (
          <div
            className={`mx-5 sm:mx-6 mt-4 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              statusMessage.tone === 'ok'
                ? 'bg-[#EEF4FF] border-[#BFDBFE] text-[#0B3B8C]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Sessions & Certificate 2-Col Area */}
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sessions List (8 cols) */}
          <div className="lg:col-span-8 space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Lộ trình buổi học, Học liệu &amp; Bài tập thực hành
            </h4>

            {activeClass.sessions.map((session) => {
              const isPreviewing = previewSessionId === session.id;
              return (
                <div
                  key={session.id}
                  className="p-4 bg-white border border-[#E2E8F0] rounded-xl transition-colors hover:border-[#CBD5E1]"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-[#64748B] tabular-nums">
                        <span className="font-mono font-bold text-[#0B3B8C]">
                          Buổi 0{session.sessionNumber}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{session.date}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono text-[#475569]">
                          Mã QR: {session.checkInCode}
                        </span>
                      </div>
                      <h5 className="font-serif text-base font-bold text-[#0F172A] mt-0.5">
                        {session.topic}
                      </h5>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewSessionId(isPreviewing ? null : session.id)
                          }
                          className="inline-flex items-center gap-1.5 font-medium text-[#0B3B8C] hover:underline cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          {isPreviewing ? 'Ẩn học liệu' : session.materialTitle}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleAssignment(session.id)}
                          className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                            session.assignmentDone
                              ? 'text-[#0B3B8C]'
                              : 'text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          {session.assignmentDone
                            ? 'Đã nộp bài tập'
                            : 'Đánh dấu hoàn thành bài tập'}
                        </button>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {session.attended ? (
                        <div className="text-left sm:text-right">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B8C]">
                            <CheckCircle2 className="w-4 h-4" />
                            Đã điểm danh
                          </span>
                          {session.attendedAt && (
                            <div className="font-mono text-[11px] text-[#64748B] tabular-nums">
                              {session.attendedAt}
                            </div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            markSessionAttended(
                              session.id,
                              `Buổi ${session.sessionNumber} (${session.checkInCode})`
                            )
                          }
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B3B8C] bg-[#EEF4FF] hover:bg-[#DCE8FF] border border-[#BFDBFE] rounded-lg whitespace-nowrap cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Quét QR điểm danh
                        </button>
                      )}
                    </div>
                  </div>

                  {isPreviewing && (
                    <div className="mt-3 pt-3 border-t border-[#E2E8F0] bg-[#F8FAFC] -mx-4 -mb-4 px-4 py-3 rounded-b-xl text-xs text-[#334155] space-y-1.5">
                      <p className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#0B3B8C]" />
                        Tóm tắt tài liệu: {session.materialTitle}
                      </p>
                      <p>{session.materialSummary}</p>
                      <p className="text-[#475569]">
                        <strong>Bài tập thực hành:</strong> {session.assignmentTitle}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right 4 cols: Auto QR e-Certificate Issuance Card */}
          <div className="lg:col-span-4">
            <div className="p-5 bg-white border border-[#E2E8F0] border-t-2 border-t-[#0B3B8C] rounded-xl space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">
                    Chứng chỉ điện tử QR
                  </p>
                  <h4 className="font-serif text-lg font-bold text-[#0F172A] mt-0.5">
                    Xác thực hoàn thành khóa học
                  </h4>
                </div>
                <Award className="w-6 h-6 text-[#0B3B8C] shrink-0" />
              </div>

              {activeClass.certificateIssuedCode ? (
                <div className="space-y-3">
                  <div className="p-4 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-[#0B3B8C] font-semibold">
                      <span>CHỨNG NHẬN HOÀN THÀNH</span>
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <p className="font-serif text-base font-bold text-[#0F172A] pt-1">
                      {learnerName || activeClass.learnerName}
                    </p>
                    <p className="text-[#475569] leading-snug">
                      {activeClass.courseTitle}
                    </p>
                    <div className="pt-2 mt-2 border-t border-[#E2E8F0] flex items-center justify-between font-mono text-[11px]">
                      <span className="text-[#64748B]">MÃ XÁC THỰC QR</span>
                      <strong className="text-[#DC2626]">
                        {activeClass.certificateIssuedCode}
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenCertificateVerify}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-lg transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Mở công cụ Tra cứu Chứng chỉ QR
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {eligibleForCertificate
                      ? 'Chúc mừng! Bạn đã đạt điều kiện chuyên cần (≥ 80%). Nhấn nút bên dưới để hệ thống cấp ngay mã chứng chỉ QR điện tử đồng bộ với cổng xác thực.'
                      : `Bạn đang đạt ${attendancePct}% chuyên cần. Điểm danh thêm tối thiểu ${Math.max(
                          1,
                          Math.ceil(totalSessions * 0.8) - attendedCount
                        )} buổi học để mở khóa nút cấp chứng chỉ QR tự động.`}
                  </p>

                  <button
                    type="button"
                    disabled={!eligibleForCertificate}
                    onClick={handleIssueQrCertificate}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:bg-[#CBD5E1] disabled:text-[#64748B] rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Sparkles className="w-4 h-4" />
                    {eligibleForCertificate
                      ? 'Cấp chứng chỉ QR điện tử ngay'
                      : `Chưa đủ 80% (Hiện tại ${attendancePct}%)`}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
