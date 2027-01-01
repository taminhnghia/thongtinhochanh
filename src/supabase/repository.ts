import type { EffectiveAuthRole, UserProfileRecord } from '../types/education';
import { getSupabaseClient } from './client';
import { getSupabaseAccessToken } from './auth';

/**
 * Fetches server-verified user role via `/api/auth/me` (never trusts client-side flags).
 * Falls back safely to 'learner' when unauthenticated or unreachable.
 */
export async function fetchServerVerifiedRole(): Promise<EffectiveAuthRole> {
  const token = await getSupabaseAccessToken();
  if (!token) {
    return { role: 'learner', managedInstitutionId: '', status: 'active' };
  }
  try {
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      return { role: 'learner', managedInstitutionId: '', status: 'active' };
    }
    const body = (await res.json()) as {
      role?: EffectiveAuthRole['role'];
      managedInstitutionId?: string;
      status?: 'active' | 'suspended';
      isBootstrappedAdmin?: boolean;
    };
    return {
      role: body.status === 'active' && body.role ? body.role : 'learner',
      managedInstitutionId: String(body.managedInstitutionId || ''),
      status: body.status === 'suspended' ? 'suspended' : 'active',
      isBootstrappedAdmin: Boolean(body.isBootstrappedAdmin),
    };
  } catch {
    return { role: 'learner', managedInstitutionId: '', status: 'active' };
  }
}

export async function claimPrimarySuperAdminBootstrap(): Promise<{
  ok: boolean;
  role?: string;
  error?: string;
}> {
  const token = await getSupabaseAccessToken();
  if (!token) return { ok: false, error: 'AUTHENTICATION_REQUIRED' };
  const res = await fetch('/api/auth/bootstrap-admin', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
  const body = (await res.json()) as { ok?: boolean; role?: string; error?: string };
  if (!res.ok) return { ok: false, error: body.error || 'BOOTSTRAP_FAILED' };
  return { ok: true, role: body.role };
}

export async function loadSupabaseUserProfile(uid: string): Promise<UserProfileRecord | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client
    .from('profiles')
    .select('id, display_name, email, photo_url, saved_course_ids, preferred_location_id')
    .eq('id', uid)
    .maybeSingle();
  if (error || !data) return null;
  return {
    uid: String(data.id),
    displayName: String(data.display_name || 'Học viên'),
    email: String(data.email || ''),
    photoURL: data.photo_url ? String(data.photo_url) : undefined,
    savedCourseIds: Array.isArray(data.saved_course_ids) ? data.saved_course_ids : [],
    preferredLocationId: String(data.preferred_location_id || ''),
  };
}

export async function updateSupabaseUserPreferences(
  uid: string,
  patch: { savedCourseIds?: string[]; preferredLocationId?: string; preferredLocale?: 'vi' | 'en' }
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };
  const payload: Record<string, unknown> = {};
  if (patch.savedCourseIds) payload.saved_course_ids = patch.savedCourseIds.slice(0, 100);
  if (typeof patch.preferredLocationId === 'string') {
    payload.preferred_location_id = patch.preferredLocationId.slice(0, 60);
  }
  if (patch.preferredLocale) payload.preferred_locale = patch.preferredLocale;

  const { error } = await client.from('profiles').update(payload).eq('id', uid);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function loadSupabasePublicCatalog(): Promise<{
  ok: boolean;
  institutions: Array<Record<string, unknown>>;
  courses: Array<Record<string, unknown>>;
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, institutions: [], courses: [], error: 'SUPABASE_NOT_CONFIGURED' };

  const [instRes, courseRes] = await Promise.all([
    client
      .from('institutions')
      .select('*')
      .eq('is_deleted', false)
      .eq('is_active', true)
      .limit(500),
    client
      .from('courses')
      .select('*')
      .eq('approval_status', 'approved')
      .eq('is_deleted', false)
      .eq('is_hidden', false)
      .limit(1000),
  ]);

  if (instRes.error || courseRes.error) {
    return {
      ok: false,
      institutions: [],
      courses: [],
      error: instRes.error?.message || courseRes.error?.message,
    };
  }
  return {
    ok: true,
    institutions: instRes.data || [],
    courses: courseRes.data || [],
  };
}

/**
 * Fetches publicly visible course reviews via zero-PII RPC (`list_public_course_reviews`),
 * never exposing reviewer `user_id` or `registration_id` to anonymous callers.
 */
export async function loadPublicCourseReviews(courseId: string): Promise<{
  ok: boolean;
  reviews: Array<{
    id: string;
    course_id: string;
    institution_id: string;
    rating: number;
    comment: string;
    verified_enrollment: boolean;
    partner_reply: string | null;
    replied_at: string | null;
    created_at: string;
    updated_at: string;
  }>;
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, reviews: [], error: 'SUPABASE_NOT_CONFIGURED' };
  const { data, error } = await client.rpc('list_public_course_reviews', { p_course_id: courseId });
  if (error) return { ok: false, reviews: [], error: error.message };
  return { ok: true, reviews: Array.isArray(data) ? data : [] };
}

