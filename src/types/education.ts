export type ProgramType = 'chung-chi' | 'chuyen-de' | 'he-dao-tao' | 'ky-nang';

export type TrainingSystem =
  | 'Sau Đại học'
  | 'Đại học - Cao đẳng'
  | 'Trung cấp'
  | 'Chứng chỉ quốc tế'
  | 'Chứng chỉ nghề'
  | 'Khóa chuyên đề'
  | 'Bồi dưỡng kỹ năng';

export type TimeSlot = 'Sáng' | 'Chiều' | 'Tối' | 'Cuối tuần' | 'Linh hoạt';

export type ActiveSection =
  | 'home'
  | 'events'
  | 'career'
  | 'knowledge'
  | 'categories'
  | 'schedule'
  | 'institutions'
  | 'guide';

export type AppView =
  | 'portal'
  | 'school'
  | 'storefront'
  | 'cms'
  | 'program'
  | 'cohort'
  | 'driving'
  | 'vocational'
  | 'professional'
  | 'certifications'
  | 'ai-navigator'
  | 'passport'
  | 'partner-portal'
  | 'requests'
  | 'language'
  | 'digital'
  | 'corporate'
  | 'not-found';

export type AppRole =
  | 'super_admin'
  | 'editor'
  | 'school_manager'
  | 'counselor'
  | 'parent'
  | 'learner';

export type ApprovalStatus = 'approved' | 'pending' | 'rejected' | 'draft' | 'expired' | 'flagged';

export type RegistrationStatus =
  | 'new'
  | 'assigned'
  | 'contacted'
  | 'scheduled'
  | 'submitted'
  | 'needs_docs'
  | 'reviewing'
  | 'enrolled'
  | 'rejected'
  | 'withdrawn'
  | 'transferred'
  | 'cancelled';

export type RegistrationIntent =
  | 'consult'
  | 'callback'
  | 'trial'
  | 'visit'
  | 'hold'
  | 'application'
  | 'enroll'
  | 'waitlist';

export type EducationLevel =
  | 'mam-non'
  | 'tieu-hoc'
  | 'thcs'
  | 'thpt'
  | 'gdtx'
  | 'so-cap'
  | 'trung-cap'
  | 'cao-dang'
  | 'dai-hoc'
  | 'sau-dai-hoc'
  | 'ngan-han'
  | 'chung-chi'
  | 'du-hoc'
  | 'doanh-nghiep';

export type DataSource =
  | 'firestore'
  | 'editorial_seed'
  | 'partner_import'
  | 'demo';

export type VerificationStatus = 'verified' | 'pending' | 'unverified' | 'expired';

export type CatalogLoadState = 'idle' | 'loading' | 'ready' | 'empty' | 'cached' | 'error';

export interface VerifiedOutcomeMetadata {
  source: string;
  sampleSize: number;
  period: string;
  method: string;
  publishConsent: boolean;
  completionRate: number;
  instructorRating: number;
  facilityRating: number;
  salaryBeforeM: number;
  salaryAfterM: number;
  highlightQuote?: string;
  alumniName?: string;
  alumniRoleAfter?: string;
}

export interface InstitutionBranch {
  id: string;
  institutionId: string;
  name: string;
  address: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  isActive: boolean;
}

export interface ProgramDefinition {
  id: string;
  institutionId: string;
  title: string;
  code: string;
  educationLevel: EducationLevel;
  programType: ProgramType;
  trainingSystem: TrainingSystem;
  categoryId: string;
  subcategory: string;
  certificateName: string;
  summary: string;
  approvalStatus: ApprovalStatus;
  isDemo?: boolean;
  isDeleted?: boolean;
}

export interface CohortRecord {
  id: string;
  programId: string;
  institutionId: string;
  branchId?: string;
  legacyCourseId?: string;
  label: string;
  startDate: string; // YYYY-MM-DD (Asia/Ho_Chi_Minh)
  openAt?: string; // UTC ISO
  closeAt?: string; // UTC ISO
  isContinuous?: boolean;
  isPaused?: boolean;
  isHidden?: boolean;
  isDeleted?: boolean;
  isDemo?: boolean;
  waitlistEnabled?: boolean;
  capacity?: number | null;
  activeHoldCount?: number;
  confirmedCount?: number;
  approvalStatus: ApprovalStatus;
}

