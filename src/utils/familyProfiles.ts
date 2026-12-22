import type {
  ApplicationShareSnapshot,
  ManagedChildProfile,
  ShareableProfileField,
} from '../types/education';

export const SHAREABLE_FIELD_LABELS: Record<ShareableProfileField, string> = {
  displayName: 'Họ và tên',
  birthYear: 'Năm sinh',
  educationLevel: 'Cấp học hiện tại',
  preferredDistrict: 'Khu vực mong muốn',
  phone: 'Số điện thoại liên hệ',
  email: 'Email liên hệ',
  transcriptSummary: 'Tóm tắt học bạ / bảng điểm',
  languageScore: 'Chứng chỉ ngoại ngữ',
};

/**
 * Create an immutable, consent-scoped application share snapshot for a single school/course.
 * - Strictly enforces parentUid ownership (rejects cross-parent access).
 * - Copies ONLY explicitly selected fields and documents.
 * - Sensitive documents always stay flagged allowAiProcessing: false.
 */
export function createApplicationShare(
  actorParentUid: string,
  profile: ManagedChildProfile,
  input: {
    id: string;
    institutionId: string;
    courseId: string;
    cohortId?: string;
    sharedFields: ShareableProfileField[];
    sharedDocumentIds: string[];
    consentVersion?: string;
    retentionDays?: number;
  },
  nowIso: string = new Date().toISOString()
): ApplicationShareSnapshot {
  if (!actorParentUid || profile.parentUid !== actorParentUid) {
    throw new Error('Không có quyền chia sẻ hồ sơ của phụ huynh/người dùng khác.');
  }
  if (!input.institutionId.trim() || !input.courseId.trim()) {
    throw new Error('Thiếu thông tin trường hoặc chương trình nhận hồ sơ.');
  }

  const uniqueFields = Array.from(new Set(input.sharedFields));
  const fieldSnapshot: Partial<Record<ShareableProfileField, string>> = {};
  for (const field of uniqueFields) {
    const raw = profile[field];
    if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
      fieldSnapshot[field] = String(raw).trim();
    }
  }

  const allowedDocIds = new Set(input.sharedDocumentIds);
  const documentSnapshot = profile.documents
    .filter((doc) => allowedDocIds.has(doc.id))
    .map((doc) => ({ id: doc.id, label: doc.label, kind: doc.kind }));

  const retentionDays = Math.max(7, Math.min(365, input.retentionDays ?? 90));
  const retentionUntilIso = new Date(
    Date.parse(nowIso) + retentionDays * 86_400_000
  ).toISOString();

  return {
    id: input.id,
    parentUid: actorParentUid,
    childProfileId: profile.id,
    institutionId: input.institutionId,
    courseId: input.courseId,
    cohortId: input.cohortId,
    sharedFields: uniqueFields,
    sharedDocumentIds: documentSnapshot.map((d) => d.id),
    fieldSnapshot,
    documentSnapshot,
    consentVersion: input.consentVersion || '2026-12-v5',
    status: 'active',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
    retentionUntilIso,
  };
}

/**
 * Revoke an existing share so the receiving institution immediately loses access
 * to the snapshot and document references.
 */
export function revokeApplicationShare(
  actorParentUid: string,
  share: ApplicationShareSnapshot,
  reason: string,
  nowIso: string = new Date().toISOString()
): ApplicationShareSnapshot {
  if (!actorParentUid || share.parentUid !== actorParentUid) {
    throw new Error('Không có quyền thu hồi chia sẻ hồ sơ của tài khoản khác.');
  }
  if (share.status === 'revoked') {
    return share;
  }
  return {
    ...share,
    status: 'revoked',
    revokeReason: reason.trim().slice(0, 240) || 'parent_revoked',
    updatedAtIso: nowIso,
  };
}

/**
 * Strict access filter: a school manager can ONLY view active shares targeted at their institutionId.
 * Revoked or cross-school shares NEVER leak fields or document references.
 */
export function getShareVisibleToSchool(
  share: ApplicationShareSnapshot,
  schoolInstitutionId: string
): ApplicationShareSnapshot | null {
  if (!schoolInstitutionId || share.institutionId !== schoolInstitutionId) {
    return null;
  }
  if (share.status === 'revoked' || share.status === 'withdrawn') {
    return null;
  }
  return share;
}

/** Strict parent isolation filter. */
export function filterProfilesOwnedByParent(
  profiles: ManagedChildProfile[],
  parentUid: string | null | undefined
): ManagedChildProfile[] {
  if (!parentUid) return [];
  return profiles.filter((p) => p.parentUid === parentUid);
}
