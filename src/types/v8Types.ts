/**
 * V7.1–V8.0 Connected Education Marketplace Types
 * Non-destructive extension to src/types/education.ts and src/types/v7Types.ts.
 */

import type { EducationCategoryId } from './education';
import type { LearningDeliveryFormat, PartnerMonetizationTier } from './v7Types';

export type StorageMode = 'connected' | 'sandbox';

export type DataSyncStatus = 'idle' | 'loading' | 'pending' | 'success' | 'failed' | 'offline';

export interface RepositoryResult<T> {
  ok: boolean;
  mode: StorageMode;
  status: DataSyncStatus;
  data: T;
  message: string;
  retryable?: boolean;
  errorCode?: string;
  requestId?: string;
  auditEventId?: string;
}

// =============================================================================
// V7.1/V7.2 Connected Partner Onboarding (12 Partner Types)
// =============================================================================
export type ExtendedPartnerType =
  | 'university'
  | 'college'
  | 'vocational_school'
  | 'language_center'
  | 'driving_center'
  | 'professional_center'
  | 'corporate_trainer'
  | 'independent_instructor'
  | 'tutor'
  | 'online_provider'
  | 'talent_center'
  | 'safety_trainer'
  // Legacy V7 keys retained for backward compatibility
  | 'school'
  | 'instructor_tutor';

export type PartnerApplicationStatus =
  | 'submitted'
  | 'pending_review'
  | 'docs_requested'
  | 'approved'
  | 'verified'
  | 'rejected'
  | 'workspace_active';

export interface PartnerApplicationHistoryEntry {
  atIso: string;
  actorUid: string;
  actorLabel: string;
  status: PartnerApplicationStatus;
  note: string;
}

export interface ConnectedPartnerApplication {
  id: string;
  applicationCode: string;
  ownerUid: string;
  organizationName: string;
  partnerType: ExtendedPartnerType;
  taxCodeOrLicense: string;
  city: string;
  wardOrArea: string;
  contactEmail: string;
  contactPhone: string;
  website?: string;
  description?: string;
  verificationStatus: PartnerApplicationStatus;
  sandboxPlanTier: PartnerMonetizationTier['id'];
  assignedReviewerUid?: string;
  assignedReviewerEmail?: string;
  reviewerNote?: string;
  linkedInstitutionId?: string;
  history: PartnerApplicationHistoryEntry[];
  createdAtIso: string;
  updatedAtIso: string;
  storageMode: StorageMode;
}

// =============================================================================
// V7.3 Education RFQ Marketplace (Public Metadata vs Private Contact Separation)
// =============================================================================
export type EducationRequestKind =
  | 'individual'
  | 'group'
  | 'corporate'
  | 'vocational'
  | 'driving'
  | 'tutor'
  | 'certification'
  | 'career_switch'
  | 'business_launch';

export interface EducationPublicRequest {
  id: string;
  requestCode: string;
  ownerUid: string;
  requestKind: EducationRequestKind;
  title: string;
  goal: string;
  categoryId: EducationCategoryId;
  locationCity: string;
  wardOrArea?: string;
  deliveryFormat: LearningDeliveryFormat;
  budgetMaxVnd: number;
  preferredSchedule: string;
  learnerCount: number;
  certificateRequirement?: string;
  description: string;
  /** Strictly boolean: indicates contact consent exists in segregated requestPrivateContacts */
  contactConsentShared: boolean;
  status: 'open' | 'proposals_received' | 'closed' | 'flagged';
  createdAtIso: string;
  updatedAtIso: string;
  reportCount?: number;
  storageMode: StorageMode;
}

export interface EducationPrivateContact {
  requestId: string;
  ownerUid: string;
  contactConsentShared: boolean;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  consentedPartnerIds: string[];
  updatedAtIso: string;
}

export type ProposalStatusV8 =
  | 'submitted'
  | 'shortlisted'
  | 'revision_requested'
  | 'accepted'
  | 'declined'
  | 'reported';

export interface EducationProposalV8 {
  id: string;
  requestId: string;
  requestOwnerUid: string;
  partnerId: string;
  partnerName: string;
  partnerUid: string;
  partnerVerified: boolean;
  courseTitle: string;
  tuitionVnd: number;
  extraFeesNote: string;
  scheduleText: string;
  durationText: string;
  discountNote?: string;
  termsNote?: string;
  validUntilIso: string;
  certificateNote: string;
  message: string;
  learnerFeedbackNote?: string;
  status: ProposalStatusV8;
  createdAtIso: string;
  updatedAtIso: string;
  storageMode: StorageMode;
}

