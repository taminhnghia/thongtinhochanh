import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  applyHandlerResult,
  buildRobotsTxt,
  buildSitemapXml,
  getBaseUrlFromHeaders,
  getClientIpFromReq,
  handleAdminRoles,
  handleAiLearningNavigator,
  handleAiMockInterview,
  handleAiNaturalSearch,
  handleAiSkillGap,
  handleAuthMe,
  handleBootstrapPrimarySuperAdmin,
  handleCatalogTime,
  handleHealthCheck,
  handlePartnerEntitlement,
  handlePayosWebhookPersistent,
  handleSystemReadiness,
  handleTaxonomy,
  logStructuredApiEvent,
  makeServerRequestId,
} from './src/server/sharedHandlers';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadPublicCatalog() {
  try {
    const mod = await import('./src/data/educationData.js').catch(() =>
      import('./src/data/educationData')
    );
    const institutions = (mod.INSTITUTIONS || []).filter(
      (i) => !i.isDeleted && i.isActive !== false && !i.isDemo
    );
    // STRICT: Never default missing approvalStatus to 'approved' or index demo/editorial_seed
    const courses = (mod.INITIAL_COURSES || []).filter(
      (c) =>
        c.approvalStatus === 'approved' &&
        (c.windowConfirmed === true || c.isContinuous === true) &&
        c.dataSource !== 'editorial_seed' &&
        c.dataSource !== 'demo' &&
        !c.isDeleted &&
        !c.isDemo &&
        !c.isHidden
    );
    return { institutions, courses };
  } catch {
    return { institutions: [], courses: [] };
  }
}

const ROUTE_META_MAP: Record<string, { title: string; description: string; robots?: string }> = {
  '/cms': {
    title: 'Quản trị CMS — Học Hành Asia',
    description: 'Khu vực quản trị nội bộ của Học Hành Asia.',
    robots: 'noindex, nofollow',
  },
  '/ho-so-hoc-tap': {
    title: 'Learning Passport 360 — Học Hành Asia',
    description: 'Hồ sơ học tập suốt đời, chứng chỉ cá nhân và quản lý chia sẻ có kiểm soát.',
    robots: 'noindex, nofollow',
  },
  '/lai-xe': {
    title: 'Driving Academy — Học lái xe, chi phí & luyện thi | Học Hành Asia',
    description: 'Tra cứu hạng giấy phép lái xe, chi phí tham khảo, luyện thi lý thuyết, mô phỏng phản xạ và lịch tập lái cá nhân.',
  },
  '/hoc-nghe': {
    title: 'Vocational Academy — Học nghề thực hành & định hướng | Học Hành Asia',
    description: 'Khám phá 12 nhóm nghề thực hành kèm kỹ năng đầu ra, thời lượng, thiết bị và công cụ tính ngân sách học nghề.',
  },
  '/nghiep-vu': {
    title: 'Professional Academy — Bồi dưỡng nghiệp vụ chuyên môn | Học Hành Asia',
    description: 'Phân biệt rõ đào tạo kỹ năng, chứng nhận hoàn thành, chứng chỉ chuyên môn và chứng chỉ hành nghề theo quy định.',
  },
  '/chung-chi': {
    title: 'Certification Trust Center — Tra cứu chứng chỉ | Học Hành Asia',
    description: 'Tra cứu điều kiện đăng ký, thời hạn hiệu lực, quy trình gia hạn và lưu ý xác minh chính thức từng loại chứng chỉ.',
  },
  '/lo-trinh-ai': {
    title: 'AI Career Intelligence — Lộ trình học & nghề nghiệp | Học Hành Asia',
    description: 'Tư vấn lộ trình 7 bước theo mục tiêu, ngân sách và quỹ thời gian, phân tách rõ dữ liệu đã xác minh và tham khảo.',
  },
  '/doi-tac': {
    title: 'Cổng Đối tác Giáo dục — Quản lý tuyển sinh | Học Hành Asia',
    description: 'Đăng ký đối tác đào tạo, quản lý chi nhánh, khóa học, giảng viên, lịch thực hành và CRM tuyển sinh.',
  },
  '/dang-nhu-cau': {
    title: 'Đăng nhu cầu học tập & Nhận đề xuất | Học Hành Asia',
    description: 'Đăng nhu cầu học lái xe, học nghề, ngoại ngữ hoặc đào tạo doanh nghiệp để đối tác phù hợp gửi đề xuất so sánh.',
  },
  '/cong-truong': {
    title: 'Cổng Trường Đối tác — Học Hành Asia',
    description: 'Kênh quản lý hồ sơ trường, đợt tuyển sinh và tiếp nhận tư vấn học viên.',
  },
};

