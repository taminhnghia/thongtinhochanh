/**
 * Unified Auth User contract shared across Supabase Auth and legacy Firebase Auth.
 * Allows dual-provider operation & zero-loss rollback without coupling UI to one SDK.
 */
export type AuthProviderKind = 'supabase' | 'firebase' | 'sandbox';

export interface AppAuthUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  emailVerified: boolean;
  provider: AuthProviderKind;
  isAnonymous?: boolean;
}