// =============================================================================
// V7.3 Unified Education Booking Engine & Resource Locks
// =============================================================================
export type UnifiedBookingType =
  | 'consultation'
  | 'trial_class'
  | 'individual_class'
  | 'group_class'
  | 'driving_practice'
  | 'vocational_practice'
  | 'workshop'
  | 'campus_visit'
  | 'entrance_interview'
  | 'aptitude_test';

export type BookingResourceType =
  | 'instructor'
  | 'teacher'
  | 'classroom'
  | 'practice_lab'
  | 'driving_vehicle'
  | 'equipment'
  | 'seat_pool';

export type UnifiedBookingStatus =
  | 'requested'
  | 'confirmed'
  | 'rescheduled'
  | 'cancelled'
  | 'completed';

export interface EducationBookingRecord {
  id: string;
  bookingCode: string;
  ownerUid: string;
  institutionId: string;
  institutionName: string;
  courseId?: string;
  bookingType: UnifiedBookingType;
  resourceType: BookingResourceType;
  resourceId: string;
  resourceLabel: string;
  date: string; // YYYY-MM-DD in Asia/Ho_Chi_Minh
  timeSlot: string;
  seatsRequested: number;
  status: UnifiedBookingStatus;
  note: string;
  staffConfirmationNote?: string;
  resourceVerified: boolean;
  createdAtIso: string;
  updatedAtIso: string;
  storageMode: StorageMode;
}

// =============================================================================
// V7.2 Partner Workspace CRM 9-Stage Pipeline
// =============================================================================
export type PartnerCrmStage =
  | 'new_lead'
  | 'contacted'
  | 'qualified'
  | 'consultation'
  | 'trial_class'
  | 'application'
  | 'enrollment'
  | 'learning'
  | 'completed';

// =============================================================================
// V7.4 Learning Wallet (Sandbox Planning Tool Only — No E-Wallet / Real Money)
// =============================================================================
export type WalletEntryType =
  | 'tuition_planned'
  | 'materials'
  | 'exam_fee'
  | 'travel'
  | 'practice_fee'
  | 'scholarship_offset'
  | 'employer_support'
  | 'actual_spent';

export interface LearningWalletEntry {
  id: string;
  ownerUid: string;
  title: string;
  entryType: WalletEntryType;
  amountVnd: number;
  dueDate?: string;
  courseRef?: string;
  paidStatus: 'planned' | 'scheduled' | 'recorded_paid';
  note?: string;
  createdAtIso: string;
  updatedAtIso: string;
}

// =============================================================================
// V7.5 Data Center Governance & Quality Statuses
// =============================================================================
export type DataGovernanceStatus =
  | 'reference'
  | 'draft'
  | 'pending_verification'
  | 'verified'
  | 'published'
  | 'expired'
  | 'archived';

export interface CsvImportPreviewRow {
  rowIndex: number;
  raw: Record<string, string>;
  mappedTitle: string;
  mappedInstitution: string;
  mappedTuition: string;
  mappedStartDate: string;
  issues: string[];
  duplicateOfId?: string;
}

// =============================================================================
// V7.5 Skill Graph Model
// =============================================================================
export interface SkillGraphLink {
  id: string;
  occupation: string;
  competencies: string[];
  skills: string[];
  courseKeywords: string[];
  certificateHints: string[];
  careerOpportunities: string[];
  assumptionsNote: string;
  trustTier: 'verified' | 'reference' | 'estimated';
}

// =============================================================================
// V7.5 Commercial Activation Center (ALL Billing Flags Default FALSE)
// =============================================================================
export interface CommercialFeatureFlags {
  livePaymentsEnabled: false;
  subscriptionBillingEnabled: false;
  commissionEnabled: false;
  leadBillingEnabled: false;
  premiumListingEnabled: false;
  partnerAdsEnabled: false;
  aiPremiumEnabled: false;
  corporateBillingEnabled: false;
  sandboxPricingConfig: {
    partner_basic: { monthlyVndRef: number; leadFeeVndRef: number; commissionPctRef: number };
    partner_pro: { monthlyVndRef: number; leadFeeVndRef: number; commissionPctRef: number };
    partner_enterprise: { monthlyVndRef: number; leadFeeVndRef: number; commissionPctRef: number };
  };
  updatedAtIso: string;
  note: string;
}

export interface OpportunityItem {
  id: string;
  kind: 'scholarship' | 'tuition_support' | 'promo' | 'open_day' | 'career_fair' | 'workshop' | 'trial_class';
  title: string;
  organizer: string;
  deadlineIso: string;
  eligibility: string;
  sourceLabel: string;
  trustTier: 'verified' | 'reference';
  linkUrl?: string;
}
