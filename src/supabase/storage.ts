import { getSupabaseClient } from './client';

export type SupabaseBucketId =
  | 'public-catalog'
  | 'course-media'
  | 'partner-documents'
  | 'learner-private';

const BUCKET_LIMITS: Record<
  SupabaseBucketId,
  { maxBytes: number; allowedMimeTypes: string[]; isPublic: boolean }
> = {
  'public-catalog': {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'],
    isPublic: true,
  },
  'course-media': {
    maxBytes: 5 * 1024 * 1024,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    isPublic: true,
  },
  'partner-documents': {
    maxBytes: 10 * 1024 * 1024,
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    isPublic: false,
  },
  'learner-private': {
    maxBytes: 10 * 1024 * 1024,
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    isPublic: false,
  },
};

/** Blocks path traversal and normalizes object keys safely inside a tenant/user folder. */
export function buildSafeStoragePath(ownerOrTenantFolder: string, originalFileName: string): string {
  const safeFolder = ownerOrTenantFolder
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 80);
  if (!safeFolder) throw new Error('INVALID_STORAGE_FOLDER');

  const dotIdx = originalFileName.lastIndexOf('.');
  const rawBase = dotIdx > 0 ? originalFileName.slice(0, dotIdx) : originalFileName;
  const rawExt = dotIdx > 0 ? originalFileName.slice(dotIdx + 1).toLowerCase() : 'bin';
  const safeBase = rawBase
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60) || 'file';
  const safeExt = rawExt.replace(/[^a-z0-9]/g, '').slice(0, 8) || 'bin';
  return `${safeFolder}/${Date.now()}-${safeBase}.${safeExt}`;
}

export async function uploadSupabaseFile(params: {
  bucket: SupabaseBucketId;
  folder: string;
  file: File;
}): Promise<{ ok: boolean; path?: string; publicUrl?: string; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };

  const rule = BUCKET_LIMITS[params.bucket];
  if (params.file.size <= 0 || params.file.size > rule.maxBytes) {
    return { ok: false, error: `FILE_SIZE_OUT_OF_RANGE (max ${Math.round(rule.maxBytes / 1024 / 1024)}MB)` };
  }
  if (!rule.allowedMimeTypes.includes(params.file.type)) {
    return { ok: false, error: `UNSUPPORTED_MIME_TYPE (${params.file.type || 'unknown'})` };
  }

  let objectPath: string;
  try {
    objectPath = buildSafeStoragePath(params.folder, params.file.name);
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'INVALID_STORAGE_PATH' };
  }

  const { error } = await client.storage.from(params.bucket).upload(objectPath, params.file, {
    contentType: params.file.type,
    upsert: false,
  });
  if (error) return { ok: false, error: error.message };

  const publicUrl = rule.isPublic
    ? client.storage.from(params.bucket).getPublicUrl(objectPath).data.publicUrl
    : undefined;

  return { ok: true, path: objectPath, publicUrl };
}

export async function createPrivateSignedUrl(
  bucket: 'partner-documents' | 'learner-private',
  objectPath: string,
  expiresInSec = 300
): Promise<{ ok: boolean; signedUrl?: string; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };
  if (objectPath.includes('..') || objectPath.startsWith('/')) {
    return { ok: false, error: 'INVALID_STORAGE_PATH' };
  }
  const { data, error } = await client.storage.from(bucket).createSignedUrl(objectPath, expiresInSec);
  if (error) return { ok: false, error: error.message };
  return { ok: true, signedUrl: data.signedUrl };
}

export async function deleteSupabaseFile(
  bucket: SupabaseBucketId,
  objectPath: string
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };
  if (objectPath.includes('..') || objectPath.startsWith('/')) {
    return { ok: false, error: 'INVALID_STORAGE_PATH' };
  }
  const { error } = await client.storage.from(bucket).remove([objectPath]);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
