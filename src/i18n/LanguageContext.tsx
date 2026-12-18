import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

export type AppLanguage = 'vi' | 'en';

const STORAGE_KEY = 'tthh_app_language_v1';

export interface Translations {
  // Header & Nav
  navFindCourses: string;
  navEvents: string;
  navCareer: string;
  navStorefront: string;
  navCms: string;
  ctaPostShort: string;
  ctaPostFull: string;
  // Hero Operational Strip
  admissionsSeason: string;
  coursesAcrossPrefix: string;
  coursesAcrossSuffix: string;
  savedProfile: string;
  signIn: string;
  versionLabel: string;
  // Hero Search & Filters
  heroKicker: string;
  heroTitle: string;
  searchPlaceholder: string;
  nearPrefix: string;
  allDistances: string;
  allSchools: string;
  gpsButton: string;
  gpsLocating: string;
  advisor30s: string;
  learnerTools: string;
  certAndRoi: string;
  distanceMap: string;
  suggestedLabel: string;
  sortLabel: string;
  sortDistance: string;
  sortDate: string;
  sortTuition: string;
  sortViews: string;
  matchingCourses: string;
  resetFilters: string;
  // Program Tabs
  tabAllPrograms: string;
  tabCert: string;
  tabSpecialty: string;
  tabDegree: string;
  tabSkills: string;
  // Discovery Tabs
  discCourses: string;
  discCareer: string;
  discEvents: string;
  discKnowledge: string;
  discDirectory: string;
  // Career & Salary Hub
  careerKicker: string;
  careerTitle: string;
  careerSubRoadmap: string;
  careerSubMarket: string;
  careerSubJobs: string;
  careerRegionLabel: string;
  careerCurrentSalaryLabel: string;
  careerEnglishBoost: string;
  careerSaveRoadmap: string;
  careerSavedToast: string;
  careerLiveTuition: string;
  careerLiveDuration: string;
  careerLiveTargetSalary: string;
  careerLiveSkillMatch: string;
  careerLivePayback: string;
  careerLiveJobsCount: string;
  careerStageCustomizeHint: string;
  careerViewCourse: string;
  careerMatchingJobsTitle: string;
  careerJobsMatchedCourses: string;
  // School Storefront (Cổng Trường)
  storefrontBack: string;
  storefrontKicker: string;
  storefrontTitle: string;
  storefrontSelectLabel: string;
  storefrontAddSchool: string;
  storefrontViewPublic: string;
  storefrontPostCourse: string;
  // Footer
  footerTagline: string;
  footerVersion: string;
  footerCopyright: string;
}

