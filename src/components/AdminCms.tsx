import { User } from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  Database,
  Download,
  ExternalLink,
  FileText,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import SchoolGrowthTools from './SchoolGrowthTools';
import ReconciliationPanel from './ReconciliationPanel';
import EcosystemGovernancePanel from './EcosystemGovernancePanel';
import PartnerReviewQueuePanel from './PartnerReviewQueuePanel';
import DataQualityCenterPanel from './DataQualityCenterPanel';
import TrustCenterPanel from './TrustCenterPanel';
import CommercialActivationPanel from './CommercialActivationPanel';
import PilotOperationsPanel from './PilotOperationsPanel';
import { InstitutionLogo } from './InstitutionLogo';
import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ADMISSION_NEWS,
  CATEGORY_GROUPS,
  LEARNER_LOCATIONS,
  PROGRAM_TYPE_LABELS,
} from '../data/educationData';
import {
  assignUserRoleInFirestore,
  createCourseInFirestore,
  deleteCourseInFirestore,
  deleteEditorialPostInFirestore,
  loadAdminUsersAndRoles,
  loadCmsCourses,
  loadRegistrationInternalNotes,
  loadRegistrationsFromFirestore,
  moderateCourseInFirestore,
  publishEditorialPostInFirestore,
  saveInstitutionInFirestore,
  seedInitialCatalog,
  syncDailyBulletinsToFirestore,
  updateRegistrationInFirestore,
} from '../services/firestoreService';
import {
  AppRole,
  ApprovalStatus,
  CatalogLoadState,
  CertificateRecord,
  CourseProgram,
  CourseRegistration,
  EditorialPostRecord,
  EducationCategoryRecord,
  EffectiveAuthRole,
  Institution,
  OnlineEventItem,
  ProgramType,
  RegistrationStatus,
  TimeSlot,
  TrainingSystem,
  UserRoleRecord,
  VoucherCampaign,
} from '../types/education';
import { auth, PRIMARY_SUPER_ADMIN_EMAIL } from '../firebase';
import { formatVnd, parseDateParts } from '../utils/distance';
import { exportRegistrationsCsv } from '../utils/exportTools';
import { useLanguage } from '../i18n/LanguageContext';

type CmsTab =
  | 'overview'
  | 'reconciliation'
  | 'ecosystem'
  | 'partner_queue'
  | 'data_quality'
  | 'trust_center'
  | 'commercial'
  | 'pilot_ops'
  | 'growth'
  | 'courses'
  | 'registrations'
  | 'institutions'
  | 'editorial'
  | 'roles';

interface AdminCmsProps {
  user: User | null;
  authReady: boolean;
  effectiveRole: EffectiveAuthRole;
  isFirestoreSeeded: boolean;
  catalogLoadState?: CatalogLoadState;
  hasMoreCourses?: boolean;
  clockSource?: 'server' | 'device';
  nowUtcIso?: string;
  institutions: Institution[];
  editorialPosts: EditorialPostRecord[];
  portalCourses: CourseProgram[];
  portalRegistrations: CourseRegistration[];
  vouchers: VoucherCampaign[];
  issuedCertificates: CertificateRecord[];
  onlineEvents: OnlineEventItem[];
  onAddVoucher: (v: VoucherCampaign) => void;
  onToggleVoucher: (id: string) => void;
  onDeleteVoucher: (id: string) => void;
  onBulkCreateCourses: (courses: CourseProgram[]) => Promise<void> | void;
  onIssueCertificate: (cert: CertificateRecord) => void;
  onCreateOnlineEvent: (ev: OnlineEventItem) => void;
  onOpenLiveStudio: (ev: OnlineEventItem, role: 'instructor' | 'learner') => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToPortal: () => void;
  onOpenSchoolSubpage: (institutionId: string) => void;
  onRefreshPublicCatalog: () => Promise<void>;
  customCategories?: EducationCategoryRecord[];
  onAddCategory?: (category: EducationCategoryRecord) => void;
  onToggleCategory?: (id: string) => void;
}

const ROLE_LABELS: Record<AppRole, string> = {
  super_admin: 'Super Admin',
  editor: 'Biên tập viên',
  school_manager: 'Quản lý Trường',
  counselor: 'Tư vấn viên',
  parent: 'Phụ huynh',
  learner: 'Học viên',
};

const APPROVAL_LABELS: Record<ApprovalStatus, string> = {
  approved: 'Đã duyệt',
  pending: 'Chờ duyệt',
  rejected: 'Từ chối',
  draft: 'Bản nháp',
  expired: 'Hết hạn',
  flagged: 'Gắn cờ kiểm tra',
};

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

