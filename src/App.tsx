import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminCms from './components/AdminCms';
import BrandKitModal from './components/BrandKitModal';
import CareerTransitionHub from './components/CareerTransitionHub';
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
import EditorialBottomSection from './components/EditorialBottomSection';
import Header from './components/Header';
import HeroMasthead, { SortMode, UtilityTab } from './components/HeroMasthead';
import KnowledgeSkillHub from './components/KnowledgeSkillHub';
import LearnerToolsModal, { LearnerToolTab } from './components/LearnerToolsModal';
import LiveTeachingStudioModal from './components/LiveTeachingStudioModal';
import MobileBottomNav from './components/MobileBottomNav';
import OnlineEventsHub from './components/OnlineEventsHub';
import ProximityRadar from './components/ProximityRadar';
import ScheduleMatrix from './components/ScheduleMatrix';
import SchoolStorefrontHub from './components/SchoolStorefrontHub';
import SchoolSubpage from './components/SchoolSubpage';
import UtilityToolboxModal from './components/UtilityToolboxModal';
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
import { INITIAL_ONLINE_EVENTS, INITIAL_VOUCHERS } from './data/onlineEventsData';
import { auth, googleProvider, isBootstrappedSuperAdminEmail } from './firebase';
import {
  cancelOwnRegistrationInFirestore,
  createCourseInFirestore,
  createRegistrationInFirestore,
  deleteCourseInFirestore,
  ensureUserProfile,
  fetchEffectiveUserRole,
  loadPublicCatalog,
  loadRegistrationsFromFirestore,
  saveInstitutionInFirestore,
  saveUserPreferences,
  updateRegistrationInFirestore,
} from './services/firestoreService';
import {
  ActiveSection,
  AdmissionNews,
  AppView,
  CampusVisitBooking,
  CertificateRecord,
  ClassifiedNotice,
  CourseProgram,
  CourseRegistration,
  EditorialPostRecord,
  EffectiveAuthRole,
  EventRegistrationRecord,
  Institution,
  LearnerLocation,
  OnlineEventItem,
  PollData,
  ProgramType,
  RegistrationStatus,
  SchoolQuestionRecord,
  VoucherCampaign,
} from './types/education';
import { calculateDistanceKm } from './utils/distance';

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
};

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