const VI_TEXT: Translations = {
  navFindCourses: 'Tìm khóa học',
  navEvents: 'Sự kiện & Live',
  navCareer: 'Lộ trình & Lương',
  navStorefront: 'Cổng Trường',
  navCms: 'Quản trị CMS',
  ctaPostShort: 'Đăng tin',
  ctaPostFull: 'Đăng tin tuyển sinh',
  admissionsSeason: 'Tuyển sinh 2026–2027',
  coursesAcrossPrefix: 'khóa học tại',
  coursesAcrossSuffix: 'trường & trung tâm uy tín',
  savedProfile: 'Hồ sơ',
  signIn: 'Đăng nhập',
  versionLabel: 'Phiên bản',
  heroKicker: 'Tra cứu khóa học gần bạn · Lịch khai giảng 2026–2027',
  heroTitle: 'Tìm khóa học, chứng chỉ uy tín và địa điểm học gần bạn nhất',
  searchPlaceholder: 'Tìm khóa học, chứng chỉ, kỹ năng...',
  nearPrefix: 'Gần',
  allDistances: 'Mọi khoảng cách',
  allSchools: 'Tất cả trường & trung tâm',
  gpsButton: 'Định vị GPS',
  gpsLocating: 'Đang định vị...',
  advisor30s: 'Gợi ý 30s',
  learnerTools: 'Công cụ học viên',
  certAndRoi: 'Chứng chỉ QR & ROI',
  distanceMap: 'Bản đồ khoảng cách',
  suggestedLabel: 'Gợi ý:',
  sortLabel: 'Sắp xếp:',
  sortDistance: 'Gần bạn nhất',
  sortDate: 'Sắp khai giảng',
  sortTuition: 'Học phí thấp đến cao',
  sortViews: 'Quan tâm nhiều nhất',
  matchingCourses: 'khóa phù hợp',
  resetFilters: 'Xóa lọc',
  tabAllPrograms: 'Tất cả',
  tabCert: 'Chứng chỉ',
  tabSpecialty: 'Khóa chuyên đề',
  tabDegree: 'Hệ dài hạn',
  tabSkills: 'Kỹ năng & Thi',
  discCourses: 'Khóa học',
  discCareer: 'Lộ trình & Lương',
  discEvents: 'Sự kiện & Học trực tuyến',
  discKnowledge: 'Cẩm nang kỹ năng',
  discDirectory: 'Lịch & Danh bạ',
  careerKicker: 'Hoạch định Nghề nghiệp · Cập nhật linh hoạt theo Khóa học & Tuyển dụng 2026–2027',
  careerTitle: 'Lộ trình chuyển nghề, bảng lương khu vực & tin tuyển dụng khớp khóa học',
  careerSubRoadmap: 'Lộ trình linh hoạt',
  careerSubMarket: 'Bảng lương & Nhu cầu',
  careerSubJobs: 'Tuyển dụng khớp khóa',
  careerRegionLabel: 'Khu vực tuyển dụng',
  careerCurrentSalaryLabel: 'Lương hiện tại (tr/tháng)',
  careerEnglishBoost: 'Có IELTS 6.5+ / Ngoại ngữ (+18% lương)',
  careerSaveRoadmap: 'Lưu lộ trình đã chọn',
  careerSavedToast: 'Đã lưu các khóa học trong lộ trình vào Hồ sơ học tập!',
  careerLiveTuition: 'Tổng học phí thực tế',
  careerLiveDuration: 'Thời lượng thực tế',
  careerLiveTargetSalary: 'Lương mục tiêu (theo khu vực & khóa)',
  careerLiveSkillMatch: 'Độ phủ kỹ năng tuyển dụng',
  careerLivePayback: 'Dự kiến hoàn vốn học phí',
  careerLiveJobsCount: 'Vị trí đang tuyển khớp lộ trình',
  careerStageCustomizeHint: 'Bật/tắt từng khóa học bên dưới — học phí, thời lượng, mức lương kỳ vọng và tỷ lệ khớp tuyển dụng sẽ tự cập nhật tức thì.',
  careerViewCourse: 'Xem & Đăng ký',
  careerMatchingJobsTitle: 'Tin tuyển dụng đang mở khớp trực tiếp lộ trình này',
  careerJobsMatchedCourses: 'Khóa học đang tuyển sinh giúp lấp đúng kỹ năng vị trí này',
  storefrontBack: 'Về trang chủ',
  storefrontKicker: 'Cổng Đối tác Đào tạo · School Partner Hub',
  storefrontTitle: 'Quản lý Hồ sơ Trường & Đăng Khóa học',
  storefrontSelectLabel: 'Đơn vị',
  storefrontAddSchool: 'Thêm Trường / Trung tâm',
  storefrontViewPublic: 'Xem trang Hồ sơ Trường',
  storefrontPostCourse: 'Đăng khóa học mới',
  footerTagline: 'Cổng thông tin tra cứu khóa học, chứng chỉ uy tín và lộ trình nghề nghiệp thực tế tại Việt Nam.',
  footerVersion: 'Phiên bản',
  footerCopyright: '© 2026–2027 ThôngTinHọcHành · Dữ liệu tuyển sinh minh bạch.',
};

