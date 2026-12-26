import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  formatCurrencyVnd,
  formatLocaleCommute,
  formatLocaleDate,
  formatLocaleDateTime,
  formatLocaleDistance,
  formatLocaleNumber,
  formatLocaleTime24,
} from './formatters';
import { EN_DICTIONARY } from './locales/en';
import { VI_DICTIONARY } from './locales/vi';
import {
  AppLanguage,
  DEFAULT_LANGUAGE,
  InterpolationParams,
  LANGUAGE_STORAGE_KEY,
  LocaleDictionary,
  TranslationKey,
} from './types';

export type { AppLanguage, InterpolationParams, LocaleDictionary, TranslationKey } from './types';

export const LOCALE_DICTIONARIES: Record<AppLanguage, LocaleDictionary> = {
  vi: VI_DICTIONARY,
  en: EN_DICTIONARY,
};

/**
 * Resolves a namespaced translation key with interpolation and STRICT NO
 * cross-language fallback: if a key is missing in the active locale, it
 * returns `[missing:<key>]` rather than silently displaying the other language.
 */
export function translateKey(
  lang: AppLanguage,
  key: TranslationKey,
  params?: InterpolationParams
): string {
  const dict = LOCALE_DICTIONARIES[lang];
  const dotIdx = key.indexOf('.');
  if (dotIdx <= 0) {
    return `[missing:${key}]`;
  }
  const ns = key.slice(0, dotIdx) as keyof LocaleDictionary;
  const subKey = key.slice(dotIdx + 1);
  const bucket = dict[ns] as Record<string, unknown> | undefined;
  const raw = bucket?.[subKey];
  if (typeof raw !== 'string' || raw.length === 0) {
    return `[missing:${key}]`;
  }
  if (!params) return raw;
  return raw.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) => {
    const val = params[name];
    return val === undefined || val === null ? match : String(val);
  });
}

/**
 * Legacy flat translation shape preserved for seamless backward compatibility
 * while all components migrate to `tn('namespace.key')`.
 */
export interface Translations {
  navFindCourses: string;
  navEvents: string;
  navCareer: string;
  navStorefront: string;
  navCms: string;
  ctaPostShort: string;
  ctaPostFull: string;
  admissionsSeason: string;
  coursesAcrossPrefix: string;
  coursesAcrossSuffix: string;
  savedProfile: string;
  signIn: string;
  versionLabel: string;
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
  tabAllPrograms: string;
  tabCert: string;
  tabSpecialty: string;
  tabDegree: string;
  tabSkills: string;
  discCourses: string;
  discCareer: string;
  discEvents: string;
  discKnowledge: string;
  discDirectory: string;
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
  storefrontBack: string;
  storefrontKicker: string;
  storefrontTitle: string;
  storefrontSelectLabel: string;
  storefrontAddSchool: string;
  storefrontViewPublic: string;
  storefrontPostCourse: string;
  footerTagline: string;
  footerVersion: string;
  footerCopyright: string;
}

function buildLegacyTranslations(dict: LocaleDictionary): Translations {
  return {
    navFindCourses: dict.navigation.findCourses,
    navEvents: dict.navigation.events,
    navCareer: dict.navigation.career,
    navStorefront: dict.navigation.storefront,
    navCms: dict.navigation.cms,
    ctaPostShort: dict.navigation.postShort,
    ctaPostFull: dict.navigation.postFull,
    admissionsSeason: dict.home.admissionsSeason,
    coursesAcrossPrefix: dict.home.coursesAcrossPrefix,
    coursesAcrossSuffix: dict.home.coursesAcrossSuffix,
    savedProfile: dict.home.savedProfile,
    signIn: dict.home.signIn,
    versionLabel: dict.common.version,
    heroKicker: dict.home.heroKicker,
    heroTitle: dict.home.heroTitle,
    searchPlaceholder: dict.home.searchPlaceholder,
    nearPrefix: dict.home.nearPrefix,
    allDistances: dict.home.allDistances,
    allSchools: dict.home.allSchools,
    gpsButton: dict.home.gpsButton,
    gpsLocating: dict.home.gpsLocating,
    advisor30s: dict.home.advisor30s,
    learnerTools: dict.home.learnerTools,
    certAndRoi: dict.home.certAndRoi,
    distanceMap: dict.home.distanceMap,
    suggestedLabel: dict.home.quickSearchLabel,
    sortLabel: dict.home.sortLabel,
    sortDistance: dict.home.sortDistance,
    sortDate: dict.home.sortDate,
    sortTuition: dict.home.sortTuition,
    sortViews: dict.home.sortViews,
    matchingCourses: dict.home.matchingCourses,
    resetFilters: dict.common.resetFilters,
    tabAllPrograms: dict.home.tabAll,
    tabCert: dict.home.tabCert,
    tabSpecialty: dict.home.tabSpecialty,
    tabDegree: dict.home.tabDegree,
    tabSkills: dict.home.tabSkills,
    discCourses: dict.home.discCourses,
    discCareer: dict.home.discCareer,
    discEvents: dict.home.discEvents,
    discKnowledge: dict.home.discKnowledge,
    discDirectory: dict.home.discDirectory,
    careerKicker: dict.learner.careerKicker,
    careerTitle: dict.learner.careerTitle,
    careerSubRoadmap: dict.learner.careerSubRoadmap,
    careerSubMarket: dict.learner.careerSubMarket,
    careerSubJobs: dict.learner.careerSubJobs,
    careerRegionLabel: dict.learner.careerRegionLabel,
    careerCurrentSalaryLabel: dict.learner.careerCurrentSalaryLabel,
    careerEnglishBoost: dict.learner.careerEnglishBoost,
    careerSaveRoadmap: dict.learner.careerSaveRoadmap,
    careerSavedToast: dict.learner.careerSavedToast,
    careerLiveTuition: dict.learner.careerLiveTuition,
    careerLiveDuration: dict.learner.careerLiveDuration,
    careerLiveTargetSalary: dict.learner.careerLiveTargetSalary,
    careerLiveSkillMatch: dict.learner.careerLiveSkillMatch,
    careerLivePayback: dict.learner.careerLivePayback,
    careerLiveJobsCount: dict.learner.careerLiveJobsCount,
    careerStageCustomizeHint: dict.learner.careerStageCustomizeHint,
    careerViewCourse: dict.learner.careerViewCourse,
    careerMatchingJobsTitle: dict.learner.careerMatchingJobsTitle,
    careerJobsMatchedCourses: dict.learner.careerJobsMatchedCourses,
    storefrontBack: dict.institutions.storefrontBack,
    storefrontKicker: dict.institutions.storefrontKicker,
    storefrontTitle: dict.institutions.storefrontTitle,
    storefrontSelectLabel: dict.institutions.storefrontSelectLabel,
    storefrontAddSchool: dict.institutions.storefrontAddSchool,
    storefrontViewPublic: dict.institutions.storefrontViewPublic,
    storefrontPostCourse: dict.institutions.storefrontPostCourse,
    footerTagline: dict.home.footerTagline,
    footerVersion: dict.common.version,
    footerCopyright: dict.home.footerCopyright,
  };
}

