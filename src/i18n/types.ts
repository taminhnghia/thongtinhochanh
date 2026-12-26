export type AppLanguage = 'vi' | 'en';

export const SUPPORTED_LANGUAGES: readonly AppLanguage[] = ['vi', 'en'] as const;
export const DEFAULT_LANGUAGE: AppLanguage = 'vi';
export const LANGUAGE_STORAGE_KEY = 'tthh_app_language_v1';

export const I18N_NAMESPACES = [
  'common',
  'navigation',
  'home',
  'courses',
  'institutions',
  'driving',
  'vocational',
  'professional',
  'languages',
  'digital',
  'corporate',
  'map',
  'booking',
  'learner',
  'passport',
  'partner',
  'admin',
  'crm',
  'payments',
  'ai',
  'errors',
  'notifications',
  'reports',
  'legal',
  'seo',
] as const;

export type I18nNamespace = (typeof I18N_NAMESPACES)[number];

export interface LocaleDictionary {
  common: {
    brandName: string;
    legacyBrandName: string;
    tagline: string;
    save: string;
    saved: string;
    cancel: string;
    confirm: string;
    close: string;
    back: string;
    backHome: string;
    backPortal: string;
    retry: string;
    reload: string;
    loading: string;
    search: string;
    filter: string;
    reset: string;
    resetFilters: string;
    viewAll: string;
    showMore: string;
    showLess: string;
    compare: string;
    compared: string;
    viewDetails: string;
    openLink: string;
    exportCsv: string;
    exportJson: string;
    exportIcs: string;
    print: string;
    all: string;
    online: string;
    offline: string;
    hybrid: string;
    verified: string;
    reference: string;
    pending: string;
    approved: string;
    rejected: string;
    cancelled: string;
    completed: string;
    contactForPrice: string;
    freeOrScholarship: string;
    translationUnavailable: string;
    version: string;
    languageSwitcherLabel: string;
    roleSuperAdmin: string;
    roleEditor: string;
    roleSchoolManager: string;
    roleLearner: string;
    roleGuest: string;
    roleParent: string;
    roleInstructor: string;
    rolePartner: string;
  };
  navigation: {
    mainAria: string;
    mobileAria: string;
    bottomAria: string;
    academiesMenu: string;
    megaSpecialTitle: string;
    megaSectorsTitle: string;
    findCourses: string;
    events: string;
    career: string;
    storefront: string;
    cms: string;
    postShort: string;
    postFull: string;
    openMenu: string;
    closeMenu: string;
    bottomHome: string;
    bottomExplore: string;
    bottomAi: string;
    bottomSchedule: string;
    bottomProfile: string;
    shortcutDiscoveryTitle: string;
    shortcutDiscoveryDesc: string;
    shortcutAcademyTitle: string;
    shortcutAcademyDesc: string;
    shortcutMarketTitle: string;
    shortcutMarketDesc: string;
    shortcutAiTitle: string;
    shortcutAiDesc: string;
    shortcutPassportTitle: string;
    shortcutPassportDesc: string;
    shortcutCertifyTitle: string;
    shortcutCertifyDesc: string;
    shortcutPartnerTitle: string;
    shortcutPartnerDesc: string;
    shortcutCareerTitle: string;
    shortcutCareerDesc: string;
    shortcutLanguageTitle: string;
    shortcutLanguageDesc: string;
    shortcutDigitalTitle: string;
    shortcutDigitalDesc: string;
    shortcutCorporateTitle: string;
    shortcutCorporateDesc: string;
  };
  home: {
    admissionsSeason: string;
    coursesAcrossPrefix: string;
    coursesAcrossSuffix: string;
    savedProfile: string;
    signIn: string;
    signInGoogle: string;
    loadingCounts: string;
    loadCountError: string;
    previewBanner: string;
    loadedPrefix: string;
    pendingPagination: string;
    openReferenceCatalog: string;
    backToLiveData: string;
    viewEditorialList: string;
    heroKicker: string;
    heroTitle: string;
    resultsFor: string;
    filteredResults: string;
    searchPlaceholder: string;
    clearSearchAria: string;
    locationSelectAria: string;
    nearPrefix: string;
    allDistances: string;
    withinKm: string;
    onlineOnly: string;
    radiusAria: string;
    institutionAria: string;
    allSchools: string;
    gpsButton: string;
    gpsLocating: string;
    gpsTitle: string;
    advisor30s: string;
    learnerTools: string;
    certAndRoi: string;
    distanceMap: string;
    mapShow: string;
    mapHide: string;
    sortLabel: string;
    sortDistance: string;
    sortDate: string;
    sortTuition: string;
    sortViews: string;
    matchingCourses: string;
    onlineCoursesCount: string;
    coursesWithinKm: string;
    coursesAllAreas: string;
    nearestPrefix: string;
    noLocationSelected: string;
    quickSearchLabel: string;
    programTabsAria: string;
    tabAll: string;
    tabCert: string;
    tabSpecialty: string;
    tabDegree: string;
    tabSkills: string;
    discCourses: string;
    discCareer: string;
    discEvents: string;
    discKnowledge: string;
    discDirectory: string;
    spotlightEdition: string;
    spotlightTitle: string;
    spotlightFallback: string;
    spotlightLibraryCta: string;
    spotlightFlashCta: string;
    spotlightCareerCta: string;
    spotlightImgAlt: string;
    newsDeskTitle: string;
    newsListen: string;
    intentSectionAria: string;
    intentHeading: string;
    intentShowAll: string;
    intentHideAll: string;
    groupAcademic: string;
    groupPractical: string;
    groupCareer: string;
    groupLifelong: string;
    groupGlobal: string;
    specialNoticesTitle: string;
    specialNoticesHint: string;
    noticeView: string;
    guideTitle: string;
    guideTag: string;
    pollTitle: string;
    pollVotesUnit: string;
    pollThanks: string;
    pollSubmit: string;
    footerTagline: string;
    footerCopyright: string;
    avatarAlt: string;
    brandLogoAlt: string;
  };
  courses: {
    upcomingTitle: string;
    showingCount: string;
    openMap360: string;
    closeMap360: string;
    mapLoading: string;
    relatedTitle: string;
    relatedSubtitle: string;
    noMatchHint: string;
    scheduleFallback: string;
    tuitionLabel: string;
    viewAndConsult: string;
    saveCourse: string;
    removeSaved: string;
    addCompare: string;
    inCompare: string;
    seatsRemaining: string;
    openingLabel: string;
    certificateLabel: string;
    featuredBadge: string;
    emptyTitle: string;
    emptyHint: string;
    filterCategory: string;
    filterSchool: string;
    showMoreCount: string;
    collapseList: string;
  };
  institutions: {
    nearbyTitle: string;
    nearbySubtitle: string;
    coursesCount: string;
    viewProfile: string;
    filterBySchool: string;
    showAllSchools: string;
    collapseSchools: string;
    storefrontBack: string;
    storefrontKicker: string;
    storefrontTitle: string;
    storefrontSelectLabel: string;
    storefrontAddSchool: string;
    storefrontViewPublic: string;
    storefrontPostCourse: string;
  };
  driving: {
    sectorLabel: string;
    title: string;
    subtitle: string;
    trustNotice: string;
    centerSelectLabel: string;
    centerSelectPlaceholder: string;
    centerRequiredError: string;
    bookingKindSelf: string;
    bookingKindRequest: string;
    bookingKindConfirmed: string;
    requestCancel: string;
    deleteSelfPlan: string;
    licenseTab: string;
    practiceTab: string;
    theoryTab: string;
    simulationTab: string;
    statusScheduled: string;
    statusCancelRequested: string;
    statusCompleted: string;
    statusCancelled: string;
    instructorLabel: string;
    vehicleLabel: string;
    assignLabel: string;
    rescheduleLabel: string;
    approveCancelLabel: string;
    confirmBookingLabel: string;
    rejectBookingLabel: string;
    completeBookingLabel: string;
    emptyQueue: string;
  };
  vocational: {
    title: string;
    subtitle: string;
    trustNotice: string;
    compareTradesTitle: string;
    budgetEstimatorTitle: string;
    practiceRatioLabel: string;
    searchPlaceholder: string;
    aiCta: string;
    badge: string;
  };
  professional: {
    title: string;
    subtitle: string;
    trustNotice: string;
    legalTierLabel: string;
    trackListTitle: string;
    searchPlaceholder: string;
    aiCta: string;
    badge: string;
  };
  languages: {
    title: string;
    subtitle: string;
    trustNotice: string;
    searchPlaceholder: string;
    aiCta: string;
    badge: string;
    tracksTitle: string;
    examNote: string;
  };
  digital: {
    title: string;
    subtitle: string;
    trustNotice: string;
    searchPlaceholder: string;
    aiCta: string;
    badge: string;
    tracksTitle: string;
    skillsNote: string;
  };
  corporate: {
    title: string;
    subtitle: string;
    trustNotice: string;
    searchPlaceholder: string;
    aiCta: string;
    badge: string;
    rfqCta: string;
    formatsTitle: string;
  };
  map: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allCities: string;
    allRadii: string;
    radiusOption: string;
    skippedCoordsNote: string;
    verifiedPin: string;
    referencePin: string;
    clusterHint: string;
    noResults: string;
    directionsCta: string;
    openSchoolCta: string;
    coursesAtCampus: string;
    tuitionFrom: string;
    providerOsm: string;
    providerGoogle: string;
    listTitle: string;
  };
  booking: {
    createTitle: string;
    submitRequest: string;
    statusRequested: string;
    statusConfirmed: string;
    statusRescheduled: string;
    statusCancelled: string;
    statusCompleted: string;
    conflictError: string;
    missingCenterError: string;
    writeLockedError: string;
    dateLabel: string;
    timeSlotLabel: string;
    noteLabel: string;
  };
  learner: {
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
  };
  passport: {
    title: string;
    subtitle: string;
    tabOverview: string;
    tabCoursesAndBooking: string;
    tabDocsAndCerts: string;
    tabAiAndCareer: string;
    quickJumpDriving: string;
    quickJumpAi: string;
    quickJumpRequests: string;
    quickJumpCerts: string;
    savedCoursesLabel: string;
    registrationsLabel: string;
    certificatesLabel: string;
    documentsLabel: string;
  };
  partner: {
    portalTitle: string;
    portalSubtitle: string;
    rbacLockedTitle: string;
    rbacLockedBody: string;
    drivingQueueTitle: string;
    drivingQueueSubtitle: string;
    refreshQueue: string;
    emptyDrivingQueue: string;
    tenantScopedNote: string;
    onboardingTitle: string;
    workspaceTab: string;
    applyTab: string;
  };
  admin: {
    pilotTitle: string;
    pilotSubtitle: string;
    syncButton: string;
    lastSyncedLabel: string;
    verifiedPartnersLabel: string;
    verifiedCoursesLabel: string;
    rfqResponseLabel: string;
    bookingsCountLabel: string;
    commercialTitle: string;
    allFlagsLocked: string;
    masterDataAuditTitle: string;
    incidentTitle: string;
    incidentPlaceholder: string;
    recordIncident: string;
    moduleInventoryTitle: string;
  };
  crm: {
    leadLabel: string;
    stageNew: string;
    stageContacted: string;
    stageQualified: string;
    stageEnrolled: string;
    stageClosedLost: string;
    internalNoteLabel: string;
  };
  payments: {
    disabledNotice: string;
    sandboxOnly: string;
    walletTitle: string;
    walletNote: string;
    subscriptionLabel: string;
    liveDisabledBadge: string;
  };
  ai: {
    navigatorTitle: string;
    skillGapTitle: string;
    mockInterviewTitle: string;
    naturalSearchTitle: string;
    consentRequired: string;
    fallbackBadge: string;
    rateLimitExceeded: string;
    timeoutError: string;
    unavailableError: string;
    analyzingLabel: string;
  };
  errors: {
    systemNotice: string;
    boundaryTitle: string;
    boundaryGeneric: string;
    boundaryPermissions: string;
    boundaryQuota: string;
    notFoundCode: string;
    notFoundTitle: string;
    notFoundBody: string;
    notFoundQuickTitle: string;
    notFoundAiCta: string;
    networkError: string;
    authRequired: string;
    permissionDenied: string;
    validationFailed: string;
    writeLockedProd: string;
    internalHidden: string;
  };
  notifications: {
    savedSuccess: string;
    removedSuccess: string;
    bookingSubmitted: string;
    bookingUpdated: string;
    cancelRequested: string;
    copiedSuccess: string;
    exportedSuccess: string;
    languageSwitched: string;
  };
  reports: {
    csvHeaderId: string;
    csvHeaderName: string;
    csvHeaderPhone: string;
    csvHeaderEmail: string;
    csvHeaderCourse: string;
    csvHeaderInstitution: string;
    csvHeaderSlot: string;
    csvHeaderStatus: string;
    csvHeaderLearnerNote: string;
    csvHeaderStaffNote: string;
    csvHeaderCreatedAt: string;
    icsOpeningPrefix: string;
    icsClassCode: string;
    icsSchedule: string;
    icsCertificate: string;
    icsFilenamePrefix: string;
  };
  legal: {
    referenceDisclaimer: string;
    verifiedCriteriaNote: string;
    privacyNotice: string;
    termsLabel: string;
    noFakeGuarantee: string;
    aiDisclosure: string;
  };
  seo: {
    defaultTitle: string;
    defaultDescription: string;
    drivingTitle: string;
    vocationalTitle: string;
    professionalTitle: string;
    languageTitle: string;
    digitalTitle: string;
    corporateTitle: string;
    certificationsTitle: string;
    aiNavigatorTitle: string;
    requestsTitle: string;
    partnerTitle: string;
    passportTitle: string;
    notFoundTitle: string;
  };
}

type JoinKey<N extends string, K extends string> = `${N}.${K}`;

export type TranslationKey = {
  [N in I18nNamespace]: JoinKey<N, Extract<keyof LocaleDictionary[N], string>>;
}[I18nNamespace];

export type InterpolationParams = Record<string, string | number>;