export interface ClassSessionRecord {
  id: string;
  cohortId: string;
  programId: string;
  institutionId: string;
  branchId?: string;
  scheduleText: string;
  timeSlot: TimeSlot;
  isOnline?: boolean;
  isActive: boolean;
}

export interface LearnerChildProfile {
  id: string;
  displayName: string;
  educationLevel: EducationLevel;
  preferredDistrict?: string;
  note?: string;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  savedCourseIds: string[];
  preferredLocationId: string;
  childrenProfiles?: LearnerChildProfile[];
}

export interface UserRoleRecord {
  uid: string;
  email: string;
  displayName: string;
  role: AppRole;
  managedInstitutionId: string;
  status: 'active' | 'suspended';
  updatedBy: string;
  updatedAtText?: string;
}

export interface EffectiveAuthRole {
  role: AppRole;
  managedInstitutionId: string;
  status: 'active' | 'suspended';
  isBootstrappedAdmin?: boolean;
}

export interface LearnerLocation {
  id: string;
  label: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  isUserSelected?: boolean;
}

export interface CategoryGroup {
  id: string;
  name: string;
  description: string;
  subcategories: string[];
}

export interface Institution {
  id: string;
  name: string;
  shortName: string;
  monogram: string;
  emblemAccent: string;
  type: 'Đại học công lập' | 'Cao đẳng chuyên ngành' | 'Trung tâm đào tạo' | 'Học viện nghề';
  address: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  hotline: string;
  accreditation: string;
  systemsOffered: TrainingSystem[];
  description: string;
  admissionBanner?: string;
  scholarshipNote?: string;
  website?: string;
  logoUrl?: string;
  campusImage?: string;
  verified?: boolean;
  verificationStatus?: VerificationStatus;
  verificationRecordId?: string;
  sourceUrl?: string;
  lastVerifiedAt?: string;
  nameVi?: string;
  nameEn?: string;
  descriptionVi?: string;
  descriptionEn?: string;
  dataSource?: DataSource;
  isActive?: boolean;
  isDemo?: boolean;
  isDeleted?: boolean;
  branches?: InstitutionBranch[];
}

export interface CourseProgram {
  id: string;
  title: string;
  code: string;
  institutionId: string;
  programId?: string;
  cohortId?: string;
  branchId?: string;
  classCount?: number;
  educationLevel?: EducationLevel;
  categoryId: string;
  subcategory: string;
  programType: ProgramType;
  trainingSystem: TrainingSystem;
  certificateName: string;
  startDate: string; // YYYY-MM-DD
  openAt?: string; // UTC ISO (legacy compatible)
  closeAt?: string; // UTC ISO (legacy compatible)
  openAtMs?: number | null; // Epoch ms parsed from trusted Timestamp or verified ISO
  closeAtMs?: number | null; // Epoch ms parsed from trusted Timestamp or verified ISO
  isContinuous?: boolean;
  windowConfirmed?: boolean;
  windowEvidenceNote?: string;
  officialSourceUrl?: string;
  windowVerifiedBy?: string;
  windowVerifiedAtIso?: string;
  dataUpdatedAtIso?: string;
  feeRefundPolicy?: string;
  extraFeesNote?: string;
  instructorSummary?: string;
  outcomeSummary?: string;
  isPaused?: boolean;
  isHidden?: boolean;
  isDeleted?: boolean;
  isDemo?: boolean;
  waitlistEnabled?: boolean;
  scheduleText: string;
  timeSlot: TimeSlot;
  duration: string;
  tuitionVnd: number;
  tuitionKnown?: boolean;
  feeConfirmed?: boolean;
  tuitionNote?: string;
  targetAudience: string;
  summary: string;
  modules: string[];
  campusName: string;
  address: string;
  district: string;
  city: string;
  lat: number;
  lng: number;
  isOnline?: boolean;
  featured?: boolean;
  isSponsored?: boolean;
  mostViewed?: boolean;
  views: number;
  viewEventCount?: number;
  rating: number;
  reviewCount?: number;
  seatsLeft: number;
  capacity?: number | null;
  activeHoldCount?: number;
  confirmedCount?: number;
  image?: string;
  postedDate: string;
  approvalStatus?: ApprovalStatus;
  rejectionReason?: string;
  dataSource?: DataSource;
  verificationStatus?: VerificationStatus;
  verificationRecordId?: string;
  sourceUrl?: string;
  lastVerifiedAt?: string;
  titleVi?: string;
  titleEn?: string;
  summaryVi?: string;
  summaryEn?: string;
  descriptionVi?: string;
  descriptionEn?: string;
  verifiedOutcome?: VerifiedOutcomeMetadata;
  createdBy?: string;
  updatedAtIso?: string;
}

