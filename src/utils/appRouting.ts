import type { AppView, EducationLevel, ProgramType } from '../types/education';

export interface ParsedAppRoute {
  view: AppView;
  entityId: string | null;
  schoolId: string | null;
  programId: string | null;
  cohortId: string | null;
  legacyHash: boolean;
}

export interface UrlFilterState {
  q?: string;
  type?: ProgramType | 'all';
  inst?: string;
  cat?: string;
  sub?: string;
  level?: EducationLevel | 'all';
  radius?: string;
  sort?: string;
  loc?: string;
}

/** Parse either clean shareable path URLs (/truong/:id, /chuong-trinh/:id, /dot/:id) or legacy #/ hash URLs. */
export function parseAppRoute(
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
  hash = typeof window !== 'undefined' ? window.location.hash : ''
): ParsedAppRoute {
  const fromPath = (raw: string, legacyHash: boolean): ParsedAppRoute | null => {
    const clean = raw.replace(/^#/, '').split('?')[0].replace(/\/+$/, '') || '/';
    if (clean === '/cms') {
      return { view: 'cms', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/lai-xe') {
      return { view: 'driving', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/hoc-nghe') {
      return { view: 'vocational', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/nghiep-vu') {
      return { view: 'professional', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/chung-chi') {
      return { view: 'certifications', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/lo-trinh-ai') {
      return { view: 'ai-navigator', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/ho-so-hoc-tap') {
      return { view: 'passport', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/doi-tac') {
      return { view: 'partner-portal', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/dang-nhu-cau') {
      return { view: 'requests', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/ngoai-ngu') {
      return { view: 'language', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/cong-nghe') {
      return { view: 'digital', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/dao-tao-doanh-nghiep') {
      return { view: 'corporate', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    if (clean === '/cong-truong' || clean === '/gian-hang') {
      return { view: 'storefront', entityId: null, schoolId: null, programId: null, cohortId: null, legacyHash };
    }
    const safeDecodeSegment = (segment: string): string | null => {
      try {
        const decoded = decodeURIComponent(segment).trim();
        return decoded.length > 0 ? decoded : null;
      } catch {
        return null;
      }
    };

    const storefrontMatch = clean.match(/^\/(?:cong-truong|gian-hang)\/([^/]+)$/);
    if (storefrontMatch) {
      const id = safeDecodeSegment(storefrontMatch[1]);
      if (!id) return null;
      return { view: 'storefront', entityId: id, schoolId: id, programId: null, cohortId: null, legacyHash };
    }
    const schoolMatch = clean.match(/^\/truong\/([^/]+)$/);
    if (schoolMatch) {
      const id = safeDecodeSegment(schoolMatch[1]);
      if (!id) return null;
      return { view: 'school', entityId: id, schoolId: id, programId: null, cohortId: null, legacyHash };
    }
    const programMatch = clean.match(/^\/chuong-trinh\/([^/]+)$/);
    if (programMatch) {
      const id = safeDecodeSegment(programMatch[1]);
      if (!id) return null;
      return { view: 'program', entityId: id, schoolId: null, programId: id, cohortId: null, legacyHash };
    }
    const cohortMatch = clean.match(/^\/dot\/([^/]+)$/);
    if (cohortMatch) {
      const id = safeDecodeSegment(cohortMatch[1]);
      if (!id) return null;
      return { view: 'cohort', entityId: id, schoolId: null, programId: null, cohortId: id, legacyHash };
    }
    return null;
  };

  if (hash && hash.startsWith('#/')) {
    const matched = fromPath(hash, true);
    if (matched) return matched;
  }

  const matchedPath = fromPath(pathname, false);
  if (matchedPath) return matchedPath;

  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  if (cleanPath === '/' || cleanPath === '/index.html') {
    return {
      view: 'portal',
      entityId: null,
      schoolId: null,
      programId: null,
      cohortId: null,
      legacyHash: false,
    };
  }

  return {
    view: 'not-found',
    entityId: cleanPath,
    schoolId: null,
    programId: null,
    cohortId: null,
    legacyHash: false,
  };
}

export function buildShareablePath(view: AppView, entityId?: string | null): string {
  const safeId = entityId ? encodeURIComponent(entityId.trim()) : '';
  switch (view) {
    case 'cms':
      return '/cms';
    case 'driving':
      return '/lai-xe';
    case 'vocational':
      return '/hoc-nghe';
    case 'professional':
      return '/nghiep-vu';
    case 'certifications':
      return '/chung-chi';
    case 'ai-navigator':
      return '/lo-trinh-ai';
    case 'passport':
      return '/ho-so-hoc-tap';
    case 'partner-portal':
      return '/doi-tac';
    case 'requests':
      return '/dang-nhu-cau';
    case 'language':
      return '/ngoai-ngu';
    case 'digital':
      return '/cong-nghe';
    case 'corporate':
      return '/dao-tao-doanh-nghiep';
    case 'storefront':
      return safeId ? `/cong-truong/${safeId}` : '/cong-truong';
    case 'school':
      return safeId ? `/truong/${safeId}` : '/';
    case 'program':
      return safeId ? `/chuong-trinh/${safeId}` : '/';
    case 'cohort':
      return safeId ? `/dot/${safeId}` : '/';
    default:
      return '/';
  }
}

export function readFiltersFromSearch(
  search = typeof window !== 'undefined' ? window.location.search : ''
): UrlFilterState {
  const params = new URLSearchParams(search);
  return {
    q: params.get('q') || '',
    type: (params.get('type') as ProgramType | 'all') || 'all',
    inst: params.get('inst') || 'all',
    cat: params.get('cat') || 'all',
    sub: params.get('sub') || '',
    level: (params.get('level') as EducationLevel | 'all') || 'all',
    radius: params.get('radius') || 'all',
    sort: params.get('sort') || 'date',
    loc: params.get('loc') || '',
  };
}

export function serializeFiltersToSearch(filters: UrlFilterState): string {
  const params = new URLSearchParams();
  if (filters.q?.trim()) params.set('q', filters.q.trim());
  if (filters.type && filters.type !== 'all') params.set('type', filters.type);
  if (filters.inst && filters.inst !== 'all') params.set('inst', filters.inst);
  if (filters.cat && filters.cat !== 'all') params.set('cat', filters.cat);
  if (filters.sub?.trim()) params.set('sub', filters.sub.trim());
  if (filters.level && filters.level !== 'all') params.set('level', filters.level);
  if (filters.radius && filters.radius !== 'all') params.set('radius', filters.radius);
  if (filters.sort && filters.sort !== 'date') params.set('sort', filters.sort);
  if (filters.loc?.trim()) params.set('loc', filters.loc.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function updateDocumentMeta(meta: {
  title: string;
  description: string;
  canonicalPath?: string;
  robots?: string;
  ogType?: string;
  ogImage?: string;
  jsonLd?: Record<string, unknown> | null;
}): void {
  if (typeof document === 'undefined') return;
  document.title = meta.title;

  const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
    let el = document.querySelector(selector) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', 'name', 'description', meta.description);
  setMeta(
    'meta[name="robots"]',
    'name',
    'robots',
    meta.robots || 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
  setMeta('meta[property="og:type"]', 'property', 'og:type', meta.ogType || 'website');
  setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

  if (typeof window !== 'undefined') {
    const rawImg = meta.ogImage || '/og-thumbnail.jpg';
    const absImg = /^https?:\/\//i.test(rawImg)
      ? rawImg
      : `${window.location.origin}${rawImg.startsWith('/') ? rawImg : `/${rawImg}`}`;
    setMeta('meta[property="og:image"]', 'property', 'og:image', absImg);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absImg);

    if (meta.canonicalPath) {
      const canonicalUrl = `${window.location.origin}${meta.canonicalPath}`;
      setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', canonicalUrl);
    }
  }

  const ldId = 'dynamic-route-jsonld';
  const existingLd = document.getElementById(ldId);
  if (meta.jsonLd) {
    const script = existingLd || document.createElement('script');
    script.id = ldId;
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(meta.jsonLd);
    if (!existingLd) {
      document.head.appendChild(script);
    }
  } else if (existingLd) {
    existingLd.remove();
  }
}
