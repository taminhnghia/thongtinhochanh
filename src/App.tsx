import { useEffect, useMemo, useState } from 'react';
import CategoryDirectory from './components/CategoryDirectory';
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
import HeroMasthead, { SortMode } from './components/HeroMasthead';
import ProximityRadar from './components/ProximityRadar';
import ScheduleMatrix from './components/ScheduleMatrix';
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
import {
  ActiveSection,
  CourseProgram,
  CourseRegistration,
  LearnerLocation,
  PollData,
  ProgramType,
} from './types/education';
import { calculateDistanceKm } from './utils/distance';

const STORAGE_KEYS = {
  userCourses: 'tthh_user_courses_v1',
  savedIds: 'tthh_saved_course_ids_v1',
  registrations: 'tthh_registrations_v1',
  pollData: 'tthh_poll_data_v1',
  pollVote: 'tthh_poll_vote_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('home');

  // Persisted state
  const [userCourses, setUserCourses] = useState<CourseProgram[]>(() =>
    readStorage<CourseProgram[]>(STORAGE_KEYS.userCourses, [])
  );
  const [savedCourseIds, setSavedCourseIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.savedIds, [])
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

  // Proximity & filtering state
  const [learnerLocation, setLearnerLocation] = useState<LearnerLocation>(
    LEARNER_LOCATIONS[0] // Default: Quận 1, TP.HCM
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
  const [readerItem, setReaderItem] = useState<EditorialReaderItem | null>(null);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.userCourses, JSON.stringify(userCourses));
    } catch {
      // ignore storage quota issues
    }
  }, [userCourses]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.savedIds, JSON.stringify(savedCourseIds));
    } catch {
      // ignore
    }
  }, [savedCourseIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.registrations,
        JSON.stringify(registrations)
      );
    } catch {
      // ignore
    }
  }, [registrations]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.pollData, JSON.stringify(poll));
      window.localStorage.setItem(STORAGE_KEYS.pollVote, JSON.stringify(votedOptionId));
    } catch {
      // ignore
    }
  }, [poll, votedOptionId]);

  const allCourses = useMemo(
    () => [...userCourses, ...INITIAL_COURSES],
    [userCourses]
  );

  // Compute exact Haversine distance from learner's current location for every course
  const allCoursesWithDistance: CourseWithDistance[] = useMemo(() => {
    return allCourses.map((course) => {
      const institution = INSTITUTIONS.find((i) => i.id === course.institutionId);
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
  }, [allCourses, learnerLocation]);

  // Filtered and sorted courses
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
        // Identify closest district reference for readable label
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
          `Đã cập nhật vị trí GPS thành công — danh sách khóa học đang tự động xếp theo khoảng cách gần bạn nhất.`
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

  const scrollToElement = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleNavigate = (section: ActiveSection) => {
    setActiveSection(section);
    const idMap: Record<ActiveSection, string> = {
      home: 'top',
      categories: 'categories',
      schedule: 'schedule',
      institutions: 'institutions',
      guide: 'guide',
    };
    scrollToElement(idMap[section]);
  };

  const handleSelectCategory = (catId: string, sub = '') => {
    setSelectedCategoryId(catId);
    setSelectedSubcategory(sub);
    scrollToElement('courses-board');
  };

  const handleToggleSave = (courseId: string) => {
    setSavedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [courseId, ...prev]
    );
  };

  const handleRegisterCourse = (reg: Omit<CourseRegistration, 'id' | 'createdAt'>) => {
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
        createdAt: formatted,
      },
      ...prev,
    ]);
  };

  const handlePublishCourse = (newCourse: CourseProgram) => {
    setUserCourses((prev) => [newCourse, ...prev]);
    handleResetFilters();
    scrollToElement('courses-board');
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

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#18181B]">
      <Header
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenPostModal={() => setPostModalOpen(true)}
      />

      <main className="flex-1">
        <HeroMasthead
          totalCoursesCount={allCourses.length}
          totalInstitutionsCount={INSTITUTIONS.length}
          savedCount={savedCourseIds.length}
          registrationsCount={registrations.length}
          onOpenSavedDrawer={() => setSavedDrawerOpen(true)}
          newsItems={ADMISSION_NEWS}
          onSelectNews={(news) => setReaderItem({ kind: 'news', data: news })}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          learnerLocation={learnerLocation}
          onSelectLocation={(loc) => {
            setLearnerLocation(loc);
            setGpsStatus('idle');
            setGpsMessage('');
            setSortMode('distance');
          }}
          onRequestGps={handleRequestGps}
          gpsStatus={gpsStatus}
          gpsMessage={gpsMessage}
          radiusFilter={radiusFilter}
          onRadiusChange={setRadiusFilter}
          selectedInstitutionId={selectedInstitutionId}
          onSelectInstitutionId={setSelectedInstitutionId}
          institutions={INSTITUTIONS}
          selectedProgramType={selectedProgramType}
          onSelectProgramType={setSelectedProgramType}
          sortMode={sortMode}
          onSortModeChange={setSortMode}
          showRadar={showRadar}
          onToggleRadar={() => setShowRadar((prev) => !prev)}
          matchingCount={filteredCourses.length}
        />

        {showRadar && (
          <ProximityRadar
            learnerLocation={learnerLocation}
            institutions={INSTITUTIONS}
            courses={allCourses}
            selectedInstitutionId={selectedInstitutionId}
            onSelectInstitution={(id) => {
              setSelectedInstitutionId(id);
              scrollToElement('courses-board');
            }}
            onClose={() => setShowRadar(false)}
          />
        )}

        <CourseBoard
          courses={filteredCourses}
          allCoursesWithDistance={allCoursesWithDistance}
          institutions={INSTITUTIONS}
          categories={CATEGORY_GROUPS}
          learnerLocation={learnerLocation}
          savedCourseIds={savedCourseIds}
          onToggleSave={handleToggleSave}
          onSelectCourse={(c) => setSelectedCourseId(c.id)}
          selectedInstitutionId={selectedInstitutionId}
          onSelectInstitutionId={(id) => {
            setSelectedInstitutionId(id);
            scrollToElement('courses-board');
          }}
          selectedCategoryId={selectedCategoryId}
          selectedSubcategory={selectedSubcategory}
          onSelectCategory={handleSelectCategory}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        <CategoryDirectory
          categories={CATEGORY_GROUPS}
          courses={allCourses}
          selectedCategoryId={selectedCategoryId}
          selectedSubcategory={selectedSubcategory}
          onSelectCategory={handleSelectCategory}
        />

        <ScheduleMatrix
          courses={allCoursesWithDistance}
          onSelectCourse={(c) => setSelectedCourseId(c.id)}
        />

        <EditorialBottomSection
          classifiedNotices={CLASSIFIED_NOTICES}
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
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t-2 border-[#18181B] bg-white mt-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E4E1DA]">
            <div>
              <div className="font-serif text-xl font-bold text-[#18181B]">
                ThôngTin<span className="text-[#C8232C]">HọcHành</span>
              </div>
              <p className="text-xs text-[#57534E] mt-1 max-w-md">
                Chuyên trang thông tin khóa học, chứng chỉ, khóa chuyên đề, các hệ đào tạo và lịch khai giảng ưu tiên khoảng cách gần học viên trên toàn quốc.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#44403C]">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="hover:text-[#C8232C] cursor-pointer"
              >
                Trang chủ
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('categories')}
                className="hover:text-[#C8232C] cursor-pointer"
              >
                12 Nhóm ngành
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('schedule')}
                className="hover:text-[#C8232C] cursor-pointer"
              >
                Lịch khai giảng
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('institutions')}
                className="hover:text-[#C8232C] cursor-pointer"
              >
                Trường &amp; Trung tâm
              </button>
              <button
                type="button"
                onClick={() => setPostModalOpen(true)}
                className="hover:text-[#C8232C] cursor-pointer"
              >
                Dành cho đơn vị tuyển sinh
              </button>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#78716C]">
            <span>
              © 2026 ThôngTinHọcHành. Chuyên trang tổng hợp giáo dục &amp; tuyển sinh.
            </span>
            <span>
              Tòa soạn tiếp nhận lịch khai giảng mới qua mục Đăng tin tuyển sinh.
            </span>
          </div>
        </div>
      </footer>

      {/* Interactive Modals & Drawers */}
      <CourseDetailModal
        course={selectedCourse}
        isSaved={selectedCourse ? savedCourseIds.includes(selectedCourse.id) : false}
        onToggleSave={handleToggleSave}
        onRegister={handleRegisterCourse}
        onClose={() => setSelectedCourseId(null)}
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
        onRemoveRegistration={(regId) =>
          setRegistrations((prev) => prev.filter((r) => r.id !== regId))
        }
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
          scrollToElement('courses-board');
        }}
      />
    </div>
  );
}