const VI_LEGACY = buildLegacyTranslations(VI_DICTIONARY);
const EN_LEGACY = buildLegacyTranslations(EN_DICTIONARY);

export interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  /** Structured 25-namespace dictionary for the active locale */
  dict: LocaleDictionary;
  /** Legacy flat dictionary (kept for backward compatibility) */
  t: Translations;
  /** Type-safe namespaced translation helper with interpolation & no cross-language fallback */
  tn: (key: TranslationKey, params?: InterpolationParams) => string;
  /** Intl-backed formatters bound to active locale and Vietnam business timezone */
  formatCurrency: (amount: number) => string;
  formatNumber: (value: number) => string;
  formatDate: (isoOrDate: string | Date) => string;
  formatTime: (isoOrDate: string | Date) => string;
  formatDateTime: (isoOrDate: string | Date) => string;
  formatDistance: (km: number, isOnline?: boolean) => string;
  formatCommute: (km: number, isOnline?: boolean) => string;
}

const defaultValue: LanguageContextValue = {
  lang: DEFAULT_LANGUAGE,
  setLang: () => {},
  toggleLang: () => {},
  dict: VI_DICTIONARY,
  t: VI_LEGACY,
  tn: (key, params) => translateKey(DEFAULT_LANGUAGE, key, params),
  formatCurrency: (amount) => formatCurrencyVnd(amount, DEFAULT_LANGUAGE),
  formatNumber: (value) => formatLocaleNumber(value, DEFAULT_LANGUAGE),
  formatDate: (d) => formatLocaleDate(d, DEFAULT_LANGUAGE),
  formatTime: (d) => formatLocaleTime24(d, DEFAULT_LANGUAGE),
  formatDateTime: (d) => formatLocaleDateTime(d, DEFAULT_LANGUAGE),
  formatDistance: (km, isOnline) => formatLocaleDistance(km, DEFAULT_LANGUAGE, isOnline),
  formatCommute: (km, isOnline) => formatLocaleCommute(km, DEFAULT_LANGUAGE, isOnline),
};

const LanguageContext = createContext<LanguageContextValue>(defaultValue);

function detectInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return DEFAULT_LANGUAGE;
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang');
    if (urlLang === 'en' || urlLang === 'vi') return urlLang;
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return saved === 'en' ? 'en' : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(detectInitialLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
    try {
      document.documentElement.lang = lang;
      const ogLocale = document.querySelector('meta[property="og:locale"]');
      if (ogLocale) {
        ogLocale.setAttribute('content', lang === 'en' ? 'en_US' : 'vi_VN');
      }
    } catch {
      // ignore DOM errors in non-browser tests
    }
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next === 'en' ? 'en' : 'vi');
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'vi' ? 'en' : 'vi'));
  }, []);

  const value = useMemo<LanguageContextValue>(() => {
    const dict = LOCALE_DICTIONARIES[lang];
    const t = lang === 'en' ? EN_LEGACY : VI_LEGACY;
    return {
      lang,
      setLang,
      toggleLang,
      dict,
      t,
      tn: (key, params) => translateKey(lang, key, params),
      formatCurrency: (amount) => formatCurrencyVnd(amount, lang),
      formatNumber: (v) => formatLocaleNumber(v, lang),
      formatDate: (d) => formatLocaleDate(d, lang),
      formatTime: (d) => formatLocaleTime24(d, lang),
      formatDateTime: (d) => formatLocaleDateTime(d, lang),
      formatDistance: (km, isOnline) => formatLocaleDistance(km, lang, isOnline),
      formatCommute: (km, isOnline) => formatLocaleCommute(km, lang, isOnline),
    };
  }, [lang, setLang, toggleLang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
