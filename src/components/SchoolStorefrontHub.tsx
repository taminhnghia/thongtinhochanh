import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  Check,
  Code2,
  Copy,
  Edit3,
  ExternalLink,
  MessageSquare,
  Plus,
  QrCode,
  Search,
  Send,
  Sparkles,
  Star,
  Store,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_GROUPS,
  LEARNER_LOCATIONS,
  PROGRAM_TYPE_LABELS,
} from '../data/educationData';
import {
  B2BTrainingRequest,
  CampusVisitBooking,
  CourseProgram,
  CourseRegistration,
  EffectiveAuthRole,
  Institution,
  ProgramType,
  RegistrationStatus,
  SchoolQuestionRecord,
  TimeSlot,
  TrainingSystem,
} from '../types/education';
import { formatVnd, parseDateParts } from '../utils/distance';
import { getRemainingSeats } from '../utils/catalogCounting';
import { useLanguage } from '../i18n/LanguageContext';
import { InstitutionLogo } from './InstitutionLogo';

type StorefrontTab = 'courses' | 'profile' | 'inbox' | 'marketing';

const ALL_TRAINING_SYSTEMS: TrainingSystem[] = [
  'Sau Đại học',
  'Đại học - Cao đẳng',
  'Trung cấp',
  'Chứng chỉ quốc tế',
  'Chứng chỉ nghề',
  'Khóa chuyên đề',
  'Bồi dưỡng kỹ năng',
];

const INSTITUTION_TYPES: Institution['type'][] = [
  'Đại học công lập',
  'Cao đẳng chuyên ngành',
  'Trung tâm đào tạo',
  'Học viện nghề',
];

const REG_STATUS_LABELS: Record<RegistrationStatus, string> = {
  new: 'Mới nhận',
  assigned: 'Đã phân công',
  contacted: 'Đã liên hệ',
  scheduled: 'Đã hẹn lịch',
  submitted: 'Đã nộp hồ sơ',
  needs_docs: 'Cần bổ sung',
  reviewing: 'Đang xét duyệt',
  enrolled: 'Đã ghi danh',
  rejected: 'Từ chối',
  withdrawn: 'Đã rút hồ sơ',
  transferred: 'Chuyển đợt',
  cancelled: 'Đã hủy',
};

interface SchoolStorefrontHubProps {
  institutions: Institution[];
  courses: CourseProgram[];
  registrations: CourseRegistration[];
  questions: SchoolQuestionRecord[];
  visitBookings: CampusVisitBooking[];
  b2bRequests?: B2BTrainingRequest[];
  followedSchoolIds: string[];
  initialInstitutionId?: string | null;
  effectiveRole: EffectiveAuthRole;
  onSaveInstitution: (inst: Institution, isNew: boolean) => Promise<void> | void;
  onUpsertCourse: (course: CourseProgram, isNew: boolean) => Promise<void> | void;
  onDeleteCourse: (courseId: string) => Promise<void> | void;
  onUpdateRegistrationStatus: (regId: string, status: RegistrationStatus) => void;
  onReplyQuestion: (questionId: string, replyText: string) => void;
  onOpenSchoolSubpage: (institutionId: string) => void;
  onBackToPortal: () => void;
}

