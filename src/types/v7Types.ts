/**
 * V6.1–V7.0 Extended Domain Types (non-destructive companion to src/types/education.ts).
 */

import type { DataTrustTier, EducationCategoryId } from './education';

export type BookingKind = 'self_plan' | 'booking_request' | 'center_confirmed';

export interface EnhancedDrivingPracticeBooking {
  id: string;
  ownerUid?: string;
  licenseCode: string;
  date: string; // YYYY-MM-DD in Asia/Ho_Chi_Minh
  timeSlot: string;
  hours: number;
  centerName: string;
  instructorName?: string;
  vehicleLabel?: string;
  bookingKind: BookingKind;
  instructorNote?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAtIso: string;
  storageSource?: 'firestore' | 'uid_local_fallback' | 'guest_memory';
}

export type MarketplaceStageId =
  | 'discover'
  | 'compare'
  | 'consult'
  | 'enroll'
  | 'center_confirmed'
  | 'learning'
  | 'completed'
  | 'reviewed';

export type LearningDeliveryFormat =
  | 'online'
  | 'offline'
  | 'hybrid'
  | 'one_on_one'
  | 'group'
  | 'workshop'
  | 'hourly'
  | 'full_course'
  | 'corporate'
  | 'trial';

export interface MarketplaceTransitionLog {
  id: string;
  stage: MarketplaceStageId;
  actorLabel: string;
  atIso: string;
  note?: string;
}

export type AiCareerMode =
  | 'choose-career'
  | 'choose-course'
  | 'find-job'
  | 'promotion'
  | 'career-switch'
  | 'business'
  | 'global-work'
  | 'certification'
  | 'by-budget'
  | 'by-schedule';

export interface EducationRequestRecord {
  id: string;
  ownerUid: string;
  title: string;
  categoryId: EducationCategoryId;
  locationCity: string;
  wardOrArea?: string;
  deliveryFormat: LearningDeliveryFormat;
  budgetMaxVnd: number;
  preferredSchedule: string;
  learnerCount: number;
  description: string;
  contactConsentShared: boolean;
  contactHint?: string;
  status: 'open' | 'proposals_received' | 'closed' | 'flagged';
  createdAtIso: string;
  reportCount?: number;
}

export interface EducationProposalRecord {
  id: string;
  requestId: string;
  partnerId: string;
  partnerName: string;
  partnerVerified: boolean;
  courseTitle: string;
  tuitionVnd: number;
  extraFeesNote: string;
  scheduleText: string;
  durationText: string;
  certificateNote: string;
  message: string;
  status: 'submitted' | 'shortlisted' | 'declined' | 'reported';
  createdAtIso: string;
}

export interface PartnerOnboardingRecord {
  id: string;
  ownerUid: string;
  organizationName: string;
  partnerType:
    | 'school'
    | 'language_center'
    | 'driving_center'
    | 'vocational_school'
    | 'corporate_trainer'
    | 'instructor_tutor';
  taxCodeOrLicense: string;
  city: string;
  wardOrArea: string;
  contactEmail: string;
  contactPhone: string;
  verificationStatus: 'pending_review' | 'docs_requested' | 'verified' | 'rejected';
  sandboxPlanTier: 'partner_basic' | 'partner_pro' | 'partner_enterprise';
  createdAtIso: string;
}

export interface EcosystemAdapterDescriptor {
  id: 'viecai' | 'nexo-erp' | 'vinaoffice' | 'roar-coffee';
  name: string;
  domain: string;
  purpose: string;
  status: 'sandbox_ready' | 'not_connected';
  requiresUserConsent: true;
  featureFlagKey: string;
  fallbackBehavior: string;
  sharedFieldsOnConsent: string[];
}

export interface DynamicAcademyStat {
  label: string;
  value: string;
  trustTier: DataTrustTier;
}

export interface PartnerMonetizationTier {
  id: 'partner_basic' | 'partner_pro' | 'partner_enterprise';
  name: string;
  target: string;
  sandboxFeeNote: string;
  entitlements: string[];
  billingActive: false;
}
