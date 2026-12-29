import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
const AdminCms = lazy(() => import('./components/AdminCms'));
const DrivingAcademyHub = lazy(() => import('./components/DrivingAcademyHub'));
const VocationalAcademyHub = lazy(() => import('./components/VocationalAcademyHub'));
const ProfessionalAcademyHub = lazy(() => import('./components/ProfessionalAcademyHub'));
const LanguageAcademyHub = lazy(() => import('./components/LanguageAcademyHub'));
const DigitalAcademyHub = lazy(() => import('./components/DigitalAcademyHub'));
const CorporateAcademyHub = lazy(() => import('./components/CorporateAcademyHub'));
const NotFoundView = lazy(() => import('./components/NotFoundView'));
const CertificationCenterHub = lazy(() => import('./components/CertificationCenterHub'));
const AiLearningNavigatorHub = lazy(() => import('./components/AiLearningNavigatorHub'));
const PartnerPortalHub = lazy(() => import('./components/PartnerPortalHub'));
const EducationRequestMarketplaceHub = lazy(() => import('./components/EducationRequestMarketplaceHub'));
const AffiliatePortalHub = lazy(() => import('./components/AffiliatePortalHub'));
const AiMockInterviewHub = lazy(() => import('./components/AiMockInterviewHub'));
const AiSkillGapHub = lazy(() => import('./components/AiSkillGapHub'));
const B2BTrainingHub = lazy(() => import('./components/B2BTrainingHub'));
const BookLibraryHub = lazy(() => import('./components/BookLibraryHub'));
import BrandKitModal from './components/BrandKitModal';
import AuthModal from './components/AuthModal';
import { signOutSupabase } from './supabase';
const CareerTransitionHub = lazy(() => import('./components/CareerTransitionHub'));
import EcosystemIntentStrip from './components/EcosystemIntentStrip';
import { useLanguage } from './i18n/LanguageContext';
import CategoryDirectory from './components/CategoryDirectory';
import CompareBar from './components/CompareBar';
import CourseAdvisorModal from './components/CourseAdvisorModal';
import CourseBoard, { CourseWithDistance } from './components/CourseBoard';
import {
  CourseDetailModal,
  EditorialReaderItem,
  EditorialReaderModal,
  PostCourseModal,
  SavedDrawer,
} from './components/CourseModals';
import AudioNewsPlayerBar, {
  AudioBulletinTrack,
} from './components/AudioNewsPlayerBar';
import EditorialBottomSection from './components/EditorialBottomSection';
const EditorialJournalismHub = lazy(() => import('./components/EditorialJournalismHub'));
const ExamCalendarHub = lazy(() => import('./components/ExamCalendarHub'));
const FlashScholarshipHub = lazy(() => import('./components/FlashScholarshipHub'));
import GroupBuyTuitionHub, {
  GroupBuyCohort,
  INITIAL_GROUP_BUY_COHORTS,
} from './components/GroupBuyTuitionHub';
import Header from './components/Header';
import HeroMasthead, { SortMode, UtilityTab } from './components/HeroMasthead';
const KnowledgeSkillHub = lazy(() => import('./components/KnowledgeSkillHub'));
import LearnerToolsModal, { LearnerToolTab } from './components/LearnerToolsModal';
const LearningPassportHub = lazy(() => import('./components/LearningPassportHub'));
import LiveTeachingStudioModal from './components/LiveTeachingStudioModal';
const MentorBookingHub = lazy(() => import('./components/MentorBookingHub'));
const MiniLmsHub = lazy(() => import('./components/MiniLmsHub'));
import MobileBottomNav from './components/MobileBottomNav';
const MockTestVaultHub = lazy(() => import('./components/MockTestVaultHub'));
const OnlineEventsHub = lazy(() => import('./components/OnlineEventsHub'));
import ProximityRadar from './components/ProximityRadar';
const ReaderUtilitySuiteHub = lazy(() => import('./components/ReaderUtilitySuiteHub'));
import ScheduleMatrix from './components/ScheduleMatrix';
const SchoolStorefrontHub = lazy(() => import('./components/SchoolStorefrontHub'));
import SchoolSubpage from './components/SchoolSubpage';
import SeatAlertRadarHub, {
  SeatAlertPreferences,
} from './components/SeatAlertRadarHub';
import SmartCalendarHub from './components/SmartCalendarHub';
const StudyCommunityHub = lazy(() => import('./components/StudyCommunityHub'));
import TrialPassEscrowHub, { TrialPassRecord } from './components/TrialPassEscrowHub';
const TuitionBenchmarkHub = lazy(() => import('./components/TuitionBenchmarkHub'));
const TuitionSponsorHub = lazy(() => import('./components/TuitionSponsorHub'));
import UtilityToolboxModal from './components/UtilityToolboxModal';
import {
  INITIAL_AFFILIATE_PROFILE,
  INITIAL_FLASH_SEAT_DEALS,
  INITIAL_LMS_ENROLLMENTS,
} from './data/ecosystemData';
import {
  ADMISSION_NEWS,
  CAREER_ARTICLES,
  CATEGORY_GROUPS,
  CLASSIFIED_NOTICES,
  INITIAL_COURSES,
  INITIAL_POLL,
  INSTITUTIONS,
  LEARNER_LOCATIONS,
} from './data/educationData';
import { APP_VERSION } from './data/appVersion';
import { EDUCATION_ECOSYSTEM_CATEGORIES } from './data/v6EcosystemData';
import {
  INITIAL_STUDY_BUDDY_GROUPS,
  INITIAL_VERIFIED_REVIEWS,
  MentorBookingRecord,
  StudyBuddyGroup,
  VerifiedReviewItem,
} from './data/learningSuiteData';
import { INITIAL_ONLINE_EVENTS, INITIAL_VOUCHERS } from './data/onlineEventsData';
import { auth, googleProvider, isBootstrappedSuperAdminEmail } from './firebase';
import {
  cancelOwnRegistrationInFirestore,
  createCourseInFirestore,
  createRegistrationInFirestore,
  deleteCourseInFirestore,
  ensureUserProfile,
  fetchEffectiveUserRole,
  fetchServerClockIso,
  loadPublicCatalog,
  loadRegistrationsFromFirestore,
  saveInstitutionInFirestore,
  saveUserPreferences,
  updateRegistrationInFirestore,
} from './services/firestoreService';
import {
  ActiveSection,
  AdmissionNews,
  AffiliatePartnerProfile,
  AppView,
  B2BTrainingRequest,
  CampusVisitBooking,
  CatalogLoadState,
  CertificateRecord,
  ClassifiedNotice,
  CourseProgram,
  CourseRegistration,
  EditorialPostRecord,
  EducationCategoryRecord,
  EffectiveAuthRole,
  EventRegistrationRecord,
  FlashSeatClaimRecord,
  FlashSeatDeal,
  Institution,
  LearnerLocation,
  LmsEnrollmentState,
  OnlineEventItem,
  PollData,
  EducationLevel,
  ProgramType,
  RegistrationStatus,
  SchoolQuestionRecord,
  VoucherCampaign,
} from './types/education';
import {
  buildShareablePath,
  parseAppRoute,
  readFiltersFromSearch,
  serializeFiltersToSearch,
  updateDocumentMeta,
} from './utils/appRouting';
import {
  EDUCATION_LEVEL_LABELS,
  selectCatalogSnapshot,
} from './utils/catalogCounting';
import { calculateDistanceKm } from './utils/distance';
import { AsyncSessionEpoch } from './utils/submissionGuard';
import { readScopedStorage, writeScopedStorage } from './utils/accountStorage';

const STORAGE_KEYS = {
  userCourses: 'tthh_user_courses_v1',
  customInstitutions: 'tthh_custom_institutions_v1',
  courseOverrides: 'tthh_course_overrides_v1',
  deletedCourseIds: 'tthh_deleted_course_ids_v1',
  savedIds: 'tthh_saved_course_ids_v1',
  followedSchools: 'tthh_followed_schools_v1',
  schoolQuestions: 'tthh_school_questions_v1',
  visitBookings: 'tthh_visit_bookings_v1',
  registrations: 'tthh_registrations_v1',
  pollData: 'tthh_poll_data_v1',
  pollVote: 'tthh_poll_vote_v1',
  vouchers: 'tthh_vouchers_v1',
  onlineEvents: 'tthh_online_events_v1',
  eventRegs: 'tthh_event_regs_v1',
  issuedCerts: 'tthh_issued_certs_v1',
  flashDeals: 'tthh_flash_deals_v1',
  flashClaims: 'tthh_flash_claims_v1',
  b2bRequests: 'tthh_b2b_requests_v1',
  affiliateProfile: 'tthh_affiliate_profile_v1',
  lmsEnrollments: 'tthh_lms_enrollments_v1',
  savedExamIds: 'tthh_saved_exam_ids_v1',
  verifiedReviews: 'tthh_verified_reviews_v1',
  studyGroups: 'tthh_study_groups_v1',
  mentorBookings: 'tthh_mentor_bookings_v1',
  appliedJobIds: 'tthh_applied_job_ids_v1',
  trialPasses: 'tthh_trial_passes_v1',
  groupBuyCohorts: 'tthh_group_buy_cohorts_v1',
  watchedCourseIds: 'tthh_watched_course_ids_v1',
  seatAlertPrefs: 'tthh_seat_alert_prefs_v1',
};

type DiscoveryTabId =
  | 'library'
  | 'data-journalism'
  | 'holland-calc'
  | 'ai-skill-gap'
  | 'ai-interview'
  | 'tuition-benchmark'
  | 'trial-pass'
  | 'tuition-sponsor'
  | 'smart-calendar'
  | 'exams'
  | 'seat-alerts'
  | 'mock-vault'
  | 'lms'
  | 'passport'
  | 'flash'
  | 'group-buy'
  | 'community'
  | 'mentor'
  | 'events'
  | 'career'
  | 'b2b'
  | 'affiliate'
  | 'knowledge'
  | 'directory';

type DiscoveryGroupId = 'pro-tools' | 'study' | 'community' | 'career-partner';

const DISCOVERY_GROUPS: {
  id: DiscoveryGroupId;
  label: string;
  tabs: { id: DiscoveryTabId; label: string; highlight?: boolean }[];
}[] = [
  {
    id: 'pro-tools',
    label: 'Công cụ Vượt trội',
    tabs: [
      { id: 'library', label: 'Thư viện Sách & PDF', highlight: true },
      { id: 'data-journalism', label: 'Điểm chuẩn 5 năm & Kiểm chứng', highlight: true },
      { id: 'holland-calc', label: 'Holland Kháng AI & Quy đổi', highlight: true },
      { id: 'ai-skill-gap', label: 'AI Đọc CV & Kỹ năng', highlight: true },
      { id: 'ai-interview', label: 'Phỏng vấn thử AI', highlight: true },
      { id: 'tuition-benchmark', label: 'Thước đo Học phí' },
      { id: 'trial-pass', label: 'Học thử 0đ & Bảo chứng' },
      { id: 'tuition-sponsor', label: 'Trả góp 0% & Xin tài trợ' },
      { id: 'smart-calendar', label: 'Lịch chống trùng ca (.ics)' },
    ],
  },
  {
    id: 'study',
    label: 'Học tập & Thi cử',
    tabs: [
      { id: 'exams', label: 'Lịch thi Chứng chỉ' },
      { id: 'seat-alerts', label: 'Cảnh báo Hết chỗ', highlight: true },
      { id: 'mock-vault', label: 'Đề thi thử & Tài liệu' },
      { id: 'lms', label: 'Điểm danh QR (LMS)' },
      { id: 'passport', label: 'Hồ sơ & Việc làm' },
    ],
  },
  {
    id: 'community',
    label: 'Học bổng & Cộng đồng',
    tabs: [
      { id: 'flash', label: 'Học bổng Flash-Seat', highlight: true },
      { id: 'group-buy', label: 'Mua chung Giảm 20%', highlight: true },
      { id: 'community', label: 'Review & Ghép nhóm' },
      { id: 'mentor', label: 'Cố vấn 1-1 Mentor' },
      { id: 'events', label: 'Sự kiện & Live' },
    ],
  },
  {
    id: 'career-partner',
    label: 'Nghề nghiệp & Đối tác',
    tabs: [
      { id: 'career', label: 'Lộ trình & Lương' },
      { id: 'b2b', label: 'Đào tạo DN (B2B)' },
      { id: 'affiliate', label: 'Cộng tác viên' },
      { id: 'knowledge', label: 'Kho kiến thức' },
      { id: 'directory', label: 'Lịch & Danh mục' },
    ],
  },
];