function addDaysToIso(iso: string, days: number): string {
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '2027-02-15';
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export default function SchoolStorefrontHub({
  institutions,
  courses,
  registrations,
  questions,
  visitBookings,
  b2bRequests = [],
  followedSchoolIds,
  initialInstitutionId,
  effectiveRole,
  onSaveInstitution,
  onUpsertCourse,
  onDeleteCourse,
  onUpdateRegistrationStatus,
  onReplyQuestion,
  onOpenSchoolSubpage,
  onBackToPortal,
}: SchoolStorefrontHubProps) {
  const isLockedToManagedSchool =
    effectiveRole.role === 'school_manager' && Boolean(effectiveRole.managedInstitutionId);

  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(
    () =>
      (isLockedToManagedSchool ? effectiveRole.managedInstitutionId : initialInstitutionId) ||
      institutions[0]?.id ||
      'ueh'
  );
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<StorefrontTab>('courses');
  const [toast, setToast] = useState<string | null>(null);

  // Course management filters & editor
  const [courseSearch, setCourseSearch] = useState('');
  const [courseTypeFilter, setCourseTypeFilter] = useState<'all' | ProgramType>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);

  // Course form fields
  const [cTitle, setCTitle] = useState('');
  const [cCode, setCCode] = useState('');
  const [cCategoryId, setCCategoryId] = useState(CATEGORY_GROUPS[0].id);
  const [cSubcategory, setCSubcategory] = useState(CATEGORY_GROUPS[0].subcategories[0]);
  const [cProgramType, setCProgramType] = useState<ProgramType>('chung-chi');
  const [cSystem, setCSystem] = useState<TrainingSystem>('Chứng chỉ nghề');
  const [cCertName, setCCertName] = useState('');
  const [cStartDate, setCStartDate] = useState('2027-01-20');
  const [cSchedule, setCSchedule] = useState('Tối Thứ 2 - 4 - 6 (18:30 – 21:00)');
  const [cTimeSlot, setCTimeSlot] = useState<TimeSlot>('Tối');
  const [cDuration, setCDuration] = useState('08 tuần (24 buổi)');
  const [cTuition, setCTuition] = useState('4800000');
  const [cTuitionNote, setCTuitionNote] = useState('Ưu đãi 10% khi ghi danh sớm 14 ngày');
  const [cSeats, setCSeats] = useState('18');
  const [cAudience, setCAudience] = useState('Sinh viên năm cuối, người đi làm cần chứng chỉ thực chiến');
  const [cSummary, setCSummary] = useState('');
  const [cModulesText, setCModulesText] = useState(
    'Chuyên đề 1: Nền tảng cốt lõi & khung công việc thực tế\nChuyên đề 2: Thực hành tình huống doanh nghiệp\nChuyên đề 3: Đồ án tốt nghiệp & cấp chứng chỉ'
  );
  const [cIsOnline, setCIsOnline] = useState(false);
  const [cFeatured, setCFeatured] = useState(false);

  // Storefront profile form
  const [creatingNewSchool, setCreatingNewSchool] = useState(false);
  const [pName, setPName] = useState('');
  const [pShortName, setPShortName] = useState('');
  const [pMonogram, setPMonogram] = useState('');
  const [pAccent, setPAccent] = useState('#0B3B8C');
  const [pType, setPType] = useState<Institution['type']>('Trung tâm đào tạo');
  const [pAddress, setPAddress] = useState('');
  const [pDistrict, setPDistrict] = useState('Quận 1');
  const [pCity, setPCity] = useState('TP.HCM');
  const [pHotline, setPHotline] = useState('');
  const [pWebsite, setPWebsite] = useState('');
  const [pAccreditation, setPAccreditation] = useState('');
  const [pDescription, setPDescription] = useState('');
  const [pBanner, setPBanner] = useState('');
  const [pScholarship, setPScholarship] = useState('');
  const [pSystems, setPSystems] = useState<TrainingSystem[]>([
    'Chứng chỉ nghề',
    'Khóa chuyên đề',
  ]);

  // Q&A reply drafts & copy state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedSchool = useMemo(
    () => institutions.find((i) => i.id === selectedSchoolId) || institutions[0] || null,
    [institutions, selectedSchoolId]
  );

  // Sync profile form when switching schools
  useEffect(() => {
    if (!selectedSchool || creatingNewSchool) return;
    setPName(selectedSchool.name);
    setPShortName(selectedSchool.shortName);
    setPMonogram(selectedSchool.monogram);
    setPAccent(selectedSchool.emblemAccent || '#0B3B8C');
    setPType(selectedSchool.type);
    setPAddress(selectedSchool.address);
    setPDistrict(selectedSchool.district);
    setPCity(selectedSchool.city);
    setPHotline(selectedSchool.hotline);
    setPWebsite(selectedSchool.website || '');
    setPAccreditation(selectedSchool.accreditation);
    setPDescription(selectedSchool.description);
    setPBanner(selectedSchool.admissionBanner || '');
    setPScholarship(selectedSchool.scholarshipNote || '');
    setPSystems(
      selectedSchool.systemsOffered.length > 0
        ? selectedSchool.systemsOffered
        : ['Chứng chỉ nghề']
    );
  }, [selectedSchool, creatingNewSchool]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  };

  const schoolCourses = useMemo(
    () => courses.filter((c) => c.institutionId === selectedSchool?.id),
    [courses, selectedSchool]
  );

  const filteredSchoolCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return schoolCourses
      .filter((c) => {
        if (courseTypeFilter !== 'all' && c.programType !== courseTypeFilter) return false;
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
  }, [schoolCourses, courseSearch, courseTypeFilter]);

  const schoolRegistrations = useMemo(
    () => registrations.filter((r) => r.institutionId === selectedSchool?.id),
    [registrations, selectedSchool]
  );

  const schoolQuestions = useMemo(
    () => questions.filter((q) => q.institutionId === selectedSchool?.id),
    [questions, selectedSchool]
  );

  const schoolVisits = useMemo(
    () => visitBookings.filter((v) => v.institutionId === selectedSchool?.id),
    [visitBookings, selectedSchool]
  );

  const totalSeatsLeft = schoolCourses.reduce((acc, c) => {
    const s = getRemainingSeats(c);
    return acc + (s.status === 'available' && typeof s.count === 'number' ? s.count : 0);
  }, 0);
  const totalViews = schoolCourses.reduce((acc, c) => acc + (c.viewEventCount || 0), 0);
  const isFollowedByUser = selectedSchool
    ? followedSchoolIds.includes(selectedSchool.id)
    : false;

  const openCreateCourseForm = () => {
    setEditingCourseId(null);
    setCTitle('');
    setCCode(
      `${(selectedSchool?.monogram || 'KH').slice(0, 3).toUpperCase()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`
    );
    setCCategoryId(CATEGORY_GROUPS[0].id);
    setCSubcategory(CATEGORY_GROUPS[0].subcategories[0]);
    setCProgramType('chung-chi');
    setCSystem('Chứng chỉ nghề');
    setCCertName(`Chứng chỉ hoàn thành do ${selectedSchool?.shortName || 'Trường'} cấp`);
    setCStartDate('2027-01-20');
    setCSchedule('Tối Thứ 2 - 4 - 6 (18:30 – 21:00)');
    setCTimeSlot('Tối');
    setCDuration('08 tuần (24 buổi)');
    setCTuition('4800000');
    setCTuitionNote('Ưu đãi 10% khi ghi danh sớm 14 ngày');
    setCSeats('18');
    setCAudience('Sinh viên năm cuối, người đi làm cần nâng cao kỹ năng');
    setCSummary('');
    setCModulesText(
      'Chuyên đề 1: Nền tảng cốt lõi & khung làm việc thực tế\nChuyên đề 2: Case study & dự án doanh nghiệp\nChuyên đề 3: Đánh giá đầu ra & cấp chứng chỉ'
    );
    setCIsOnline(false);
    setCFeatured(false);
    setEditorOpen(true);
  };

  const openEditCourseForm = (course: CourseProgram) => {
    setEditingCourseId(course.id);
    setCTitle(course.title);
    setCCode(course.code);
    setCCategoryId(course.categoryId);
    setCSubcategory(course.subcategory);
    setCProgramType(course.programType);
    setCSystem(course.trainingSystem);
    setCCertName(course.certificateName);
    setCStartDate(course.startDate);
    setCSchedule(course.scheduleText);
    setCTimeSlot(course.timeSlot);
    setCDuration(course.duration);
    setCTuition(String(course.tuitionVnd));
    setCTuitionNote(course.tuitionNote || '');
    setCSeats(String(course.seatsLeft));
    setCAudience(course.targetAudience);
    setCSummary(course.summary);
    setCModulesText(course.modules.join('\n'));
    setCIsOnline(Boolean(course.isOnline));
    setCFeatured(Boolean(course.featured));
    setEditorOpen(true);
  };

  const handleSubmitCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSchool || !cTitle.trim()) return;

    const existing = editingCourseId
      ? schoolCourses.find((c) => c.id === editingCourseId)
      : null;

    const parsedModules = cModulesText
      .split('\n')
      .map((m) => m.trim())
      .filter(Boolean);

    const payload: CourseProgram = {
      id: existing ? existing.id : `crs-${selectedSchool.id}-${Date.now()}`,
      title: cTitle.trim(),
      code: cCode.trim() || `KH-${Date.now().toString().slice(-4)}`,
      institutionId: selectedSchool.id,
      categoryId: cCategoryId,
      subcategory: cSubcategory,
      programType: cProgramType,
      trainingSystem: cSystem,
      certificateName: cCertName.trim() || `Chứng chỉ ${selectedSchool.shortName}`,
      startDate: cStartDate,
      scheduleText: cSchedule.trim() || 'Linh hoạt theo lịch lớp',
      timeSlot: cTimeSlot,
      duration: cDuration.trim() || '08 tuần',
      tuitionVnd: Math.max(0, Number(cTuition) || 0),
      tuitionNote: cTuitionNote.trim() || undefined,
      targetAudience: cAudience.trim() || 'Học viên có nhu cầu',
      summary:
        cSummary.trim() ||
        `Chương trình đào tạo thực chiến do ${selectedSchool.name} trực tiếp tổ chức giảng dạy và cấp chứng chỉ.`,
      modules:
        parsedModules.length > 0
          ? parsedModules
          : ['Học phần nền tảng & thực hành dự án thực tế'],
      campusName: cIsOnline ? 'Trực tuyến qua Phòng Live TTHH' : selectedSchool.shortName,
      address: cIsOnline ? 'Học trực tuyến toàn quốc' : selectedSchool.address,
      district: selectedSchool.district,
      city: selectedSchool.city,
      lat: selectedSchool.lat,
      lng: selectedSchool.lng,
      isOnline: cIsOnline,
      featured: cFeatured,
      mostViewed: false,
      views: existing ? existing.views : 0,
      rating: existing ? existing.rating : 0,
      seatsLeft: Math.max(0, Number(cSeats) || 0),
      image: existing?.image,
      postedDate: existing ? existing.postedDate : new Date().toISOString().slice(0, 10),
      approvalStatus: existing?.approvalStatus || 'pending',
    };

    await onUpsertCourse(payload, !existing);
    setEditorOpen(false);
    setEditingCourseId(null);
    showToast(
      existing
        ? `Đã cập nhật khóa học “${payload.title}” lên Hồ sơ Trường.`
        : `Đã đăng mới khóa học “${payload.title}” lên Hồ sơ Trường & trang tìm kiếm.`
    );
  };

  const handleCloneCourse = async (course: CourseProgram) => {
    const cloned: CourseProgram = {
      ...course,
      id: `crs-clone-${Date.now()}`,
      code: `${course.code}-K2`,
      startDate: addDaysToIso(course.startDate, 30),
      seatsLeft: Math.max(0, course.seatsLeft),
      views: 0,
      rating: 0,
      mostViewed: false,
      postedDate: new Date().toISOString().slice(0, 10),
      approvalStatus: 'pending',
    };
    await onUpsertCourse(cloned, true);
    showToast(`Đã nhân bản lớp mới (${cloned.code}) khai giảng ${cloned.startDate}.`);
  };

  const handleAdjustSeats = async (course: CourseProgram, delta: number) => {
    const updated: CourseProgram = {
      ...course,
      seatsLeft: Math.max(0, course.seatsLeft + delta),
    };
    await onUpsertCourse(updated, false);
  };

  const handleToggleFeatured = async (course: CourseProgram) => {
    const updated: CourseProgram = {
      ...course,
      featured: !course.featured,
    };
    await onUpsertCourse(updated, false);
    showToast(
      updated.featured
        ? `Đã gắn nhãn Tiêu điểm cho “${course.title}”.`
        : `Đã bỏ nhãn Tiêu điểm cho “${course.title}”.`
    );
  };

  const startCreateNewSchool = () => {
    setCreatingNewSchool(true);
    setActiveTab('profile');
    setPName('');
    setPShortName('');
    setPMonogram('NEW');
    setPAccent('#0B3B8C');
    setPType('Trung tâm đào tạo');
    setPAddress('');
    setPDistrict('Quận 1');
    setPCity('TP.HCM');
    setPHotline('1900 6868');
    setPWebsite('https://');
    setPAccreditation('Đơn vị đào tạo được Sở GD&ĐT cấp phép');
    setPDescription('');
    setPBanner('Tuyển sinh khóa mới 2027 — Tặng học bổng sớm đến 15%');
    setPScholarship('Giảm thêm 5% cho nhóm từ 2 học viên & hỗ trợ trả góp 0%');
    setPSystems(['Chứng chỉ nghề', 'Khóa chuyên đề', 'Bồi dưỡng kỹ năng']);
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!pName.trim() || !pShortName.trim()) return;

    const matchedLoc =
      LEARNER_LOCATIONS.find(
        (l) => l.district === pDistrict && l.city === pCity
      ) || LEARNER_LOCATIONS[0];

    const newId = creatingNewSchool
      ? pShortName
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `school-${Date.now()}`
      : selectedSchool!.id;

    const instPayload: Institution = {
      id: newId,
      name: pName.trim(),
      shortName: pShortName.trim(),
      monogram: (pMonogram.trim() || pShortName.slice(0, 4)).toUpperCase().slice(0, 6),
      emblemAccent: pAccent || '#0B3B8C',
      type: pType,
      address: pAddress.trim() || `${pDistrict}, ${pCity}`,
      district: pDistrict,
      city: pCity,
      lat: creatingNewSchool ? matchedLoc.lat : selectedSchool!.lat,
      lng: creatingNewSchool ? matchedLoc.lng : selectedSchool!.lng,
      hotline: pHotline.trim() || '1900 6868',
      accreditation: pAccreditation.trim() || 'Đơn vị đào tạo xác thực',
      systemsOffered: pSystems.length > 0 ? pSystems : ['Chứng chỉ nghề'],
      description:
        pDescription.trim() ||
        `Trang thông tin tuyển sinh chính thức của ${pName.trim()} trên ThôngTinHọcHành.`,
      admissionBanner: pBanner.trim() || undefined,
      scholarshipNote: pScholarship.trim() || undefined,
      website: pWebsite.trim() || undefined,
      verified: true,
    };

    await onSaveInstitution(instPayload, creatingNewSchool);
    setSelectedSchoolId(instPayload.id);
    setCreatingNewSchool(false);
    showToast(
      creatingNewSchool
        ? `Đã khởi tạo Hồ sơ Trường “${instPayload.shortName}” thành công!`
        : `Đã lưu cập nhật Hồ sơ Trường “${instPayload.shortName}”.`
    );
  };

  const toggleSystem = (sys: TrainingSystem) => {
    setPSystems((prev) =>
      prev.includes(sys) ? prev.filter((item) => item !== sys) : [...prev, sys]
    );
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2000);
  };

  const publicUrl = selectedSchool
    ? `${window.location.origin}/#/truong/${encodeURIComponent(selectedSchool.id)}`
    : '';
  const embedSnippet = selectedSchool
    ? `<iframe src="${publicUrl}" width="100%" height="720" style="border:1px solid #E2E8F0;border-radius:12px;" title="Lịch khai giảng ${selectedSchool.shortName}"></iframe>`
    : '';

  const activeCategoryObj =
    CATEGORY_GROUPS.find((c) => c.id === cCategoryId) || CATEGORY_GROUPS[0];

  if (!selectedSchool) return null;

  return (
    <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToPortal}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F172A] bg-white hover:bg-[#EEF4FF] hover:text-[#0B3B8C] border border-[#CBD5E1] rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.storefrontBack}
          </button>
          <div>
            <p className="text-[11px] font-semibold text-[#DC2626] uppercase tracking-wider">
              {t.storefrontKicker}
            </p>
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A]">
              {t.storefrontTitle}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isLockedToManagedSchool && (
            <select
              aria-label="Chọn trường đang quản lý"
              value={selectedSchool.id}
              onChange={(e) => {
                setCreatingNewSchool(false);
                setSelectedSchoolId(e.target.value);
              }}
              className="h-10 px-3 text-xs font-semibold bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] cursor-pointer focus:outline-none focus:border-[#0B3B8C]"
            >
              {institutions.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {t.storefrontSelectLabel}: {inst.shortName} ({inst.district})
                </option>
              ))}
            </select>
          )}

          {!isLockedToManagedSchool && (
            <button
              type="button"
              onClick={startCreateNewSchool}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B3B8C] bg-[#EEF4FF] hover:bg-[#DCE8FF] border border-[#BFDBFE] rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.storefrontAddSchool}
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenSchoolSubpage(selectedSchool.id)}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {t.storefrontViewPublic}
          </button>
        </div>
      </div>

      {/* Quick Visual Partner Logo Strip for Multi-School Switching */}
      {!isLockedToManagedSchool && institutions.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {institutions.slice(0, 24).map((inst) => {
            const active = inst.id === selectedSchool.id;
            return (
              <button
                key={inst.id}
                type="button"
                onClick={() => {
                  setCreatingNewSchool(false);
                  setSelectedSchoolId(inst.id);
                }}
                title={inst.name}
                className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs transition-colors shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#EEF4FF] border-[#0B3B8C] text-[#0B3B8C] font-semibold'
                    : 'bg-white border-[#E2E8F0] text-[#475569] hover:border-[#0B3B8C]'
                }`}
              >
                <InstitutionLogo institution={inst} size="xs" selected={active} />
                <span className="max-w-[130px] truncate">{inst.shortName}</span>
              </button>
            );
          })}
        </div>
      )}

      {toast && (
        <div className="p-3 rounded-xl bg-[#EEF4FF] border border-[#BFDBFE] text-xs font-semibold text-[#0B3B8C] flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Selected Storefront Identity Strip + 4 KPIs */}
      <div className="bg-white border border-[#E2E8F0] border-t-2 border-t-[#0B3B8C] rounded-xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div className="flex items-center gap-3.5 min-w-0">
            <InstitutionLogo
              institution={selectedSchool}
              size="lg"
              selected
              className="shadow-xs"
            />
            <div className="min-w-0">
              <div className="text-xs text-[#64748B]">
                <span className="font-semibold text-[#0B3B8C]">{selectedSchool.type}</span> ·{' '}
                {selectedSchool.district}, {selectedSchool.city} · Hotline{' '}
                <strong className="text-[#0F172A]">{selectedSchool.hotline}</strong>
              </div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] truncate">
                {selectedSchool.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('courses');
              openCreateCourseForm();
            }}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Đăng khóa học mới ngay
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
          <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div className="text-xs text-[#64748B]">Khóa học đang mở</div>
            <div className="font-serif text-2xl font-bold text-[#0B3B8C] mt-0.5">
              {schoolCourses.length} lớp
            </div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div className="text-xs text-[#64748B]">Chỉ tiêu còn nhận</div>
            <div className="font-serif text-2xl font-bold text-[#DC2626] mt-0.5">
              {totalSeatsLeft} chỗ
            </div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div className="text-xs text-[#64748B]">Đăng ký &amp; Lịch tham quan</div>
            <div className="font-serif text-2xl font-bold text-[#0F172A] mt-0.5">
              {schoolRegistrations.length + schoolVisits.length} hồ sơ
            </div>
          </div>
          <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div className="text-xs text-[#64748B]">Lượt xem &amp; Theo dõi</div>
            <div className="font-serif text-2xl font-bold text-[#0F172A] mt-0.5">
              {(totalViews + (isFollowedByUser ? 1 : 0)).toLocaleString('vi-VN')}
            </div>
          </div>
        </div>
      </div>

      {/* Storefront Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Phân khu quản lý Cổng Trường Đối tác"
        className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 p-1.5 bg-white border border-[#E2E8F0] rounded-xl overflow-x-auto"
      >
        {(
          [
            {
              id: 'courses',
              label: `Quản lý & Đăng khóa học (${schoolCourses.length})`,
              icon: BookOpen,
            },
            {
              id: 'profile',
              label: creatingNewSchool ? 'Tạo Hồ sơ Trường mới' : 'Hồ sơ & Thương hiệu Trường',
              icon: Store,
            },
            {
              id: 'inbox',
              label: `Đăng ký, Hẹn tham quan & Hỏi đáp (${
                schoolRegistrations.length + schoolVisits.length + schoolQuestions.length
              })`,
              icon: MessageSquare,
            },
            {
              id: 'marketing',
              label: 'Mã QR & Nhúng lịch khai giảng',
              icon: QrCode,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#0B3B8C] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* =====================================================================
          TAB 1: COURSE PUBLISHER & FULL CRUD MANAGER
         ===================================================================== */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          {/* Course Editor Form */}
          {editorOpen && (
            <form
              onSubmit={handleSubmitCourse}
              className="bg-white border border-[#0B3B8C] rounded-xl p-4 sm:p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                <div>
                  <p className="text-[11px] font-semibold text-[#DC2626] uppercase">
                    {editingCourseId ? 'Cập nhật khóa học' : 'Đăng khóa học mới lên Hồ sơ Trường'}
                  </p>
                  <h3 className="font-serif text-lg font-bold text-[#0F172A]">
                    {editingCourseId
                      ? 'Chỉnh sửa thông tin lớp học & lịch khai giảng'
                      : `Mở lớp tuyển sinh mới tại ${selectedSchool.shortName}`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="p-2 text-[#64748B] hover:text-[#0F172A] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Tên khóa học / Chương trình *
                  </label>
                  <input
                    required
                    type="text"
                    value={cTitle}
                    onChange={(e) => setCTitle(e.target.value)}
                    placeholder="VD: Phân tích Dữ liệu Kinh doanh với Power BI & SQL"
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Mã lớp *
                  </label>
                  <input
                    required
                    type="text"
                    value={cCode}
                    onChange={(e) => setCCode(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Ngày khai giảng *
                  </label>
                  <input
                    required
                    type="date"
                    value={cStartDate}
                    onChange={(e) => setCStartDate(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Nhóm ngành
                  </label>
                  <select
                    value={cCategoryId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setCCategoryId(nextId);
                      const found = CATEGORY_GROUPS.find((g) => g.id === nextId);
                      if (found?.subcategories[0]) setCSubcategory(found.subcategories[0]);
                    }}
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  >
                    {CATEGORY_GROUPS.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Chuyên ngành cụ thể
                  </label>
                  <select
                    value={cSubcategory}
                    onChange={(e) => setCSubcategory(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  >
                    {activeCategoryObj.subcategories.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Phân loại &amp; Hệ đào tạo
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={cProgramType}
                      onChange={(e) => setCProgramType(e.target.value as ProgramType)}
                      className="h-10 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                    >
                      {(Object.keys(PROGRAM_TYPE_LABELS) as ProgramType[]).map((k) => (
                        <option key={k} value={k}>
                          {PROGRAM_TYPE_LABELS[k]}
                        </option>
                      ))}
                    </select>
                    <select
                      value={cSystem}
                      onChange={(e) => setCSystem(e.target.value as TrainingSystem)}
                      className="h-10 px-2 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                    >
                      {ALL_TRAINING_SYSTEMS.map((sys) => (
                        <option key={sys} value={sys}>
                          {sys}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Học phí niêm yết (VNĐ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100000}
                    value={cTuition}
                    onChange={(e) => setCTuition(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Lịch học chi tiết
                  </label>
                  <input
                    type="text"
                    value={cSchedule}
                    onChange={(e) => setCSchedule(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Khung giờ
                  </label>
                  <select
                    value={cTimeSlot}
                    onChange={(e) => setCTimeSlot(e.target.value as TimeSlot)}
                    className="w-full h-10 px-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  >
                    {(['Sáng', 'Chiều', 'Tối', 'Cuối tuần', 'Linh hoạt'] as TimeSlot[]).map(
                      (slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Số chỗ còn
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={cSeats}
                    onChange={(e) => setCSeats(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Thời lượng
                  </label>
                  <input
                    type="text"
                    value={cDuration}
                    onChange={(e) => setCDuration(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Văn bằng / Chứng chỉ cấp sau khóa
                  </label>
                  <input
                    type="text"
                    value={cCertName}
                    onChange={(e) => setCCertName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Ưu đãi học phí / Ghi chú
                  </label>
                  <input
                    type="text"
                    value={cTuitionNote}
                    onChange={(e) => setCTuitionNote(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  />
                </div>

                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Mô tả ngắn khóa học
                  </label>
                  <textarea
                    rows={3}
                    value={cSummary}
                    onChange={(e) => setCSummary(e.target.value)}
                    placeholder="Điểm nổi bật, kết quả đầu ra, đội ngũ giảng viên..."
                    className="w-full p-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>

                <div className="md:col-span-6">
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Khung chương trình học (mỗi chuyên đề 1 dòng)
                  </label>
                  <textarea
                    rows={3}
                    value={cModulesText}
                    onChange={(e) => setCModulesText(e.target.value)}
                    className="w-full p-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>

                <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E2E8F0]">
                  <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#334155]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cIsOnline}
                        onChange={(e) => setCIsOnline(e.target.checked)}
                        className="w-4 h-4 accent-[#0B3B8C]"
                      />
                      Lớp học Trực tuyến (Online Live)
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cFeatured}
                        onChange={(e) => setCFeatured(e.target.checked)}
                        className="w-4 h-4 accent-[#DC2626]"
                      />
                      Ghim Khóa học Tiêu điểm (Featured)
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditorOpen(false)}
                      className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#475569] bg-[#F1F5F9] hover:bg-[#E2E8F0] rounded-lg cursor-pointer"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      type="submit"
                      className="min-h-[40px] px-5 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors cursor-pointer"
                    >
                      {editingCourseId ? 'Lưu thay đổi khóa học' : 'Xuất bản khóa học'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* Filter Toolbar */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  placeholder="Tìm theo tên lớp, mã lớp..."
                  className="w-full h-10 pl-9 pr-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                />
              </div>

              <select
                value={courseTypeFilter}
                onChange={(e) =>
                  setCourseTypeFilter(e.target.value as 'all' | ProgramType)
                }
                className="h-10 px-3 text-xs font-medium bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
              >
                <option value="all">Tất cả loại chương trình</option>
                {(Object.keys(PROGRAM_TYPE_LABELS) as ProgramType[]).map((k) => (
                  <option key={k} value={k}>
                    {PROGRAM_TYPE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={openCreateCourseForm}
              className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Thêm khóa học mới
            </button>
          </div>

          {/* Courses Table / Cards */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {filteredSchoolCourses.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-[#475569]">
                  Chưa có khóa học nào khớp bộ lọc tại {selectedSchool.shortName}.
                </p>
                <button
                  type="button"
                  onClick={openCreateCourseForm}
                  className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#0B3B8C] rounded-lg cursor-pointer"
                >
                  Đăng khóa học đầu tiên
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {filteredSchoolCourses.map((course) => {
                  const dateParts = parseDateParts(course.startDate);
                  return (
                    <div
                      key={course.id}
                      className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F8FAFC] transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-14 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-center overflow-hidden shrink-0">
                          <div className="bg-[#0B3B8C] text-white text-[9px] font-semibold py-0.5">
                            KG
                          </div>
                          <div className="py-1">
                            <div className="font-serif text-lg font-bold leading-none text-[#0F172A] tabular-nums">
                              {dateParts.day}
                            </div>
                            <div className="font-mono text-[10px] text-[#64748B] tabular-nums">
                              {dateParts.monthYear}
                            </div>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B]">
                            <span className="font-mono font-semibold text-[#0B3B8C]">
                              {course.code}
                            </span>
                            <span>·</span>
                            <span>{PROGRAM_TYPE_LABELS[course.programType]}</span>
                            {course.isOnline && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-[#0B3B8C]">
                                  Online Live
                                </span>
                              </>
                            )}
                            {course.featured && (
                              <>
                                <span>·</span>
                                <span className="font-semibold text-[#DC2626]">
                                  Tiêu điểm
                                </span>
                              </>
                            )}
                          </div>
                          <h4 className="font-serif text-base font-bold text-[#0F172A] mt-0.5">
                            {course.title}
                          </h4>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569] tabular-nums">
                            <span>{course.scheduleText}</span>
                            <span>·</span>
                            <span className="font-mono font-semibold text-[#DC2626]">
                              {formatVnd(course.tuitionVnd)}
                            </span>
                            <span>·</span>
                            <span>
                              <strong className="text-[#0F172A]">
                                {getRemainingSeats(course).label}
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAdjustSeats(course, 5)}
                          title="Tăng nhanh 5 chỗ"
                          className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#0B3B8C] bg-[#EEF4FF] hover:bg-[#DCE8FF] rounded-lg cursor-pointer tabular-nums"
                        >
                          +5 chỗ
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(course)}
                          className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border cursor-pointer ${
                            course.featured
                              ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                              : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" />
                          Tiêu điểm
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCloneCourse(course)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0F172A] bg-white hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Nhân bản
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCourseForm(course)}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0B3B8C] bg-white hover:bg-[#EEF4FF] border border-[#CBD5E1] rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteCourse(course.id);
                            showToast(`Đã gỡ khóa học “${course.title}”.`);
                          }}
                          aria-label={`Xóa ${course.title}`}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center text-[#DC2626] hover:bg-[#FEF2F2] border border-[#FECACA] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: SCHOOL STOREFRONT PROFILE EDITOR + LIVE PREVIEW
         ===================================================================== */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <h3 className="font-serif text-lg font-bold text-[#0F172A]">
                {creatingNewSchool
                  ? 'Khởi tạo Hồ sơ Trường / Trung tâm mới'
                  : `Cấu hình Hồ sơ Trường: ${selectedSchool.shortName}`}
              </h3>
              {creatingNewSchool && (
                <button
                  type="button"
                  onClick={() => setCreatingNewSchool(false)}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                >
                  Hủy tạo mới
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Tên đầy đủ của Trường / Trung tâm *
                </label>
                <input
                  required
                  type="text"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="VD: Viện Đào tạo Công nghệ & Quản trị Doanh nghiệp"
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Tên viết tắt hiển thị *
                </label>
                <input
                  required
                  type="text"
                  value={pShortName}
                  onChange={(e) => setPShortName(e.target.value)}
                  placeholder="VD: ĐH Kinh Tế UEH"
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Ký hiệu Logo
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pMonogram}
                    onChange={(e) => setPMonogram(e.target.value.toUpperCase())}
                    className="w-full h-10 px-3 text-sm font-serif font-bold bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Màu nhận diện
                  </label>
                  <input
                    type="color"
                    value={pAccent}
                    onChange={(e) => setPAccent(e.target.value)}
                    className="w-full h-10 p-1 bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Loại hình cơ sở
                </label>
                <select
                  value={pType}
                  onChange={(e) => setPType(e.target.value as Institution['type'])}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                >
                  {INSTITUTION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Hotline tuyển sinh
                </label>
                <input
                  type="text"
                  value={pHotline}
                  onChange={(e) => setPHotline(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Địa chỉ cơ sở chính
                </label>
                <input
                  type="text"
                  value={pAddress}
                  onChange={(e) => setPAddress(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Quận / Huyện
                </label>
                <input
                  type="text"
                  value={pDistrict}
                  onChange={(e) => setPDistrict(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Tỉnh / Thành phố
                </label>
                <select
                  value={pCity}
                  onChange={(e) => setPCity(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                >
                  <option value="TP.HCM">TP.HCM</option>
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Kiểm định / Giấy phép
                </label>
                <input
                  type="text"
                  value={pAccreditation}
                  onChange={(e) => setPAccreditation(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Website chính thức
                </label>
                <input
                  type="url"
                  value={pWebsite}
                  onChange={(e) => setPWebsite(e.target.value)}
                  placeholder="https://..."
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Giới thiệu Trường / Trung tâm đào tạo
                </label>
                <textarea
                  rows={3}
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  className="w-full p-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Banner thông báo tuyển sinh nổi bật
                </label>
                <input
                  type="text"
                  value={pBanner}
                  onChange={(e) => setPBanner(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1">
                  Chính sách học bổng &amp; ưu đãi
                </label>
                <input
                  type="text"
                  value={pScholarship}
                  onChange={(e) => setPScholarship(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <span className="block text-xs font-semibold text-[#334155] mb-2">
                  Các hệ đào tạo đang cung cấp
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_TRAINING_SYSTEMS.map((sys) => {
                    const checked = pSystems.includes(sys);
                    return (
                      <button
                        key={sys}
                        type="button"
                        onClick={() => toggleSystem(sys)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#0B3B8C] bg-[#EEF4FF] text-[#0B3B8C] font-semibold'
                            : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
                        }`}
                      >
                        {sys}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] flex justify-end">
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors cursor-pointer"
              >
                {creatingNewSchool ? 'Tạo Hồ sơ Trường ngay' : 'Lưu Hồ sơ Trường'}
              </button>
            </div>
          </form>

          {/* Live School Profile Card Preview */}
          <aside className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0]">
              <span className="text-xs font-semibold text-[#0B3B8C] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Xem trước thẻ Hồ sơ Trường trực tiếp
              </span>
            </div>

            <div className="p-4 border border-[#E2E8F0] border-t-2 border-t-[#0B3B8C] rounded-xl bg-[#F8FAFC] space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-lg border-2 flex items-center justify-center font-serif text-sm font-bold shrink-0 bg-white"
                  style={{ borderColor: pAccent, color: pAccent }}
                >
                  {pMonogram || 'NEW'}
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#0B3B8C]">{pType}</div>
                  <div className="font-serif text-base font-bold text-[#0F172A] truncate">
                    {pShortName || 'Tên Trường / Trung tâm'}
                  </div>
                  <div className="text-[11px] text-[#64748B] truncate">
                    {pDistrict}, {pCity}
                  </div>
                </div>
              </div>

              <p className="text-xs text-[#475569] leading-relaxed line-clamp-3">
                {pDescription || 'Mô tả giới thiệu trường sẽ hiển thị ngay tại đây.'}
              </p>

              {pBanner && (
                <div className="p-2.5 bg-white border border-[#FECACA] rounded-lg text-[11px] text-[#DC2626] font-medium">
                  {pBanner}
                </div>
              )}

              {pScholarship && (
                <div className="p-2.5 bg-white border border-[#BFDBFE] rounded-lg text-[11px] text-[#0B3B8C] font-medium">
                  {pScholarship}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* =====================================================================
          TAB 3: INBOX — REGISTRATIONS, CAMPUS VISITS & Q&A REPLIES
         ===================================================================== */}
      {activeTab === 'inbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Registrations & Visit Bookings */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-[#0F172A] inline-flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#0B3B8C]" />
                  Học viên đăng ký khóa học ({schoolRegistrations.length})
                </h3>
              </div>

              {schoolRegistrations.length === 0 ? (
                <p className="p-5 text-xs text-[#64748B]">
                  Chưa có hồ sơ đăng ký mới cho trường này. Khi học viên đăng ký khóa học của trường, danh sách sẽ hiển thị tự động tại đây.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {schoolRegistrations.map((reg) => (
                    <div
                      key={reg.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0F172A]">
                          {reg.learnerName}{' '}
                          <span className="font-mono text-xs font-medium text-[#0B3B8C]">
                            · {reg.phone}
                          </span>
                        </div>
                        <div className="text-xs text-[#475569] mt-0.5 truncate">
                          {reg.courseTitle}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          {reg.createdAt} {reg.note ? `· Ghi chú: ${reg.note}` : ''}
                        </div>
                      </div>

                      <select
                        aria-label={`Trạng thái đăng ký của ${reg.learnerName}`}
                        value={reg.status}
                        onChange={(e) =>
                          onUpdateRegistrationStatus(
                            reg.id,
                            e.target.value as RegistrationStatus
                          )
                        }
                        className="h-9 px-2.5 text-xs font-semibold bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg text-[#0F172A] cursor-pointer shrink-0"
                      >
                        {(Object.keys(REG_STATUS_LABELS) as RegistrationStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {REG_STATUS_LABELS[st]}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Campus Visit & 1-1 Video Bookings */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <h3 className="font-serif text-base font-bold text-[#0F172A] inline-flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#DC2626]" />
                  Lịch hẹn Tham quan cơ sở / Tư vấn 1-1 ({schoolVisits.length})
                </h3>
              </div>

              {schoolVisits.length === 0 ? (
                <p className="p-5 text-xs text-[#64748B]">
                  Chưa có lịch hẹn tham quan nào. Học viên có thể đặt lịch trực tiếp trên trang Hồ sơ công khai của trường.
                </p>
              ) : (
                <div className="divide-y divide-[#E2E8F0]">
                  {schoolVisits.map((v) => (
                    <div key={v.id} className="p-4 flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-[#0F172A]">
                          {v.visitorName}{' '}
                          <span className="font-mono text-xs text-[#0B3B8C]">
                            · {v.phone}
                          </span>
                        </div>
                        <div className="text-xs text-[#475569] mt-0.5">
                          Ngày hẹn: <strong>{v.visitDate}</strong> · {v.mode}
                        </div>
                        {v.note && (
                          <div className="text-xs text-[#64748B] mt-0.5">
                            Nhu cầu: {v.note}
                          </div>
                        )}
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#DC2626] shrink-0">
                        {v.bookingCode}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Incoming B2B Enterprise Training RFPs */}
            {(() => {
              const schoolB2b = b2bRequests.filter((r) =>
                r.selectedInstitutionIds.includes(selectedSchool.id)
              );
              return (
                <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <h3 className="font-serif text-base font-bold text-[#0F172A] inline-flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-[#0B3B8C]" />
                      Yêu cầu Đào tạo Doanh nghiệp B2B ({schoolB2b.length})
                    </h3>
                  </div>

                  {schoolB2b.length === 0 ? (
                    <p className="p-5 text-xs text-[#64748B]">
                      Chưa có yêu cầu báo giá đào tạo doanh nghiệp gửi trực tiếp đến trường. Khi HR gửi báo giá B2B, hồ sơ sẽ tự động đồng bộ vào đây.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {schoolB2b.map((req) => (
                        <div key={req.id} className="p-4 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-sm font-bold text-[#0F172A]">
                              {req.companyName}
                            </div>
                            <span className="font-mono text-xs font-bold text-[#0B3B8C] tabular-nums shrink-0">
                              {formatVnd(req.estimatedTotalVnd)}
                            </span>
                          </div>
                          <div className="text-xs text-[#334155] font-medium">
                            {req.topicTitle}
                          </div>
                          <div className="text-[11px] text-[#64748B] tabular-nums">
                            {req.contactName} · {req.phone} · {req.headcount} nhân sự ·{' '}
                            {req.durationDays} ngày · {req.format} ({req.city})
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Right 5 cols: Two-Way School Q&A Wall */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <h3 className="font-serif text-base font-bold text-[#0F172A] inline-flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#0B3B8C]" />
                Hỏi đáp từ Hồ sơ Trường ({schoolQuestions.length})
              </h3>
            </div>

            {schoolQuestions.length === 0 ? (
              <p className="p-5 text-xs text-[#64748B]">
                Chưa có câu hỏi nào từ học viên gửi tới trường này.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {schoolQuestions.map((q) => (
                  <div key={q.id} className="p-4 space-y-2.5">
                    <div>
                      <div className="text-xs font-bold text-[#0F172A]">
                        {q.authorName}{' '}
                        <span className="font-normal text-[#64748B]">· {q.createdAt}</span>
                      </div>
                      <p className="text-sm text-[#334155] mt-1">{q.question}</p>
                    </div>

                    {q.reply ? (
                      <div className="p-3 bg-[#EEF4FF] border border-[#BFDBFE] rounded-lg text-xs text-[#0F172A]">
                        <span className="font-semibold text-[#0B3B8C]">
                          Phản hồi chính thức ({selectedSchool.shortName}):
                        </span>{' '}
                        {q.reply}
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[q.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                          }
                          placeholder="Nhập phản hồi chính thức từ phòng tuyển sinh..."
                          className="flex-1 h-9 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (replyDrafts[q.id] || '').trim();
                            if (!txt) return;
                            onReplyQuestion(q.id, txt);
                            setReplyDrafts((prev) => ({ ...prev, [q.id]: '' }));
                            showToast('Đã gửi phản hồi lên trang Hồ sơ Trường.');
                          }}
                          className="min-h-[36px] px-3 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg inline-flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Trả lời
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: MARKETING, QR CODE & EMBED WIDGET
         ===================================================================== */}
      {activeTab === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2 pb-2.5 border-b border-[#E2E8F0]">
              <QrCode className="w-4 h-4 text-[#0B3B8C]" />
              <h3 className="font-serif text-base font-bold text-[#0F172A]">
                Liên kết &amp; QR Tuyển sinh của Trường
              </h3>
            </div>

            <div className="flex items-center gap-4 p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              {/* Crisp Deterministic Geometric QR Badge */}
              <div className="w-24 h-24 bg-white border border-[#CBD5E1] rounded-lg p-2 shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 40 40" className="w-full h-full" aria-hidden="true">
                  <rect width="40" height="40" fill="#FFFFFF" />
                  <rect x="2" y="2" width="11" height="11" fill="#0B3B8C" />
                  <rect x="4.5" y="4.5" width="6" height="6" fill="#FFFFFF" />
                  <rect x="6" y="6" width="3" height="3" fill="#0B3B8C" />
                  <rect x="27" y="2" width="11" height="11" fill="#0B3B8C" />
                  <rect x="29.5" y="4.5" width="6" height="6" fill="#FFFFFF" />
                  <rect x="31" y="6" width="3" height="3" fill="#0B3B8C" />
                  <rect x="2" y="27" width="11" height="11" fill="#0B3B8C" />
                  <rect x="4.5" y="29.5" width="6" height="6" fill="#FFFFFF" />
                  <rect x="6" y="31" width="3" height="3" fill="#0B3B8C" />
                  <rect x="16" y="4" width="3" height="6" fill="#0F172A" />
                  <rect x="21" y="6" width="3" height="8" fill="#0F172A" />
                  <rect x="16" y="16" width="8" height="8" rx="1.5" fill="#DC2626" />
                  <rect x="4" y="16" width="8" height="3" fill="#0F172A" />
                  <rect x="28" y="17" width="9" height="3" fill="#0F172A" />
                  <rect x="17" y="28" width="4" height="8" fill="#0F172A" />
                  <rect x="24" y="27" width="6" height="4" fill="#0F172A" />
                  <rect x="32" y="25" width="5" height="12" fill="#0B3B8C" />
                </svg>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="text-xs font-bold text-[#0F172A]">
                  Trang Hồ sơ Tuyển sinh chính thức {selectedSchool.shortName}
                </div>
                <div className="font-mono text-[11px] text-[#475569] bg-white border border-[#E2E8F0] rounded px-2.5 py-1.5 truncate">
                  {publicUrl}
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(publicUrl, 'url')}
                  className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg cursor-pointer"
                >
                  {copiedKey === 'url' ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Đã sao chép link
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Sao chép link Hồ sơ Trường
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center gap-2 pb-2.5 border-b border-[#E2E8F0]">
              <Code2 className="w-4 h-4 text-[#DC2626]" />
              <h3 className="font-serif text-base font-bold text-[#0F172A]">
                Mã nhúng Widget Lịch khai giảng lên Website Trường
              </h3>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">
              Dán đoạn mã dưới đây vào website chính thức hoặc Landing Page của trường để tự động đồng bộ lịch khai giảng mới nhất từ ThôngTinHọcHành.
            </p>
            <pre className="p-3 bg-[#0F172A] text-[#E2E8F0] rounded-lg text-[11px] font-mono overflow-x-auto leading-relaxed">
              {embedSnippet}
            </pre>
            <button
              type="button"
              onClick={() => copyToClipboard(embedSnippet, 'embed')}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0B3B8C] bg-[#EEF4FF] hover:bg-[#0B3B8C] hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              {copiedKey === 'embed' ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Đã sao chép mã nhúng
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Sao chép mã nhúng HTML
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