export interface AdmissionNews {
  id: string;
  index: string;
  title: string;
  date: string;
  category: string;
  summary: string;
  body: string[];
  relatedCategoryId?: string;
}

export interface ClassifiedNotice {
  id: string;
  kicker: string;
  headline: string;
  subline: string;
  organizer: string;
  deadline: string;
  venue: string;
  highlightMetric: string;
  filterProgramType?: ProgramType;
  filterCategoryId?: string;
  accentStyle: 'crimson' | 'cobalt' | 'ink' | 'warm';
  details: string[];
}

export interface EditorialPostRecord {
  id: string;
  kind: 'news' | 'classified';
  title: string;
  category: string;
  summary: string;
  body: string[];
  organizer?: string;
  deadline?: string;
  venue?: string;
  highlightMetric?: string;
  relatedCategoryId?: string;
  date: string;
  createdBy: string;
}

export interface CareerArticle {
  id: string;
  title: string;
  author: string;
  date: string;
  readTime: string;
  excerpt: string;
  image?: string;
  paragraphs: string[];
  takeaways: string[];
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PollData {
  question: string;
  options: PollOption[];
}

export interface RegistrationStatusHistoryEntry {
  status: RegistrationStatus;
  changedBy: string;
  changedAtIso: string;
  reason?: string;
}

export interface CourseRegistration {
  id: string;
  courseId: string;
  programId?: string;
  cohortId?: string;
  courseTitle: string;
  institutionId: string;
  institutionName: string;
  recipientInstitutionId?: string;
  learnerUid?: string;
  learnerName: string;
  phone: string;
  email: string;
  preferredSlot: string;
  intent?: RegistrationIntent;
  trialMode?: string;
  callbackSlot?: string;
  voucherId?: string;
  voucherCode?: string;
  consentVersion?: string;
  idempotencyKey?: string;
  seatHeld?: boolean;
  assigneeUid?: string;
  responseDueAt?: string;
  statusHistory?: RegistrationStatusHistoryEntry[];
  note: string;
  status: RegistrationStatus;
  /** Deprecated on learner-readable docs: internal notes now live in registrationInternalNotes */
  staffNote: string;
  childProfileId?: string;
  applicationShareId?: string;
  createdAt: string;
  updatedAtIso?: string;
  persistenceMode?: 'firestore' | 'local_legacy';
}

export interface RegistrationInternalNote {
  registrationId: string;
  institutionId: string;
  staffNote: string;
  updatedBy: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  entityType: 'course' | 'institution' | 'registration' | 'role' | 'editorial';
  entityId: string;
  action: string;
  actorUid: string;
  actorRole: AppRole;
  institutionId?: string;
  reason?: string;
  createdAtIso: string;
}

export interface CourseReviewRecord {
  id: string;
  courseId: string;
  institutionId: string;
  authorUid: string;
  authorName: string;
  kind: 'review' | 'question';
  rating: number;
  comment: string;
  officialReply: string;
  repliedBy: string;
  createdAt: string;
}

export interface CareerRoadmapStage {
  stageNumber: number;
  title: string;
  duration: string;
  durationMonths?: number;
  objective: string;
  skillsGained: string[];
  courseIds: string[];
  matchKeywords?: string[];
  fallbackCategoryId: string;
}

export interface CareerRoadmap {
  id: string;
  fromRole: string;
  toRole: string;
  industry: string;
  headline: string;
  summary: string;
  currentSalaryM: string;
  targetSalaryM: string;
  baseCurrentMinM?: number;
  baseCurrentMaxM?: number;
  baseTargetMinM?: number;
  baseTargetMaxM?: number;
  salaryJumpPercent: string;
  marketDemandTag: string;
  hiringVolumeNote: string;
  estimatedMonths: string;
  estimatedBudgetVnd: number;
  roiPaybackNote: string;
  matchKeywords?: string[];
  recommendedCategoryIds?: string[];
  transferableSkills: string[];
  missingSkills: { name: string; priority: 'Bắt buộc' | 'Tăng lợi thế' }[];
  stages: CareerRoadmapStage[];
}

export interface MarketSalaryRole {
  id: string;
  roleTitle: string;
  industry: string;
  juniorSalaryM: string;
  midSalaryM: string;
  managerSalaryM: string;
  juniorRangeM?: [number, number];
  midRangeM?: [number, number];
  managerRangeM?: [number, number];
  demandGrowth: string;
  demandLevel: 'Rất cao' | 'Cao' | 'Ổn định';
  openJobsEstimate: string;
  openJobsCount?: number;
  topSkills: string[];
  matchKeywords?: string[];
  recommendedCategoryId: string;
  relatedRoadmapId?: string;
}

export interface LiveJobOpening {
  id: string;
  title: string;
  company: string;
  companySector: string;
  industry: string;
  city: 'TP.HCM' | 'Hà Nội' | 'Đà Nẵng' | 'Cần Thơ' | 'Remote';
  workMode: 'Tại văn phòng' | 'Hybrid' | 'Remote';
  level: 'Junior (0–2 năm)' | 'Mid (2–5 năm)' | 'Senior / Quản lý';
  salaryMinM: number;
  salaryMaxM: number;
  openSlots: number;
  postedDaysAgo: number;
  urgent?: boolean;
  requiredSkills: string[];
  preferredCertificates: string[];
  matchKeywords: string[];
  recommendedCategoryIds: string[];
  relatedRoadmapId?: string;
}

export interface KnowledgeGuide {
  id: string;
  track: string;
  title: string;
  readTime: string;
  level: 'Nền tảng' | 'Thực chiến' | 'Quản lý';
  summary: string;
  keySkills: string[];
  sections: { heading: string; content: string }[];
  checklist: string[];
  relatedCategoryId: string;
}

export interface CertificateRecord {
  code: string;
  holderName: string;
  courseTitle: string;
  institutionShortName: string;
  issueDate: string;
  grade: string;
  status: 'Hợp lệ' | 'Đã cấp lại';
}

export type OnlineEventCategory = 'webinar' | 'trial-class' | 'online-course' | 'workshop';

export interface OnlineEventItem {
  id: string;
  title: string;
  category: OnlineEventCategory;
  institutionId: string;
  institutionName: string;
  speakerName: string;
  speakerRole: string;
  date: string; // YYYY-MM-DD
  timeRange: string;
  platform: 'Phòng Live TTHH' | 'Zoom Live' | 'Google Meet';
  feeVnd: number;
  seatsLeft: number;
  registeredCount: number;
  isLiveNow?: boolean;
  summary: string;
  agenda: string[];
  relatedCategoryId: string;
}

export interface EventRegistrationRecord {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  timeRange: string;
  ticketCode: string;
  attendeeName: string;
  phone: string;
  email: string;
  registeredAt: string;
}

export interface PlacementQuestion {
  id: string;
  prompt: string;
  options: { label: string; score: number }[];
}

export interface PlacementTrack {
  id: string;
  title: string;
  subtitle: string;
  durationText: string;
  relatedCategoryId: string;
  questions: PlacementQuestion[];
  levels: {
    minScore: number;
    maxScore: number;
    levelLabel: string;
    summary: string;
    recommendedKeywords: string[];
  }[];
}

export interface VoucherCampaign {
  id: string;
  code: string;
  institutionId: string;
  institutionName: string;
  title: string;
  type: 'early-bird' | 'group' | 'scholarship' | 'b2b';
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
}

export interface AlumniOutcomeStats {
  completionRate: number;
  instructorRating: number;
  facilityRating: number;
  salaryBeforeM: number;
  salaryAfterM: number;
  verifiedCount: number;
  highlightQuote: string;
  alumniName: string;
  alumniRoleAfter: string;
}

export interface SchoolQuestionRecord {
  id: string;
  institutionId: string;
  authorName: string;
  question: string;
  reply?: string;
  repliedAt?: string;
  createdAt: string;
}

export interface CampusVisitBooking {
  id: string;
  institutionId: string;
  institutionName: string;
  visitorName: string;
  phone: string;
  visitDate: string;
  mode: 'Trực tiếp tại cơ sở' | 'Tư vấn Video Online 1-1';
  note: string;
  bookingCode: string;
  createdAt: string;
}

export interface FlashSeatDeal {
  id: string;
  courseId: string;
  institutionId: string;
  institutionName: string;
  courseTitle: string;
  categoryLabel: string;
  dealType: 'scholarship' | 'urgent-open' | 'weekend';
  scholarshipSponsor: string;
  originalTuitionVnd: number;
  flashTuitionVnd: number;
  discountPercent: number;
  seatsRemaining: number;
  totalFlashSeats: number;
  endsAtIso: string;
  campusLabel: string;
  startDate: string;
}

export interface FlashSeatClaimRecord {
  id: string;
  dealId: string;
  courseTitle: string;
  institutionName: string;
  learnerName: string;
  phone: string;
  voucherCode: string;
  flashTuitionVnd: number;
  claimedAt: string;
}

export interface B2BTrainingRequest {
  id: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  topicId: string;
  topicTitle: string;
  headcount: number;
  durationDays: number;
  format:
    | 'Tại doanh nghiệp (In-house)'
    | 'Trực tuyến tương tác (Online Live)'
    | 'Kết hợp (Hybrid)';
  city: string;
  selectedInstitutionIds: string[];
  selectedInstitutionNames: string[];
  estimatedTotalVnd: number;
  note: string;
  status: 'Mới tiếp nhận' | 'Đang gửi báo giá' | 'Đã chốt lịch';
  createdAt: string;
}

export interface AffiliateReferralRecord {
  id: string;
  learnerName: string;
  courseTitle: string;
  institutionName: string;
  tuitionVnd: number;
  commissionVnd: number;
  status: 'Đang tư vấn' | 'Đã nhập học' | 'Đã đối soát';
  referredAt: string;
}

export interface AffiliatePayoutRecord {
  id: string;
  amountVnd: number;
  bankInfo: string;
  status: 'Đang xử lý' | 'Đã chuyển khoản';
  requestedAt: string;
}

export interface AffiliatePartnerProfile {
  code: string;
  partnerName: string;
  phone: string;
  bankAccount: string;
  clicks: number;
  referrals: AffiliateReferralRecord[];
  payouts: AffiliatePayoutRecord[];
}

export interface LmsClassSession {
  id: string;
  sessionNumber: number;
  date: string;
  topic: string;
  checkInCode: string;
  attended: boolean;
  attendedAt?: string;
  materialTitle: string;
  materialSummary: string;
  assignmentTitle: string;
  assignmentDone: boolean;
}

export interface LmsEnrollmentState {
  id: string;
  courseId: string;
  courseTitle: string;
  institutionId: string;
  institutionShortName: string;
  instructorName: string;
  scheduleText: string;
  learnerName: string;
  sessions: LmsClassSession[];
  certificateIssuedCode?: string;
}

export type PartnerPlanTier = 'free' | 'pro' | 'business' | 'enterprise';

export interface PartnerPlanEntitlement {
  tier: PartnerPlanTier;
  label: string;
  maxPrograms: number;
  maxBranches: number;
  maxCounselors: number;
  analyticsEnabled: boolean;
  qrEnabled: boolean;
  campaignsEnabled: boolean;
  apiAccess: boolean;
  note: string;
}

export interface PartnerSubscriptionRecord {
  institutionId: string;
  tier: PartnerPlanTier;
  status: 'active' | 'sandbox' | 'grace';
  updatedAtIso: string;
  updatedBy: string;
  billingActive: false; // Never auto-charge existing schools
}

export type ShareableProfileField =
  | 'displayName'
  | 'birthYear'
  | 'educationLevel'
  | 'preferredDistrict'
  | 'phone'
  | 'email'
  | 'transcriptSummary'
  | 'languageScore';

export interface ApplicationDocumentRef {
  id: string;
  label: string;
  kind: 'transcript' | 'certificate' | 'id_copy' | 'portfolio' | 'other';
  sensitive: boolean;
  allowAiProcessing: false; // Sensitive docs MUST NOT be sent to AI by default
  uploadedAtIso: string;
}

export interface ManagedChildProfile {
  id: string;
  parentUid: string;
  displayName: string;
  birthYear?: number;
  educationLevel: EducationLevel;
  preferredDistrict?: string;
  phone?: string;
  email?: string;
  transcriptSummary?: string;
  languageScore?: string;
  documents: ApplicationDocumentRef[];
  createdAtIso: string;
  updatedAtIso: string;
}

export interface ApplicationShareSnapshot {
  id: string;
  parentUid: string;
  childProfileId: string;
  institutionId: string;
  courseId: string;
  cohortId?: string;
  sharedFields: ShareableProfileField[];
  sharedDocumentIds: string[];
  /** Immutable snapshot of only the explicitly consented fields at submission time */
  fieldSnapshot: Partial<Record<ShareableProfileField, string>>;
  documentSnapshot: Array<{ id: string; label: string; kind: ApplicationDocumentRef['kind'] }>;
  consentVersion: string;
  status: 'active' | 'needs_docs' | 'withdrawn' | 'revoked';
  createdAtIso: string;
  updatedAtIso: string;
  retentionUntilIso?: string;
  revokeReason?: string;
}

/* ============================================================================
   HỌC HÀNH ASIA V6.0 — MASTER ECOSYSTEM ENTITIES (Non-destructive extension)
   ============================================================================ */

export type DataTrustTier =
  | 'verified'
  | 'partner_submitted'
  | 'editorial_reference'
  | 'demo'
  | 'pending_review'
  | 'expired'
  | 'archived';

export type EducationCategoryId =
  | 'HH01'
  | 'HH02'
  | 'HH03'
  | 'HH04'
  | 'HH05'
  | 'HH06'
  | 'HH07'
  | 'HH08'
  | 'HH09'
  | 'HH10'
  | 'HH11'
  | 'HH12'
  | 'HH13'
  | 'HH14'
  | 'HH15'
  | 'HH16'
  | string;

export interface EducationCategoryRecord {
  id: EducationCategoryId;
  slug: string;
  name: string;
  nameEn: string;
  group: 'academic' | 'practical' | 'career' | 'lifelong' | 'global';
  description: string;
  subcategories: string[];
  dynamicAttributes: string[];
  filterKeys: string[];
  routeTarget: AppView;
  defaultEducationLevel?: EducationLevel;
  searchKeyword?: string;
  trustTier: DataTrustTier;
  isActive: boolean;
  sortOrder: number;
}

export interface LearnerIntentShortcut {
  id: string;
  label: string;
  labelEn: string;
  sublabel: string;
  targetView: AppView;
  categoryId: EducationCategoryId;
  educationLevel?: EducationLevel;
  searchKeyword?: string;
}

export interface TuitionComponent {
  id: string;
  label: string;
  amountVnd: number;
  isRequired: boolean;
  isRefundable?: boolean;
  note?: string;
}

export interface DrivingLicenseClass {
  code: string;
  vehicleGroup: 'Xe máy' | 'Ô tô' | 'Nâng hạng / Xe tải';
  label: string;
  scopeSummary: string;
  minAge: number;
  typicalHoursTheory: number;
  typicalHoursPractice: number;
  isUpgrade: boolean;
  tuitionRefMinVnd: number;
  tuitionRefMaxVnd: number;
  extraFeesRefVnd: Array<{ label: string; estimateVnd: number }>;
  requiredDocuments: string[];
  regulationRef: string;
  version: string;
  effectiveDate: string;
  approvalStatus: ApprovalStatus;
  trustTier: DataTrustTier;
}

export interface DrivingQuestionItem {
  id: string;
  category: string;
  licenseScope: string[];
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: string;
  version: string;
  effectiveDate: string;
  approvalStatus: ApprovalStatus;
}

export interface DrivingSimulationScenario {
  id: string;
  title: string;
  environment: string;
  hazardSummary: string;
  durationSec: number;
  optimalWindowStartSec: number;
  optimalWindowEndSec: number;
  safetyTip: string;
  source: string;
  version: string;
}

export interface DrivingBookingHistoryEntry {
  atIso: string;
  actorUid: string;
  status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
  note?: string;
}

export interface DrivingPracticeBooking {
  id: string;
  licenseCode: string;
  date: string;
  timeSlot: string;
  hours: number;
  centerName: string;
  institutionId?: string;
  linkedBookingId?: string;
  instructorName?: string;
  vehicleLabel?: string;
  bookingKind?: 'self_plan' | 'booking_request' | 'center_confirmed';
  instructorNote?: string;
  status: 'scheduled' | 'cancel_requested' | 'completed' | 'cancelled';
  cancelRequestedByUid?: string;
  cancelRequestedAtIso?: string;
  handledByUid?: string;
  handledAtIso?: string;
  statusHistory?: DrivingBookingHistoryEntry[];
  createdAtIso: string;
}

export interface VocationalTrack {
  id: string;
  name: string;
  group: string;
  outcomeSkills: string[];
  practiceDuration: string;
  equipment: string;
  tuitionRefMinVnd: number;
  tuitionRefMaxVnd: number;
  durationText: string;
  certificateType: string;
  careerOutlook: string;
  entryRequirements: string;
  trustTier: DataTrustTier;
}

export type ProfessionalLegalTier =
  | 'ky-nang'
  | 'chung-nhan-hoan-thanh'
  | 'chung-chi-chuyen-mon'
  | 'chung-chi-hanh-nghe';

export interface ProfessionalTrack {
  id: string;
  name: string;
  legalTier: ProfessionalLegalTier;
  legalTierLabel: string;
  summary: string;
  targetAudience: string;
  durationText: string;
  tuitionRefRange: string;
  regulatoryNote: string;
  skills: string[];
}

export interface CertificationCatalogItem {
  id: string;
  name: string;
  issuer: string;
  issuerCategory: 'quoc-te' | 'quoc-gia' | 'chuyen-nganh';
  prerequisites: string;
  validityText: string;
  renewalRule: string;
  scopeOfUse: string;
  upcomingExamWindow: string;
  officialVerifyNote: string;
  trustTier: DataTrustTier;
}

export interface MonetizationFlagItem {
  enabled: boolean;
  label: string;
  sandboxReady: boolean;
}

export interface MonetizationFeatureFlags {
  environment: 'vercel_sandbox' | 'staging' | 'production';
  livePaymentsEnabled: false;
  commission: MonetizationFlagItem;
  leadFee: MonetizationFlagItem;
  partnerSubscription: MonetizationFlagItem;
  sponsoredListing: MonetizationFlagItem;
  premiumLearning: MonetizationFlagItem;
  examPracticeSub: MonetizationFlagItem;
  corporateTraining: MonetizationFlagItem;
  educationSaas: MonetizationFlagItem;
  affiliateReferral: MonetizationFlagItem;
}

export interface IntegrationAdapterStatus {
  id: 'viecai' | 'nexo-erp' | 'vinaoffice' | 'roar-coffee';
  name: string;
  purpose: string;
  status: 'sandbox_ready' | 'not_connected';
  requiresUserConsent: true;
  note: string;
}

export interface LearningRoadmapStep {
  order: number;
  stage: 'goal' | 'course' | 'skill' | 'certification' | 'practice' | 'career' | 'advancement';
  stageLabel: string;
  title: string;
  detail: string;
  estimatedDuration: string;
  verificationStatus: 'verified' | 'reference' | 'outdated_or_unverified';
}

export interface LearningNavigatorPlan {
  mode?: 'ai_live' | 'rule_based_fallback';
  aiAvailable?: boolean;
  summary: string;
  dataBasisNote: string;
  estimatedCostNote?: string;
  steps: LearningRoadmapStep[];
  suggestedCourseIds: string[];
}