const EN_TEXT: Translations = {
  navFindCourses: 'Courses',
  navEvents: 'Live Events',
  navCareer: 'Career & Salary',
  navStorefront: 'School Hub',
  navCms: 'Admin CMS',
  ctaPostShort: 'Post',
  ctaPostFull: 'Post Admissions',
  admissionsSeason: 'Admissions 2026–2027',
  coursesAcrossPrefix: 'courses across',
  coursesAcrossSuffix: 'verified schools & centers',
  savedProfile: 'Saved',
  signIn: 'Sign in',
  versionLabel: 'Version',
  heroKicker: 'Nearby Course Directory · 2026–2027 Intake Calendar',
  heroTitle: 'Find accredited courses, certificates & campuses closest to you',
  searchPlaceholder: 'Search courses, certificates, skills...',
  nearPrefix: 'Near',
  allDistances: 'Any distance',
  allSchools: 'All schools & centers',
  gpsButton: 'Use GPS',
  gpsLocating: 'Locating...',
  advisor30s: '30s Advisor',
  learnerTools: 'Learner Toolkit',
  certAndRoi: 'QR Cert & ROI',
  distanceMap: 'Distance Map',
  suggestedLabel: 'Popular:',
  sortLabel: 'Sort:',
  sortDistance: 'Nearest first',
  sortDate: 'Opening soonest',
  sortTuition: 'Lowest tuition',
  sortViews: 'Most viewed',
  matchingCourses: 'courses matched',
  resetFilters: 'Reset',
  tabAllPrograms: 'All',
  tabCert: 'Certificates',
  tabSpecialty: 'Specializations',
  tabDegree: 'Degrees',
  tabSkills: 'Skills & Prep',
  discCourses: 'Courses',
  discCareer: 'Career & Salary',
  discEvents: 'Live Events',
  discKnowledge: 'Skill Guides',
  discDirectory: 'Schedule & Directory',
  careerKicker: 'Live Career Intelligence · Synced with Active Courses & Hiring Demand 2026–2027',
  careerTitle: 'Dynamic career roadmaps, regional salary bands & course-matched hiring',
  careerSubRoadmap: 'Dynamic Roadmaps',
  careerSubMarket: 'Salary & Demand',
  careerSubJobs: 'Hiring & Courses',
  careerRegionLabel: 'Hiring region',
  careerCurrentSalaryLabel: 'Current salary (M VND/mo)',
  careerEnglishBoost: 'IELTS 6.5+ / Bilingual (+18% salary)',
  careerSaveRoadmap: 'Save selected path',
  careerSavedToast: 'Saved selected roadmap courses to your Learner Profile!',
  careerLiveTuition: 'Live total tuition',
  careerLiveDuration: 'Estimated timeline',
  careerLiveTargetSalary: 'Adjusted target salary',
  careerLiveSkillMatch: 'Hiring skill readiness',
  careerLivePayback: 'Est. tuition payback',
  careerLiveJobsCount: 'Live hiring slots matched',
  careerStageCustomizeHint: 'Toggle courses in each stage below — total tuition, timeline, target salary, and job-skill coverage recalculate live.',
  careerViewCourse: 'View & Enroll',
  careerMatchingJobsTitle: 'Live job openings matched to this roadmap',
  careerJobsMatchedCourses: 'Enrolling courses that close this role’s exact skill requirements',
  storefrontBack: 'Back to Portal',
  storefrontKicker: 'Partner Institution Portal · School Hub',
  storefrontTitle: 'Institution Profile & Course Publishing',
  storefrontSelectLabel: 'Institution',
  storefrontAddSchool: 'Add Institution',
  storefrontViewPublic: 'View Public Profile',
  storefrontPostCourse: 'Publish New Course',
  footerTagline: 'Vietnam’s transparent directory of accredited courses, university certificates, and career transition pathways.',
  footerVersion: 'Version',
  footerCopyright: '© 2026–2027 ThôngTinHọcHành · Verified admissions directory.',
};

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'vi',
  setLang: () => {},
  toggleLang: () => {},
  t: VI_TEXT,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved === 'en' ? 'en' : 'vi';
    } catch {
      return 'vi';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const setLang = (next: AppLanguage) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'vi' ? 'en' : 'vi'));
  const t = lang === 'en' ? EN_TEXT : VI_TEXT;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