const INITIAL_SCHOOL_QUESTIONS: SchoolQuestionRecord[] = [
  {
    id: 'sq-init-1',
    institutionId: 'ueh',
    authorName: 'Minh Khôi (Q.3)',
    question: 'Khóa Phân tích Dữ liệu buổi tối có hỗ trợ bảo lưu nếu bận đi công tác 1 tuần không ạ?',
    reply: 'Chào Khôi, học viên được hỗ trợ xem lại video bài giảng đầy đủ và học bù miễn phí cùng khóa kế tiếp trong vòng 6 tháng nhé!',
    repliedAt: '16/12/2026',
    createdAt: '16/12/2026',
  },
  {
    id: 'sq-init-2',
    institutionId: 'hcmus-csc',
    authorName: 'Thảo Vy',
    question: 'Chứng chỉ tốt nghiệp có mã QR xác thực để đính kèm vào CV LinkedIn không?',
    reply: 'Có bạn nhé! Tất cả chứng chỉ của Trung tâm đều có mã tra cứu QR hợp lệ toàn quốc và hỗ trợ bản điện tử chuẩn LinkedIn.',
    repliedAt: '17/12/2026',
    createdAt: '17/12/2026',
  },
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function parseRouteState() {
  return parseAppRoute(window.location.pathname, window.location.hash);
}

export default function App() {
  const initialRoute = parseRouteState();
  const initialFilters = useMemo(() => readFiltersFromSearch(window.location.search), []);
  const [appView, setAppView] = useState<AppView>(initialRoute.view);
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(
    initialRoute.schoolId
  );
  const [activeSection, setActiveSection] = useState<ActiveSection>('home');
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryTabId>('ai-skill-gap');
  const sessionEpochRef = useRef(new AsyncSessionEpoch());

  // Firebase Auth & RBAC state
  const { lang, t, tn } = useLanguage();

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const title = tn('seo.defaultTitle');
    const description = tn('seo.defaultDescription');
    document.title = title;
    document.documentElement.lang = lang;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };
    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[property="og:locale"]', 'property', 'og:locale', lang === 'en' ? 'en_US' : 'vi_VN');

    const baseUrl = window.location.origin + window.location.pathname;
    const setLink = (id: string, rel: string, href: string, hreflang?: string) => {
      let el = document.getElementById(id) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.id = id;
        el.rel = rel;
        if (hreflang) el.hreflang = hreflang;
        document.head.appendChild(el);
      }
      el.href = href;
    };
    setLink('hha-canonical', 'canonical', lang === 'en' ? `${baseUrl}?lang=en` : baseUrl);
    setLink('hha-hreflang-vi', 'alternate', baseUrl, 'vi');
    setLink('hha-hreflang-en', 'alternate', `${baseUrl}?lang=en`, 'en');
    setLink('hha-hreflang-default', 'alternate', baseUrl, 'x-default');
  }, [lang, tn, appView]);
  const [focusedRoadmapId, setFocusedRoadmapId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [effectiveRole, setEffectiveRole] = useState<EffectiveAuthRole>({
    role: 'learner',
    managedInstitutionId: '',
    status: 'active',
  });

  // Live Firestore public catalog state (strictly separated from editorial reference catalog)
  const [firestoreInstitutions, setFirestoreInstitutions] = useState<Institution[]>([]);
  const [firestoreCourses, setFirestoreCourses] = useState<CourseProgram[]>([]);
  const [firestoreEditorialPosts, setFirestoreEditorialPosts] = useState<
    EditorialPostRecord[]
  >([]);
  const [isFirestoreSeeded, setIsFirestoreSeeded] = useState(false);
  const [isFirestoreLive, setIsFirestoreLive] = useState(false);
  const [isCompleteCourses, setIsCompleteCourses] = useState(true);
  const [isCompleteInstitutions, setIsCompleteInstitutions] = useState(true);
  // Temporarily open all 229 reference courses & 70 institutions for preview while keeping official live counts strictly separated
  const [showReferenceCatalog, setShowReferenceCatalog] = useState(true);
  const [v6Categories, setV6Categories] = useState<EducationCategoryRecord[]>(
    EDUCATION_ECOSYSTEM_CATEGORIES
  );
  const [navigatorPresetGoal, setNavigatorPresetGoal] = useState('');
  const [catalogLoadState, setCatalogLoadState] = useState<CatalogLoadState>('loading');
  const [catalogError, setCatalogError] = useState('');
  const [hasMoreCourses, setHasMoreCourses] = useState(false);
  const [catalogClockIso, setCatalogClockIso] = useState(() => new Date().toISOString());
  const [clockSource, setClockSource] = useState<'server' | 'device'>('device');
  const clockOffsetMsRef = useRef(0);

  // Local editorial/reference state (never silently mixed into live Firestore counts)
  const [localCourses, setLocalCourses] = useState<CourseProgram[]>(() =>
    readStorage<CourseProgram[]>(STORAGE_KEYS.userCourses, [])
  );
  const [customInstitutions, setCustomInstitutions] = useState<Record<string, Institution>>(
    () => readStorage<Record<string, Institution>>(STORAGE_KEYS.customInstitutions, {})
  );
  const [courseOverrides, setCourseOverrides] = useState<Record<string, CourseProgram>>(
    () => readStorage<Record<string, CourseProgram>>(STORAGE_KEYS.courseOverrides, {})
  );
  const [deletedCourseIds, setDeletedCourseIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.deletedCourseIds, [])
  );
  // Personal account-scoped states: ALWAYS isolated by UID (never loaded from shared unscoped localStorage)
  const [savedCourseIds, setSavedCourseIds] = useState<string[]>([]);
  const [followedSchoolIds, setFollowedSchoolIds] = useState<string[]>([]);
  const [schoolQuestions, setSchoolQuestions] = useState<SchoolQuestionRecord[]>(
    INITIAL_SCHOOL_QUESTIONS
  );
  const [visitBookings, setVisitBookings] = useState<CampusVisitBooking[]>([]);
  // Personal registrations are strictly account-scoped in memory/Firestore (NEVER shared localStorage)
  const [registrations, setRegistrations] = useState<CourseRegistration[]>([]);
  const [legacyLocalRegistrationsCount] = useState<number>(() => {
    const legacy = readStorage<CourseRegistration[]>(STORAGE_KEYS.registrations, []);
    return Array.isArray(legacy) ? legacy.length : 0;
  });
  const [poll, setPoll] = useState<PollData>(() =>
    readStorage<PollData>(STORAGE_KEYS.pollData, INITIAL_POLL)
  );
  const [votedOptionId, setVotedOptionId] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.pollVote, null)
  );
  const [vouchers, setVouchers] = useState<VoucherCampaign[]>(() =>
    readStorage<VoucherCampaign[]>(STORAGE_KEYS.vouchers, INITIAL_VOUCHERS)
  );
  const [onlineEvents, setOnlineEvents] = useState<OnlineEventItem[]>(() =>
    readStorage<OnlineEventItem[]>(STORAGE_KEYS.onlineEvents, INITIAL_ONLINE_EVENTS)
  );
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistrationRecord[]>([]);
  const [issuedCertificates, setIssuedCertificates] = useState<CertificateRecord[]>([]);
  const [flashDeals, setFlashDeals] = useState<FlashSeatDeal[]>(() =>
    readStorage<FlashSeatDeal[]>(STORAGE_KEYS.flashDeals, INITIAL_FLASH_SEAT_DEALS)
  );
  const [flashClaims, setFlashClaims] = useState<FlashSeatClaimRecord[]>([]);
  const [b2bRequests, setB2bRequests] = useState<B2BTrainingRequest[]>([]);
  const [affiliateProfile, setAffiliateProfile] = useState<AffiliatePartnerProfile>(
    INITIAL_AFFILIATE_PROFILE
  );
  const [lmsEnrollments, setLmsEnrollments] = useState<LmsEnrollmentState[]>(
    INITIAL_LMS_ENROLLMENTS
  );
  const [savedExamIds, setSavedExamIds] = useState<string[]>([]);
  const [verifiedReviews, setVerifiedReviews] = useState<VerifiedReviewItem[]>(
    () =>
      readStorage<VerifiedReviewItem[]>(
        STORAGE_KEYS.verifiedReviews,
        INITIAL_VERIFIED_REVIEWS
      )
  );
  const [studyGroups, setStudyGroups] = useState<StudyBuddyGroup[]>(() =>
    readStorage<StudyBuddyGroup[]>(
      STORAGE_KEYS.studyGroups,
      INITIAL_STUDY_BUDDY_GROUPS
    )
  );
  const [mentorBookings, setMentorBookings] = useState<MentorBookingRecord[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>([]);
  const [trialPasses, setTrialPasses] = useState<TrialPassRecord[]>([]);
  const [groupBuyCohorts, setGroupBuyCohorts] = useState<GroupBuyCohort[]>(() =>
    readStorage<GroupBuyCohort[]>(
      STORAGE_KEYS.groupBuyCohorts,
      INITIAL_GROUP_BUY_COHORTS
    )
  );
  const [watchedCourseIds, setWatchedCourseIds] = useState<string[]>([]);
  const [seatAlertPrefs, setSeatAlertPrefs] = useState<SeatAlertPreferences>({
    notifyLowSeats: true,
    notifyEarlyBird: true,
    notifyWeekendNear: true,
  });

  // Side-by-side comparison state (max 3 courses)
  const [compareCourseIds, setCompareCourseIds] = useState<string[]>([]);

  // Proximity & filtering state (do NOT assume Quận 1 until user selects a location)
  const [learnerLocation, setLearnerLocation] = useState<LearnerLocation>(() => {
    if (initialFilters.loc) {
      const matched = LEARNER_LOCATIONS.find((l) => l.id === initialFilters.loc);
      if (matched) return { ...matched, isUserSelected: true };
    }
    return LEARNER_LOCATIONS[0];
  });
  const [hasUserSelectedLocation, setHasUserSelectedLocation] = useState<boolean>(
    Boolean(initialFilters.loc)
  );
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'active' | 'error'>(
    'idle'
  );
  const [gpsMessage, setGpsMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState(initialFilters.q || '');
  const [radiusFilter, setRadiusFilter] = useState<string>(initialFilters.radius || 'all');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>(
    initialFilters.inst || 'all'
  );
  const [selectedProgramType, setSelectedProgramType] = useState<ProgramType | 'all'>(
    initialFilters.type || 'all'
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    initialFilters.cat || 'all'
  );
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>(
    initialFilters.sub || ''
  );
  const [selectedEducationLevel, setSelectedEducationLevel] = useState<
    EducationLevel | 'all'
  >(initialFilters.level || 'all');
  const [sortMode, setSortMode] = useState<SortMode>(
    (initialFilters.sort as SortMode) || 'date'
  );
  const [showRadar, setShowRadar] = useState(false);

  // Modals & drawers
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(
    initialRoute.programId || initialRoute.cohortId || null
  );
  const [postModalOpen, setPostModalOpen] = useState(false);

  // Global Audio News Player state
  const [audioPlaylist, setAudioPlaylist] = useState<AudioBulletinTrack[]>([]);
  const [audioActiveIndex, setAudioActiveIndex] = useState<number>(0);
  const [audioPlayerOpen, setAudioPlayerOpen] = useState<boolean>(false);

  const handlePlayAudio = useCallback(
    (tracks: AudioBulletinTrack[], startIndex = 0) => {
      if (!tracks.length) return;
      setAudioPlaylist(tracks);
      setAudioActiveIndex(Math.min(startIndex, tracks.length - 1));
      setAudioPlayerOpen(true);
    },
    []
  );
  const [savedDrawerOpen, setSavedDrawerOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [utilityModal, setUtilityModal] = useState<{
    open: boolean;
    tab: UtilityTab;
  }>({ open: false, tab: 'certificate' });
  const [learnerToolModal, setLearnerToolModal] = useState<{
    open: boolean;
    tab: LearnerToolTab;
  }>({ open: false, tab: 'placement' });
  const [liveStudioState, setLiveStudioState] = useState<{
    event: OnlineEventItem | null;
    role: 'instructor' | 'learner';
  }>({ event: null, role: 'learner' });
  const [readerItem, setReaderItem] = useState<EditorialReaderItem | null>(null);
  const [brandKitOpen, setBrandKitOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Sync URL navigation (supports shareable paths + legacy #/ hash routes)
  useEffect(() => {
    const syncFromLocation = () => {
      const parsed = parseRouteState();
      setAppView(parsed.view === 'program' || parsed.view === 'cohort' ? 'portal' : parsed.view);
      setActiveSchoolId(parsed.schoolId);
      if (parsed.programId || parsed.cohortId) {
        setSelectedCourseId(parsed.programId || parsed.cohortId);
      }
    };
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  // Keep filter state synced in URL query string on portal view
  useEffect(() => {
    if (appView !== 'portal') return;
    const qs = serializeFiltersToSearch({
      q: searchQuery,
      type: selectedProgramType,
      inst: selectedInstitutionId,
      cat: selectedCategoryId,
      sub: selectedSubcategory,
      level: selectedEducationLevel,
      radius: radiusFilter,
      sort: sortMode,
      loc: hasUserSelectedLocation ? learnerLocation.id : '',
    });
    const nextUrl = `${window.location.pathname}${qs}${window.location.hash}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [
    appView,
    searchQuery,
    selectedProgramType,
    selectedInstitutionId,
    selectedCategoryId,
    selectedSubcategory,
    selectedEducationLevel,
    radiusFilter,
    sortMode,
    hasUserSelectedLocation,
    learnerLocation.id,
  ]);

  const refreshPublicCatalog = useCallback(async () => {
    setCatalogLoadState('loading');
    setCatalogError('');
    try {
      const catalog = await loadPublicCatalog();
      setFirestoreInstitutions(catalog.institutions);
      setFirestoreCourses(catalog.courses);
      setFirestoreEditorialPosts(catalog.editorialPosts);
      setIsFirestoreSeeded(catalog.isSeeded);
      setIsFirestoreLive(catalog.isFirestoreLive);
      setIsCompleteCourses(catalog.isCompleteCourses);
      setIsCompleteInstitutions(catalog.isCompleteInstitutions);
      setHasMoreCourses(catalog.hasMoreCourses);
      setCatalogClockIso(catalog.loadedAtIso || new Date().toISOString());
      setCatalogLoadState(catalog.offline ? 'error' : 'ready');
      if (catalog.offline) {
        setCatalogError('Không thể kết nối Firestore (chế độ ngoại tuyến).');
      }
    } catch (err) {
      setIsFirestoreLive(false);
      setCatalogLoadState('error');
      setCatalogError(
        err instanceof Error ? err.message : 'Không tải được số liệu từ máy chủ.'
      );
    }
  }, []);

  useEffect(() => {
    refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  // Keep recruiting window clock synced with server time (Asia/Ho_Chi_Minh) even without user interactions
  useEffect(() => {
    let active = true;
    const syncServerClock = async () => {
      const clock = await fetchServerClockIso();
      if (!active) return;
      clockOffsetMsRef.current = clock.offsetMs;
      setClockSource(clock.source);
      setCatalogClockIso(clock.iso);
    };
    syncServerClock();
    const tick = () => {
      setCatalogClockIso(new Date(Date.now() + clockOffsetMsRef.current).toISOString());
    };
    const id = window.setInterval(tick, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncServerClock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Auth Readiness Gate + Strict Account Data Isolation (epoch-guarded against stale async races)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      const capturedEpoch = sessionEpochRef.current.advance();
      const storage = typeof window !== 'undefined' ? window.localStorage : null;

      // Immediately clear ALL personal/sensitive state before loading next account (prevents A -> B leaks)
      setRegistrations([]);
      setEventRegistrations([]);
      setIssuedCertificates([]);
      setFlashClaims([]);
      setB2bRequests([]);
      setVisitBookings([]);
      setMentorBookings([]);
      setAppliedJobIds([]);
      setTrialPasses([]);
      setSavedCourseIds([]);
      setFollowedSchoolIds([]);
      setSavedExamIds([]);
      setWatchedCourseIds([]);
      setAffiliateProfile(INITIAL_AFFILIATE_PROFILE);
      setLmsEnrollments(INITIAL_LMS_ENROLLMENTS);
      setSeatAlertPrefs({
        notifyLowSeats: true,
        notifyEarlyBird: true,
        notifyWeekendNear: true,
      });
      setUser(firebaseUser);

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        // Load strictly this UID's scoped client preferences (never legacy unscoped keys)
        setEventRegistrations(
          readScopedStorage<EventRegistrationRecord[]>(storage, STORAGE_KEYS.eventRegs, uid, [])
        );
        setIssuedCertificates(
          readScopedStorage<CertificateRecord[]>(storage, STORAGE_KEYS.issuedCerts, uid, [])
        );
        setFlashClaims(
          readScopedStorage<FlashSeatClaimRecord[]>(storage, STORAGE_KEYS.flashClaims, uid, [])
        );
        setB2bRequests(
          readScopedStorage<B2BTrainingRequest[]>(storage, STORAGE_KEYS.b2bRequests, uid, [])
        );
        setVisitBookings(
          readScopedStorage<CampusVisitBooking[]>(storage, STORAGE_KEYS.visitBookings, uid, [])
        );
        setMentorBookings(
          readScopedStorage<MentorBookingRecord[]>(storage, STORAGE_KEYS.mentorBookings, uid, [])
        );
        setAppliedJobIds(
          readScopedStorage<string[]>(storage, STORAGE_KEYS.appliedJobIds, uid, [])
        );
        setTrialPasses(
          readScopedStorage<TrialPassRecord[]>(storage, STORAGE_KEYS.trialPasses, uid, [])
        );
        setFollowedSchoolIds(
          readScopedStorage<string[]>(storage, STORAGE_KEYS.followedSchools, uid, [])
        );
        setSavedExamIds(
          readScopedStorage<string[]>(storage, STORAGE_KEYS.savedExamIds, uid, [])
        );
        setWatchedCourseIds(
          readScopedStorage<string[]>(storage, STORAGE_KEYS.watchedCourseIds, uid, [])
        );
        setAffiliateProfile(
          readScopedStorage<AffiliatePartnerProfile>(
            storage,
            STORAGE_KEYS.affiliateProfile,
            uid,
            INITIAL_AFFILIATE_PROFILE
          )
        );
        setLmsEnrollments(
          readScopedStorage<LmsEnrollmentState[]>(
            storage,
            STORAGE_KEYS.lmsEnrollments,
            uid,
            INITIAL_LMS_ENROLLMENTS
          )
        );
        setSeatAlertPrefs(
          readScopedStorage<SeatAlertPreferences>(storage, STORAGE_KEYS.seatAlertPrefs, uid, {
            notifyLowSeats: true,
            notifyEarlyBird: true,
            notifyWeekendNear: true,
          })
        );

        if (
          firebaseUser.emailVerified &&
          isBootstrappedSuperAdminEmail(firebaseUser.email)
        ) {
          setEffectiveRole({
            role: 'super_admin',
            managedInstitutionId: '',
            status: 'active',
            isBootstrappedAdmin: true,
          });
        } else {
          setEffectiveRole({
            role: 'learner',
            managedInstitutionId: '',
            status: 'active',
          });
        }

        try {
          const [profile, role] = await Promise.all([
            ensureUserProfile(firebaseUser),
            fetchEffectiveUserRole(firebaseUser),
          ]);
          if (!sessionEpochRef.current.isCurrent(capturedEpoch)) return;

          setEffectiveRole(role);
          setSavedCourseIds(profile.savedCourseIds);

          if (profile.preferredLocationId) {
            const matchedLoc = LEARNER_LOCATIONS.find(
              (l) => l.id === profile.preferredLocationId
            );
            if (matchedLoc) {
              setLearnerLocation(matchedLoc);
              setHasUserSelectedLocation(true);
            }
          }

          const liveRegs = await loadRegistrationsFromFirestore(
            role.role,
            firebaseUser.uid,
            role.managedInstitutionId
          );
          if (!sessionEpochRef.current.isCurrent(capturedEpoch)) return;
          // Always replace array unconditionally, even when empty []
          setRegistrations(liveRegs);
        } catch {
          if (!sessionEpochRef.current.isCurrent(capturedEpoch)) return;
          setRegistrations([]);
        }
      } else {
        setEffectiveRole({
          role: 'learner',
          managedInstitutionId: '',
          status: 'active',
        });
        setRegistrations([]);
      }
      if (sessionEpochRef.current.isCurrent(capturedEpoch)) {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  // Persist non-sensitive public/editorial preferences locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.userCourses, JSON.stringify(localCourses));
      window.localStorage.setItem(
        STORAGE_KEYS.customInstitutions,
        JSON.stringify(customInstitutions)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.courseOverrides,
        JSON.stringify(courseOverrides)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.deletedCourseIds,
        JSON.stringify(deletedCourseIds)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.schoolQuestions,
        JSON.stringify(schoolQuestions)
      );
      window.localStorage.setItem(STORAGE_KEYS.pollData, JSON.stringify(poll));
      window.localStorage.setItem(STORAGE_KEYS.pollVote, JSON.stringify(votedOptionId));
      window.localStorage.setItem(STORAGE_KEYS.vouchers, JSON.stringify(vouchers));
      window.localStorage.setItem(STORAGE_KEYS.onlineEvents, JSON.stringify(onlineEvents));
      window.localStorage.setItem(STORAGE_KEYS.flashDeals, JSON.stringify(flashDeals));
      window.localStorage.setItem(
        STORAGE_KEYS.verifiedReviews,
        JSON.stringify(verifiedReviews)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.studyGroups,
        JSON.stringify(studyGroups)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.groupBuyCohorts,
        JSON.stringify(groupBuyCohorts)
      );
    } catch {
      // ignore quota issues
    }
  }, [
    localCourses,
    customInstitutions,
    courseOverrides,
    deletedCourseIds,
    schoolQuestions,
    poll,
    votedOptionId,
    vouchers,
    onlineEvents,
    flashDeals,
    verifiedReviews,
    studyGroups,
    groupBuyCohorts,
  ]);

  // Persist personal data STRICTLY under the signed-in user's UID key (never shared across accounts)
  useEffect(() => {
    if (!user?.uid) return;
    const uid = user.uid;
    const storage = typeof window !== 'undefined' ? window.localStorage : null;
    writeScopedStorage(storage, STORAGE_KEYS.savedIds, uid, savedCourseIds);
    writeScopedStorage(storage, STORAGE_KEYS.followedSchools, uid, followedSchoolIds);
    writeScopedStorage(storage, STORAGE_KEYS.visitBookings, uid, visitBookings);
    writeScopedStorage(storage, STORAGE_KEYS.eventRegs, uid, eventRegistrations);
    writeScopedStorage(storage, STORAGE_KEYS.issuedCerts, uid, issuedCertificates);
    writeScopedStorage(storage, STORAGE_KEYS.flashClaims, uid, flashClaims);
    writeScopedStorage(storage, STORAGE_KEYS.b2bRequests, uid, b2bRequests);
    writeScopedStorage(storage, STORAGE_KEYS.affiliateProfile, uid, affiliateProfile);
    writeScopedStorage(storage, STORAGE_KEYS.lmsEnrollments, uid, lmsEnrollments);
    writeScopedStorage(storage, STORAGE_KEYS.savedExamIds, uid, savedExamIds);
    writeScopedStorage(storage, STORAGE_KEYS.mentorBookings, uid, mentorBookings);
    writeScopedStorage(storage, STORAGE_KEYS.appliedJobIds, uid, appliedJobIds);
    writeScopedStorage(storage, STORAGE_KEYS.trialPasses, uid, trialPasses);
    writeScopedStorage(storage, STORAGE_KEYS.watchedCourseIds, uid, watchedCourseIds);
    writeScopedStorage(storage, STORAGE_KEYS.seatAlertPrefs, uid, seatAlertPrefs);
  }, [
    user?.uid,
    savedCourseIds,
    followedSchoolIds,
    visitBookings,
    eventRegistrations,
    issuedCertificates,
    flashClaims,
    b2bRequests,
    affiliateProfile,
    lmsEnrollments,
    savedExamIds,
    mentorBookings,
    appliedJobIds,
    trialPasses,
    watchedCourseIds,
    seatAlertPrefs,
  ]);

  const handleSignIn = async () => {
    setAuthModalOpen(true);
  };

  const handleLegacyGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
    } catch {
      // User closed popup or popup blocked
    }
  };

  const handleSignOut = async () => {
    await Promise.allSettled([signOutSupabase(), signOut(auth)]);
  };

  // Strictly separate LIVE Firestore catalog from explicit Editorial Reference catalog.
  // When live succeeds with 0 courses (even if institutions exist), return 0 — NEVER substitute INITIAL_COURSES.
  const usingReferenceCatalog = showReferenceCatalog || !isFirestoreLive;

  const activeInstitutions: Institution[] = useMemo(() => {
    if (!usingReferenceCatalog) {
      return firestoreInstitutions;
    }
    const mergedMap = new Map<string, Institution>();
    INSTITUTIONS.forEach((inst) => mergedMap.set(inst.id, inst));
    if (showReferenceCatalog) {
      Object.values(customInstitutions).forEach((inst) => mergedMap.set(inst.id, inst));
    }
    return Array.from(mergedMap.values());
  }, [usingReferenceCatalog, showReferenceCatalog, firestoreInstitutions, customInstitutions]);

  const allCourses: CourseProgram[] = useMemo(() => {
    if (!usingReferenceCatalog) {
      return firestoreCourses;
    }
    if (!showReferenceCatalog) {
      // Loading/error fallback without merging local overrides into production numbers
      return [];
    }
    const mergedMap = new Map<string, CourseProgram>();
    [...localCourses, ...INITIAL_COURSES].forEach((c) => {
      if (!deletedCourseIds.includes(c.id)) {
        mergedMap.set(c.id, courseOverrides[c.id] || c);
      }
    });
    return Array.from(mergedMap.values());
  }, [
    usingReferenceCatalog,
    showReferenceCatalog,
    firestoreCourses,
    localCourses,
    courseOverrides,
    deletedCourseIds,
  ]);

  // Merge live Firestore editorial news & classifieds
  const activeNewsItems: AdmissionNews[] = useMemo(() => {
    const liveNews = firestoreEditorialPosts
      .filter((p) => p.kind === 'news')
      .map((p, idx) => ({
        id: p.id,
        index: String(idx + 1).padStart(2, '0'),
        title: p.title,
        date: p.date,
        category: p.category,
        summary: p.summary,
        body: p.body,
        relatedCategoryId: p.relatedCategoryId,
      }));
    return liveNews.length > 0 ? liveNews.slice(0, 6) : ADMISSION_NEWS;
  }, [firestoreEditorialPosts]);

  const activeClassifiedNotices: ClassifiedNotice[] = useMemo(() => {
    const accents: ClassifiedNotice['accentStyle'][] = [
      'crimson',
      'cobalt',
      'ink',
      'warm',
    ];
    const liveAds = firestoreEditorialPosts
      .filter((p) => p.kind === 'classified')
      .map((p, idx) => ({
        id: p.id,
        kicker: p.category,
        headline: p.title,
        subline: p.summary,
        organizer: p.organizer || 'ThôngTinHọcHành',
        deadline: p.deadline || 'Đang nhận hồ sơ',
        venue: p.venue || 'TP.HCM · Hà Nội · Đà Nẵng',
        highlightMetric: p.highlightMetric || 'Tuyển sinh 2027',
        filterCategoryId: p.relatedCategoryId,
        accentStyle: accents[idx % accents.length],
        details: p.body,
      }));
    return liveAds.length > 0 ? liveAds.slice(0, 4) : CLASSIFIED_NOTICES;
  }, [firestoreEditorialPosts]);

  // Compute exact Haversine distance from learner's current location for every course
  const allCoursesWithDistance: CourseWithDistance[] = useMemo(() => {
    return allCourses.map((course) => {
      const institution = activeInstitutions.find((i) => i.id === course.institutionId);
      const distanceKm = calculateDistanceKm(
        learnerLocation.lat,
        learnerLocation.lng,
        course.lat,
        course.lng
      );
      return {
        ...course,
        distanceKm,
        institution,
      };
    });
  }, [allCourses, activeInstitutions, learnerLocation]);

  // SINGLE authoritative V5.0 selector ensuring parity across Hero counters, list, level counts, and map
  const activeSourceMode: 'official' | 'reference' = usingReferenceCatalog ? 'reference' : 'official';

  const catalogSnapshot = useMemo(
    () =>
      selectCatalogSnapshot(
        allCoursesWithDistance,
        activeInstitutions,
        {
          searchQuery,
          selectedProgramType,
          selectedInstitutionId,
          selectedCategoryId,
          selectedSubcategory,
          selectedEducationLevel,
          radiusFilter,
          hasUserSelectedLocation,
          sourceMode: activeSourceMode,
          onlyRecruiting: !usingReferenceCatalog,
        },
        catalogClockIso
      ),
    [
      allCoursesWithDistance,
      activeInstitutions,
      searchQuery,
      selectedProgramType,
      selectedInstitutionId,
      selectedCategoryId,
      selectedSubcategory,
      selectedEducationLevel,
      radiusFilter,
      hasUserSelectedLocation,
      activeSourceMode,
      usingReferenceCatalog,
      catalogClockIso,
    ]
  );

  // Headline platform-wide counters computed strictly from official live recruiting rows
  const catalogMetrics = useMemo(
    () =>
      selectCatalogSnapshot(
        allCoursesWithDistance,
        activeInstitutions,
        {
          searchQuery: '',
          sourceMode: 'official',
          onlyRecruiting: true,
        },
        catalogClockIso
      ).metrics,
    [allCoursesWithDistance, activeInstitutions, catalogClockIso]
  );

  // List matches the exact same snapshot & activeSourceMode
  const filteredCourses = useMemo(() => {
    const sorted = [...catalogSnapshot.items];
    return sorted.sort((a, b) => {
      if (sortMode === 'distance' && hasUserSelectedLocation) {
        const distA = a.isOnline ? 9999 : a.distanceKm;
        const distB = b.isOnline ? 9999 : b.distanceKm;
        if (distA !== distB) return distA - distB;
        return a.startDate.localeCompare(b.startDate);
      }
      if (sortMode === 'date') {
        return a.startDate.localeCompare(b.startDate);
      }
      if (sortMode === 'tuition') {
        return a.tuitionVnd - b.tuitionVnd;
      }
      return (b.viewEventCount || 0) - (a.viewEventCount || 0);
    });
  }, [catalogSnapshot.items, sortMode, hasUserSelectedLocation]);

  // Education-level pill counts come from the same sourceMode (without level filter applied)
  const { educationLevelCounts, totalForEducationLevels } = useMemo(() => {
    const levelSnapshot = selectCatalogSnapshot(
      allCoursesWithDistance,
      activeInstitutions,
      {
        searchQuery,
        selectedProgramType,
        selectedInstitutionId,
        selectedCategoryId,
        selectedSubcategory,
        radiusFilter,
        hasUserSelectedLocation,
        sourceMode: activeSourceMode,
        onlyRecruiting: !usingReferenceCatalog,
      },
      catalogClockIso
    );
    return {
      educationLevelCounts: levelSnapshot.educationLevelCounts,
      totalForEducationLevels: levelSnapshot.totalForEducationLevels,
    };
  }, [
    allCoursesWithDistance,
    activeInstitutions,
    searchQuery,
    selectedProgramType,
    selectedInstitutionId,
    selectedCategoryId,
    selectedSubcategory,
    radiusFilter,
    hasUserSelectedLocation,
    activeSourceMode,
    usingReferenceCatalog,
    catalogClockIso,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    radiusFilter !== 'all' ||
    selectedInstitutionId !== 'all' ||
    selectedProgramType !== 'all' ||
    selectedCategoryId !== 'all' ||
    selectedEducationLevel !== 'all' ||
    selectedSubcategory.length > 0;

  const handleResetFilters = () => {
    setSearchQuery('');
    setRadiusFilter('all');
    setSelectedInstitutionId('all');
    setSelectedProgramType('all');
    setSelectedCategoryId('all');
    setSelectedEducationLevel('all');
    setSelectedSubcategory('');
    setSortMode('distance');
  };

  const openSchoolSubpage = (institutionId: string) => {
    setActiveSchoolId(institutionId);
    setAppView('school');
    const path = buildShareablePath('school', institutionId);
    window.history.pushState(null, '', path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStorefrontView = (institutionId?: string) => {
    setActiveSchoolId(institutionId || null);
    setAppView('storefront');
    const path = buildShareablePath('storefront', institutionId);
    window.history.pushState(null, '', path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCmsView = () => {
    setAppView('cms');
    window.history.pushState(null, '', '/cms');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openV6View = (view: AppView, presetGoal?: string) => {
    if (view === 'ai-navigator' && typeof presetGoal === 'string') {
      setNavigatorPresetGoal(presetGoal);
    }
    setAppView(view);
    window.history.pushState(null, '', buildShareablePath(view));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const applyPortalIntentFilter = (opts: {
    educationLevel?: EducationLevel;
    searchKeyword?: string;
  }) => {
    setAppView('portal');
    setActiveSchoolId(null);
    if (opts.educationLevel) {
      setSelectedEducationLevel(opts.educationLevel);
    } else {
      setSelectedEducationLevel('all');
    }
    if (typeof opts.searchKeyword === 'string') {
      setSearchQuery(opts.searchKeyword);
    }
    window.history.pushState(null, '', '/');
    setTimeout(() => {
      const el = document.getElementById('courses-board');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const returnToPortal = (scrollTargetId?: string) => {
    setAppView('portal');
    setActiveSchoolId(null);
    window.history.pushState(null, '', '/');
    if (scrollTargetId) {
      setTimeout(() => {
        const el = document.getElementById(scrollTargetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleNavigate = (section: ActiveSection) => {
    setActiveSection(section);
    if (section !== 'home' && hasActiveFilters) {
      handleResetFilters();
    }
    if (section === 'events') {
      setDiscoveryTab('events');
      returnToPortal('discovery-hub');
      return;
    }
    if (section === 'career') {
      setDiscoveryTab('career');
      returnToPortal('discovery-hub');
      return;
    }
    if (section === 'knowledge') {
      setDiscoveryTab('knowledge');
      returnToPortal('discovery-hub');
      return;
    }
    if (section === 'categories' || section === 'schedule') {
      setDiscoveryTab('directory');
      returnToPortal('discovery-hub');
      return;
    }
    const idMap: Record<ActiveSection, string> = {
      home: 'top',
      events: 'discovery-hub',
      career: 'discovery-hub',
      knowledge: 'discovery-hub',
      categories: 'discovery-hub',
      schedule: 'discovery-hub',
      institutions: 'institutions',
      guide: 'guide',
    };
    returnToPortal(idMap[section]);
  };

  const handleJumpToDiscoveryTab = (tab: DiscoveryTabId) => {
    if (hasActiveFilters) {
      handleResetFilters();
    }
    setDiscoveryTab(tab);
    returnToPortal('discovery-hub');
  };

  const activeDiscoveryGroup = useMemo(
    () =>
      DISCOVERY_GROUPS.find((g) => g.tabs.some((t) => t.id === discoveryTab)) ||
      DISCOVERY_GROUPS[0],
    [discoveryTab]
  );

  const handleToggleSaveExam = (examId: string) => {
    setSavedExamIds((prev) =>
      prev.includes(examId)
        ? prev.filter((id) => id !== examId)
        : [examId, ...prev]
    );
  };

  const handleJoinStudyGroup = (groupId: string, memberName: string) => {
    setStudyGroups((prev) =>
      prev.map((grp) => {
        if (grp.id !== groupId) return grp;
        if (grp.currentMembers.length >= grp.targetSize) return grp;
        if (grp.currentMembers.includes(memberName)) return grp;
        return {
          ...grp,
          currentMembers: [...grp.currentMembers, memberName],
        };
      })
    );
  };

  const handleApplyPartnerJob = (jobId: string) => {
    setAppliedJobIds((prev) =>
      prev.includes(jobId) ? prev : [jobId, ...prev]
    );
  };

  const handleClaimFlashSeat = ({
    deal,
    learnerName,
    phone,
  }: {
    deal: FlashSeatDeal;
    learnerName: string;
    phone: string;
  }): FlashSeatClaimRecord => {
    const voucherCode = `FLS-${deal.institutionId.slice(0, 3).toUpperCase()}-${String(
      Date.now()
    ).slice(-4)}`;
    const nowText = new Date().toLocaleDateString('vi-VN');
    const record: FlashSeatClaimRecord = {
      id: `fclaim-${Date.now()}`,
      dealId: deal.id,
      courseTitle: deal.courseTitle,
      institutionName: deal.institutionName,
      learnerName,
      phone,
      voucherCode,
      flashTuitionVnd: deal.flashTuitionVnd,
      claimedAt: nowText,
    };
    setFlashDeals((prev) =>
      prev.map((d) =>
        d.id === deal.id
          ? { ...d, seatsRemaining: Math.max(0, d.seatsRemaining - 1) }
          : d
      )
    );
    setFlashClaims((prev) => [record, ...prev]);
    handleRegisterCourse({
      courseId: deal.courseId,
      courseTitle: `[Flash-Seat ${voucherCode}] ${deal.courseTitle}`,
      institutionId: deal.institutionId,
      institutionName: deal.institutionName,
      learnerName,
      phone,
      email: user?.email || '',
      preferredSlot: 'Ưu tiên giữ suất Học bổng Flash-Seat',
      note: `Mã giữ suất: ${voucherCode} · Học phí ưu đãi ${deal.flashTuitionVnd.toLocaleString('vi-VN')}đ`,
    });
    return record;
  };

  const handleSubmitB2BRequest = (req: B2BTrainingRequest) => {
    setB2bRequests((prev) => [req, ...prev]);
  };

  const handleSelectCategory = (catId: string, sub = '') => {
    setSelectedCategoryId(catId);
    setSelectedSubcategory(sub);
    returnToPortal('courses-board');
  };

  const handleToggleSave = (courseId: string) => {
    const next = savedCourseIds.includes(courseId)
      ? savedCourseIds.filter((id) => id !== courseId)
      : [courseId, ...savedCourseIds].slice(0, 50);
    setSavedCourseIds(next);
    if (user) {
      saveUserPreferences(user.uid, { savedCourseIds: next }).catch(() => {});
    }
  };

  const handleSaveCourseIdsBatch = (ids: string[]) => {
    const next = Array.from(new Set([...ids, ...savedCourseIds])).slice(0, 50);
    setSavedCourseIds(next);
    if (user) {
      saveUserPreferences(user.uid, { savedCourseIds: next }).catch(() => {});
    }
  };

  const handleToggleCompare = (courseId: string) => {
    setCompareCourseIds((prev) => {
      if (prev.includes(courseId)) return prev.filter((id) => id !== courseId);
      if (prev.length >= 4) return [...prev.slice(1), courseId];
      return [...prev, courseId];
    });
  };

  const handleSelectLocation = (loc: LearnerLocation) => {
    setLearnerLocation({ ...loc, isUserSelected: true });
    setHasUserSelectedLocation(true);
    setRadiusFilter((prev) => (prev === 'all' ? '5' : prev));
    setGpsStatus('idle');
    setGpsMessage('');
    setSortMode('distance');
    if (user && loc.id !== 'gps-live') {
      saveUserPreferences(user.uid, { preferredLocationId: loc.id }).catch(() => {});
    }
  };

  const handleRequestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('error');
      setGpsMessage(
        'Trình duyệt hiện tại không hỗ trợ định vị GPS. Vui lòng chọn quận/thành phố ở danh sách bên dưới.'
      );
      return;
    }

    setGpsStatus('locating');
    setGpsMessage('Đang xác định tọa độ vị trí hiện tại của bạn...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearestPreset = [...LEARNER_LOCATIONS].sort(
          (a, b) =>
            calculateDistanceKm(latitude, longitude, a.lat, a.lng) -
            calculateDistanceKm(latitude, longitude, b.lat, b.lng)
        )[0];

        const distToNearest = calculateDistanceKm(
          latitude,
          longitude,
          nearestPreset.lat,
          nearestPreset.lng
        );

        const label =
          distToNearest <= 25
            ? `Vị trí GPS (gần ${nearestPreset.label})`
            : `Vị trí GPS (${latitude.toFixed(3)}, ${longitude.toFixed(3)})`;

        setLearnerLocation({
          id: 'gps-live',
          label,
          district: distToNearest <= 25 ? nearestPreset.district : 'GPS hiện tại',
          city: distToNearest <= 25 ? nearestPreset.city : 'Việt Nam',
          lat: latitude,
          lng: longitude,
          isUserSelected: true,
        });
        setHasUserSelectedLocation(true);
        setRadiusFilter((prev) => (prev === 'all' ? '5' : prev));
        setSortMode('distance');
        setGpsStatus('active');
        setGpsMessage(
          'Đã cập nhật vị trí GPS thành công — danh sách khóa học đang lọc gần bạn nhất.'
        );
      },
      () => {
        setGpsStatus('error');
        setGpsMessage(
          'Không thể truy cập GPS (hoặc bạn chưa cấp quyền). Bạn có thể chọn trực tiếp quận/huyện gần mình trong ô vị trí.'
        );
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  const handleRegisterCourse = async (
    reg: Omit<CourseRegistration, 'id' | 'createdAt' | 'status' | 'staffNote'>
  ): Promise<
    | { ok: true; id: string; persistenceMode: 'firestore' | 'local_legacy' }
    | { ok: false; error: string; requiresAuth?: boolean }
  > => {
    if (!user) {
      return {
        ok: false,
        requiresAuth: true,
        error:
          'Vui lòng đăng nhập Google để gửi yêu cầu chính thức lên hệ thống (dữ liệu bạn vừa nhập vẫn được giữ nguyên).',
      };
    }

    if (!isFirestoreSeeded) {
      return {
        ok: false,
        error:
          'Cơ sở dữ liệu tuyển sinh chưa đồng bộ lên Firestore nên chưa thể ghi nhận yêu cầu. Vui lòng thử lại sau hoặc liên hệ trực tiếp hotline cơ sở.',
      };
    }

    const capturedEpoch = sessionEpochRef.current.current();
    try {
      const created = await createRegistrationInFirestore(reg, user.uid);
      if (sessionEpochRef.current.isCurrent(capturedEpoch)) {
        setRegistrations((prev) => {
          const exists = prev.some((r) => r.id === created.id);
          return exists ? prev : [created, ...prev];
        });
      }
      return { ok: true, id: created.id, persistenceMode: 'firestore' };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Chưa thể lưu yêu cầu lên Firestore. Vui lòng thử lại.',
      };
    }
  };

  const handleRemoveRegistration = async (regId: string) => {
    if (!user || !isFirestoreSeeded) return;
    try {
      await cancelOwnRegistrationInFirestore(regId);
      setRegistrations((prev) => prev.filter((r) => r.id !== regId));
    } catch {
      // Do not remove optimistically from UI when Firestore write fails
    }
  };

  const handlePublishCourse = async (newCourse: CourseProgram) => {
    const isStaff =
      effectiveRole.role === 'super_admin' ||
      effectiveRole.role === 'editor' ||
      effectiveRole.role === 'school_manager';

    if (user && isStaff && isFirestoreSeeded) {
      await createCourseInFirestore(newCourse, user.uid, effectiveRole.role);
      await refreshPublicCatalog();
      handleResetFilters();
      returnToPortal('courses-board');
      return;
    }

    setLocalCourses((prev) => [newCourse, ...prev]);
    handleResetFilters();
    returnToPortal('courses-board');
  };

  const handleBulkCreateCourses = async (newCourses: CourseProgram[]) => {
    const isStaff =
      effectiveRole.role === 'super_admin' ||
      effectiveRole.role === 'editor' ||
      effectiveRole.role === 'school_manager';
    if (user && isStaff && isFirestoreSeeded) {
      const errors: string[] = [];
      for (const c of newCourses) {
        try {
          await createCourseInFirestore(c, user.uid, effectiveRole.role);
        } catch (err) {
          errors.push(
            `${c.code || c.id}: ${err instanceof Error ? err.message : 'Lỗi ghi Firestore'}`
          );
        }
      }
      await refreshPublicCatalog();
      if (errors.length > 0) {
        throw new Error(
          `Đã thất bại ${errors.length}/${newCourses.length} khóa khi lưu Firestore: ${errors[0]}`
        );
      }
      return;
    }
    setLocalCourses((prev) => [...newCourses, ...prev]);
  };

  const handleRegisterOnlineEvent = (
    reg: Omit<EventRegistrationRecord, 'id' | 'ticketCode' | 'registeredAt'>
  ): EventRegistrationRecord => {
    const ticketCode = `EV-2027-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const record: EventRegistrationRecord = {
      ...reg,
      id: `evreg-${Date.now()}`,
      ticketCode,
      registeredAt: `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}/${String(
        now.getMonth() + 1
      ).padStart(2, '0')}`,
    };
    setEventRegistrations((prev) => [record, ...prev]);
    setOnlineEvents((prev) =>
      prev.map((ev) =>
        ev.id === reg.eventId
          ? {
              ...ev,
              registeredCount: ev.registeredCount + 1,
              seatsLeft: Math.max(0, ev.seatsLeft - 1),
            }
          : ev
      )
    );
    return record;
  };

  const handleVotePoll = (optionId: string) => {
    if (votedOptionId) return;
    setPoll((prev) => ({
      ...prev,
      options: prev.options.map((opt) =>
        opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
      ),
    }));
    setVotedOptionId(optionId);
  };

  const selectedCourse =
    allCoursesWithDistance.find((c) => c.id === selectedCourseId) || null;
  const savedCoursesList = allCoursesWithDistance.filter((c) =>
    savedCourseIds.includes(c.id)
  );
  const compareCoursesList = compareCourseIds
    .map((id) => allCoursesWithDistance.find((c) => c.id === id))
    .filter((c): c is CourseWithDistance => Boolean(c));

  const activeSchool =
    activeSchoolId
      ? activeInstitutions.find((i) => i.id === activeSchoolId) || null
      : null;

  // Keep SEO title, meta description, canonical, robots, and JSON-LD synced across all routes & modals
  useEffect(() => {
    if (appView === 'cms') {
      updateDocumentMeta({
        title: 'Quản trị CMS — ThôngTinHọcHành',
        description: 'Khu vực quản trị nội bộ của ThôngTinHọcHành.',
        canonicalPath: '/cms',
        robots: 'noindex, nofollow',
        jsonLd: null,
      });
      return;
    }

    if (appView === 'storefront') {
      updateDocumentMeta({
        title: 'Cổng Trường Đối tác — Học Hành Asia',
        description:
          'Kênh quản lý hồ sơ trường, đợt tuyển sinh và tiếp nhận tư vấn học viên.',
        canonicalPath: buildShareablePath('storefront', activeSchoolId),
        jsonLd: null,
      });
      return;
    }

    const v6MetaMap: Partial<Record<AppView, { title: string; description: string }>> = {
      driving: {
        title: 'Học viện Lái xe — Học phí, Hạng bằng & Mô phỏng | Học Hành Asia',
        description: 'Tra cứu hạng GPLX xe máy, ô tô, nâng hạng, chi phí dự kiến, luyện lý thuyết và mô phỏng phản xạ tham khảo tại Học Hành Asia.',
      },
      vocational: {
        title: 'Học viện Nghề Thực hành — 12 nhóm nghề trọng điểm | Học Hành Asia',
        description: 'Khám phá 12 nhóm nghề thực hành kèm kỹ năng đầu ra, thời lượng xưởng, thiết bị, học phí tham khảo và AI Career Navigator.',
      },
      professional: {
        title: 'Học viện Nghiệp vụ & Quản trị — Phân biệt 4 bậc chứng chỉ | Học Hành Asia',
        description: 'Kế toán, thuế, nhân sự, xuất nhập khẩu, đấu thầu, QLDA, bất động sản và quản trị vận hành với phân loại pháp lý rõ ràng.',
      },
      certifications: {
        title: 'Trung tâm Chứng chỉ — Điều kiện thi, Hiệu lực & Gia hạn | Học Hành Asia',
        description: 'Thông tin đơn vị cấp, điều kiện dự thi, thời hạn hiệu lực, quy định gia hạn và tra cứu chứng nhận nền tảng.',
      },
      'ai-navigator': {
        title: 'AI Learning Navigator — Lộ trình học 7 bước | Học Hành Asia',
        description: 'Xây dựng lộ trình học tập và nghề nghiệp 7 bước phân biệt rõ dữ liệu đã xác minh, tham khảo và chưa cập nhật.',
      },
      passport: {
        title: 'Learning Passport 360 — Hồ sơ học tập suốt đời | Học Hành Asia',
        description: 'Quản lý lịch sử học tập, kỹ năng, chứng chỉ QR, tiến độ thực hành và kết nối hệ sinh thái nghề nghiệp.',
      },
      'partner-portal': {
        title: 'Cổng Đối tác Giáo dục — Quản lý tuyển sinh | Học Hành Asia',
        description: 'Đăng ký đối tác đào tạo, xác minh pháp lý, quản lý chi nhánh, khóa học, lịch thực hành và CRM tuyển sinh.',
      },
      requests: {
        title: 'Sàn Đăng Nhu cầu Học tập — Nhận đề xuất | Học Hành Asia',
        description: 'Đăng nhu cầu học lái xe, học nghề, ngoại ngữ hoặc đào tạo doanh nghiệp và so sánh đề xuất từ đối tác.',
      },
      language: {
        title: 'Trung tâm Ngoại ngữ & Khảo thí — Tiếng Anh, Trung, Nhật, Hàn | Học Hành Asia',
        description: 'Khám phá lộ trình tiếng Anh, IELTS, TOEIC, HSK, JLPT, TOPIK và ngoại ngữ chuyên ngành tại Học Hành Asia.',
      },
      digital: {
        title: 'Học viện Công nghệ & Kỹ năng Số — AI, Data, Lập trình | Học Hành Asia',
        description: 'Lộ trình AI ứng dụng, Data Analytics, lập trình, UI/UX, E-commerce và ERP/CRM kèm bộ lọc địa phương.',
      },
      corporate: {
        title: 'Đào tạo Doanh nghiệp & Workshop — B2B | Học Hành Asia',
        description: 'Thiết kế khung đào tạo nội bộ, onboarding, quản lý cấp trung, AI năng suất số và nhận báo giá đa đối tác.',
      },
      'not-found': {
        title: '404 — Không tìm thấy trang | Học Hành Asia',
        description: 'Đường dẫn không tồn tại trên Học Hành Asia.',
      },
    };
    const v6Meta = v6MetaMap[appView];
    if (v6Meta) {
      updateDocumentMeta({
        title: v6Meta.title,
        description: v6Meta.description,
        canonicalPath: appView === 'not-found' ? undefined : buildShareablePath(appView),
        robots: appView === 'passport' || appView === 'not-found' ? 'noindex, nofollow' : undefined,
        jsonLd: null,
      });
      return;
    }

    if (selectedCourse) {
      const coursePath = buildShareablePath('program', selectedCourse.id);
      const inst = selectedCourse.institution;
      updateDocumentMeta({
        title: `${selectedCourse.title} — ${inst?.shortName || 'ThôngTinHọcHành'}`,
        description: (selectedCourse.summary || '').slice(0, 158) || 'Thông tin khóa học và lịch khai giảng mới nhất tại ThôngTinHọcHành.',
        canonicalPath: coursePath,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: selectedCourse.title,
          description: selectedCourse.summary,
          inLanguage: 'vi',
          provider: {
            '@type': 'EducationalOrganization',
            name: inst?.name || 'ThôngTinHọcHành',
            ...(inst?.website ? { sameAs: inst.website } : {}),
          },
          ...(selectedCourse.tuitionVnd > 0
            ? {
                offers: {
                  '@type': 'Offer',
                  price: String(selectedCourse.tuitionVnd),
                  priceCurrency: 'VND',
                },
              }
            : {}),
          hasCourseInstance: {
            '@type': 'CourseInstance',
            courseMode: selectedCourse.isOnline ? 'online' : 'onsite',
            ...(selectedCourse.startDate ? { startDate: selectedCourse.startDate } : {}),
          },
        },
      });
      return;
    }

    if (appView === 'school' && activeSchool) {
      const schoolPath = buildShareablePath('school', activeSchool.id);
      updateDocumentMeta({
        title: `${activeSchool.shortName} — Thông tin tuyển sinh & khóa học | ThôngTinHọcHành`,
        description: (activeSchool.description || '').slice(0, 158) || 'Thông tin tuyển sinh và chương trình đào tạo xác thực.',
        canonicalPath: schoolPath,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'EducationalOrganization',
          name: activeSchool.name,
          alternateName: activeSchool.shortName,
          description: activeSchool.description,
          address: {
            '@type': 'PostalAddress',
            streetAddress: activeSchool.address,
            addressLocality: activeSchool.district,
            addressRegion: activeSchool.city,
            addressCountry: 'VN',
          },
          ...(activeSchool.hotline ? { telephone: activeSchool.hotline } : {}),
          ...(activeSchool.website ? { sameAs: [activeSchool.website] } : {}),
        },
      });
      return;
    }

    updateDocumentMeta({
      title: 'ThôngTinHọcHành — Khóa học & Tuyển sinh 2026–2027 gần bạn',
      description:
        'Tra cứu khóa học uy tín gần bạn, lịch khai giảng 2026–2027, sự kiện trực tuyến, lộ trình chuyển đổi nghề nghiệp và mức lương thị trường tại ThôngTinHọcHành.',
      canonicalPath: '/',
      jsonLd: null,
    });
  }, [appView, activeSchoolId, activeSchool, selectedCourse]);

  const handleSaveStorefrontInstitution = async (
    inst: Institution,
    isNew: boolean
  ) => {
    setCustomInstitutions((prev) => ({ ...prev, [inst.id]: inst }));
    const isStaff =
      effectiveRole.role === 'super_admin' ||
      effectiveRole.role === 'editor' ||
      effectiveRole.role === 'school_manager';
    if (user && isStaff && isFirestoreSeeded) {
      try {
        await saveInstitutionInFirestore(inst, isNew, effectiveRole.role);
        await refreshPublicCatalog();
      } catch {
        // Keep local update live if permission/offline
      }
    }
  };

  const handleUpsertStorefrontCourse = async (
    course: CourseProgram,
    isNew: boolean
  ) => {
    setDeletedCourseIds((prev) => prev.filter((id) => id !== course.id));
    setCourseOverrides((prev) => ({ ...prev, [course.id]: course }));
    if (isNew) {
      setLocalCourses((prev) => [
        course,
        ...prev.filter((item) => item.id !== course.id),
      ]);
    }
    const isStaff =
      effectiveRole.role === 'super_admin' ||
      effectiveRole.role === 'editor' ||
      effectiveRole.role === 'school_manager';
    if (user && isStaff && isFirestoreSeeded) {
      try {
        await createCourseInFirestore(course, user.uid, effectiveRole.role);
        await refreshPublicCatalog();
      } catch {
        // Keep local storefront course live immediately
      }
    }
  };

  const handleDeleteStorefrontCourse = async (courseId: string) => {
    setDeletedCourseIds((prev) => Array.from(new Set([...prev, courseId])));
    setLocalCourses((prev) => prev.filter((c) => c.id !== courseId));
    setCourseOverrides((prev) => {
      const next = { ...prev };
      delete next[courseId];
      return next;
    });
    const isStaff =
      effectiveRole.role === 'super_admin' ||
      effectiveRole.role === 'editor' ||
      effectiveRole.role === 'school_manager';
    if (user && isStaff && isFirestoreSeeded) {
      deleteCourseInFirestore(courseId).catch(() => {});
    }
  };

  const handleUpdateStorefrontRegStatus = (
    regId: string,
    status: RegistrationStatus
  ) => {
    setRegistrations((prev) =>
      prev.map((r) => (r.id === regId ? { ...r, status } : r))
    );
    if (user && isFirestoreSeeded) {
      updateRegistrationInFirestore(regId, status, '').catch(() => {});
    }
  };

  const handleToggleFollowSchool = (institutionId: string) => {
    setFollowedSchoolIds((prev) =>
      prev.includes(institutionId)
        ? prev.filter((id) => id !== institutionId)
        : [institutionId, ...prev]
    );
  };

  const handleSubmitSchoolQuestion = (
    institutionId: string,
    authorName: string,
    question: string
  ) => {
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;
    setSchoolQuestions((prev) => [
      {
        id: `sq-${Date.now()}`,
        institutionId,
        authorName,
        question,
        createdAt: dateStr,
      },
      ...prev,
    ]);
  };

  const handleReplySchoolQuestion = (questionId: string, replyText: string) => {
    const now = new Date();
    const dateStr = `${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;
    setSchoolQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId ? { ...q, reply: replyText, repliedAt: dateStr } : q
      )
    );
  };

  const handleBookCampusVisit = (
    booking: Omit<CampusVisitBooking, 'id' | 'bookingCode' | 'createdAt'>
  ): CampusVisitBooking => {
    const now = new Date();
    const record: CampusVisitBooking = {
      ...booking,
      id: `visit-${Date.now()}`,
      bookingCode: `TQ-2027-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: `${String(now.getDate()).padStart(2, '0')}/${String(
        now.getMonth() + 1
      ).padStart(2, '0')}/${now.getFullYear()}`,
    };
    setVisitBookings((prev) => [record, ...prev]);
    return record;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#0F172A] pb-16 lg:pb-0">
      <Header
        appView={appView}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onNavigateView={(view) => openV6View(view)}
        onApplyPortalFilter={applyPortalIntentFilter}
        onOpenStorefront={() => openStorefrontView()}
        onOpenCms={openCmsView}
        onOpenPostModal={() => openStorefrontView()}
      />

      <main className="flex-1">
        {appView === 'cms' ? (
          <Suspense
            fallback={
              <div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">
                Đang tải hệ thống quản trị CMS…
              </div>
            }
          >
            <AdminCms
              user={user}
              authReady={authReady}
              clockSource={clockSource}
              nowUtcIso={catalogClockIso}
              effectiveRole={effectiveRole}
              isFirestoreSeeded={isFirestoreSeeded}
              catalogLoadState={catalogLoadState}
              hasMoreCourses={hasMoreCourses}
              institutions={activeInstitutions}
              editorialPosts={firestoreEditorialPosts}
              portalCourses={allCourses}
              portalRegistrations={registrations}
              vouchers={vouchers}
              issuedCertificates={issuedCertificates}
              onlineEvents={onlineEvents}
              onAddVoucher={(v) => setVouchers((prev) => [v, ...prev])}
              onToggleVoucher={(id) =>
                setVouchers((prev) =>
                  prev.map((v) => (v.id === id ? { ...v, active: !v.active } : v))
                )
              }
              onDeleteVoucher={(id) =>
                setVouchers((prev) => prev.filter((v) => v.id !== id))
              }
              onBulkCreateCourses={handleBulkCreateCourses}
              onIssueCertificate={(cert) =>
                setIssuedCertificates((prev) => [cert, ...prev])
              }
              onCreateOnlineEvent={(ev) => setOnlineEvents((prev) => [ev, ...prev])}
              onOpenLiveStudio={(ev, role) => setLiveStudioState({ event: ev, role })}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onBackToPortal={() => returnToPortal()}
              onOpenSchoolSubpage={openSchoolSubpage}
              onRefreshPublicCatalog={refreshPublicCatalog}
              customCategories={v6Categories}
              onAddCategory={(cat) => setV6Categories((prev) => [...prev, cat])}
              onToggleCategory={(id) =>
                setV6Categories((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
                )
              }
            />
          </Suspense>
        ) : appView === 'storefront' ? (
          <Suspense
            fallback={
              <div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">
                Đang tải Cổng Trường Đối tác…
              </div>
            }
          >
            <SchoolStorefrontHub
              institutions={activeInstitutions}
              courses={allCourses}
              registrations={registrations}
              questions={schoolQuestions}
              visitBookings={visitBookings}
              b2bRequests={b2bRequests}
              followedSchoolIds={followedSchoolIds}
              initialInstitutionId={activeSchoolId}
              effectiveRole={effectiveRole}
              onSaveInstitution={handleSaveStorefrontInstitution}
              onUpsertCourse={handleUpsertStorefrontCourse}
              onDeleteCourse={handleDeleteStorefrontCourse}
              onUpdateRegistrationStatus={handleUpdateStorefrontRegStatus}
              onReplyQuestion={handleReplySchoolQuestion}
              onOpenSchoolSubpage={openSchoolSubpage}
              onBackToPortal={() => returnToPortal()}
            />
          </Suspense>
        ) : appView === 'school' && activeSchool ? (
          <SchoolSubpage
            institution={activeSchool}
            allInstitutions={activeInstitutions}
            schoolCourses={allCoursesWithDistance.filter(
              (c) => c.institutionId === activeSchool.id
            )}
            learnerLocation={learnerLocation}
            savedCourseIds={savedCourseIds}
            compareCourseIds={compareCourseIds}
            isFollowed={followedSchoolIds.includes(activeSchool.id)}
            schoolQuestions={schoolQuestions.filter(
              (q) => q.institutionId === activeSchool.id
            )}
            onToggleFollow={handleToggleFollowSchool}
            onSubmitQuestion={handleSubmitSchoolQuestion}
            onBookVisit={handleBookCampusVisit}
            onBackToPortal={() => returnToPortal()}
            onSwitchSchool={openSchoolSubpage}
            onSelectCourse={(c) => setSelectedCourseId(c.id)}
            onToggleSave={handleToggleSave}
            onToggleCompare={handleToggleCompare}
            onOpenSchoolStorefront={(id) => openStorefrontView(id)}
          />
        ) : appView === 'driving' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Học viện Lái xe…</div>}>
            <DrivingAcademyHub
              allCourses={allCoursesWithDistance}
              institutions={activeInstitutions}
              userUid={user?.uid || null}
              onBackToPortal={() => returnToPortal()}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onOpenAiNavigator={(goal) => openV6View('ai-navigator', goal)}
            />
          </Suspense>
        ) : appView === 'vocational' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Học viện Nghề…</div>}>
            <VocationalAcademyHub
              allCourses={allCoursesWithDistance}
              onBackToPortal={() => returnToPortal()}
              onOpenAiNavigator={(goal) => openV6View('ai-navigator', goal)}
              onFilterPortalKeyword={(kw) => applyPortalIntentFilter({ searchKeyword: kw })}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onToggleCompare={(c) => handleToggleCompare(c.id)}
              compareCourseIds={compareCourseIds}
            />
          </Suspense>
        ) : appView === 'professional' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Học viện Nghiệp vụ…</div>}>
            <ProfessionalAcademyHub
              allCourses={allCoursesWithDistance}
              onBackToPortal={() => returnToPortal()}
              onOpenAiNavigator={(goal) => openV6View('ai-navigator', goal)}
              onFilterPortalKeyword={(kw) => applyPortalIntentFilter({ searchKeyword: kw })}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onToggleCompare={(c) => handleToggleCompare(c.id)}
              compareCourseIds={compareCourseIds}
            />
          </Suspense>
        ) : appView === 'language' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Trung tâm Ngoại ngữ…</div>}>
            <LanguageAcademyHub
              allCourses={allCoursesWithDistance}
              onBackToPortal={() => returnToPortal()}
              onOpenAiNavigator={(goal) => openV6View('ai-navigator', goal)}
              onFilterPortalKeyword={(kw) => applyPortalIntentFilter({ searchKeyword: kw })}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onToggleCompare={(c) => handleToggleCompare(c.id)}
              compareCourseIds={compareCourseIds}
            />
          </Suspense>
        ) : appView === 'digital' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Học viện Công nghệ…</div>}>
            <DigitalAcademyHub
              allCourses={allCoursesWithDistance}
              onBackToPortal={() => returnToPortal()}
              onOpenAiNavigator={(goal) => openV6View('ai-navigator', goal)}
              onFilterPortalKeyword={(kw) => applyPortalIntentFilter({ searchKeyword: kw })}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onToggleCompare={(c) => handleToggleCompare(c.id)}
              compareCourseIds={compareCourseIds}
            />
          </Suspense>
        ) : appView === 'corporate' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Đào tạo Doanh nghiệp…</div>}>
            <CorporateAcademyHub
              allCourses={allCoursesWithDistance}
              onBackToPortal={() => returnToPortal()}
              onOpenAiNavigator={(goal) => openV6View('ai-navigator', goal)}
              onOpenRequests={() => openV6View('requests')}
              onOpenPartnerPortal={() => openV6View('partner-portal')}
              onFilterPortalKeyword={(kw) => applyPortalIntentFilter({ searchKeyword: kw })}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onToggleCompare={(c) => handleToggleCompare(c.id)}
              compareCourseIds={compareCourseIds}
            />
          </Suspense>
        ) : appView === 'not-found' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải…</div>}>
            <NotFoundView
              attemptedPath={typeof window !== 'undefined' ? window.location.pathname : '/'}
              onGoHome={() => returnToPortal()}
              onNavigateView={(v) => openV6View(v)}
            />
          </Suspense>
        ) : appView === 'certifications' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Trung tâm Chứng chỉ…</div>}>
            <CertificationCenterHub
              issuedCertificates={issuedCertificates}
              allCourses={allCoursesWithDistance}
              onBackToPortal={() => returnToPortal()}
              onFilterPortalKeyword={(kw) => applyPortalIntentFilter({ searchKeyword: kw })}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onToggleCompare={(c) => handleToggleCompare(c.id)}
              compareCourseIds={compareCourseIds}
            />
          </Suspense>
        ) : appView === 'ai-navigator' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải AI Career Intelligence…</div>}>
            <AiLearningNavigatorHub
              allCourses={allCoursesWithDistance}
              initialGoal={navigatorPresetGoal}
              onBackToPortal={() => returnToPortal()}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
            />
          </Suspense>
        ) : appView === 'partner-portal' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Cổng Đối tác…</div>}>
            <PartnerPortalHub
              userUid={user?.uid || null}
              managedInstitutionId={effectiveRole.managedInstitutionId || null}
              onBackToPortal={() => returnToPortal()}
              onOpenStorefront={() => openStorefrontView()}
              onOpenCms={
                effectiveRole.role === 'super_admin' ||
                effectiveRole.role === 'editor' ||
                effectiveRole.role === 'school_manager'
                  ? () => openCmsView()
                  : undefined
              }
            />
          </Suspense>
        ) : appView === 'requests' ? (
          <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-12 text-sm text-[#64748B]">Đang tải Sàn nhu cầu học tập…</div>}>
            <EducationRequestMarketplaceHub
              userUid={user?.uid || null}
              managedInstitutionId={effectiveRole.managedInstitutionId || null}
              onBackToPortal={() => returnToPortal()}
            />
          </Suspense>
        ) : appView === 'passport' ? (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <button
              type="button"
              onClick={() => returnToPortal()}
              className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] mb-3 cursor-pointer"
            >
              ← Quay lại trang chủ
            </button>
            <Suspense fallback={<div className="py-12 text-center text-xs text-[#64748B]">Đang tải Hồ sơ Học tập…</div>}>
              <LearningPassportHub
                userUid={user?.uid || null}
                learnerName={user?.displayName || user?.email?.split('@')[0] || 'Học viên Học Hành Asia'}
                learnerEmail={user?.email || undefined}
                issuedCertificates={issuedCertificates}
                lmsEnrollments={lmsEnrollments}
                savedCoursesCount={savedCourseIds.length}
                registrationsCount={registrations.length}
                appliedJobIds={appliedJobIds}
                onApplyJob={(jobId) =>
                  setAppliedJobIds((prev) => (prev.includes(jobId) ? prev : [...prev, jobId]))
                }
                onOpenVerifyCert={() => openV6View('certifications')}
                onJumpToLms={() => {
                  returnToPortal();
                  handleJumpToDiscoveryTab('lms');
                }}
                onOpenDrivingAcademy={() => openV6View('driving')}
                onOpenAiNavigator={() => openV6View('ai-navigator')}
                onOpenRequests={() => openV6View('requests')}
                onOpenCertifications={() => openV6View('certifications')}
              />
            </Suspense>
          </div>
        ) : (
          <>
            <HeroMasthead
              totalCoursesCount={catalogMetrics.recruitingProgramsCount}
              totalInstitutionsCount={catalogMetrics.recruitingInstitutionsCount}
              loadedCoursesCount={allCourses.length}
              isCompleteCatalog={isCompleteCourses && isCompleteInstitutions}
              catalogLoadState={catalogLoadState}
              catalogError={catalogError}
              onRetryCatalog={refreshPublicCatalog}
              hasUserSelectedLocation={hasUserSelectedLocation}
              isSeedCatalog={usingReferenceCatalog}
              showReferenceCatalog={showReferenceCatalog}
              onToggleReferenceCatalog={() => setShowReferenceCatalog((v) => !v)}
              savedCount={savedCourseIds.length}
              registrationsCount={registrations.length}
              onOpenSavedDrawer={() => setSavedDrawerOpen(true)}
              newsItems={activeNewsItems}
              onSelectNews={(news) => setReaderItem({ kind: 'news', data: news })}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              learnerLocation={learnerLocation}
              onSelectLocation={handleSelectLocation}
              onRequestGps={handleRequestGps}
              gpsStatus={gpsStatus}
              gpsMessage={gpsMessage}
              radiusFilter={radiusFilter}
              onRadiusChange={(r) => {
                setRadiusFilter(r);
                if (r !== 'all' && r !== 'online') {
                  setHasUserSelectedLocation(true);
                }
              }}
              selectedInstitutionId={selectedInstitutionId}
              onSelectInstitutionId={setSelectedInstitutionId}
              institutions={activeInstitutions}
              selectedProgramType={selectedProgramType}
              onSelectProgramType={setSelectedProgramType}
              sortMode={sortMode}
              onSortModeChange={setSortMode}
              showRadar={showRadar}
              onToggleRadar={() => setShowRadar((prev) => !prev)}
              matchingCount={filteredCourses.length}
              user={user}
              effectiveRole={effectiveRole}
              onSignIn={handleSignIn}
              onOpenCms={openCmsView}
              onOpenAdvisor={() => setAdvisorOpen(true)}
              onJumpToCareer={() => handleNavigate('career')}
              onJumpToFlashSeats={() => handleJumpToDiscoveryTab('flash')}
              onJumpToLibrary={() => handleJumpToDiscoveryTab('library')}
              onOpenUtility={(tab) => setUtilityModal({ open: true, tab })}
              onOpenLearnerTool={(tab) => setLearnerToolModal({ open: true, tab })}
              onListenAllNews={() =>
                handlePlayAudio(
                  ADMISSION_NEWS.map((n) => ({
                    id: `top-news-${n.id}`,
                    title: n.title,
                    category: n.category,
                    text: `${n.summary} ${n.body[0] || ''}`,
                  })),
                  0
                )
              }
              isSearchMode={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />

            {!hasActiveFilters && (
              <EcosystemIntentStrip
                customCategories={v6Categories}
                onNavigateView={(view) => openV6View(view)}
                onApplyPortalFilter={applyPortalIntentFilter}
              />
            )}

            {showRadar && (
              <ProximityRadar
                learnerLocation={learnerLocation}
                institutions={activeInstitutions}
                courses={allCourses}
                selectedInstitutionId={selectedInstitutionId}
                onSelectInstitution={(id) => {
                  setSelectedInstitutionId(id);
                  const el = document.getElementById('courses-board');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                onClose={() => setShowRadar(false)}
              />
            )}

            <nav
              aria-label="Lọc theo cấp giáo dục"
              className="border-b border-[#E4E1DA] bg-[#FAF9F6]"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto py-2.5">
                <span className="text-[11px] font-semibold text-[#57534E] uppercase tracking-wider shrink-0 mr-2">
                  Cấp học:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedEducationLevel('all')}
                  className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors tabular-nums ${
                    selectedEducationLevel === 'all'
                      ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
                      : 'border-transparent text-[#57534E] hover:text-[#18181B]'
                  }`}
                >
                  Tất cả ({totalForEducationLevels})
                </button>
                {(Object.keys(EDUCATION_LEVEL_LABELS) as EducationLevel[]).map((lvl) => {
                  const count = educationLevelCounts[lvl] || 0;
                  const active = selectedEducationLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedEducationLevel(active ? 'all' : lvl)}
                      className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors tabular-nums ${
                        active
                          ? 'border-[#0F4C81] text-[#0F4C81] font-semibold'
                          : 'border-transparent text-[#57534E] hover:text-[#18181B]'
                      }`}
                    >
                      {EDUCATION_LEVEL_LABELS[lvl]} ({count})
                    </button>
                  );
                })}
              </div>
            </nav>

            <CourseBoard
              courses={filteredCourses}
              allCoursesWithDistance={allCoursesWithDistance}
              institutions={activeInstitutions}
              categories={CATEGORY_GROUPS}
              learnerLocation={learnerLocation}
              savedCourseIds={savedCourseIds}
              compareCourseIds={compareCourseIds}
              onToggleSave={handleToggleSave}
              onToggleCompare={handleToggleCompare}
              onSelectCourse={(c) => setSelectedCourseId(c.id)}
              onOpenSchoolSubpage={openSchoolSubpage}
              selectedInstitutionId={selectedInstitutionId}
              onSelectInstitutionId={(id) => {
                setSelectedInstitutionId(id);
                const el = document.getElementById('courses-board');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              selectedCategoryId={selectedCategoryId}
              selectedSubcategory={selectedSubcategory}
              onSelectCategory={handleSelectCategory}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />

            {!hasActiveFilters && (
              <>
                {/* Compact 2-Tier Grouped Discovery & Learning Ecosystem Hub */}
                <section
                  id="discovery-hub"
                  className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-1 pb-0.5 scroll-mt-20"
                >
                  <div className="editorial-panel rounded-xl px-4 py-3 sm:px-5 sm:py-3.5 space-y-2.5">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2.5 flex-wrap">
                        <h2 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                          Hệ sinh thái Học hành &amp; Việc làm
                        </h2>
                        <span className="text-xs text-[#64748B] hidden sm:inline">
                          · Thi cử, học bổng, cố vấn &amp; tuyển dụng
                        </span>
                      </div>

                      {/* Tier 1: 3 Sleek Group Switchers */}
                      <div className="flex items-center gap-1 p-0.5 bg-[#F1F5F9] rounded-lg overflow-x-auto no-scrollbar">
                        {DISCOVERY_GROUPS.map((group) => {
                          const isActiveGroup = group.id === activeDiscoveryGroup.id;
                          return (
                            <button
                              key={group.id}
                              type="button"
                              onClick={() => {
                                if (!isActiveGroup) {
                                  setDiscoveryTab(group.tabs[0].id);
                                }
                              }}
                              className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isActiveGroup
                                  ? 'bg-[#0F172A] text-white'
                                  : 'text-[#64748B] hover:text-[#0F172A]'
                              }`}
                            >
                              {group.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Tier 2: Minimalist Editorial Sub-tabs */}
                    <div
                      role="tablist"
                      aria-label="Chuyên mục hệ sinh thái giáo dục"
                      className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar pt-2 border-t border-[#F1F5F9]"
                    >
                      {activeDiscoveryGroup.tabs.map((tab) => {
                        const active = discoveryTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            role="tab"
                            aria-selected={active}
                            type="button"
                            onClick={() => setDiscoveryTab(tab.id)}
                            className={`relative py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? tab.highlight
                                  ? 'text-[#DC2626] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#DC2626]'
                                  : 'text-[#0B3B8C] after:content-[""] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:bg-[#0B3B8C]'
                                : 'text-[#64748B] hover:text-[#0F172A]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-8 text-xs text-[#64748B]">Đang tải phân hệ…</div>}>
                {discoveryTab === 'ai-skill-gap' && (
                  <AiSkillGapHub
                    courses={allCoursesWithDistance}
                    learnerCity={learnerLocation.city}
                    onSelectCourse={(c) => setSelectedCourseId(c.id)}
                    onJumpToExams={() => setDiscoveryTab('exams')}
                  />
                )}

                {discoveryTab === 'ai-interview' && (
                  <AiMockInterviewHub
                    courses={allCoursesWithDistance}
                    onSelectCourse={(c) => setSelectedCourseId(c.id)}
                  />
                )}

                {discoveryTab === 'tuition-benchmark' && (
                  <TuitionBenchmarkHub
                    courses={allCoursesWithDistance}
                    onSelectCourse={(c) => setSelectedCourseId(c.id)}
                    onJumpToGroupBuy={() => setDiscoveryTab('group-buy')}
                  />
                )}

                {discoveryTab === 'trial-pass' && (
                  <TrialPassEscrowHub
                    courses={allCoursesWithDistance}
                    trialPasses={trialPasses}
                    defaultLearnerName={
                      user?.displayName || user?.email?.split('@')[0] || ''
                    }
                    onIssueTrialPass={(pass) =>
                      setTrialPasses((prev) => [pass, ...prev])
                    }
                    onOpenCourseById={(courseId) => setSelectedCourseId(courseId)}
                  />
                )}

                {discoveryTab === 'tuition-sponsor' && (
                  <TuitionSponsorHub
                    courses={allCoursesWithDistance}
                    defaultLearnerName={
                      user?.displayName || user?.email?.split('@')[0] || ''
                    }
                    onOpenCourseById={(courseId) => setSelectedCourseId(courseId)}
                  />
                )}

                {discoveryTab === 'smart-calendar' && (
                  <SmartCalendarHub
                    courses={allCoursesWithDistance}
                    savedCourseIds={savedCourseIds}
                    onSelectCourse={(c) => setSelectedCourseId(c.id)}
                  />
                )}

                {discoveryTab === 'exams' && (
                  <ExamCalendarHub
                    savedExamIds={savedExamIds}
                    onToggleSaveExam={handleToggleSaveExam}
                    onFilterByCategory={(catId) => handleSelectCategory(catId, '')}
                  />
                )}

                {discoveryTab === 'seat-alerts' && (
                  <SeatAlertRadarHub
                    courses={allCoursesWithDistance}
                    watchedCourseIds={watchedCourseIds}
                    alertPrefs={seatAlertPrefs}
                    onToggleWatchCourse={(courseId) =>
                      setWatchedCourseIds((prev) =>
                        prev.includes(courseId)
                          ? prev.filter((id) => id !== courseId)
                          : [courseId, ...prev]
                      )
                    }
                    onUpdateAlertPrefs={setSeatAlertPrefs}
                    onSelectCourse={(c) => setSelectedCourseId(c.id)}
                  />
                )}

                {discoveryTab === 'mock-vault' && (
                  <MockTestVaultHub
                    onFilterByCategory={(catId) => handleSelectCategory(catId, '')}
                  />
                )}

                {discoveryTab === 'community' && (
                  <StudyCommunityHub
                    reviews={verifiedReviews}
                    groups={studyGroups}
                    courses={allCourses}
                    defaultLearnerName={
                      user?.displayName || user?.email?.split('@')[0] || ''
                    }
                    onAddReview={(rev) =>
                      setVerifiedReviews((prev) => [rev, ...prev])
                    }
                    onJoinGroup={handleJoinStudyGroup}
                    onCreateGroup={(grp) =>
                      setStudyGroups((prev) => [grp, ...prev])
                    }
                    onOpenCourseById={(courseId) => setSelectedCourseId(courseId)}
                  />
                )}

                {discoveryTab === 'mentor' && (
                  <MentorBookingHub
                    bookings={mentorBookings}
                    defaultLearnerName={
                      user?.displayName || user?.email?.split('@')[0] || ''
                    }
                    onBookMentor={(booking) =>
                      setMentorBookings((prev) => [booking, ...prev])
                    }
                  />
                )}

                {discoveryTab === 'passport' && (
                  <LearningPassportHub
                    learnerName={
                      user?.displayName ||
                      user?.email?.split('@')[0] ||
                      'Học viên ThôngTinHọcHành'
                    }
                    learnerEmail={user?.email || undefined}
                    issuedCertificates={issuedCertificates}
                    lmsEnrollments={lmsEnrollments}
                    savedCoursesCount={savedCourseIds.length}
                    registrationsCount={registrations.length}
                    appliedJobIds={appliedJobIds}
                    onApplyJob={handleApplyPartnerJob}
                    onOpenVerifyCert={() =>
                      setUtilityModal({ open: true, tab: 'certificate' })
                    }
                    onJumpToLms={() => setDiscoveryTab('lms')}
                    onOpenDrivingAcademy={() => openV6View('driving')}
                    onOpenAiNavigator={() => openV6View('ai-navigator')}
                    onOpenRequests={() => openV6View('requests')}
                    onOpenCertifications={() => openV6View('certifications')}
                  />
                )}

                {discoveryTab === 'flash' && (
                  <FlashScholarshipHub
                    deals={flashDeals}
                    claims={flashClaims}
                    defaultLearnerName={
                      user?.displayName || user?.email?.split('@')[0] || ''
                    }
                    onClaimDeal={handleClaimFlashSeat}
                    onOpenCourseById={(courseId) => setSelectedCourseId(courseId)}
                    onOpenSchoolSubpage={openSchoolSubpage}
                  />
                )}

                {discoveryTab === 'group-buy' && (
                  <GroupBuyTuitionHub
                    courses={allCoursesWithDistance}
                    cohorts={groupBuyCohorts}
                    defaultLearnerName={
                      user?.displayName || user?.email?.split('@')[0] || ''
                    }
                    onJoinCohort={(cohortId, memberName) =>
                      setGroupBuyCohorts((prev) =>
                        prev.map((c) => {
                          if (c.id !== cohortId) return c;
                          if (c.members.length >= c.targetSize) return c;
                          if (c.members.includes(memberName)) return c;
                          return { ...c, members: [...c.members, memberName] };
                        })
                      )
                    }
                    onCreateCohort={(cohort) =>
                      setGroupBuyCohorts((prev) => [cohort, ...prev])
                    }
                    onOpenCourseById={(courseId) => setSelectedCourseId(courseId)}
                  />
                )}

                {discoveryTab === 'b2b' && (
                  <B2BTrainingHub
                    requests={b2bRequests}
                    onSubmitRequest={handleSubmitB2BRequest}
                    onOpenSchoolSubpage={openSchoolSubpage}
                  />
                )}

                {discoveryTab === 'affiliate' && (
                  <AffiliatePortalHub
                    profile={affiliateProfile}
                    courses={allCourses}
                    institutions={activeInstitutions}
                    onUpdateProfile={setAffiliateProfile}
                  />
                )}

                {discoveryTab === 'lms' && (
                  <MiniLmsHub
                    enrollments={lmsEnrollments}
                    learnerName={
                      user?.displayName || user?.email?.split('@')[0] || 'Học viên ThôngTinHọcHành'
                    }
                    onUpdateEnrollments={setLmsEnrollments}
                    onIssueCertificate={(cert) =>
                      setIssuedCertificates((prev) => [cert, ...prev])
                    }
                    onOpenCertificateVerify={() =>
                      setUtilityModal({ open: true, tab: 'certificate' })
                    }
                  />
                )}

                {discoveryTab === 'events' && (
                  <OnlineEventsHub
                    events={onlineEvents}
                    onlineCourses={allCoursesWithDistance.filter((c) => c.isOnline)}
                    eventRegistrations={eventRegistrations}
                    onRegisterEvent={handleRegisterOnlineEvent}
                    onOpenLiveStudio={(ev, role = 'learner') =>
                      setLiveStudioState({ event: ev, role })
                    }
                    onSelectCourse={(c) => setSelectedCourseId(c.id)}
                  />
                )}

                {discoveryTab === 'data-journalism' && (
                  <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-4">
                    <Suspense fallback={<div className="py-8 text-xs text-[#64748B]">Đang tải phân hệ Điểm chuẩn &amp; Kiểm chứng…</div>}>
                      <EditorialJournalismHub
                        institutions={activeInstitutions}
                        allCourses={allCoursesWithDistance}
                        newsItems={ADMISSION_NEWS}
                        flashDeals={flashDeals}
                        onSelectCourse={(c) => setSelectedCourseId(c.id)}
                        onOpenSchoolSubpage={openSchoolSubpage}
                        onSelectNews={(news) =>
                          setReaderItem({ kind: 'news', data: news })
                        }
                        onPlayAudio={handlePlayAudio}
                      />
                    </Suspense>
                  </div>
                )}

                {discoveryTab === 'holland-calc' && (
                  <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-4">
                    <Suspense fallback={<div className="py-8 text-xs text-[#64748B]">Đang tải Trắc nghiệm Holland &amp; Công cụ quy đổi…</div>}>
                      <ReaderUtilitySuiteHub
                        allCourses={allCoursesWithDistance}
                        onSelectCourse={(c) => setSelectedCourseId(c.id)}
                        onOpenCareerRoadmap={(roadmapId) => {
                          if (roadmapId) setFocusedRoadmapId(roadmapId);
                          handleJumpToDiscoveryTab('career');
                        }}
                      />
                    </Suspense>
                  </div>
                )}

                {discoveryTab === 'library' && (
                  <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-4">
                    <Suspense fallback={<div className="py-8 text-xs text-[#64748B]">Đang tải Thư viện Sách &amp; PDF…</div>}>
                      <BookLibraryHub
                        onPlayAudio={handlePlayAudio}
                        onFilterCoursesByCategory={(catId) =>
                          handleSelectCategory(catId, '')
                        }
                      />
                    </Suspense>
                  </div>
                )}

                {discoveryTab === 'career' && (
                  <Suspense fallback={<div className="max-w-[1280px] mx-auto px-6 py-8 text-xs text-[#64748B]">Đang tải Lộ trình &amp; Lương…</div>}>
                    <CareerTransitionHub
                      allCourses={allCoursesWithDistance}
                      learnerLocation={learnerLocation}
                      initialRoadmapId={focusedRoadmapId}
                      onSelectCourse={(c) => setSelectedCourseId(c.id)}
                      onSaveCourseIds={handleSaveCourseIdsBatch}
                      onFilterByCategory={(catId) => handleSelectCategory(catId, '')}
                    />
                  </Suspense>
                )}

                {discoveryTab === 'knowledge' && (
                  <KnowledgeSkillHub
                    onFilterByCategory={(catId) => handleSelectCategory(catId, '')}
                  />
                )}
                </Suspense>

                {discoveryTab === 'directory' && (
                  <>
                    <ScheduleMatrix
                      courses={allCoursesWithDistance}
                      onSelectCourse={(c) => setSelectedCourseId(c.id)}
                    />
                    <CategoryDirectory
                      categories={CATEGORY_GROUPS}
                      courses={allCourses}
                      selectedCategoryId={selectedCategoryId}
                      selectedSubcategory={selectedSubcategory}
                      onSelectCategory={handleSelectCategory}
                    />
                  </>
                )}

                <EditorialBottomSection
                  classifiedNotices={activeClassifiedNotices}
                  onSelectClassified={(notice) =>
                    setReaderItem({ kind: 'classified', data: notice })
                  }
                  careerArticles={CAREER_ARTICLES}
                  onSelectArticle={(article) =>
                    setReaderItem({ kind: 'article', data: article })
                  }
                  poll={poll}
                  votedOptionId={votedOptionId}
                  onVotePoll={handleVotePoll}
                />
              </>
            )}
          </>
        )}
      </main>

      {/* Quiet Compact Editorial Footer */}
      <footer className="border-t border-[#E5E7EB] bg-white mt-6">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#F1F5F9]">
            <div className="flex items-center gap-2.5">
              <span className="w-11 h-11 rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0">
                <img
                  src="/brand-logo.jpg"
                  alt="Logo ThôngTinHọcHành"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain scale-[1.22]"
                />
              </span>
              <div>
                <div className="font-serif text-lg font-bold text-[#0B3B8C]">
                  ThôngTin<span className="text-[#DC2626]">HọcHành</span>
                </div>
                <p className="text-xs text-[#64748B] max-w-md">
                  {t.footerTagline}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#334155]">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                {t.navFindCourses}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('library')}
                className="font-semibold text-[#DC2626] hover:text-[#0B3B8C] cursor-pointer"
              >
                {lang === 'en' ? 'Books & PDF Library' : 'Thư viện sách và PDF'}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('data-journalism')}
                className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
              >
                {lang === 'en' ? '5-Year Cutoffs & Fact Check' : 'Điểm chuẩn 5 năm & Kiểm chứng'}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('holland-calc')}
                className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
              >
                {lang === 'en' ? 'Holland & Converters' : 'Holland & Quy đổi'}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('ai-skill-gap')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                {lang === 'en' ? 'AI Skill Gap' : 'AI đọc hồ sơ & Kỹ năng'}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('exams')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                {lang === 'en' ? 'Exam Schedule' : 'Lịch thi chứng chỉ'}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('mock-vault')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                {lang === 'en' ? 'Practice Tests & Vault' : 'Đề thi thử & Tài liệu'}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('passport')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                {lang === 'en' ? 'Passport & Jobs' : 'Hồ sơ học tập & Việc làm'}
              </button>
              <button
                type="button"
                onClick={() => handleJumpToDiscoveryTab('flash')}
                className="hover:text-[#DC2626] cursor-pointer"
              >
                {lang === 'en' ? 'Flash-Seat Grants' : 'Học bổng giữ chỗ nhanh'}
              </button>
              <button
                type="button"
                onClick={() => setBrandKitOpen(true)}
                className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
              >
                {lang === 'en' ? 'Brand Kit' : 'Bộ nhận diện'}
              </button>
              <button
                type="button"
                onClick={openCmsView}
                className="hover:text-[#DC2626] cursor-pointer"
              >
                {lang === 'en' ? 'Admin CMS' : 'Quản trị hệ thống'}
              </button>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>
              {t.footerCopyright} ({APP_VERSION})
            </span>
            <span>
              {lang === 'en'
                ? 'Account, institution & admissions records protected by Firestore Security Rules.'
                : 'Dữ liệu tài khoản, trường đào tạo và hồ sơ tuyển sinh được bảo vệ bằng Firestore Security Rules.'}
            </span>
          </div>
        </div>
      </footer>

      {/* Side-by-Side Course Comparison Tray */}
      {appView !== 'cms' && (
        <CompareBar
          courses={compareCoursesList}
          onRemove={(id) =>
            setCompareCourseIds((prev) => prev.filter((item) => item !== id))
          }
          onClearAll={() => setCompareCourseIds([])}
          onSelectCourse={(c) => setSelectedCourseId(c.id)}
        />
      )}

      {/* Interactive Modals & Drawers */}
      <CourseDetailModal
        course={selectedCourse}
        isSaved={selectedCourse ? savedCourseIds.includes(selectedCourse.id) : false}
        user={user}
        effectiveRole={effectiveRole}
        isFirestoreSeeded={isFirestoreSeeded}
        isReferenceMode={usingReferenceCatalog}
        onSignIn={handleSignIn}
        onToggleSave={handleToggleSave}
        onOpenSchoolSubpage={openSchoolSubpage}
        onOpenCareerRoadmap={(roadmapId) => {
          if (roadmapId) setFocusedRoadmapId(roadmapId);
          handleJumpToDiscoveryTab('career');
        }}
        onRegister={handleRegisterCourse}
        vouchers={vouchers}
        onClose={() => setSelectedCourseId(null)}
      />

      <CourseAdvisorModal
        open={advisorOpen}
        courses={allCoursesWithDistance}
        learnerLocation={learnerLocation}
        onClose={() => setAdvisorOpen(false)}
        onSelectCourse={(c) => setSelectedCourseId(c.id)}
        onCompareTopThree={(ids) => setCompareCourseIds(ids.slice(0, 4))}
      />

      <PostCourseModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onPublish={handlePublishCourse}
      />

      <SavedDrawer
        open={savedDrawerOpen}
        onClose={() => setSavedDrawerOpen(false)}
        savedCourses={savedCoursesList}
        registrations={registrations}
        legacyLocalRegistrationsCount={legacyLocalRegistrationsCount}
        onSelectCourse={(c) => setSelectedCourseId(c.id)}
        onRemoveSaved={handleToggleSave}
        onRemoveRegistration={handleRemoveRegistration}
      />

      <EditorialReaderModal
        item={readerItem}
        onClose={() => setReaderItem(null)}
        onListenTrack={(track) => handlePlayAudio([track], 0)}
        onApplyFilter={({ categoryId, programType }) => {
          if (categoryId) {
            setSelectedCategoryId(categoryId);
            setSelectedSubcategory('');
          }
          if (programType) {
            setSelectedProgramType(programType);
          }
          returnToPortal('courses-board');
        }}
      />

      <AudioNewsPlayerBar
        playlist={audioPlaylist}
        activeIndex={audioActiveIndex}
        isOpen={audioPlayerOpen}
        onSelectIndex={setAudioActiveIndex}
        onClose={() => setAudioPlayerOpen(false)}
      />

      <UtilityToolboxModal
        open={utilityModal.open}
        initialTab={utilityModal.tab}
        learnerLocation={learnerLocation}
        extraCertificates={issuedCertificates}
        onClose={() => setUtilityModal((prev) => ({ ...prev, open: false }))}
      />

      <LearnerToolsModal
        open={learnerToolModal.open}
        initialTab={learnerToolModal.tab}
        allCourses={allCoursesWithDistance}
        savedCourseIds={savedCourseIds}
        vouchers={vouchers}
        onSelectCourse={(c) => setSelectedCourseId(c.id)}
        onClose={() => setLearnerToolModal((prev) => ({ ...prev, open: false }))}
      />

      <LiveTeachingStudioModal
        event={liveStudioState.event}
        defaultRole={liveStudioState.role}
        userName={user?.displayName || user?.email?.split('@')[0] || 'Học viên trực tuyến'}
        onClose={() => setLiveStudioState({ event: null, role: 'learner' })}
      />

      <BrandKitModal
        open={brandKitOpen}
        onClose={() => setBrandKitOpen(false)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLegacyGoogleSignIn={handleLegacyGoogleSignIn}
      />

      <MobileBottomNav
        appView={appView}
        activeSection={activeSection}
        savedTotalCount={savedCourseIds.length + registrations.length}
        onNavigate={handleNavigate}
        onOpenAi={() => openV6View('ai-navigator')}
        onOpenProfile={() => openV6View('passport')}
      />
    </div>
  );
}
