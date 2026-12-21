/**
 * UID-scoped client storage helpers so personal data never leaks between
 * accounts (A -> B on the same device) or from an unauthenticated guest session
 * to a newly signed-in user.
 */

export function scopedStorageKey(baseKey: string, uid: string | null | undefined): string | null {
  if (!uid || typeof uid !== 'string') return null;
  const cleanUid = uid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanUid) return null;
  return `${baseKey}::uid::${cleanUid}`;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function readScopedStorage<T>(
  storage: StorageLike | null | undefined,
  baseKey: string,
  uid: string | null | undefined,
  fallback: T
): T {
  const key = scopedStorageKey(baseKey, uid);
  if (!storage || !key) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeScopedStorage<T>(
  storage: StorageLike | null | undefined,
  baseKey: string,
  uid: string | null | undefined,
  value: T
): boolean {
  const key = scopedStorageKey(baseKey, uid);
  if (!storage || !key) return false;
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function clearScopedStorageKeys(
  storage: StorageLike | null | undefined,
  baseKeys: string[],
  uid: string | null | undefined
): void {
  if (!storage) return;
  for (const base of baseKeys) {
    const key = scopedStorageKey(base, uid);
    if (key) {
      try {
        storage.removeItem(key);
      } catch {
        // ignore storage errors
      }
    }
  }
}
