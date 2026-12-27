import {
  ArrowLeft,
  Award,
  Bell,
  BellRing,
  Bookmark,
  BookmarkCheck,
  Calendar,
  Check,
  ExternalLink,
  GitCompare,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  Send,
  Share2,
  Store,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { PROGRAM_TYPE_LABELS } from '../data/educationData';
import {
  CampusVisitBooking,
  Institution,
  LearnerLocation,
  ProgramType,
  SchoolQuestionRecord,
} from '../types/education';
import {
  calculateDistanceKm,
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { getRemainingSeats } from '../utils/catalogCounting';
import { formatVndByLocale, useLanguage } from '../i18n';
import { CourseWithDistance } from './CourseBoard';
import InstitutionLogo, { resolveInstitutionBanner } from './InstitutionLogo';

interface SchoolSubpageProps {
  institution: Institution;
  allInstitutions: Institution[];
  schoolCourses: CourseWithDistance[];
  learnerLocation: LearnerLocation;
  savedCourseIds: string[];
  compareCourseIds: string[];
  isFollowed: boolean;
  schoolQuestions: SchoolQuestionRecord[];
  onToggleFollow: (institutionId: string) => void;
  onSubmitQuestion: (institutionId: string, authorName: string, question: string) => void;
  onBookVisit: (
    booking: Omit<CampusVisitBooking, 'id' | 'bookingCode' | 'createdAt'>
  ) => CampusVisitBooking;
  onBackToPortal: () => void;
  onSwitchSchool: (institutionId: string) => void;
  onSelectCourse: (course: CourseWithDistance) => void;
  onToggleSave: (courseId: string) => void;
  onToggleCompare: (courseId: string) => void;
  onOpenSchoolStorefront: (institutionId: string) => void;
}

const PROGRAM_TYPE_LABELS_EN: Record<ProgramType, string> = {
  'chung-chi': 'Certificates',
  'chuyen-de': 'Short Modules',
  'he-dao-tao': 'Degree & Programs',
  'ky-nang': 'Skills & Prep',
};

export default function SchoolSubpage({
  institution,
  allInstitutions,
  schoolCourses,
  learnerLocation,
  savedCourseIds,
  compareCourseIds,
  isFollowed,
  schoolQuestions,
  onToggleFollow,
  onSubmitQuestion,
  onBookVisit,
  onBackToPortal,
  onSwitchSchool,
  onSelectCourse,
  onToggleSave,
  onToggleCompare,
  onOpenSchoolStorefront,
}: SchoolSubpageProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const tabs: { id: 'all' | ProgramType; label: string }[] = [
    { id: 'all', label: isEn ? 'All programs' : 'Tất cả chương trình' },
    { id: 'chung-chi', label: isEn ? PROGRAM_TYPE_LABELS_EN['chung-chi'] : PROGRAM_TYPE_LABELS['chung-chi'] },
    { id: 'chuyen-de', label: isEn ? PROGRAM_TYPE_LABELS_EN['chuyen-de'] : PROGRAM_TYPE_LABELS['chuyen-de'] },
    { id: 'he-dao-tao', label: isEn ? PROGRAM_TYPE_LABELS_EN['he-dao-tao'] : PROGRAM_TYPE_LABELS['he-dao-tao'] },
    { id: 'ky-nang', label: isEn ? PROGRAM_TYPE_LABELS_EN['ky-nang'] : PROGRAM_TYPE_LABELS['ky-nang'] },
  ];

  const [programFilter, setProgramFilter] = useState<'all' | ProgramType>('all');
  const [courseSearch, setCourseSearch] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Interactive Campus Visit / 1-1 Consultation Booking
  const [visitOpen, setVisitOpen] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDate, setVisitDate] = useState('2026-12-22');
  const [visitMode, setVisitMode] = useState<CampusVisitBooking['mode']>(
    'Trực tiếp tại cơ sở'
  );
  const [visitNote, setVisitNote] = useState('');
  const [confirmedVisit, setConfirmedVisit] = useState<CampusVisitBooking | null>(null);

  // Interactive School Q&A Wall
  const [qaAuthor, setQaAuthor] = useState('');
  const [qaQuestion, setQaQuestion] = useState('');

  const distanceKm = calculateDistanceKm(
    learnerLocation.lat,
    learnerLocation.lng,
    institution.lat,
    institution.lng
  );

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return schoolCourses
      .filter((c) => {
        if (programFilter !== 'all' && c.programType !== programFilter) return false;
        if (
          q &&
          !`${c.title} ${c.code} ${c.subcategory} ${c.certificateName}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [schoolCourses, programFilter, courseSearch]);

  const lowestTuition = useMemo(() => {
    const paid = schoolCourses.filter((c) => c.tuitionVnd > 0);
    if (paid.length === 0) return 0;
    return Math.min(...paid.map((c) => c.tuitionVnd));
  }, [schoolCourses]);

  const otherSchools = useMemo(() => {
    return allInstitutions
      .filter((i) => i.id !== institution.id)
      .map((i) => ({
        ...i,
        distanceKm: calculateDistanceKm(
          learnerLocation.lat,
          learnerLocation.lng,
          i.lat,
          i.lng
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 6);
  }, [allInstitutions, institution.id, learnerLocation]);

  const handleShareStorefront = () => {
    const shareUrl = `${window.location.origin}/truong/${encodeURIComponent(
      institution.id
    )}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSubmitVisit = (e: FormEvent) => {
    e.preventDefault();
    if (!visitorName.trim() || !visitorPhone.trim()) return;
    const booked = onBookVisit({
      institutionId: institution.id,
      institutionName: institution.name,
      visitorName: visitorName.trim(),
      phone: visitorPhone.trim(),
      visitDate,
      mode: visitMode,
      note: visitNote.trim(),
    });
    setConfirmedVisit(booked);
    setVisitorName('');
    setVisitorPhone('');
    setVisitNote('');
  };

  const handleAskQuestion = (e: FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim()) return;
    onSubmitQuestion(
      institution.id,
      qaAuthor.trim() || (isEn ? 'Prospective learner' : 'Học viên quan tâm'),
      qaQuestion.trim()
    );
    setQaQuestion('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
      {/* Breadcrumb & Storefront Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] text-xs text-[#64748B]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] hover:text-[#0B3B8C] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isEn ? 'Back to Portal' : 'Quay lại Chuyên trang'}
          </button>
          <span aria-hidden="true">/</span>
          <span>{isEn ? 'Institution Profile' : 'Hồ sơ Trường'}</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#0F172A] font-medium truncate max-w-[220px]">
            {institution.shortName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFollow(institution.id)}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              isFollowed
                ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                : 'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0B3B8C] hover:text-[#0B3B8C]'
            }`}
          >
            {isFollowed ? (
              <>
                <BellRing className="w-3.5 h-3.5" /> {isEn ? 'Following' : 'Đang theo dõi trường'}
              </>
            ) : (
              <>
                <Bell className="w-3.5 h-3.5" /> {isEn ? 'Follow' : 'Theo dõi trường'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleShareStorefront}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white hover:bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#0B3B8C]" /> {isEn ? 'Link copied' : 'Đã chép link'}
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" /> {isEn ? 'Share' : 'Chia sẻ'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenSchoolStorefront(institution.id)}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            {isEn ? 'Manage this Institution' : 'Quản lý Trường này'}
          </button>
        </div>
      </div>

      {/* Institutional Storefront Masthead with Real Campus Visual & Official Logo */}
      <section className="bg-white border border-[#E2E8F0] border-t-2 border-t-[#0B3B8C] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="relative h-36 sm:h-44 w-full bg-[#0F172A] overflow-hidden">
          <img
            src={resolveInstitutionBanner(institution)}
            alt={isEn ? `${institution.name} campus` : `Khuôn viên ${institution.name}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/20 to-transparent" />
          <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between gap-3 text-white text-xs">
            <span className="font-medium truncate">
              {institution.address}, {institution.city}
            </span>
            {institution.website && (
              <a
                href={institution.website}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1 font-semibold text-white/95 hover:underline"
              >
                {isEn ? 'Official page' : 'Trang chính thức'} <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
            <div className="flex items-start gap-4 sm:gap-5">
              <InstitutionLogo
                institution={institution}
                size="lg"
                className="shadow-sm"
              />

            <div className="min-w-0">
              <p className="text-xs text-[#64748B]">
                <span className="font-semibold text-[#0B3B8C]">{institution.type}</span>
                <span aria-hidden="true"> · </span>
                <span>{institution.accreditation}</span>
                {institution.verified === true ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-semibold text-[#15803D]">
                      {isEn ? 'Verified institution' : 'Cơ sở đào tạo xác thực'}
                    </span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="font-medium text-[#B45309]">
                      {isEn ? 'Reference listing' : 'Hồ sơ tham khảo'}
                    </span>
                  </>
                )}
              </p>

              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A] mt-1 leading-tight text-balance">
                {institution.name}
              </h1>

              <p className="text-sm text-[#475569] mt-2.5 leading-relaxed max-w-3xl">
                {institution.description}
              </p>

              <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                  {institution.address}, {institution.city}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0" />
                  Hotline: <strong className="text-[#0F172A]">{institution.hotline}</strong>
                </span>
                {institution.website && (
                  <a
                    href={institution.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#0B3B8C] font-medium hover:underline"
                  >
                    {isEn ? 'Official website' : 'Website chính thức'} <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Distance + Interactive Visit CTA Box */}
          <div className="lg:w-72 shrink-0 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 tabular-nums space-y-3">
            <div>
              <div className="text-xs text-[#64748B]">
                {isEn ? `Distance from ${learnerLocation.district}` : `Khoảng cách từ ${learnerLocation.district}`}
              </div>
              <div className="font-mono text-2xl font-bold text-[#DC2626] mt-0.5">
                {formatDistanceKm(distanceKm)}
              </div>
              <div className="text-xs text-[#475569]">
                {estimateCommuteText(distanceKm, false, lang)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setConfirmedVisit(null);
                setVisitOpen((prev) => !prev);
              }}
              className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              {visitOpen
                ? isEn ? 'Hide visit form' : 'Ẩn form hẹn tham quan'
                : isEn ? 'Book campus visit / 1-1 consult' : 'Đặt lịch tham quan / Tư vấn 1-1'}
            </button>
          </div>
        </div>

        {/* Interactive Campus Visit / 1-1 Consultation Booking Drawer */}
        {visitOpen && (
          <div className="mt-5 p-4 sm:p-5 bg-[#F8FAFC] border border-[#BFDBFE] rounded-xl">
            {confirmedVisit ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#0B3B8C]">
                    {isEn ? `Appointment request recorded for ${institution.shortName} · Code: ` : `Đã ghi nhận lịch hẹn với ${institution.shortName} · Mã: `}
                    <span className="font-mono text-[#DC2626]">
                      {confirmedVisit.bookingCode}
                    </span>
                  </p>
                  <p className="text-xs text-[#475569] mt-1">
                    {isEn
                      ? `Date ${confirmedVisit.visitDate} · Mode: ${confirmedVisit.mode}. Forwarded to the Partner Portal queue.`
                      : `Ngày ${confirmedVisit.visitDate} · Hình thức: ${confirmedVisit.mode}. Lịch hẹn đã được chuyển về Cổng Đối tác của trường.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmedVisit(null)}
                  className="text-xs font-semibold text-[#0B3B8C] hover:underline shrink-0 cursor-pointer"
                >
                  {isEn ? 'Book another' : 'Đặt thêm lịch khác'}
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitVisit}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn ? 'Full name *' : 'Họ tên của bạn *'}
                  </label>
                  <input
                    required
                    type="text"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    placeholder={isEn ? 'Alex Nguyen' : 'Nguyễn Văn A'}
                    className="w-full h-10 px-3 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn ? 'Phone number *' : 'Số điện thoại *'}
                  </label>
                  <input
                    required
                    type="tel"
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    placeholder="0909 xxx xxx"
                    className="w-full h-10 px-3 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn ? 'Preferred date' : 'Ngày hẹn'}
                  </label>
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    {isEn ? 'Consultation mode' : 'Hình thức tư vấn'}
                  </label>
                  <select
                    value={visitMode}
                    onChange={(e) =>
                      setVisitMode(e.target.value as CampusVisitBooking['mode'])
                    }
                    className="w-full h-10 px-2.5 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="Trực tiếp tại cơ sở">{isEn ? 'On-campus visit' : 'Trực tiếp tại cơ sở'}</option>
                    <option value="Tư vấn Video Online 1-1">{isEn ? '1-1 Online video call' : 'Tư vấn Video Online 1-1'}</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="h-10 px-4 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors cursor-pointer"
                >
                  {isEn ? 'Confirm request' : 'Xác nhận lịch hẹn'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Admission Banner & Scholarship Notice */}
        {(institution.admissionBanner || institution.scholarshipNote) && (
          <div className="mt-5 pt-4 border-t border-[#E2E8F0] grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {institution.admissionBanner && (
              <div className="p-3.5 bg-[#FEF2F2]/60 border border-[#FECACA] rounded-lg">
                <p className="text-xs font-semibold text-[#DC2626]">
                  {isEn ? 'Admissions notice' : 'Thông báo tuyển sinh nổi bật'}
                </p>
                <p className="text-sm font-medium text-[#0F172A] mt-1 leading-snug">
                  {institution.admissionBanner}
                </p>
              </div>
            )}
            {institution.scholarshipNote && (
              <div className="p-3.5 bg-[#EEF4FF]/60 border border-[#BFDBFE] rounded-lg">
                <p className="text-xs font-semibold text-[#0B3B8C] inline-flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5" />
                  {isEn ? 'Scholarships & tuition aid' : 'Chính sách học bổng & ưu đãi'}
                </p>
                <p className="text-sm text-[#334155] mt-1 leading-snug">
                  {institution.scholarshipNote}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Quantitative Operational Strip */}
        <div className="mt-5 pt-4 border-t border-[#E2E8F0] grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
          <div>
            <div className="text-xs text-[#64748B]">{isEn ? 'Listed courses' : 'Khóa học đang mở'}</div>
            <div className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-0.5">
              {schoolCourses.length} {isEn ? 'courses' : 'lớp'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">{isEn ? 'Reference tuition from' : 'Học phí tham khảo từ'}</div>
            <div className="font-mono text-lg font-bold text-[#DC2626] mt-1">
              {lowestTuition > 0 ? formatVndByLocale(lowestTuition, lang) : isEn ? 'Contact school' : 'Liên hệ'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">{isEn ? 'Confirmed open seats' : 'Tổng chỉ tiêu còn nhận'}</div>
            <div className="font-serif text-xl sm:text-2xl font-bold text-[#0B3B8C] mt-0.5">
              {(() => {
                const confirmedSum = schoolCourses.reduce((acc, c) => {
                  const s = getRemainingSeats(c);
                  return acc + (s.status === 'available' && typeof s.count === 'number' ? s.count : 0);
                }, 0);
                return confirmedSum > 0
                  ? `${confirmedSum} ${isEn ? 'seats' : 'suất'}`
                  : isEn ? 'Contact school' : 'Liên hệ trường';
              })()}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#64748B]">{isEn ? 'Primary training tracks' : 'Hệ đào tạo chính'}</div>
            <div className="text-xs font-semibold text-[#0F172A] mt-1.5 leading-snug">
              {institution.systemsOffered.slice(0, 3).join(' · ')}
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* School Courses Directory & Inline Search */}
      <section>
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-3 border-b-2 border-[#0B3B8C]">
          <div>
            <p className="text-xs font-semibold text-[#DC2626] mb-0.5">
              {isEn ? 'Scheduled intakes' : 'Lịch khai giảng tham khảo'}
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A]">
              {isEn ? `Open programs at ${institution.shortName}` : `Các khóa học đang mở tại ${institution.shortName}`}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[190px]">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder={isEn ? 'Filter courses at this school...' : 'Tìm nhanh khóa trong trường...'}
                className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg">
              {tabs.map((tab) => {
                const active = programFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setProgramFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-[#0B3B8C] font-semibold shadow-xs'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="mt-4 bg-white border border-[#E2E8F0] rounded-xl p-8 text-center">
            <p className="text-sm text-[#475569]">
              {isEn ? `No matching intakes found at ${institution.shortName}.` : `Chưa có lớp khai giảng phù hợp tại ${institution.shortName}.`}
            </p>
            {(programFilter !== 'all' || courseSearch) && (
              <button
                type="button"
                onClick={() => {
                  setProgramFilter('all');
                  setCourseSearch('');
                }}
                className="mt-3 text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                {isEn ? 'View all courses at this school' : 'Xem tất cả khóa học của trường'}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 divide-y divide-[#E2E8F0] bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {filteredCourses.map((course) => {
              const dateParts = parseDateParts(course.startDate);
              const isSaved = savedCourseIds.includes(course.id);
              const isCompared = compareCourseIds.includes(course.id);

              return (
                <article
                  key={course.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 hover:bg-[#F8FAFC] transition-colors"
                >
                  <div className="w-16 sm:w-[68px] border border-[#CBD5E1] rounded-lg bg-[#F8FAFC] text-center overflow-hidden shrink-0 self-start">
                    <div className="bg-[#0B3B8C] text-white text-[10px] font-semibold py-0.5">
                      {isEn ? 'Starts' : 'Khai giảng'}
                    </div>
                    <div className="py-1.5 px-1">
                      <div className="font-serif text-xl sm:text-2xl font-bold leading-none text-[#0F172A] tabular-nums">
                        {dateParts.day}
                      </div>
                      <div className="font-mono text-[11px] text-[#475569] mt-0.5 tabular-nums">
                        {dateParts.monthYear}
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#64748B]">
                          <span className="font-semibold text-[#0B3B8C]">
                            {course.trainingSystem}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{isEn ? PROGRAM_TYPE_LABELS_EN[course.programType] : PROGRAM_TYPE_LABELS[course.programType]}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{isEn ? `Code ${course.code}` : `Mã lớp ${course.code}`}</span>
                        </p>
                        <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] mt-0.5">
                          <button
                            type="button"
                            onClick={() => onSelectCourse(course)}
                            className="text-left hover:text-[#0B3B8C] transition-colors cursor-pointer"
                          >
                            {course.title}
                          </button>
                        </h3>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleCompare(course.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            isCompared
                              ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white'
                              : 'border-[#E2E8F0] text-[#475569] hover:border-[#0B3B8C]'
                          }`}
                        >
                          <GitCompare className="w-3.5 h-3.5" />
                          {isCompared ? (isEn ? 'Selected' : 'Đã chọn') : (isEn ? 'Compare' : 'So sánh')}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSave(course.id)}
                          aria-label={isSaved ? (isEn ? 'Unsave course' : 'Bỏ lưu') : (isEn ? 'Save course' : 'Lưu khóa học')}
                          className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            isSaved
                              ? 'border-[#FECACA] text-[#DC2626] bg-[#FEF2F2]'
                              : 'border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A]'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-4 h-4" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed line-clamp-2">
                      {course.summary}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#475569]">
                        <span>
                          {isEn ? 'Schedule:' : 'Lịch học:'} <strong className="text-[#0F172A]">{course.scheduleText}</strong> ({course.duration})
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getRemainingSeats(course).label}</span>
                      </div>

                      <div className="flex items-center gap-3.5 shrink-0">
                        <span className="font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                          {course.tuitionVnd > 0 ? formatVndByLocale(course.tuitionVnd, lang) : formatVnd(course.tuitionVnd)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectCourse(course)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {isEn ? 'Reserve seat' : 'Đăng ký giữ chỗ'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Two-Way Q&A Wall directly with the School */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-[#E2E8F0]">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] inline-flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#0B3B8C]" />
              {isEn ? `Direct Q&A with ${institution.shortName} Admissions` : `Hỏi đáp trực tiếp với Phòng Tuyển sinh ${institution.shortName}`}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isEn
                ? 'Your question is routed to the Partner Portal queue for an official school response.'
                : 'Câu hỏi của bạn sẽ được gửi về Cổng Đối tác của trường để nhận phản hồi chính thức.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleAskQuestion} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={qaAuthor}
            onChange={(e) => setQaAuthor(e.target.value)}
            placeholder={isEn ? 'Your name (optional)' : 'Tên của bạn (tùy chọn)'}
            className="sm:col-span-3 h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
          />
          <input
            required
            type="text"
            value={qaQuestion}
            onChange={(e) => setQaQuestion(e.target.value)}
            placeholder={isEn ? `Ask about tuition, certificate, or schedule at ${institution.shortName}...` : `Đặt câu hỏi về học phí, chứng chỉ, lịch học tại ${institution.shortName}...`}
            className="sm:col-span-7 h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
          />
          <button
            type="submit"
            className="sm:col-span-2 h-10 px-4 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {isEn ? 'Send' : 'Gửi câu hỏi'}
          </button>
        </form>

        {schoolQuestions.length > 0 && (
          <div className="divide-y divide-[#E2E8F0] pt-1">
            {schoolQuestions.map((q) => (
              <div key={q.id} className="py-3 first:pt-1 last:pb-0 space-y-2">
                <div>
                  <span className="text-xs font-bold text-[#0F172A]">{q.authorName}</span>
                  <span className="text-[11px] text-[#64748B] ml-2">{q.createdAt}</span>
                  <p className="text-sm text-[#334155] mt-0.5">{q.question}</p>
                </div>
                {q.reply && (
                  <div className="p-3 bg-[#EEF4FF]/70 border border-[#BFDBFE] rounded-lg text-xs text-[#0F172A]">
                    <strong className="text-[#0B3B8C]">
                      {institution.shortName} {isEn ? 'replied:' : 'trả lời:'}
                    </strong>{' '}
                    {q.reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Switch to Nearby Partner School Storefronts */}
      <section className="pt-4 border-t border-[#E2E8F0]">
        <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A]">
          {isEn ? 'Other nearby schools & training centers' : 'Hồ sơ các trường & trung tâm gần bạn khác'}
        </h2>
        <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {otherSchools.map((school) => (
            <button
              key={school.id}
              type="button"
              onClick={() => onSwitchSchool(school.id)}
              className="group text-left p-3.5 bg-white border border-[#E2E8F0] hover:border-[#0B3B8C] rounded-xl transition-colors flex items-center gap-3 cursor-pointer"
            >
              <InstitutionLogo institution={school} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#0F172A] group-hover:text-[#0B3B8C] truncate">
                  {school.shortName}
                </div>
                <div className="text-xs text-[#64748B] truncate mt-0.5 tabular-nums">
                  {school.district}, {school.city} · {formatDistanceKm(school.distanceKm)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