export default function AdminCms({
  user,
  authReady,
  effectiveRole,
  isFirestoreSeeded,
  catalogLoadState = 'ready',
  hasMoreCourses = false,
  clockSource = 'device',
  nowUtcIso,
  institutions,
  editorialPosts,
  portalCourses,
  portalRegistrations,
  vouchers,
  issuedCertificates,
  onlineEvents,
  onAddVoucher,
  onToggleVoucher,
  onDeleteVoucher,
  onBulkCreateCourses,
  onIssueCertificate,
  onCreateOnlineEvent,
  onOpenLiveStudio,
  onSignIn,
  onSignOut,
  onBackToPortal,
  onOpenSchoolSubpage,
  onRefreshPublicCatalog,
  customCategories = [],
  onAddCategory,
  onToggleCategory,
}: AdminCmsProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<CmsTab>('overview');
  const [cmsCourses, setCmsCourses] = useState<CourseProgram[]>([]);
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);
  const [userRoles, setUserRoles] = useState<UserRoleRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Course filters & creation form
  const [courseStatusFilter, setCourseStatusFilter] = useState<'all' | ApprovalStatus>(
    'all'
  );
  const [showNewCourseForm, setShowNewCourseForm] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCode, setCourseCode] = useState('KH-2701');
  const [courseInstId, setCourseInstId] = useState(
    effectiveRole.managedInstitutionId || institutions[0]?.id || 'ueh'
  );
  const [courseCatId, setCourseCatId] = useState(CATEGORY_GROUPS[0].id);
  const [courseProgramType, setCourseProgramType] = useState<ProgramType>('chung-chi');
  const [courseSystem, setCourseSystem] = useState<TrainingSystem>('Chứng chỉ nghề');
  const [courseCert, setCourseCert] = useState('');
  const [courseStartDate, setCourseStartDate] = useState('2027-01-15');
  const [courseSchedule, setCourseSchedule] = useState(
    'Tối Thứ 2 - 4 - 6 (18:30 – 21:00)'
  );
  const [courseSlot, setCourseSlot] = useState<TimeSlot>('Tối');
  const [courseDuration, setCourseDuration] = useState('08 tuần');
  const [courseTuition, setCourseTuition] = useState('4500000');
  const [courseSeats, setCourseSeats] = useState('15');
  const [courseSummary, setCourseSummary] = useState('');

  // Institution editor state
  const [editingInst, setEditingInst] = useState<Institution | null>(null);
  const [isCreatingInst, setIsCreatingInst] = useState(false);

  // Editorial publisher form
  const [edKind, setEdKind] = useState<'news' | 'classified'>('news');
  const [edTitle, setEdTitle] = useState('');
  const [edCategory, setEdCategory] = useState('Tuyển sinh 2027');
  const [edSummary, setEdSummary] = useState('');
  const [edBody, setEdBody] = useState('');
  const [edOrganizer, setEdOrganizer] = useState('');
  const [edDeadline, setEdDeadline] = useState('');
  const [edVenue, setEdVenue] = useState('');
  const [edMetric, setEdMetric] = useState('');

  // Registration inline note edits
  const [staffNotes, setStaffNotes] = useState<Record<string, string>>({});

  // Role assignment manual UID add
  const [manualUid, setManualUid] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualRole, setManualRole] = useState<AppRole>('school_manager');
  const [manualInstId, setManualInstId] = useState(institutions[0]?.id || 'ueh');

  const isStaff =
    effectiveRole.role === 'super_admin' ||
    effectiveRole.role === 'editor' ||
    effectiveRole.role === 'school_manager';

  const managedInstitution = useMemo(
    () => institutions.find((i) => i.id === effectiveRole.managedInstitutionId) || null,
    [institutions, effectiveRole.managedInstitutionId]
  );

  useEffect(() => {
    if (effectiveRole.role === 'school_manager' && effectiveRole.managedInstitutionId) {
      setCourseInstId(effectiveRole.managedInstitutionId);
    }
  }, [effectiveRole.role, effectiveRole.managedInstitutionId]);

  const loadWorkspaceData = useCallback(async () => {
    if (!user || !authReady || !auth.currentUser) return;
    setLoading(true);
    setActionMessage(null);
    try {
      await auth.currentUser.getIdToken();
      const [regs, courses, internalNotes] = await Promise.all([
        loadRegistrationsFromFirestore(
          effectiveRole.role,
          user.uid,
          effectiveRole.managedInstitutionId
        ),
        isStaff
          ? loadCmsCourses(effectiveRole.role, effectiveRole.managedInstitutionId)
          : Promise.resolve([]),
        isStaff
          ? loadRegistrationInternalNotes(
              effectiveRole.role,
              effectiveRole.managedInstitutionId
            ).catch(() => ({} as Record<string, { staffNote: string }>))
          : Promise.resolve({} as Record<string, { staffNote: string }>),
      ]);
      setRegistrations(regs);
      setCmsCourses(courses);

      const noteMap: Record<string, string> = {};
      regs.forEach((r) => {
        noteMap[r.id] = internalNotes[r.id]?.staffNote ?? r.staffNote ?? '';
      });
      setStaffNotes(noteMap);

      if (effectiveRole.role === 'super_admin' && auth.currentUser?.emailVerified) {
        try {
          const roles = await loadAdminUsersAndRoles();
          setUserRoles(roles);
        } catch {
          // Fallback to current admin account so CMS workspace stays usable
          setUserRoles([
            {
              uid: user.uid,
              email: user.email || '',
              displayName: user.displayName || 'Quản trị viên',
              role: 'super_admin',
              managedInstitutionId: '',
              status: 'active',
              updatedBy: 'system',
              updatedAtText: 'Đang hoạt động',
            },
          ]);
        }
      }
    } catch {
      setActionMessage({
        type: 'error',
        text: 'Không thể đồng bộ dữ liệu CMS từ máy chủ lúc này. Vui lòng thử nhấn "Làm mới" hoặc đăng nhập lại tài khoản quản trị.',
      });
    } finally {
      setLoading(false);
    }
  }, [user, authReady, effectiveRole.role, effectiveRole.managedInstitutionId, isStaff]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleSeedCatalog = async () => {
    if (!user || effectiveRole.role !== 'super_admin') return;
    setLoading(true);
    setActionMessage(null);
    try {
      const res = await seedInitialCatalog(user);
      await onRefreshPublicCatalog();
      await loadWorkspaceData();
      setActionMessage({
        type: 'success',
        text: `Đã khởi tạo dữ liệu lên Firestore thành công: ${res.institutionsCount} trường, ${res.coursesCount} khóa học và ${res.postsCount} tin bài.`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text:
          err instanceof Error
            ? `Lỗi khởi tạo dữ liệu: ${err.message.slice(0, 160)}`
            : 'Lỗi khởi tạo dữ liệu Firestore.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !courseTitle.trim() || !courseSummary.trim()) return;
    const targetInstId =
      effectiveRole.role === 'school_manager'
        ? effectiveRole.managedInstitutionId
        : courseInstId;
    const inst = institutions.find((i) => i.id === targetInstId) || institutions[0];
    if (!inst) return;
    const cat =
      CATEGORY_GROUPS.find((c) => c.id === courseCatId) || CATEGORY_GROUPS[0];

    setLoading(true);
    setActionMessage(null);
    try {
      await createCourseInFirestore(
        {
          id: `c-${Date.now()}`,
          title: courseTitle.trim(),
          code: courseCode.trim() || `KH-${Math.floor(1000 + Math.random() * 9000)}`,
          institutionId: inst.id,
          categoryId: cat.id,
          subcategory: cat.subcategories[0] || cat.name,
          programType: courseProgramType,
          trainingSystem: courseSystem,
          certificateName:
            courseCert.trim() || `Chứng nhận đào tạo — ${inst.shortName}`,
          startDate: courseStartDate,
          scheduleText: courseSchedule.trim(),
          timeSlot: courseSlot,
          duration: courseDuration.trim(),
          tuitionVnd: Number(courseTuition) || 0,
          targetAudience: 'Học viên, sinh viên và người đi làm trên toàn quốc.',
          summary: courseSummary.trim(),
          modules: [
            'Học phần lý thuyết cốt lõi & cập nhật tiêu chuẩn ngành',
            'Thực hành tình huống thực tế cùng giảng viên hướng dẫn',
            'Kiểm tra cuối khóa & cấp chứng chỉ / chứng nhận',
          ],
          campusName: inst.shortName,
          address: inst.address,
          district: inst.district,
          city: inst.city,
          lat: inst.lat,
          lng: inst.lng,
          views: 0,
          rating: 0,
          seatsLeft: Math.max(0, Number(courseSeats) || 0),
          postedDate: new Date().toISOString().slice(0, 10),
        },
        user.uid,
        effectiveRole.role
      );
      setCourseTitle('');
      setCourseSummary('');
      setCourseCert('');
      setShowNewCourseForm(false);
      await onRefreshPublicCatalog();
      await loadWorkspaceData();
      setActionMessage({
        type: 'success',
        text:
          effectiveRole.role === 'school_manager'
            ? 'Đã gửi khóa học mới — tin đang ở trạng thái Chờ duyệt bởi Ban Biên tập.'
            : 'Đã đăng khóa học mới lên chuyên trang thành công.',
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text:
          err instanceof Error
            ? `Không thể lưu khóa học (hãy đảm bảo đã đồng bộ danh mục trường lên Firestore): ${err.message.slice(0, 140)}`
            : 'Không thể lưu khóa học.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (
    courseId: string,
    updates: { approvalStatus?: ApprovalStatus; featured?: boolean }
  ) => {
    setLoading(true);
    try {
      await moderateCourseInFirestore(courseId, updates);
      await onRefreshPublicCatalog();
      await loadWorkspaceData();
      setActionMessage({ type: 'success', text: 'Đã cập nhật trạng thái khóa học.' });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message.slice(0, 140) : 'Lỗi cập nhật.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCourse = async (courseId: string) => {
    setLoading(true);
    try {
      await deleteCourseInFirestore(courseId);
      await onRefreshPublicCatalog();
      await loadWorkspaceData();
      setActionMessage({ type: 'success', text: 'Đã xóa khóa học khỏi hệ thống.' });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message.slice(0, 140) : 'Không thể xóa khóa học.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateLead = async (regId: string, status: RegistrationStatus) => {
    setLoading(true);
    try {
      await updateRegistrationInFirestore(regId, status, staffNotes[regId] || '');
      await loadWorkspaceData();
      setActionMessage({
        type: 'success',
        text: `Đã cập nhật hồ sơ đăng ký sang trạng thái "${REG_STATUS_LABELS[status]}".`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message.slice(0, 140) : 'Lỗi cập nhật hồ sơ.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveInstitution = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingInst) return;
    setLoading(true);
    try {
      await saveInstitutionInFirestore(editingInst, isCreatingInst, effectiveRole.role);
      setEditingInst(null);
      setIsCreatingInst(false);
      await onRefreshPublicCatalog();
      setActionMessage({
        type: 'success',
        text: 'Đã lưu thông tin trang con của trường/trung tâm lên Firestore.',
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message.slice(0, 140) : 'Lỗi lưu thông tin trường.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePublishEditorial = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !edTitle.trim() || !edSummary.trim()) return;
    setLoading(true);
    try {
      const paragraphs = edBody
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await publishEditorialPostInFirestore(
        {
          kind: edKind,
          title: edTitle.trim(),
          category: edCategory.trim() || 'Tuyển sinh',
          summary: edSummary.trim(),
          body: paragraphs.length > 0 ? paragraphs : [edSummary.trim()],
          organizer: edOrganizer.trim() || undefined,
          deadline: edDeadline.trim() || undefined,
          venue: edVenue.trim() || undefined,
          highlightMetric: edMetric.trim() || undefined,
          date: '19/12/2026',
        },
        user.uid
      );
      setEdTitle('');
      setEdSummary('');
      setEdBody('');
      setEdOrganizer('');
      setEdDeadline('');
      setEdVenue('');
      setEdMetric('');
      await onRefreshPublicCatalog();
      setActionMessage({ type: 'success', text: 'Đã xuất bản tin bài lên chuyên trang.' });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message.slice(0, 140) : 'Lỗi xuất bản tin bài.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAssignRole = async (
    target: { uid: string; email: string; displayName: string },
    role: AppRole,
    managedInstitutionId: string,
    status: 'active' | 'suspended'
  ) => {
    if (!user || effectiveRole.role !== 'super_admin') return;
    setLoading(true);
    try {
      await assignUserRoleInFirestore(
        target,
        role,
        managedInstitutionId,
        status,
        user.uid
      );
      await loadWorkspaceData();
      setActionMessage({
        type: 'success',
        text: `Đã phân quyền "${ROLE_LABELS[role]}" cho tài khoản ${target.email}.`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message.slice(0, 140) : 'Lỗi phân quyền.',
      });
    } finally {
      setLoading(false);
    }
  };

  const visibleCourses = useMemo(() => {
    if (courseStatusFilter === 'all') return cmsCourses;
    return cmsCourses.filter((c) => (c.approvalStatus || 'approved') === courseStatusFilter);
  }, [cmsCourses, courseStatusFilter]);

  const pendingCoursesCount = cmsCourses.filter(
    (c) => c.approvalStatus === 'pending'
  ).length;
  const newLeadsCount = registrations.filter((r) => r.status === 'new').length;

  const roleLabelByLocale: Record<AppRole, string> = isEn
    ? {
        super_admin: 'Super Admin',
        editor: 'Editor',
        school_manager: 'Institution Manager',
        counselor: 'Counselor',
        parent: 'Parent',
        learner: 'Learner',
      }
    : ROLE_LABELS;

  // Unauthenticated Gate
  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-sm text-[#57534E]">
        {isEn
          ? 'Checking session and role permissions...'
          : 'Đang kiểm tra phiên đăng nhập và phân quyền...'}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white border border-[#E4E1DA] p-8">
          <p className="text-xs font-semibold text-[#C8232C]">
            {isEn
              ? 'Admin CMS & Admissions Partner Portal'
              : 'Cổng Quản trị CMS & Đơn vị Tuyển sinh'}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#18181B] mt-1">
            {isEn
              ? 'Sign in with an admin or partner account'
              : 'Đăng nhập tài khoản quản trị hoặc đại diện trường'}
          </h1>
          <p className="text-sm text-[#44403C] mt-3 leading-relaxed">
            {isEn
              ? 'Use a verified Google account to access Admin CMS, approve courses, manage institution pages, and track learner consultation requests.'
              : 'Sử dụng tài khoản Google đã xác thực để truy cập hệ thống quản trị nội dung (Admin CMS), phê duyệt khóa học, quản lý trang con trường đào tạo và theo dõi hồ sơ đăng ký tư vấn học viên.'}
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border-t border-b border-[#E4E1DA] py-4">
            <div>
              <div className="font-semibold text-[#18181B]">Super Admin</div>
              <div className="text-[#57534E] mt-0.5">
                {isEn
                  ? 'Manage roles, institutions, courses, and platform governance'
                  : 'Phân quyền tài khoản, quản trị toàn bộ trường, khóa học & dữ liệu'}
              </div>
            </div>
            <div>
              <div className="font-semibold text-[#18181B]">{isEn ? 'Editor' : 'Biên tập viên'}</div>
              <div className="text-[#57534E] mt-0.5">
                {isEn
                  ? 'Approve new courses, publish news, and review admissions notices'
                  : 'Duyệt khóa học mới, xuất bản tin tức & quảng cáo tuyển sinh'}
              </div>
            </div>
            <div>
              <div className="font-semibold text-[#18181B]">
                {isEn ? 'Institution Manager' : 'Quản lý Trường'}
              </div>
              <div className="text-[#57534E] mt-0.5">
                {isEn
                  ? 'Update institution profile, cohort dates, and learner applications'
                  : 'Cập nhật trang con trường, đăng lịch khai giảng & xử lý hồ sơ học viên'}
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {isEn ? 'Sign in with Google' : 'Đăng nhập bằng Google'}
            </button>
            <button
              type="button"
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#44403C] hover:bg-[#F3F1EC] rounded cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {isEn ? 'Back to portal' : 'Quay lại chuyên trang'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Sidebar items filtered strictly by RBAC role
  const sidebarItems: { id: CmsTab; label: string; icon: typeof Shield; visible: boolean }[] = [
    { id: 'overview', label: isEn ? 'Overview' : 'Tổng quan', icon: Database, visible: true },
    {
      id: 'reconciliation',
      label: isEn ? 'Metrics Reconciliation' : 'Đối soát số liệu',
      icon: Shield,
      visible: isStaff,
    },
    {
      id: 'ecosystem',
      label: isEn ? 'HH01–16 Ecosystem & Flags' : 'Hệ sinh thái HH01–16 & Flags',
      icon: Sparkles,
      visible: isStaff,
    },
    {
      id: 'partner_queue',
      label: isEn ? 'Partner Review Queue' : 'Duyệt hồ sơ Đối tác',
      icon: Building2,
      visible: effectiveRole.role === 'super_admin' || effectiveRole.role === 'editor',
    },
    {
      id: 'data_quality',
      label: isEn ? 'Data Quality & CSV' : 'Chất lượng dữ liệu & CSV',
      icon: Database,
      visible: isStaff,
    },
    {
      id: 'trust_center',
      label: isEn ? 'Trust Center' : 'Trust Center (Minh bạch)',
      icon: Shield,
      visible: isStaff,
    },
    {
      id: 'commercial',
      label: isEn ? 'Commercial Flags (Locked)' : 'Commercial Activation (Khóa)',
      icon: Shield,
      visible: effectiveRole.role === 'super_admin',
    },
    {
      id: 'pilot_ops',
      label: isEn ? 'Production Control Center' : 'Trung tâm Kiểm soát Vận hành',
      icon: Database,
      visible: effectiveRole.role === 'super_admin' || effectiveRole.role === 'editor',
    },
    {
      id: 'growth',
      label: 'Kanban CRM · CSV · QR',
      icon: Sparkles,
      visible: isStaff,
    },
    { id: 'courses', label: isEn ? 'Courses & Approvals' : 'Khóa học & Duyệt tin', icon: BookOpen, visible: isStaff },
    {
      id: 'registrations',
      label: isStaff
        ? isEn
          ? 'Admissions CRM'
          : 'Hồ sơ tuyển sinh (CRM)'
        : isEn
        ? 'My Registrations'
        : 'Phiếu đăng ký của tôi',
      icon: FileText,
      visible: true,
    },
    {
      id: 'institutions',
      label:
        effectiveRole.role === 'school_manager'
          ? isEn
            ? 'My Institution Page'
            : 'Trang con Trường của tôi'
          : isEn
          ? 'Institutions'
          : 'Trường & Trung tâm',
      icon: Building2,
      visible: isStaff,
    },
    {
      id: 'editorial',
      label: isEn ? 'Editorial & Bulletins' : 'Tin tức & Quảng cáo',
      icon: FileText,
      visible: effectiveRole.role === 'super_admin' || effectiveRole.role === 'editor',
    },
    {
      id: 'roles',
      label: isEn ? 'Accounts & RBAC Roles' : 'Tài khoản & Phân quyền',
      icon: Users,
      visible: effectiveRole.role === 'super_admin',
    },
  ];

  const manageableInstitutions =
    effectiveRole.role === 'school_manager'
      ? institutions.filter((i) => i.id === effectiveRole.managedInstitutionId)
      : institutions;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Top CMS Workspace Breadcrumb & Account Strip */}
      <div className="bg-white border border-[#E4E1DA] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
          <button
            type="button"
            onClick={onBackToPortal}
            className="inline-flex items-center gap-1 font-semibold text-[#18181B] hover:text-[#C8232C] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {isEn ? 'Public portal' : 'Chuyên trang công khai'}
          </button>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#18181B]">Admin CMS</span>
          <span aria-hidden="true">/</span>
          <span className="text-[#0F4C81] font-semibold">
            {roleLabelByLocale[effectiveRole.role]}
            {managedInstitution ? ` (${managedInstitution.shortName})` : ''}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="text-[#44403C] hidden sm:inline">
            {user.displayName || user.email} ({user.email})
          </span>
          <button
            type="button"
            onClick={loadWorkspaceData}
            disabled={loading}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E4E1DA] rounded hover:bg-[#FAF9F6] text-[#18181B] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh' : 'Làm mới'}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E4E1DA] rounded hover:bg-[#FAF9F6] text-[#C8232C] font-medium cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {isEn ? 'Sign out' : 'Đăng xuất'}
          </button>
        </div>
      </div>

      {/* Action feedback notification */}
      {actionMessage && (
        <div
          className={`mt-4 px-4 py-3 border text-xs flex items-center justify-between gap-3 ${
            actionMessage.type === 'success'
              ? 'bg-white border-[#14532D]/40 text-[#14532D]'
              : 'bg-white border-[#C8232C]/40 text-[#C8232C]'
          }`}
        >
          <span>{actionMessage.text}</span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace Grid: Mobile Horizontal Tab Strip + Desktop 240px Sidebar */}
      <div className="mt-4 sm:mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        <aside className="lg:col-span-3 xl:col-span-2 bg-white border border-[#E4E1DA] p-2.5 sm:p-3">
          <div className="hidden lg:block px-2.5 py-2 border-b border-[#E4E1DA] mb-2">
            <div className="text-xs font-semibold text-[#18181B]">
              {isEn ? 'Admin Modules' : 'Phân hệ quản trị'}
            </div>
            <div className="text-[11px] text-[#78716C] mt-0.5 truncate">
              UID: <span className="font-mono">{user.uid.slice(0, 12)}…</span>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-0.5 lg:pb-0">
            {sidebarItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`min-h-[40px] lg:min-h-0 lg:w-full px-3 py-2 text-left text-xs font-medium rounded flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#18181B] text-white font-semibold'
                        : 'text-[#44403C] hover:bg-[#FAF9F6] hover:text-[#18181B]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </nav>
        </aside>

        <div className="lg:col-span-9 xl:col-span-10 space-y-6">
          {/* ================================================================
              TAB 1: OVERVIEW
          ================================================================ */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Super Admin Database Initialization Banner */}
              {effectiveRole.role === 'super_admin' && (
                <div className="bg-white border border-[#E4E1DA] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#0F4C81]">
                      Trạng thái cơ sở dữ liệu Cloud Firestore
                    </p>
                    <h2 className="font-serif text-lg font-bold text-[#18181B] mt-0.5">
                      {isFirestoreSeeded
                        ? 'Cơ sở dữ liệu tuyển sinh đang hoạt động đồng bộ'
                        : 'Khởi tạo danh mục Trường & Khóa học chuẩn lên Firestore'}
                    </h2>
                    <p className="text-xs text-[#57534E] mt-1 max-w-2xl">
                      {isFirestoreSeeded
                        ? 'Toàn bộ trường đào tạo, khóa học, tin tuyển sinh và phân quyền tài khoản đang lưu trực tiếp trên Firestore. Bạn có thể đồng bộ lại danh mục mẫu nếu cần.'
                        : `Nhấn nút bên phải để ghi toàn bộ ${institutions.length} đơn vị đào tạo, ${portalCourses.length} khóa học trong danh mục biên tập và tin tuyển sinh lên Firestore để bắt đầu quản trị, duyệt tin và nhận hồ sơ đăng ký trực tiếp.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleSeedCatalog}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {isFirestoreSeeded
                      ? 'Đồng bộ lại dữ liệu chuẩn'
                      : 'Khởi tạo dữ liệu lên Firestore'}
                  </button>
                </div>
              )}

              {/* Learner Notice if not staff */}
              {!isStaff && (
                <div className="bg-white border border-[#E4E1DA] p-6">
                  <h2 className="font-serif text-xl font-bold text-[#18181B]">
                    Tài khoản Học viên đang hoạt động
                  </h2>
                  <p className="text-sm text-[#44403C] mt-2 leading-relaxed max-w-2xl">
                    Bạn hiện đang đăng nhập với quyền <strong>Học viên</strong>. Hồ sơ khóa học đã lưu và các phiếu đăng ký giữ chỗ của bạn được đồng bộ bảo mật theo tài khoản Google. Nếu bạn là đại diện tuyển sinh của Trường/Trung tâm hoặc Biên tập viên, hãy cung cấp mã UID dưới đây cho Super Admin để được cấp quyền quản lý trong mục <em>Tài khoản &amp; Phân quyền</em>.
                  </p>
                  <div className="mt-4 p-3 bg-[#FAF9F6] border border-[#E4E1DA] text-xs font-mono text-[#18181B]">
                    Email: {user.email} · UID: {user.uid}
                  </div>
                </div>
              )}

              {/* Operational KPI Row (Real Counts, Tabular Figures) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
                <div className="bg-white border border-[#E4E1DA] p-4">
                  <div className="text-xs text-[#57534E]">
                    {effectiveRole.role === 'school_manager'
                      ? 'Khóa học của trường'
                      : 'Khóa học trên hệ thống'}
                  </div>
                  <div className="font-serif text-3xl font-bold text-[#18181B] mt-1">
                    {cmsCourses.length}
                  </div>
                  <div className="text-xs text-[#78716C] mt-1">
                    {pendingCoursesCount} tin đang chờ duyệt
                  </div>
                </div>

                <div className="bg-white border border-[#E4E1DA] p-4">
                  <div className="text-xs text-[#57534E]">
                    {isStaff ? 'Hồ sơ đăng ký tư vấn' : 'Phiếu đăng ký của tôi'}
                  </div>
                  <div className="font-serif text-3xl font-bold text-[#C8232C] mt-1">
                    {registrations.length}
                  </div>
                  <div className="text-xs text-[#78716C] mt-1">
                    {newLeadsCount} hồ sơ mới chưa xử lý
                  </div>
                </div>

                <div className="bg-white border border-[#E4E1DA] p-4">
                  <div className="text-xs text-[#57534E]">Trang con Trường / Trung tâm</div>
                  <div className="font-serif text-3xl font-bold text-[#0F4C81] mt-1">
                    {manageableInstitutions.length}
                  </div>
                  <div className="text-xs text-[#78716C] mt-1">
                    Có trang tuyển sinh độc lập
                  </div>
                </div>

                <div className="bg-white border border-[#E4E1DA] p-4">
                  <div className="text-xs text-[#57534E]">Vai trò truy cập</div>
                  <div className="font-serif text-xl font-bold text-[#14532D] mt-2">
                    {ROLE_LABELS[effectiveRole.role]}
                  </div>
                  <div className="text-xs text-[#78716C] mt-1 truncate">
                    {managedInstitution
                      ? managedInstitution.shortName
                      : effectiveRole.role === 'super_admin'
                      ? 'Toàn quyền hệ thống'
                      : 'Bảo vệ bằng Firestore Rules'}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reconciliation' && isStaff && (
            <ReconciliationPanel
              source={isFirestoreSeeded ? 'firestore' : 'editorial_seed'}
              catalogLoadState={catalogLoadState}
              courses={cmsCourses.length > 0 ? cmsCourses : portalCourses}
              institutions={institutions}
              loadedCount={cmsCourses.length > 0 ? cmsCourses.length : portalCourses.length}
              hasMoreCourses={hasMoreCourses}
              clockSource={clockSource}
              nowUtcIso={nowUtcIso}
              onRefresh={() => {
                loadWorkspaceData();
                onRefreshPublicCatalog();
              }}
            />
          )}

          {activeTab === 'ecosystem' && isStaff && (
            <EcosystemGovernancePanel
              customCategories={customCategories}
              onAddCategory={(cat) => onAddCategory?.(cat)}
              onToggleCategory={(id) => onToggleCategory?.(id)}
            />
          )}

          {activeTab === 'partner_queue' &&
            (effectiveRole.role === 'super_admin' || effectiveRole.role === 'editor') && (
              <PartnerReviewQueuePanel
                reviewerUid={user?.uid || null}
                reviewerEmail={user?.email || 'admin'}
              />
            )}

          {activeTab === 'data_quality' && isStaff && (
            <DataQualityCenterPanel
              courses={cmsCourses.length > 0 ? cmsCourses : portalCourses}
              institutions={institutions}
              userUid={user?.uid || null}
              tenantId={effectiveRole.managedInstitutionId || 'platform'}
            />
          )}

          {activeTab === 'trust_center' && isStaff && (
            <TrustCenterPanel
              institutions={institutions}
              courses={cmsCourses.length > 0 ? cmsCourses : portalCourses}
            />
          )}

          {activeTab === 'commercial' && effectiveRole.role === 'super_admin' && (
            <CommercialActivationPanel />
          )}

          {activeTab === 'pilot_ops' &&
            (effectiveRole.role === 'super_admin' || effectiveRole.role === 'editor') && (
              <PilotOperationsPanel
                courses={cmsCourses.length > 0 ? cmsCourses : portalCourses}
                institutions={institutions}
                userUid={user?.uid || null}
              />
            )}

          {/* ================================================================
              TAB 2: COURSES & MODERATION
          ================================================================ */}
          {activeTab === 'courses' && isStaff && (
            <div className="bg-white border border-[#E4E1DA] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E1DA]">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#18181B]">
                    Quản lý Khóa học &amp; Phê duyệt tin tuyển sinh
                  </h2>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    {effectiveRole.role === 'school_manager'
                      ? `Các khóa học bạn gửi sẽ tự động chuyển vào hàng đợi duyệt của Ban Biên tập trước khi hiển thị công khai.`
                      : `Phê duyệt, từ chối hoặc đánh dấu khóa học nổi bật trên chuyên trang.`}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowNewCourseForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showNewCourseForm ? 'Đóng biểu mẫu' : 'Thêm khóa học mới'}
                </button>
              </div>

              {showNewCourseForm && (
                <form
                  onSubmit={handleCreateCourse}
                  className="p-4 bg-[#FAF9F6] border border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                >
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Tên khóa học / Chương trình *
                    </label>
                    <input
                      required
                      type="text"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      placeholder="VD: Chứng chỉ Quản trị Dự án Chuẩn Quốc tế PMP"
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Mã lớp
                    </label>
                    <input
                      type="text"
                      value={courseCode}
                      onChange={(e) => setCourseCode(e.target.value)}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Trường / Trung tâm
                    </label>
                    <select
                      disabled={effectiveRole.role === 'school_manager'}
                      value={courseInstId}
                      onChange={(e) => setCourseInstId(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded disabled:bg-[#F3F1EC]"
                    >
                      {manageableInstitutions.map((i) => (
                        <option key={i.id} value={i.id}>
                          {i.shortName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Nhóm ngành
                    </label>
                    <select
                      value={courseCatId}
                      onChange={(e) => setCourseCatId(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    >
                      {CATEGORY_GROUPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Loại hình
                    </label>
                    <select
                      value={courseProgramType}
                      onChange={(e) => setCourseProgramType(e.target.value as ProgramType)}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    >
                      {Object.entries(PROGRAM_TYPE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Hệ đào tạo
                    </label>
                    <select
                      value={courseSystem}
                      onChange={(e) => setCourseSystem(e.target.value as TrainingSystem)}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    >
                      {[
                        'Sau Đại học',
                        'Đại học - Cao đẳng',
                        'Trung cấp',
                        'Chứng chỉ quốc tế',
                        'Chứng chỉ nghề',
                        'Khóa chuyên đề',
                        'Bồi dưỡng kỹ năng',
                      ].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Ngày khai giảng
                    </label>
                    <input
                      type="date"
                      value={courseStartDate}
                      onChange={(e) => setCourseStartDate(e.target.value)}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Ca học
                    </label>
                    <select
                      value={courseSlot}
                      onChange={(e) => setCourseSlot(e.target.value as TimeSlot)}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    >
                      {['Sáng', 'Chiều', 'Tối', 'Cuối tuần', 'Linh hoạt'].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Lịch học chi tiết
                    </label>
                    <input
                      type="text"
                      value={courseSchedule}
                      onChange={(e) => setCourseSchedule(e.target.value)}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Học phí (VNĐ)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={100000}
                      value={courseTuition}
                      onChange={(e) => setCourseTuition(e.target.value)}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded font-mono tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Thời lượng &amp; Chỉ tiêu
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={courseDuration}
                        onChange={(e) => setCourseDuration(e.target.value)}
                        className="flex-1 h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                      />
                      <input
                        type="number"
                        min={1}
                        value={courseSeats}
                        onChange={(e) => setCourseSeats(e.target.value)}
                        className="w-20 h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Chứng chỉ / Văn bằng cấp sau khóa
                    </label>
                    <input
                      type="text"
                      value={courseCert}
                      onChange={(e) => setCourseCert(e.target.value)}
                      placeholder="VD: Chứng chỉ hoàn thành chuyên đề do nhà trường cấp"
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Tóm tắt chương trình đào tạo *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={courseSummary}
                      onChange={(e) => setCourseSummary(e.target.value)}
                      placeholder="Mô tả mục tiêu đầu ra, điểm nổi bật của khóa học (tối thiểu 10 ký tự)..."
                      className="w-full p-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewCourseForm(false)}
                      className="px-3 py-1.5 text-xs text-[#44403C] hover:bg-[#EAE6DD] rounded cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded cursor-pointer disabled:opacity-50"
                    >
                      {effectiveRole.role === 'school_manager'
                        ? 'Gửi chờ phê duyệt'
                        : 'Lưu & Xuất bản ngay'}
                    </button>
                  </div>
                </form>
              )}

              {/* Status Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F1EC] rounded-md w-fit">
                {(['all', 'approved', 'pending', 'rejected'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCourseStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded cursor-pointer ${
                      courseStatusFilter === st
                        ? 'bg-white text-[#18181B] font-semibold shadow-xs'
                        : 'text-[#57534E] hover:text-[#18181B]'
                    }`}
                  >
                    {st === 'all' ? 'Tất cả' : APPROVAL_LABELS[st]}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto border border-[#E4E1DA]">
                <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                  <thead>
                    <tr className="bg-[#FAF9F6] border-b border-[#18181B] font-semibold text-[#44403C]">
                      <th className="py-2.5 px-3">Khóa học &amp; Mã</th>
                      <th className="py-2.5 px-3">Đơn vị</th>
                      <th className="py-2.5 px-3">Khai giảng</th>
                      <th className="py-2.5 px-3 text-right">Học phí</th>
                      <th className="py-2.5 px-3">Trạng thái</th>
                      <th className="py-2.5 px-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1DA]">
                    {visibleCourses.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#57534E]">
                          Chưa có khóa học nào trong Firestore ở bộ lọc này.
                          {effectiveRole.role === 'super_admin' && !isFirestoreSeeded
                            ? ' Hãy nhấn "Khởi tạo dữ liệu lên Firestore" ở mục Tổng quan.'
                            : ''}
                        </td>
                      </tr>
                    ) : (
                      visibleCourses.map((c) => {
                        const status = c.approvalStatus || 'approved';
                        const statusColor =
                          status === 'approved'
                            ? 'text-[#14532D]'
                            : status === 'pending'
                            ? 'text-[#B45309]'
                            : 'text-[#C8232C]';
                        return (
                          <tr key={c.id} className="hover:bg-[#FAF9F6]">
                            <td className="py-3 px-3 max-w-xs">
                              <div className="font-semibold text-[#18181B] leading-snug">
                                {c.title}
                              </div>
                              <div className="text-[#78716C] mt-0.5 tabular-nums">
                                {c.code} · {c.trainingSystem}
                                {c.featured ? ' · Tiêu điểm' : ''}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-[#44403C]">
                              {c.campusName} ({c.district})
                            </td>
                            <td className="py-3 px-3 font-mono tabular-nums text-[#0F4C81]">
                              {parseDateParts(c.startDate).fullDisplay}
                            </td>
                            <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                              {formatVnd(c.tuitionVnd)}
                            </td>
                            <td className={`py-3 px-3 font-semibold ${statusColor}`}>
                              {APPROVAL_LABELS[status]}
                            </td>
                            <td className="py-3 px-3 text-right whitespace-nowrap space-x-2">
                              {(effectiveRole.role === 'super_admin' ||
                                effectiveRole.role === 'editor') && (
                                <>
                                  {status !== 'approved' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleModerate(c.id, {
                                          approvalStatus: 'approved',
                                        })
                                      }
                                      className="text-[#14532D] font-semibold hover:underline cursor-pointer"
                                    >
                                      Duyệt
                                    </button>
                                  )}
                                  {status !== 'rejected' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleModerate(c.id, {
                                          approvalStatus: 'rejected',
                                        })
                                      }
                                      className="text-[#B45309] font-medium hover:underline cursor-pointer"
                                    >
                                      Từ chối
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleModerate(c.id, { featured: !c.featured })
                                    }
                                    className="text-[#0F4C81] font-medium hover:underline cursor-pointer"
                                  >
                                    {c.featured ? 'Bỏ tiêu điểm' : 'Tiêu điểm'}
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteCourse(c.id)}
                                className="text-[#C8232C] hover:underline cursor-pointer"
                              >
                                Xóa
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 3: REGISTRATIONS / ADMISSIONS CRM
          ================================================================ */}
          {activeTab === 'registrations' && (
            <div className="bg-white border border-[#E4E1DA] p-5 space-y-4">
              <div className="pb-3 border-b border-[#E4E1DA] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#18181B]">
                    {isStaff
                      ? 'Hồ sơ Học viên Đăng ký Tư vấn & Giữ chỗ (CRM)'
                      : 'Lịch sử Phiếu đăng ký của tôi'}
                  </h2>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Dữ liệu liên hệ học viên được bảo vệ riêng tư theo từng trường quản lý và chủ sở hữu hồ sơ.
                  </p>
                </div>

                {isStaff && registrations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => exportRegistrationsCsv(registrations)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#14532D] hover:bg-[#18181B] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Xuất CSV (Excel)
                  </button>
                )}
              </div>

              <div className="overflow-x-auto border border-[#E4E1DA]">
                <table className="w-full text-left border-collapse min-w-[780px] text-xs">
                  <thead>
                    <tr className="bg-[#FAF9F6] border-b border-[#18181B] font-semibold text-[#44403C]">
                      <th className="py-2.5 px-3">Học viên &amp; Liên hệ</th>
                      <th className="py-2.5 px-3">Khóa học &amp; Trường</th>
                      <th className="py-2.5 px-3">Ghi chú học viên</th>
                      <th className="py-2.5 px-3">Trạng thái</th>
                      {isStaff && <th className="py-2.5 px-3">Xử lý tư vấn</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1DA]">
                    {registrations.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isStaff ? 5 : 4}
                          className="py-8 text-center text-[#57534E]"
                        >
                          Chưa có hồ sơ đăng ký nào trong phạm vi quyền của bạn.
                        </td>
                      </tr>
                    ) : (
                      registrations.map((reg) => {
                        const isTerminal =
                          reg.status === 'enrolled' || reg.status === 'cancelled';
                        const canEdit =
                          isStaff &&
                          (!isTerminal || effectiveRole.role === 'super_admin');
                        const statusColor =
                          reg.status === 'enrolled'
                            ? 'text-[#14532D]'
                            : reg.status === 'contacted'
                            ? 'text-[#0F4C81]'
                            : reg.status === 'cancelled'
                            ? 'text-[#78716C]'
                            : 'text-[#C8232C]';

                        return (
                          <tr key={reg.id} className="hover:bg-[#FAF9F6]">
                            <td className="py-3 px-3 align-top">
                              <div className="font-semibold text-[#18181B]">
                                {reg.learnerName}
                              </div>
                              <div className="font-mono text-[#0F4C81] tabular-nums mt-0.5">
                                {reg.phone}
                              </div>
                              {reg.email && (
                                <div className="text-[#78716C]">{reg.email}</div>
                              )}
                              <div className="text-[#78716C] tabular-nums mt-0.5">
                                {reg.createdAt}
                              </div>
                            </td>
                            <td className="py-3 px-3 align-top max-w-xs">
                              <div className="font-medium text-[#18181B] leading-snug">
                                {reg.courseTitle}
                              </div>
                              <div className="text-[#57534E] mt-0.5">
                                {reg.institutionName}
                              </div>
                            </td>
                            <td className="py-3 px-3 align-top text-[#44403C] max-w-[200px]">
                              {reg.note || '—'}
                            </td>
                            <td className={`py-3 px-3 align-top font-semibold ${statusColor}`}>
                              {REG_STATUS_LABELS[reg.status]}
                              {reg.staffNote && !canEdit && (
                                <div className="text-[11px] font-normal text-[#57534E] mt-1">
                                  Ghi chú: {reg.staffNote}
                                </div>
                              )}
                            </td>
                            {isStaff && (
                              <td className="py-3 px-3 align-top">
                                {canEdit ? (
                                  <div className="space-y-1.5 max-w-[240px]">
                                    <input
                                      type="text"
                                      value={staffNotes[reg.id] ?? ''}
                                      onChange={(e) =>
                                        setStaffNotes((prev) => ({
                                          ...prev,
                                          [reg.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Ghi chú tư vấn viên..."
                                      className="w-full h-8 px-2 text-xs bg-white border border-[#D6D2C9] rounded"
                                    />
                                    <div className="flex flex-wrap gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateLead(reg.id, 'contacted')
                                        }
                                        className="px-2 py-1 text-[11px] font-medium border border-[#0F4C81] text-[#0F4C81] hover:bg-[#0F4C81] hover:text-white rounded cursor-pointer"
                                      >
                                        Đã liên hệ
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateLead(reg.id, 'enrolled')
                                        }
                                        className="px-2 py-1 text-[11px] font-medium border border-[#14532D] text-[#14532D] hover:bg-[#14532D] hover:text-white rounded cursor-pointer"
                                      >
                                        Chốt ghi danh
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleUpdateLead(reg.id, 'cancelled')
                                        }
                                        className="px-2 py-1 text-[11px] font-medium border border-[#D6D2C9] text-[#57534E] hover:bg-[#F3F1EC] rounded cursor-pointer"
                                      >
                                        Hủy
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-[#78716C]">
                                    Đã khóa trạng thái cuối
                                  </span>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 4: INSTITUTIONS & SCHOOL MICROSITE MANAGER
          ================================================================ */}
          {activeTab === 'institutions' && isStaff && (
            <div className="bg-white border border-[#E4E1DA] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E1DA]">
                <div>
                  <h2 className="font-serif text-xl font-bold text-[#18181B]">
                    Quản lý Trang con Trường &amp; Trung tâm Tuyển sinh
                  </h2>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Mỗi đơn vị đào tạo có một trang con riêng (/truong/mã-trường) hiển thị thông báo tuyển sinh, học bổng và toàn bộ lịch khai giảng.
                  </p>
                </div>

                {(effectiveRole.role === 'super_admin' ||
                  effectiveRole.role === 'editor') && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingInst(true);
                      setEditingInst({
                        id: `truong-${Date.now().toString().slice(-4)}`,
                        name: '',
                        shortName: '',
                        monogram: 'TR',
                        emblemAccent: '#0F4C81',
                        type: 'Trung tâm đào tạo',
                        address: '',
                        district: LEARNER_LOCATIONS[0].district,
                        city: LEARNER_LOCATIONS[0].city,
                        lat: LEARNER_LOCATIONS[0].lat,
                        lng: LEARNER_LOCATIONS[0].lng,
                        hotline: '(028) ',
                        accreditation: 'Sở GD&ĐT cấp phép hoạt động',
                        systemsOffered: ['Chứng chỉ nghề', 'Khóa chuyên đề'],
                        description: '',
                        admissionBanner: '',
                        scholarshipNote: '',
                        website: '',
                        verified: true,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tạo trang con trường mới
                  </button>
                )}
              </div>

              {editingInst && (
                <form
                  onSubmit={handleSaveInstitution}
                  className="p-5 bg-[#FAF9F6] border border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <div className="sm:col-span-2 flex items-center justify-between pb-2 border-b border-[#E4E1DA]">
                    <span className="font-serif text-base font-bold text-[#18181B]">
                      {isCreatingInst
                        ? 'Khởi tạo trang con đơn vị đào tạo mới'
                        : `Chỉnh sửa trang con: ${editingInst.shortName}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingInst(null);
                        setIsCreatingInst(false);
                      }}
                      className="text-xs text-[#57534E] hover:text-[#18181B] cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Mã định danh URL (/truong/...) *
                    </label>
                    <input
                      required
                      disabled={!isCreatingInst}
                      type="text"
                      value={editingInst.id}
                      onChange={(e) =>
                        setEditingInst({ ...editingInst, id: e.target.value })
                      }
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded font-mono disabled:bg-[#F3F1EC]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Tên hiển thị đầy đủ *
                    </label>
                    <input
                      required
                      disabled={effectiveRole.role === 'school_manager'}
                      type="text"
                      value={editingInst.name}
                      onChange={(e) =>
                        setEditingInst({ ...editingInst, name: e.target.value })
                      }
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded disabled:bg-[#F3F1EC]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Tên viết gọn *
                    </label>
                    <input
                      required
                      disabled={effectiveRole.role === 'school_manager'}
                      type="text"
                      value={editingInst.shortName}
                      onChange={(e) =>
                        setEditingInst({ ...editingInst, shortName: e.target.value })
                      }
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded disabled:bg-[#F3F1EC]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-[#44403C] mb-1">
                        Ký hiệu dấu ấn
                      </label>
                      <input
                        disabled={effectiveRole.role === 'school_manager'}
                        type="text"
                        maxLength={6}
                        value={editingInst.monogram}
                        onChange={(e) =>
                          setEditingInst({ ...editingInst, monogram: e.target.value })
                        }
                        className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded font-serif font-bold disabled:bg-[#F3F1EC]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#44403C] mb-1">
                        Hotline tuyển sinh *
                      </label>
                      <input
                        required
                        type="text"
                        value={editingInst.hotline}
                        onChange={(e) =>
                          setEditingInst({ ...editingInst, hotline: e.target.value })
                        }
                        className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Địa chỉ cơ sở chính *
                    </label>
                    <input
                      required
                      type="text"
                      value={editingInst.address}
                      onChange={(e) =>
                        setEditingInst({ ...editingInst, address: e.target.value })
                      }
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Khu vực tọa độ gần học viên
                    </label>
                    <select
                      value={
                        LEARNER_LOCATIONS.find(
                          (l) =>
                            l.district === editingInst.district &&
                            l.city === editingInst.city
                        )?.id || LEARNER_LOCATIONS[0].id
                      }
                      onChange={(e) => {
                        const found = LEARNER_LOCATIONS.find(
                          (l) => l.id === e.target.value
                        );
                        if (found) {
                          setEditingInst({
                            ...editingInst,
                            district: found.district,
                            city: found.city,
                            lat: found.lat,
                            lng: found.lng,
                          });
                        }
                      }}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    >
                      {LEARNER_LOCATIONS.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Thông báo tuyển sinh nổi bật trên trang con
                    </label>
                    <input
                      type="text"
                      value={editingInst.admissionBanner || ''}
                      onChange={(e) =>
                        setEditingInst({
                          ...editingInst,
                          admissionBanner: e.target.value,
                        })
                      }
                      placeholder="VD: Tuyển sinh đợt 1/2027 — Nhận hồ sơ trực tuyến và xét miễn thi tiếng Anh..."
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Chính sách học bổng &amp; ưu đãi học phí
                    </label>
                    <input
                      type="text"
                      value={editingInst.scholarshipNote || ''}
                      onChange={(e) =>
                        setEditingInst({
                          ...editingInst,
                          scholarshipNote: e.target.value,
                        })
                      }
                      placeholder="VD: Giảm 10% học phí khi đăng ký sớm trước ngày khai giảng 7 ngày..."
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Giới thiệu năng lực đào tạo *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={editingInst.description}
                      onChange={(e) =>
                        setEditingInst({ ...editingInst, description: e.target.value })
                      }
                      className="w-full p-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2 flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded cursor-pointer disabled:opacity-50"
                    >
                      Lưu trang con trường
                    </button>
                  </div>
                </form>
              )}

              <div className="divide-y divide-[#E4E1DA] border border-[#E4E1DA]">
                {manageableInstitutions.map((inst) => (
                  <div
                    key={inst.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <InstitutionLogo institution={inst} size="md" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#18181B] truncate">
                          {inst.name}
                        </div>
                        <div className="text-xs text-[#57534E] truncate">
                          /truong/{inst.id} · {inst.district}, {inst.city} · {inst.hotline}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      <button
                        type="button"
                        onClick={() => onOpenSchoolSubpage(inst.id)}
                        className="inline-flex items-center gap-1 text-[#0F4C81] font-semibold hover:underline cursor-pointer"
                      >
                        Mở trang con <ExternalLink className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsCreatingInst(false);
                          setEditingInst(inst);
                        }}
                        className="px-3 py-1.5 border border-[#D6D2C9] rounded font-medium text-[#18181B] hover:border-[#18181B] cursor-pointer"
                      >
                        Chỉnh sửa
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 5: EDITORIAL NEWS & CLASSIFIEDS
          ================================================================ */}
          {activeTab === 'editorial' &&
            (effectiveRole.role === 'super_admin' || effectiveRole.role === 'editor') && (
              <div className="bg-white border border-[#E4E1DA] p-5 space-y-5">
                <div className="pb-3 border-b border-[#E4E1DA] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#18181B]">
                      Xuất bản Tin tức &amp; Điểm tin Tuyển sinh Hàng ngày
                    </h2>
                    <p className="text-xs text-[#57534E] mt-0.5">
                      Toàn bộ điểm tin ngày 19/12/2026, thông báo học bổng và chuyên trang được lưu trữ tập trung trong Firestore / Admin CMS.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loading || !user}
                    onClick={async () => {
                      if (!user) return;
                      setLoading(true);
                      try {
                        const daily = ADMISSION_NEWS.filter(
                          (n) => n.category === 'Điểm tin hàng ngày'
                        );
                        const res = await syncDailyBulletinsToFirestore(user, daily);
                        await onRefreshPublicCatalog();
                        setActionMessage({
                          type: 'success',
                          text: `Đã đồng bộ ${res.syncedCount} điểm tin tuyển sinh hàng ngày (19/12/2026) vào Firestore / Admin CMS.`,
                        });
                      } catch (err) {
                        setActionMessage({
                          type: 'error',
                          text:
                            err instanceof Error
                              ? err.message.slice(0, 140)
                              : 'Không thể đồng bộ điểm tin hàng ngày.',
                        });
                      } finally {
                        setLoading(false);
                      }
                    }}
                    className="h-9 px-3.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#0B3B8C] rounded flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Đồng bộ Điểm tin 19/12/2026
                  </button>
                </div>

                <form
                  onSubmit={handlePublishEditorial}
                  className="p-4 bg-[#FAF9F6] border border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Loại ấn phẩm
                    </label>
                    <select
                      value={edKind}
                      onChange={(e) =>
                        setEdKind(e.target.value as 'news' | 'classified')
                      }
                      className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    >
                      <option value="news">Tin tức Tuyển sinh (Cột trang nhất)</option>
                      <option value="classified">
                        Khung Quảng cáo / Thông báo Học bổng
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Chuyên mục / Nhãn đầu mục
                    </label>
                    <input
                      required
                      type="text"
                      value={edCategory}
                      onChange={(e) => setEdCategory(e.target.value)}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Tiêu đề *
                    </label>
                    <input
                      required
                      type="text"
                      value={edTitle}
                      onChange={(e) => setEdTitle(e.target.value)}
                      placeholder="VD: Mở đợt xét học bổng 50% học phí các lớp Chứng chỉ CNTT mùa Xuân"
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Đoạn sapô tóm tắt *
                    </label>
                    <input
                      required
                      type="text"
                      value={edSummary}
                      onChange={(e) => setEdSummary(e.target.value)}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  {edKind === 'classified' && (
                    <>
                      <input
                        type="text"
                        value={edOrganizer}
                        onChange={(e) => setEdOrganizer(e.target.value)}
                        placeholder="Đơn vị tổ chức..."
                        className="h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                      />
                      <input
                        type="text"
                        value={edDeadline}
                        onChange={(e) => setEdDeadline(e.target.value)}
                        placeholder="Hạn nộp / Khai giảng..."
                        className="h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                      />
                      <input
                        type="text"
                        value={edVenue}
                        onChange={(e) => setEdVenue(e.target.value)}
                        placeholder="Địa điểm tiếp nhận..."
                        className="h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                      />
                      <input
                        type="text"
                        value={edMetric}
                        onChange={(e) => setEdMetric(e.target.value)}
                        placeholder="Điểm nhấn (VD: 30 suất học bổng)..."
                        className="h-9 px-3 text-xs bg-white border border-[#D6D2C9] rounded"
                      />
                    </>
                  )}

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#44403C] mb-1">
                      Nội dung chi tiết (mỗi dòng là một đoạn)
                    </label>
                    <textarea
                      rows={3}
                      value={edBody}
                      onChange={(e) => setEdBody(e.target.value)}
                      className="w-full p-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                    />
                  </div>

                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded cursor-pointer disabled:opacity-50"
                    >
                      Xuất bản ngay
                    </button>
                  </div>
                </form>

                <div className="divide-y divide-[#E4E1DA] border border-[#E4E1DA]">
                  {editorialPosts.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#57534E]">
                      Chưa có tin bài động nào trên Firestore.
                    </div>
                  ) : (
                    editorialPosts.map((post) => (
                      <div
                        key={post.id}
                        className="p-3.5 flex items-start justify-between gap-4 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-[#0F4C81]">
                            {post.kind === 'news' ? 'Tin tức' : 'Quảng cáo'} ·{' '}
                            {post.category}
                          </span>
                          <div className="font-semibold text-[#18181B] text-sm mt-0.5">
                            {post.title}
                          </div>
                          <div className="text-[#57534E] mt-0.5">{post.summary}</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteEditorialPostInFirestore(post.id);
                            await onRefreshPublicCatalog();
                          }}
                          aria-label="Xóa bài viết"
                          className="p-1.5 text-[#78716C] hover:text-[#C8232C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

          {/* ================================================================
              TAB 6: ADMIN ACCOUNTS & RBAC ROLE MANAGEMENT (SUPER ADMIN ONLY)
          ================================================================ */}
          {activeTab === 'roles' && effectiveRole.role === 'super_admin' && (
            <div className="bg-white border border-[#E4E1DA] p-5 space-y-5">
              <div className="pb-3 border-b border-[#E4E1DA]">
                <h2 className="font-serif text-xl font-bold text-[#18181B]">
                  Tài khoản Quản trị &amp; Phân quyền RBAC
                </h2>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Quản trị cấp cao nhất: <strong className="text-[#18181B]">{PRIMARY_SUPER_ADMIN_EMAIL}</strong>. Phân quyền trực tiếp trên bảng <code>/userRoles</code> được bảo vệ bởi Firestore Security Rules.
                </p>
              </div>

              {/* Add / Assign Role by UID Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!manualUid.trim() || !manualEmail.trim()) return;
                  await handleAssignRole(
                    {
                      uid: manualUid.trim(),
                      email: manualEmail.trim(),
                      displayName: manualName.trim() || manualEmail.split('@')[0],
                    },
                    manualRole,
                    manualInstId,
                    'active'
                  );
                  setManualUid('');
                  setManualEmail('');
                  setManualName('');
                }}
                className="p-4 bg-[#FAF9F6] border border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    User UID *
                  </label>
                  <input
                    required
                    type="text"
                    value={manualUid}
                    onChange={(e) => setManualUid(e.target.value)}
                    placeholder="UID từ tài khoản Google"
                    className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    placeholder="tuyensinh@truong.edu.vn"
                    className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Họ tên
                  </label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Cán bộ Tuyển sinh"
                    className="w-full h-9 px-2.5 text-xs bg-white border border-[#D6D2C9] rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Vai trò &amp; Trường gán
                  </label>
                  <div className="flex gap-1.5">
                    <select
                      value={manualRole}
                      onChange={(e) => setManualRole(e.target.value as AppRole)}
                      className="flex-1 h-9 px-2 text-xs bg-white border border-[#D6D2C9] rounded"
                    >
                      <option value="school_manager">Quản lý Trường</option>
                      <option value="editor">Biên tập viên</option>
                      <option value="super_admin">Super Admin</option>
                      <option value="learner">Học viên</option>
                    </select>
                    {manualRole === 'school_manager' && (
                      <select
                        value={manualInstId}
                        onChange={(e) => setManualInstId(e.target.value)}
                        className="w-28 h-9 px-1.5 text-xs bg-white border border-[#D6D2C9] rounded"
                      >
                        {institutions.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.monogram}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded cursor-pointer disabled:opacity-50"
                >
                  Cấp quyền
                </button>
              </form>

              {/* Users & Roles Matrix Table */}
              <div className="overflow-x-auto border border-[#E4E1DA]">
                <table className="w-full text-left border-collapse min-w-[760px] text-xs">
                  <thead>
                    <tr className="bg-[#FAF9F6] border-b border-[#18181B] font-semibold text-[#44403C]">
                      <th className="py-2.5 px-3">Tài khoản</th>
                      <th className="py-2.5 px-3">Vai trò hiện tại</th>
                      <th className="py-2.5 px-3">Phạm vi Trường quản lý</th>
                      <th className="py-2.5 px-3">Trạng thái</th>
                      <th className="py-2.5 px-3 text-right">Cập nhật nhanh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E1DA]">
                    {userRoles.map((rec) => {
                      const isSelf = rec.uid === user.uid;
                      return (
                        <RoleRow
                          key={rec.uid}
                          record={rec}
                          institutions={institutions}
                          isSelf={isSelf}
                          disabled={loading}
                          onSave={(role, instId, status) =>
                            handleAssignRole(rec, role, instId, status)
                          }
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: SCHOOL GROWTH SUITE (Kanban Mini-CRM, Vouchers, Heatmap, Bulk CSV, QR Certs, Online Events) */}
          {activeTab === 'growth' && isStaff && (
            <SchoolGrowthTools
              institutions={manageableInstitutions}
              managedInstitutionId={
                effectiveRole.role === 'school_manager'
                  ? effectiveRole.managedInstitutionId
                  : ''
              }
              courses={cmsCourses.length > 0 ? cmsCourses : portalCourses}
              registrations={registrations.length > 0 ? registrations : portalRegistrations}
              vouchers={vouchers}
              issuedCertificates={issuedCertificates}
              onlineEvents={onlineEvents}
              onUpdateRegistrationStatus={async (regId, status, staffNote) => {
                if (isFirestoreSeeded && !regId.startsWith('reg-')) {
                  try {
                    await updateRegistrationInFirestore(regId, status, staffNote);
                    await loadWorkspaceData();
                  } catch {
                    // keep optimistic kanban stage
                  }
                }
              }}
              onAddVoucher={onAddVoucher}
              onToggleVoucher={onToggleVoucher}
              onDeleteVoucher={onDeleteVoucher}
              onBulkCreateCourses={async (newList) => {
                await onBulkCreateCourses(newList);
                await loadWorkspaceData();
              }}
              onIssueCertificate={onIssueCertificate}
              onCreateOnlineEvent={onCreateOnlineEvent}
              onOpenLiveStudio={onOpenLiveStudio}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function RoleRow({
  record,
  institutions,
  isSelf,
  disabled,
  onSave,
}: {
  record: UserRoleRecord;
  institutions: Institution[];
  isSelf: boolean;
  disabled: boolean;
  onSave: (role: AppRole, instId: string, status: 'active' | 'suspended') => void;
}) {
  const [role, setRole] = useState<AppRole>(record.role);
  const [instId, setInstId] = useState<string>(
    record.managedInstitutionId || institutions[0]?.id || ''
  );
  const [status, setStatus] = useState<'active' | 'suspended'>(record.status);

  return (
    <tr className="hover:bg-[#FAF9F6]">
      <td className="py-3 px-3">
        <div className="font-semibold text-[#18181B]">
          {record.displayName} {isSelf ? '(Bạn)' : ''}
        </div>
        <div className="text-[#57534E]">{record.email}</div>
        <div className="font-mono text-[10px] text-[#78716C]">{record.uid}</div>
      </td>
      <td className="py-3 px-3">
        <select
          disabled={isSelf}
          value={role}
          onChange={(e) => setRole(e.target.value as AppRole)}
          className="h-8 px-2 text-xs bg-white border border-[#D6D2C9] rounded disabled:bg-[#F3F1EC]"
        >
          <option value="super_admin">Super Admin</option>
          <option value="editor">Biên tập viên</option>
          <option value="school_manager">Quản lý Trường</option>
          <option value="learner">Học viên</option>
        </select>
      </td>
      <td className="py-3 px-3">
        {role === 'school_manager' ? (
          <select
            disabled={isSelf}
            value={instId}
            onChange={(e) => setInstId(e.target.value)}
            className="h-8 px-2 text-xs bg-white border border-[#D6D2C9] rounded"
          >
            {institutions.map((i) => (
              <option key={i.id} value={i.id}>
                {i.shortName}
              </option>
            ))}
          </select>
        ) : (
          <span className="text-[#78716C]">
            {role === 'super_admin' || role === 'editor'
              ? 'Toàn bộ chuyên trang'
              : 'Không áp dụng'}
          </span>
        )}
      </td>
      <td className="py-3 px-3">
        <select
          disabled={isSelf}
          value={status}
          onChange={(e) => setStatus(e.target.value as 'active' | 'suspended')}
          className="h-8 px-2 text-xs bg-white border border-[#D6D2C9] rounded disabled:bg-[#F3F1EC]"
        >
          <option value="active">Hoạt động</option>
          <option value="suspended">Tạm khóa</option>
        </select>
      </td>
      <td className="py-3 px-3 text-right">
        {isSelf ? (
          <span className="text-[#78716C]">Tài khoản chính</span>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSave(role, instId, status)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3 h-3" />
            Lưu quyền
          </button>
        )}
      </td>
    </tr>
  );
}