const ROUTE_META_MAP_EN: Record<string, { title: string; description: string; robots?: string }> = {
  '/cms': {
    title: 'Admin CMS — Hoc Hanh Asia',
    description: 'Internal administration workspace for Hoc Hanh Asia.',
    robots: 'noindex, nofollow',
  },
  '/ho-so-hoc-tap': {
    title: 'Learning Passport 360 — Hoc Hanh Asia',
    description: 'Lifelong learning record, personal credentials, and controlled sharing.',
    robots: 'noindex, nofollow',
  },
  '/lai-xe': {
    title: 'Driving Academy — License Courses, Fees & Practice | Hoc Hanh Asia',
    description: 'Compare driving license classes, reference fees, theory prep, simulation practice, and lesson scheduling.',
  },
  '/hoc-nghe': {
    title: 'Vocational Academy — Practical Trades & Career Paths | Hoc Hanh Asia',
    description: 'Explore practical vocational trades with skills outcomes, lab equipment, and budget planning tools.',
  },
  '/nghiep-vu': {
    title: 'Professional Academy — Specialized Training | Hoc Hanh Asia',
    description: 'Clearly distinguish skill training, completion certificates, professional certificates, and regulated practice licenses.',
  },
  '/ngoai-ngu': {
    title: 'Language & Testing Center — IELTS, TOEIC, VSTEP | Hoc Hanh Asia',
    description: 'Browse language courses, exam prep tracks, and testing schedules across verified and reference providers.',
  },
  '/cong-nghe': {
    title: 'Digital & AI Skills Hub — Hoc Hanh Asia',
    description: 'Develop practical software, data analytics, AI, design, and digital marketing skills.',
  },
  '/dao-tao-doanh-nghiep': {
    title: 'Corporate Training Hub — B2B Programs | Hoc Hanh Asia',
    description: 'Request tailored team training programs and compare institutional proposals.',
  },
  '/chung-chi': {
    title: 'Certification Trust Center — Credential Lookup | Hoc Hanh Asia',
    description: 'Review exam requirements, validity periods, renewal processes, and official verification notices.',
  },
  '/lo-trinh-ai': {
    title: 'AI Career Intelligence — Learning & Career Roadmap | Hoc Hanh Asia',
    description: 'Receive a 7-step personalized roadmap clearly distinguishing verified and reference catalog records.',
  },
  '/doi-tac': {
    title: 'Education Partner Portal — Enrollment Management | Hoc Hanh Asia',
    description: 'Register training providers, manage campuses, courses, instructors, schedules, and enrollment CRM.',
  },
  '/dang-nhu-cau': {
    title: 'Education Request Marketplace — Compare Proposals | Hoc Hanh Asia',
    description: 'Publish your learning goals and compare proposals from matching training institutions.',
  },
  '/cong-truong': {
    title: 'Institution Storefront — Hoc Hanh Asia',
    description: 'Manage institution profile, active cohorts, and learner inquiries.',
  },
};

