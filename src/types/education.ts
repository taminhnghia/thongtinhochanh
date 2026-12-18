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

export type AppView = 'portal' | 'school' | 'storefront' | 'cms';

export type AppRole = 'super_admin' | 'editor' | 'school_manager' | 'learner';

export type ApprovalStatus = 'approved' | 'pending' | 'rejected';

export type RegistrationStatus = 'new' | 'contacted' | 'enrolled' | 'cancelled';

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  savedCourseIds: string[];
  preferredLocationId: string;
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
}

export interface CourseProgram {
  id: string;
  title: string;
  code: string;
  institutionId: string;
  categoryId: string;
  subcategory: string;
  programType: ProgramType;
  trainingSystem: TrainingSystem;
  certificateName: string;
  startDate: string; // YYYY-MM-DD
  scheduleText: string;
  timeSlot: TimeSlot;
  duration: string;
  tuitionVnd: number;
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
  mostViewed?: boolean;
  views: number;
  rating: number;
  seatsLeft: number;
  image?: string;
  postedDate: string;
  approvalStatus?: ApprovalStatus;
  createdBy?: string;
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

export interface CourseRegistration {
  id: string;
  courseId: string;
  courseTitle: string;
  institutionId: string;
  institutionName: string;
  learnerUid?: string;
  learnerName: string;
  phone: string;
  email: string;
  preferredSlot: string;
  note: string;
  status: RegistrationStatus;
  staffNote: string;
  createdAt: string;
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