function parseHashRoute(): { view: AppView; schoolId: string | null } {
  const hash = window.location.hash || '';
  if (hash.startsWith('#/cms')) {
    return { view: 'cms', schoolId: null };
  }
  if (hash.startsWith('#/gian-hang')) {
    const sub = decodeURIComponent(hash.replace('#/gian-hang', '').replace(/^\//, '').split('?')[0]).trim();
    return { view: 'storefront', schoolId: sub || null };
  }
  if (hash.startsWith('#/truong/')) {
    const schoolId = decodeURIComponent(hash.replace('#/truong/', '').split('?')[0]).trim();
    if (schoolId) return { view: 'school', schoolId };
  }
  return { view: 'portal', schoolId: null };
}

export default function App() {
  const initialRoute = parseHashRoute();
  const [appView, setAppView] = useState<AppView>(initialRoute.view);
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(
    initialRoute.schoolId
  );
  const [activeSection, setActiveSection] = useState<ActiveSection>('home');
  const [discoveryTab, setDiscoveryTab] = useState<
    'events' | 'career' | 'knowledge' | 'directory'
  >('events');

  // Firebase Auth & RBAC state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [effectiveRole, setEffectiveRole] = useState<EffectiveAuthRole>({
    role: 'learner',
    managedInstitutionId: '',
    status: 'active',
  });

  // Live Firestore public catalog state (gracefully falls back to curated seed data before DB seeding)
  const [firestoreInstitutions, setFirestoreInstitutions] = useState<Institution[]>([]);
  const [firestoreCourses, setFirestoreCourses] = useState<CourseProgram[]>([]);
  const [firestoreEditorialPosts, setFirestoreEditorialPosts] = useState<
    EditorialPostRecord[]
  >([]);
  const [isFirestoreSeeded, setIsFirestoreSeeded] = useState(false);

  // Local fallback / guest state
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
  const [savedCourseIds, setSavedCourseIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.savedIds, [])
  );
  const [followedSchoolIds, setFollowedSchoolIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.followedSchools, [])
  );
  const [schoolQuestions, setSchoolQuestions] = useState<SchoolQuestionRecord[]>(() =>
    readStorage<SchoolQuestionRecord[]>(
      STORAGE_KEYS.schoolQuestions,
      INITIAL_SCHOOL_QUESTIONS
    )
  );
  const [visitBookings, setVisitBookings] = useState<CampusVisitBooking[]>(() =>
    readStorage<CampusVisitBooking[]>(STORAGE_KEYS.visitBookings, [])
  );
  const [registrations, setRegistrations] = useState<CourseRegistration[]>(() =>
    readStorage<CourseRegistration[]>(STORAGE_KEYS.registrations, [])
  );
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
  const [eventRegistrations, setEventRegistrations] = useState<EventRegistrationRecord[]>(() =>
    readStorage<EventRegistrationRecord[]>(STORAGE_KEYS.eventRegs, [])
  );
  const [issuedCertificates, setIssuedCertificates] = useState<CertificateRecord[]>(() =>
    readStorage<CertificateRecord[]>(STORAGE_KEYS.issuedCerts, [])
  );

  // Side-by-side comparison state (max 3 courses)
  const [compareCourseIds, setCompareCourseIds] = useState<string[]>([]);

  // Proximity & filtering state
  const [learnerLocation, setLearnerLocation] = useState<LearnerLocation>(
    LEARNER_LOCATIONS[0]
  );
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'active' | 'error'>(
    'idle'
  );
  const [gpsMessage, setGpsMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [radiusFilter, setRadiusFilter] = useState<string>('all');
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string>('all');
  const [selectedProgramType, setSelectedProgramType] = useState<ProgramType | 'all'>(
    'all'
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');
  const [sortMode, setSortMode] = useState<SortMode>('distance');
  const [showRadar, setShowRadar] = useState(false);

  // Modals & drawers
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [postModalOpen, setPostModalOpen] = useState(false);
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

  // Sync URL hash navigation (browser back/forward)
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute();
      setAppView(parsed.view);
      setActiveSchoolId(parsed.schoolId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refreshPublicCatalog = useCallback(async () => {
    try {
      const catalog = await loadPublicCatalog();
      setFirestoreInstitutions(catalog.institutions);
      setFirestoreCourses(catalog.courses);
      setFirestoreEditorialPosts(catalog.editorialPosts);
      setIsFirestoreSeeded(catalog.isSeeded);
    } catch {
      // Keep curated static catalog visible if Firestore is temporarily unreachable
    }
  }, []);

  useEffect(() => {
    refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  // Auth Readiness Gate + RBAC & Profile sync
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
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
        }
        try {
          const [profile, role] = await Promise.all([
            ensureUserProfile(firebaseUser),
            fetchEffectiveUserRole(firebaseUser),
          ]);
          setEffectiveRole(role);
          if (profile.savedCourseIds.length > 0) {
            setSavedCourseIds(profile.savedCourseIds);
          }
          const matchedLoc = LEARNER_LOCATIONS.find(
            (l) => l.id === profile.preferredLocationId
          );
          if (matchedLoc) setLearnerLocation(matchedLoc);

          const liveRegs = await loadRegistrationsFromFirestore(
            role.role,
            firebaseUser.uid,
            role.managedInstitutionId
          );
          if (liveRegs.length > 0) {
            setRegistrations(liveRegs);
          }
        } catch {
          // Handled via structured logger
        }
      } else {
        setEffectiveRole({
          role: 'learner',
          managedInstitutionId: '',
          status: 'active',
        });
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Persist local guest preferences & growth tools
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
      window.localStorage.setItem(STORAGE_KEYS.savedIds, JSON.stringify(savedCourseIds));
      window.localStorage.setItem(
        STORAGE_KEYS.followedSchools,
        JSON.stringify(followedSchoolIds)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.schoolQuestions,
        JSON.stringify(schoolQuestions)
      );
      window.localStorage.setItem(
        STORAGE_KEYS.visitBookings,
        JSON.stringify(visitBookings)
      );
      window.localStorage.setItem(STORAGE_KEYS.registrations, JSON.stringify(registrations));
      window.localStorage.setItem(STORAGE_KEYS.pollData, JSON.stringify(poll));
      window.localStorage.setItem(STORAGE_KEYS.pollVote, JSON.stringify(votedOptionId));
      window.localStorage.setItem(STORAGE_KEYS.vouchers, JSON.stringify(vouchers));
      window.localStorage.setItem(STORAGE_KEYS.onlineEvents, JSON.stringify(onlineEvents));
      window.localStorage.setItem(STORAGE_KEYS.eventRegs, JSON.stringify(eventRegistrations));
      window.localStorage.setItem(STORAGE_KEYS.issuedCerts, JSON.stringify(issuedCertificates));
    } catch {
      // ignore quota issues
    }
  }, [
    localCourses,
    customInstitutions,
    courseOverrides,
    deletedCourseIds,
    savedCourseIds,
    followedSchoolIds,
    schoolQuestions,
    visitBookings,
    registrations,
    poll,
    votedOptionId,
    vouchers,
    onlineEvents,
    eventRegistrations,
    issuedCertificates,
  ]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      // User closed popup or popup blocked
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  // Active merged catalog: base (Firestore or seed) + live School Storefront updates
  const activeInstitutions: Institution[] = useMemo(() => {
    const base =
      isFirestoreSeeded && firestoreInstitutions.length > 0
        ? firestoreInstitutions
        : INSTITUTIONS;
    const mergedMap = new Map<string, Institution>();
    base.forEach((inst) => mergedMap.set(inst.id, inst));
    Object.values(customInstitutions).forEach((inst) => mergedMap.set(inst.id, inst));
    return Array.from(mergedMap.values());
  }, [isFirestoreSeeded, firestoreInstitutions, customInstitutions]);

  const allCourses: CourseProgram[] = useMemo(() => {
    const base =
      isFirestoreSeeded && firestoreCourses.length > 0
        ? firestoreCourses
        : [...localCourses, ...INITIAL_COURSES];
    const mergedMap = new Map<string, CourseProgram>();
    base.forEach((c) => {
      if (!deletedCourseIds.includes(c.id)) {
        mergedMap.set(c.id, courseOverrides[c.id] || c);
      }
    });
    Object.values(courseOverrides).forEach((c) => {
      if (!deletedCourseIds.includes(c.id) && !mergedMap.has(c.id)) {
        mergedMap.set(c.id, c);
      }
    });
    return Array.from(mergedMap.values());
  }, [
    isFirestoreSeeded,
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

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = allCoursesWithDistance.filter((course) => {
      if (selectedProgramType !== 'all' && course.programType !== selectedProgramType) {
        return false;
      }
      if (
        selectedInstitutionId !== 'all' &&
        course.institutionId !== selectedInstitutionId
      ) {
        return false;
      }
      if (selectedCategoryId !== 'all' && course.categoryId !== selectedCategoryId) {
        return false;
      }
      if (
        selectedSubcategory &&
        course.subcategory.toLowerCase() !== selectedSubcategory.toLowerCase()
      ) {
        return false;
      }
      if (radiusFilter === 'online') {
        if (!course.isOnline) return false;
      } else if (radiusFilter !== 'all') {
        const maxKm = Number(radiusFilter);
        if (!course.isOnline && course.distanceKm > maxKm) return false;
      }
      if (q) {
        const haystack = [
          course.title,
          course.summary,
          course.certificateName,
          course.trainingSystem,
          course.subcategory,
          course.district,
          course.city,
          course.address,
          course.institution?.name || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortMode === 'distance') {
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
      return b.views - a.views;
    });
  }, [
    allCoursesWithDistance,
    searchQuery,
    selectedProgramType,
    selectedInstitutionId,
    selectedCategoryId,
    selectedSubcategory,
    radiusFilter,
    sortMode,
  ]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    radiusFilter !== 'all' ||
    selectedInstitutionId !== 'all' ||
    selectedProgramType !== 'all' ||
    selectedCategoryId !== 'all' ||
    selectedSubcategory.length > 0;

  const handleResetFilters = () => {
    setSearchQuery('');
    setRadiusFilter('all');
    setSelectedInstitutionId('all');
    setSelectedProgramType('all');
    setSelectedCategoryId('all');
    setSelectedSubcategory('');
    setSortMode('distance');
  };

  const openSchoolSubpage = (institutionId: string) => {
    setActiveSchoolId(institutionId);
    setAppView('school');
    window.location.hash = `#/truong/${encodeURIComponent(institutionId)}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openStorefrontView = (institutionId?: string) => {
    setActiveSchoolId(institutionId || null);
    setAppView('storefront');
    window.location.hash = institutionId
      ? `#/gian-hang/${encodeURIComponent(institutionId)}`
      : '#/gian-hang';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCmsView = () => {
    setAppView('cms');
    window.location.hash = '#/cms';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const returnToPortal = (scrollTargetId?: string) => {
    setAppView('portal');
    setActiveSchoolId(null);
    window.location.hash = '#/';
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
      if (prev.length >= 3) return [...prev.slice(1), courseId];
      return [...prev, courseId];
    });
  };

  const handleSelectLocation = (loc: LearnerLocation) => {
    setLearnerLocation(loc);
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
        });
        setSortMode('distance');
        setGpsStatus('active');
        setGpsMessage(
          'Đã cập nhật vị trí GPS thành công — danh sách khóa học đang tự động xếp theo khoảng cách gần bạn nhất.'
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
  ) => {
    if (user && isFirestoreSeeded) {
      try {
        const created = await createRegistrationInFirestore(reg, user.uid);
        setRegistrations((prev) => [created, ...prev]);
        return;
      } catch {
        // Fallback if specific course not yet synced
      }
    }

    const now = new Date();
    const formatted = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')} · ${String(now.getDate()).padStart(2, '0')}/${String(
      now.getMonth() + 1
    ).padStart(2, '0')}/${now.getFullYear()}`;

    setRegistrations((prev) => [
      {
        ...reg,
        id: `reg-${Date.now()}`,
        learnerUid: user?.uid,
        status: 'new',
        staffNote: '',
        createdAt: formatted,
      },
      ...prev,
    ]);
  };

  const handleRemoveRegistration = async (regId: string) => {
    setRegistrations((prev) => prev.filter((r) => r.id !== regId));
    if (user && isFirestoreSeeded) {
      cancelOwnRegistrationInFirestore(regId).catch(() => {});
    }
  };

  const handlePublishCourse = async (newCourse: CourseProgram) => {
    const isStaff =
      effectiveRole.role === 'super_admin' ||
      effectiveRole.role === 'editor' ||
      effectiveRole.role === 'school_manager';

    if (user && isStaff && isFirestoreSeeded) {
      try {
        await createCourseInFirestore(newCourse, user.uid, effectiveRole.role);
        await refreshPublicCatalog();
        handleResetFilters();
        returnToPortal('courses-board');
        return;
      } catch {
        // fallback below if manager attempted another school
      }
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
      for (const c of newCourses) {
        try {
          await createCourseInFirestore(c, user.uid, effectiveRole.role);
        } catch {
          setLocalCourses((prev) => [c, ...prev]);
        }
      }
      await refreshPublicCatalog();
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
        onOpenStorefront={() => openStorefrontView()}
        onOpenCms={openCmsView}
        onOpenPostModal={() => openStorefrontView()}
      />

      <main className="flex-1">
        {appView === 'cms' ? (
          <AdminCms
            user={user}
            authReady={authReady}
            effectiveRole={effectiveRole}
            isFirestoreSeeded={isFirestoreSeeded}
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
          />
        ) : appView === 'storefront' ? (
          <SchoolStorefrontHub
            institutions={activeInstitutions}
            courses={allCourses}
            registrations={registrations}
            questions={schoolQuestions}
            visitBookings={visitBookings}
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
        ) : (
          <>
            <HeroMasthead
              totalCoursesCount={allCourses.length}
              totalInstitutionsCount={activeInstitutions.length}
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
              onRadiusChange={setRadiusFilter}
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
              onOpenUtility={(tab) => setUtilityModal({ open: true, tab })}
              onOpenLearnerTool={(tab) => setLearnerToolModal({ open: true, tab })}
              isSearchMode={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />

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
                {/* Unified Tabbed Discovery Hub — eliminates long vertical clutter while keeping every feature 1-click away */}
                <section
                  id="discovery-hub"
                  className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-2 scroll-mt-20"
                >
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3 sm:p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#DC2626] uppercase tracking-wider">
                        Hệ sinh thái Khám phá &amp; Định hướng
                      </p>
                      <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A]">
                        Chọn chuyên mục bạn cần tìm hiểu thêm
                      </h2>
                    </div>

                    <div
                      role="tablist"
                      aria-label="Chuyên mục khám phá chuyên sâu"
                      className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg overflow-x-auto"
                    >
                      {(
                        [
                          { id: 'events', label: 'Sự kiện & Phòng Live' },
                          { id: 'career', label: 'Lộ trình & Bảng lương' },
                          { id: 'knowledge', label: 'Kho kiến thức & Kỹ năng' },
                          { id: 'directory', label: 'Lịch khai giảng & Ngành' },
                        ] as const
                      ).map((tab) => {
                        const active = discoveryTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            role="tab"
                            aria-selected={active}
                            type="button"
                            onClick={() => setDiscoveryTab(tab.id)}
                            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-[#0B3B8C] text-white shadow-xs'
                                : 'text-[#475569] hover:text-[#0F172A] hover:bg-white/70'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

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

                {discoveryTab === 'career' && (
                  <CareerTransitionHub
                    allCourses={allCoursesWithDistance}
                    learnerLocation={learnerLocation}
                    onSelectCourse={(c) => setSelectedCourseId(c.id)}
                    onSaveCourseIds={handleSaveCourseIdsBatch}
                    onFilterByCategory={(catId) => handleSelectCategory(catId, '')}
                  />
                )}

                {discoveryTab === 'knowledge' && (
                  <KnowledgeSkillHub
                    onFilterByCategory={(catId) => handleSelectCategory(catId, '')}
                  />
                )}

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

      {/* Quiet Editorial Footer (Royal Navy + Vermilion + White) */}
      <footer className="border-t-2 border-[#0B3B8C] bg-white mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E2E8F0]">
            <div className="flex items-start gap-3">
              <span className="w-14 h-14 rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0">
                <img
                  src="/brand-logo.jpg"
                  alt="Logo ThôngTinHọcHành"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain scale-[1.22]"
                />
              </span>
              <div>
                <div className="font-serif text-xl font-bold text-[#0B3B8C]">
                  ThôngTin<span className="text-[#DC2626]">HọcHành</span>
                </div>
                <p className="text-xs text-[#475569] mt-1 max-w-md">
                  Chuyên trang thông tin khóa học, lộ trình chuyển đổi nghề nghiệp theo mức lương thị trường, kho kỹ năng, trang con trường tuyển sinh và hệ thống Admin CMS phân quyền.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#334155]">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                Tìm khóa học
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('career')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                Lộ trình &amp; Lương
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('knowledge')}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                Kho kiến thức
              </button>
              <button
                type="button"
                onClick={() => setUtilityModal({ open: true, tab: 'certificate' })}
                className="hover:text-[#0B3B8C] cursor-pointer"
              >
                Tra cứu chứng chỉ &amp; ROI
              </button>
              <button
                type="button"
                onClick={() => setBrandKitOpen(true)}
                className="font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
              >
                Bộ nhận diện (Logo · Avatar · Fav)
              </button>
              <button
                type="button"
                onClick={openCmsView}
                className="hover:text-[#DC2626] cursor-pointer"
              >
                Admin CMS
              </button>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#64748B]">
            <span>
              © 2026 ThôngTinHọcHành ({APP_VERSION}). Chuyên trang tổng hợp giáo dục, nghề nghiệp &amp; tuyển sinh.
            </span>
            <span>
              Dữ liệu tài khoản, trường đào tạo và hồ sơ tuyển sinh được bảo vệ bằng Firestore Security Rules.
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
        onSignIn={handleSignIn}
        onToggleSave={handleToggleSave}
        onOpenSchoolSubpage={openSchoolSubpage}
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
        onCompareTopThree={(ids) => setCompareCourseIds(ids.slice(0, 3))}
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
        onSelectCourse={(c) => setSelectedCourseId(c.id)}
        onRemoveSaved={handleToggleSave}
        onRemoveRegistration={handleRemoveRegistration}
      />

      <EditorialReaderModal
        item={readerItem}
        onClose={() => setReaderItem(null)}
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

      <MobileBottomNav
        appView={appView}
        activeSection={activeSection}
        savedTotalCount={savedCourseIds.length + registrations.length}
        onNavigate={handleNavigate}
        onOpenSaved={() => setSavedDrawerOpen(true)}
        onOpenCms={openCmsView}
      />
    </div>
  );
}