async function injectSeoMeta(html: string, req: express.Request): Promise<string> {
  const baseUrl = getBaseUrlFromHeaders(req);
  const fullUrl = req.originalUrl || '/';
  const [pathPart, queryPart = ''] = fullUrl.split('?');
  const rawPath = pathPart.replace(/\/+$/, '') || '/';
  const queryParams = new URLSearchParams(queryPart);
  const isEn = (queryParams.get('lang') || '').toLowerCase().startsWith('en');
  const htmlLang = isEn ? 'en' : 'vi';
  const ogLocale = isEn ? 'en_US' : 'vi_VN';
  const canonicalUrl = `${baseUrl}${rawPath}${isEn ? '?lang=en' : ''}`;
  const viAltUrl = `${baseUrl}${rawPath}`;
  const enAltUrl = `${baseUrl}${rawPath}?lang=en`;
  const defaultTitle = isEn
    ? 'Hoc Hanh Asia — Learn with direction. Open your future.'
    : 'Học Hành Asia — Học đúng hướng. Mở lối tương lai.';
  const defaultDesc = isEn
    ? 'Education marketplace connecting courses, driving schools, vocational training, certifications, languages, digital skills, and lifelong career roadmaps in Vietnam.'
    : 'Nền tảng giáo dục, học lái xe, đào tạo nghề, nghiệp vụ chuyên môn, tra cứu chứng chỉ và định hướng nghề nghiệp suốt đời tại Việt Nam.';
  let title = defaultTitle;
  let description = defaultDesc;
  let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const ogType = 'website';
  const ogImage = `${baseUrl}/og-thumbnail.jpg`;
  let extraJsonLd: Record<string, unknown> | null = null;

  const exactMeta = isEn ? ROUTE_META_MAP_EN[rawPath] || ROUTE_META_MAP[rawPath] : ROUTE_META_MAP[rawPath];
  if (exactMeta) {
    title = exactMeta.title;
    description = exactMeta.description;
    if (exactMeta.robots) robots = exactMeta.robots;
  } else if (rawPath.startsWith('/cms/')) {
    title = ROUTE_META_MAP['/cms'].title;
    description = ROUTE_META_MAP['/cms'].description;
    robots = 'noindex, nofollow';
  } else if (rawPath.startsWith('/cong-truong/')) {
    title = ROUTE_META_MAP['/cong-truong'].title;
    description = ROUTE_META_MAP['/cong-truong'].description;
  } else {
    const schoolMatch = rawPath.match(/^\/truong\/([^/]+)$/);
    const courseMatch = rawPath.match(/^\/(?:chuong-trinh|dot)\/([^/]+)$/);
    if (schoolMatch || courseMatch) {
      const { institutions, courses } = await loadPublicCatalog();
      if (schoolMatch) {
        const schoolId = decodeURIComponent(schoolMatch[1]).trim();
        const school = institutions.find((i) => i.id === schoolId);
        if (school) {
          title = `${school.shortName} — Thông tin tuyển sinh & khóa học | Học Hành Asia`;
          description = (school.description || defaultDesc).slice(0, 158);
          extraJsonLd = {
            '@context': 'https://schema.org',
            '@type': 'EducationalOrganization',
            name: school.name,
            alternateName: school.shortName,
            description,
            url: canonicalUrl,
            address: {
              '@type': 'PostalAddress',
              streetAddress: school.address,
              addressLocality: school.district,
              addressRegion: school.city,
              addressCountry: 'VN',
            },
            ...(school.hotline ? { telephone: school.hotline } : {}),
            ...(school.website ? { sameAs: [school.website] } : {}),
          };
        }
      } else if (courseMatch) {
        const courseId = decodeURIComponent(courseMatch[1]).trim();
        const course = courses.find((c) => c.id === courseId || c.cohortId === courseId);
        if (course) {
          const inst = institutions.find((i) => i.id === course.institutionId);
          title = `${course.title} — ${inst?.shortName || 'Học Hành Asia'}`;
          description = (course.summary || defaultDesc).slice(0, 158);
          extraJsonLd = {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: course.title,
            description,
            url: canonicalUrl,
            inLanguage: 'vi',
            provider: {
              '@type': 'EducationalOrganization',
              name: inst?.name || 'Học Hành Asia',
              ...(inst?.website ? { sameAs: inst.website } : {}),
            },
            ...(course.tuitionVnd > 0
              ? {
                  offers: {
                    '@type': 'Offer',
                    price: String(course.tuitionVnd),
                    priceCurrency: 'VND',
                    category: 'Paid',
                  },
                }
              : {}),
          };
        }
      }
    }
  }

  const verificationCode = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const safeTitle = escapeHtmlAttr(title);
  const safeDesc = escapeHtmlAttr(description);
  const safeCanonical = escapeHtmlAttr(canonicalUrl);
  const safeOgImage = escapeHtmlAttr(ogImage);
  const safeRobots = escapeHtmlAttr(robots);

  const updated = html
    .replace(/<html\s+lang="[^"]*"/i, `<html lang="${htmlLang}"`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/i, `<meta name="description" content="${safeDesc}" />`)
    .replace(/<meta\s+name="robots"[\s\S]*?\/>/i, `<meta name="robots" content="${safeRobots}" />`)
    .replace(/<meta\s+property="og:type"[\s\S]*?\/>/i, `<meta property="og:type" content="${ogType}" />`)
    .replace(/<meta\s+property="og:locale"[\s\S]*?\/>/i, `<meta property="og:locale" content="${ogLocale}" />`)
    .replace(/<meta\s+property="og:title"[\s\S]*?\/>/i, `<meta property="og:title" content="${safeTitle}" />`)
    .replace(/<meta\s+property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${safeDesc}" />`)
    .replace(/<meta\s+property="og:image"[\s\S]*?\/>/i, `<meta property="og:image" content="${safeOgImage}" />`)
    .replace(/<meta\s+name="twitter:title"[\s\S]*?\/>/i, `<meta name="twitter:title" content="${safeTitle}" />`)
    .replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${safeDesc}" />`)
    .replace(/<meta\s+name="twitter:image"[\s\S]*?\/>/i, `<meta name="twitter:image" content="${safeOgImage}" />`);

  const injectedTags = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<link rel="alternate" hreflang="vi" href="${escapeHtmlAttr(viAltUrl)}" />`,
    `<link rel="alternate" hreflang="en" href="${escapeHtmlAttr(enAltUrl)}" />`,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(viAltUrl)}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    !html.includes('property="og:locale"') ? `<meta property="og:locale" content="${ogLocale}" />` : '',
    verificationCode && !html.includes('name="google-site-verification"')
      ? `<meta name="google-site-verification" content="${escapeHtmlAttr(verificationCode)}" />`
      : '',
    extraJsonLd
      ? `<script id="dynamic-route-jsonld" type="application/ld+json">${JSON.stringify(
          extraJsonLd
        ).replace(/</g, '\\u003c')}</script>`
      : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  return updated.replace('</head>', `    ${injectedTags}\n  </head>`);
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Baseline security & indexing headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Reject malformed encoded paths before Express route matching or SEO decoding.
  // Do not reflect the original path in the response or fall through to a stack trace.
  app.use((req, res, next) => {
    const [rawPath, query = ''] = req.originalUrl.split('?');
    try {
      decodeURIComponent(rawPath);
    } catch {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Cache-Control', 'no-store');
      if (rawPath === '/api' || rawPath.startsWith('/api/')) {
        return res.status(400).json({ error: 'INVALID_URL_ENCODING' });
      }
      const isEn = (new URLSearchParams(query).get('lang') || '').toLowerCase().startsWith('en');
      const heading = isEn ? '404 — Page not found' : '404 — Không tìm thấy trang';
      const homeLabel = isEn ? 'Return to home' : 'Về trang chủ';
      return res.status(404).type('html').send(
        `<!doctype html><html lang="${isEn ? 'en' : 'vi'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${heading}</title></head><body><main><h1>${heading}</h1><a href="${isEn ? '/?lang=en' : '/'}">${homeLabel}</a></main></body></html>`
      );
    }
    next();
  });

  app.use(['/cms', '/api', '/ho-so-hoc-tap'], (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // Request correlation ID & structured JSON logging for /api/* routes
  app.use('/api', (req, res, next) => {
    const incomingId = typeof req.headers['x-request-id'] === 'string' ? req.headers['x-request-id'].trim().slice(0, 64) : '';
    const requestId = incomingId || makeServerRequestId('API');
    res.setHeader('X-Request-Id', requestId);
    const startMs = Date.now();
    res.on('finish', () => {
      logStructuredApiEvent({
        requestId,
        route: req.originalUrl.split('?')[0],
        method: req.method,
        status: res.statusCode,
        durationMs: Date.now() - startMs,
        source: 'server',
      });
    });
    next();
  });

  // =========================================================================
  // Canonical API routes (100% parity with Vercel /api/* handlers)
  // =========================================================================
  app.get('/api/health', (_req, res) => {
    const requestId = String(res.getHeader('X-Request-Id') || makeServerRequestId('HLTH'));
    applyHandlerResult(res, handleHealthCheck('server', requestId));
  });

  app.get('/api/system/readiness', (_req, res) => {
    const requestId = String(res.getHeader('X-Request-Id') || makeServerRequestId('RDY'));
    applyHandlerResult(res, handleSystemReadiness(requestId));
  });

  app.post('/api/payments/payos-webhook', async (req, res) => {
    applyHandlerResult(res, await handlePayosWebhookPersistent(req.body));
  });

  app.get('/api/auth/me', async (req, res) => {
    applyHandlerResult(res, await handleAuthMe(req.headers));
  });

  app.post('/api/auth/bootstrap-admin', async (req, res) => {
    applyHandlerResult(res, await handleBootstrapPrimarySuperAdmin(req.headers));
  });

  app.get('/api/admin/roles', async (req, res) => {
    applyHandlerResult(res, await handleAdminRoles('GET', req.headers, req.body));
  });

  app.post('/api/admin/roles', async (req, res) => {
    applyHandlerResult(res, await handleAdminRoles('POST', req.headers, req.body));
  });

  app.get('/api/catalog/time', (_req, res) => {
    applyHandlerResult(res, handleCatalogTime('server'));
  });

  app.get('/api/v6/taxonomy', (_req, res) => {
    applyHandlerResult(res, handleTaxonomy());
  });

  app.post('/api/partner/check-entitlement', (req, res) => {
    applyHandlerResult(res, handlePartnerEntitlement(req.body));
  });

  app.post('/api/ai/skill-gap', async (req, res) => {
    applyHandlerResult(res, await handleAiSkillGap(req.body, getClientIpFromReq(req)));
  });

  app.post('/api/ai/mock-interview', async (req, res) => {
    applyHandlerResult(res, await handleAiMockInterview(req.body, getClientIpFromReq(req)));
  });

  app.post('/api/ai/natural-search', async (req, res) => {
    applyHandlerResult(res, await handleAiNaturalSearch(req.body, getClientIpFromReq(req)));
  });

  app.post('/api/ai/learning-navigator', async (req, res) => {
    applyHandlerResult(res, await handleAiLearningNavigator(req.body, getClientIpFromReq(req)));
  });

  // Unknown /api/* routes MUST always return JSON 404 (never SPA HTML)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint không tồn tại.' });
  });

  // Dynamic robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('text/plain').send(buildRobotsTxt(getBaseUrlFromHeaders(req)));
  });

  app.get('/sitemap.xml', async (req, res) => {
    const { institutions, courses } = await loadPublicCatalog();
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('application/xml').send(buildSitemapXml(getBaseUrlFromHeaders(req), institutions, courses));
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableHmr ? { hmr: false, ws: false, watch: null } : {}),
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) return next();
      try {
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const withSeo = await injectSeoMeta(transformed, req);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(withSeo);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req, res, next) => {
      try {
        const rawHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
        const withSeo = await injectSeoMeta(rawHtml, req);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(withSeo);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
