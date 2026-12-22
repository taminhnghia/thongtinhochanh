import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { checkPlanEntitlement } from './src/utils/partnerPlans';
import {
  DEFAULT_MONETIZATION_FLAGS,
  EDUCATION_ECOSYSTEM_CATEGORIES,
} from './src/data/v6EcosystemData';
import type { PartnerPlanTier } from './src/types/education';
import { sanitizeNaturalSearchResult } from './src/utils/naturalSearchParser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface CatalogItemSummary {
  id: string;
  title: string;
  institution: string;
  category: string;
  tuitionVnd: number;
  city: string;
  isOnline: boolean;
  certificate: string;
}

interface SkillGapRequestBody {
  profileText?: string;
  targetRole?: string;
  city?: string;
  budgetVnd?: number;
  consentGiven?: boolean;
  catalogSummary?: CatalogItemSummary[];
}

const SKILL_GAP_SCHEMA = {
  type: 'object',
  properties: {
    readinessScore: {
      type: 'number',
      description: 'Mức độ sẵn sàng hiện tại của ứng viên từ 0 đến 100',
    },
    roleSummary: {
      type: 'string',
      description: 'Nhận định ngắn gọn 1-2 câu về khoảng cách kỹ năng và định hướng chuyển dịch',
    },
    missingSkills: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          skill: { type: 'string' },
          priority: { type: 'string', enum: ['Cao', 'Trung bình'] },
          reason: { type: 'string' },
        },
        required: ['skill', 'priority', 'reason'],
      },
    },
    recommendedCourseIds: {
      type: 'array',
      items: { type: 'string' },
      description: 'Tối đa 3 ID khóa học phù hợp nhất trích chính xác từ danh sách catalogSummary được cung cấp',
    },
    recommendedExam: {
      type: 'string',
      description: 'Tên 1 chứng chỉ/kỳ thi chuẩn nên thi trong 3-6 tháng tới (VD: IELTS, TOEIC, MOS, Chứng chỉ Kế toán trưởng...)',
    },
    actionPlan: {
      type: 'array',
      items: { type: 'string' },
      description: '3 bước hành động thực tế trong 90 ngày tới',
    },
    estimatedSalaryImpact: {
      type: 'string',
      description: 'Ước tính biên độ tăng thu nhập thực tế tại Việt Nam sau khi bổ sung kỹ năng (VD: +3 – 6 triệu/tháng)',
    },
  },
  required: [
    'readinessScore',
    'roleSummary',
    'missingSkills',
    'recommendedCourseIds',
    'recommendedExam',
    'actionPlan',
    'estimatedSalaryImpact',
  ],
};

function extractInteractionText(interaction: unknown): string {
  const record = interaction as {
    output_text?: string;
    outputs?: Array<{ type?: string; text?: string }>;
  };
  if (typeof record?.output_text === 'string' && record.output_text.trim()) {
    return record.output_text.trim();
  }
  if (Array.isArray(record?.outputs)) {
    const textPart = record.outputs.find(
      (part) => typeof part?.text === 'string' && part.text.trim().length > 0
    );
    if (textPart?.text) return textPart.text.trim();
  }
  return '';
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getRequestBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const proto = forwardedProto === 'https' || req.secure ? 'https' : req.protocol || 'http';
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const host = forwardedHost || req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

async function loadPublicCatalog() {
  try {
    const mod = await import('./src/data/educationData.js').catch(() =>
      import('./src/data/educationData')
    );
    const institutions = (mod.INSTITUTIONS || []).filter(
      (i) => !i.isDeleted && i.isActive !== false && !i.isDemo
    );
    // STRICT: Never default missing approvalStatus to 'approved' and never include demo/editorial_seed in official sitemap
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

async function injectSeoMeta(
  html: string,
  req: express.Request
): Promise<string> {
  const baseUrl = getRequestBaseUrl(req);
  const rawPath = (req.originalUrl || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const canonicalUrl = `${baseUrl}${rawPath}`;
  const defaultTitle = 'ThôngTinHọcHành — Khóa học & Tuyển sinh 2026–2027 gần bạn';
  const defaultDesc =
    'Tra cứu khóa học uy tín gần bạn, lịch khai giảng 2026–2027, sự kiện trực tuyến, lộ trình chuyển đổi nghề nghiệp và mức lương thị trường tại ThôngTinHọcHành.';
  let title = defaultTitle;
  let description = defaultDesc;
  let robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  let ogType = 'website';
  let ogImage = `${baseUrl}/og-thumbnail.jpg`;
  let extraJsonLd: Record<string, unknown> | null = null;

  if (rawPath === '/cms' || rawPath.startsWith('/cms/')) {
    title = 'Quản trị CMS — ThôngTinHọcHành';
    description = 'Khu vực quản trị nội bộ của ThôngTinHọcHành.';
    robots = 'noindex, nofollow';
  } else if (rawPath === '/cong-truong' || rawPath.startsWith('/cong-truong/')) {
    title = 'Cổng Trường Đối tác — ThôngTinHọcHành';
    description = 'Kênh quản lý hồ sơ trường, đợt tuyển sinh và tiếp nhận tư vấn học viên.';
  } else {
    const schoolMatch = rawPath.match(/^\/truong\/([^/]+)$/);
    const courseMatch = rawPath.match(/^\/(?:chuong-trinh|dot)\/([^/]+)$/);
    if (schoolMatch || courseMatch) {
      const { institutions, courses } = await loadPublicCatalog();
      if (schoolMatch) {
        const schoolId = decodeURIComponent(schoolMatch[1]).trim();
        const school = institutions.find((i) => i.id === schoolId);
        if (school) {
          title = `${school.shortName} — Thông tin tuyển sinh & khóa học | ThôngTinHọcHành`;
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
          title = `${course.title} — ${inst?.shortName || 'ThôngTinHọcHành'}`;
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
              name: inst?.name || 'ThôngTinHọcHành',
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
            hasCourseInstance: {
              '@type': 'CourseInstance',
              courseMode: course.isOnline ? 'online' : 'onsite',
              ...(course.startDate ? { startDate: course.startDate } : {}),
              ...(course.isOnline
                ? {}
                : {
                    location: {
                      '@type': 'Place',
                      name: course.campusName || inst?.shortName || course.district,
                      address: `${course.address}, ${course.district}, ${course.city}`,
                    },
                  }),
            },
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

  let updated = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="robots"[\s\S]*?\/>/i,
      `<meta name="robots" content="${safeRobots}" />`
    )
    .replace(
      /<meta\s+property="og:type"[\s\S]*?\/>/i,
      `<meta property="og:type" content="${ogType}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/i,
      `<meta property="og:image" content="${safeOgImage}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
      `<meta name="twitter:image" content="${safeOgImage}" />`
    );

  const injectedTags = [
    `<link rel="canonical" href="${safeCanonical}" />`,
    `<meta property="og:url" content="${safeCanonical}" />`,
    verificationCode &&
    !html.includes(`name="google-site-verification"`)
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

  updated = updated.replace('</head>', `    ${injectedTags}\n  </head>`);
  return updated;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Prevent search engines from indexing internal CMS & API endpoints
  app.use(['/cms', '/api'], (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // Server-side AI Skill-Gap Radar endpoint (Gemini Interactions API)
  app.post('/api/ai/skill-gap', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Dịch vụ AI phân tích CV/JD chưa được cấu hình khóa GEMINI_API_KEY trên máy chủ.',
      });
      return;
    }

    const body = (req.body || {}) as SkillGapRequestBody;
    if (body.consentGiven !== true) {
      res.status(400).json({
        error:
          'Vui lòng xác nhận đồng ý trước khi gửi nội dung CV/JD đến dịch vụ AI để phân tích.',
      });
      return;
    }

    const profileText = String(body.profileText || '').trim().slice(0, 4000);
    const targetRole = String(body.targetRole || '').trim().slice(0, 160);
    const city = String(body.city || 'TP.HCM').trim().slice(0, 80);
    const budgetVnd = Number.isFinite(Number(body.budgetVnd))
      ? Math.max(0, Number(body.budgetVnd))
      : 10_000_000;
    const catalogSummary = Array.isArray(body.catalogSummary)
      ? body.catalogSummary.slice(0, 45).map((c) => ({
          id: String(c?.id || '').slice(0, 64),
          title: String(c?.title || '').slice(0, 140),
          institution: String(c?.institution || '').slice(0, 80),
          category: String(c?.category || '').slice(0, 60),
          tuitionVnd: Number(c?.tuitionVnd) || 0,
          city: String(c?.city || '').slice(0, 40),
          isOnline: Boolean(c?.isOnline),
          certificate: String(c?.certificate || '').slice(0, 100),
        }))
      : [];

    if (profileText.length < 20) {
      res.status(400).json({
        error:
          'Vui lòng nhập ít nhất 20 ký tự mô tả CV hiện tại hoặc JD vị trí mục tiêu để AI phân tích chính xác.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const systemInstruction = [
      'Bạn là Chuyên gia Định vị Nghề nghiệp & Tuyển sinh Đại học/Nghề nghiệp tại Việt Nam.',
      'Nhiệm vụ: Đọc hồ sơ CV/JD của người học, xác định chính xác 3 kỹ năng còn thiếu (missingSkills), đánh giá điểm sẵn sàng (readinessScore 0-100), đề xuất lộ trình 3 bước trong 90 ngày, 1 chứng chỉ nên thi, ước tính tác động thu nhập tại thị trường Việt Nam, và chọn tối đa 3 mã khóa học (recommendedCourseIds) CHÍNH XÁC từ danh sách catalog được cung cấp.',
      'Ưu tiên các khóa học phù hợp thành phố của học viên (hoặc Online) và gần ngân sách tối đa nhất.',
      'Trả về duy nhất JSON hợp lệ theo schema, dùng tiếng Việt súc tích, thực tế, không hoa mỹ.',
    ].join('\n');

    const promptInput = JSON.stringify({
      targetRole: targetRole || 'Chưa chỉ định cụ thể (tự nhận diện từ CV/JD)',
      learnerCity: city,
      maxBudgetVnd: budgetVnd,
      profileOrJobDescription: profileText,
      availableCourses: catalogSummary,
    });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: systemInstruction,
        input: promptInput,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: SKILL_GAP_SCHEMA,
        },
      } as Parameters<typeof ai.interactions.create>[0]);

      const rawText = extractInteractionText(interaction);
      if (!rawText) {
        res.status(502).json({
          error: 'AI không trả về dữ liệu phân tích. Vui lòng thử lại sau giây lát.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      const validIds = new Set(catalogSummary.map((item) => item.id));
      const cleanRecommendedIds = Array.isArray(parsed.recommendedCourseIds)
        ? parsed.recommendedCourseIds
            .filter((id: unknown): id is string => typeof id === 'string' && validIds.has(id))
            .slice(0, 3)
        : [];

      res.json({
        readinessScore: Math.max(
          10,
          Math.min(98, Math.round(Number(parsed.readinessScore) || 60))
        ),
        roleSummary: String(parsed.roleSummary || ''),
        missingSkills: Array.isArray(parsed.missingSkills)
          ? parsed.missingSkills.slice(0, 3)
          : [],
        recommendedCourseIds: cleanRecommendedIds,
        recommendedExam: String(parsed.recommendedExam || ''),
        actionPlan: Array.isArray(parsed.actionPlan)
          ? parsed.actionPlan.slice(0, 3)
          : [],
        estimatedSalaryImpact: String(parsed.estimatedSalaryImpact || ''),
      });
    } catch (error) {
      // Never log user CV/JD payloads
      const statusHint = error instanceof Error && error.name === 'AbortError' ? 504 : 502;
      res.status(statusHint).json({
        error:
          statusHint === 504
            ? 'Yêu cầu phân tích AI quá thời gian chờ. Vui lòng thử lại.'
            : 'Dịch vụ phân tích AI tạm thời không phản hồi. Vui lòng thử lại sau.',
      });
    }
  });

  // Server-side AI Mock Interview endpoint (generate 5 questions OR evaluate answers)
  app.post('/api/ai/mock-interview', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'Dịch vụ AI phỏng vấn thử chưa được cấu hình khóa GEMINI_API_KEY trên máy chủ.',
      });
      return;
    }

    const body = (req.body || {}) as {
      action?: 'generate' | 'evaluate';
      roleOrCourse?: string;
      certificateName?: string;
      level?: string;
      qaPairs?: Array<{ question: string; answer: string }>;
    };

    const action = body.action === 'evaluate' ? 'evaluate' : 'generate';
    const roleOrCourse = String(body.roleOrCourse || '').trim().slice(0, 200);
    const certificateName = String(body.certificateName || '').trim().slice(0, 200);
    const level = String(body.level || 'Trung cấp / Chuyển nghề').trim().slice(0, 80);

    if (roleOrCourse.length < 3) {
      res.status(400).json({
        error: 'Vui lòng chọn khóa học hoặc nhập vị trí phỏng vấn mục tiêu.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    if (action === 'generate') {
      const QUESTION_SCHEMA = {
        type: 'object',
        properties: {
          interviewTitle: { type: 'string' },
          briefing: { type: 'string' },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                topic: { type: 'string' },
                question: { type: 'string' },
                hint: { type: 'string' },
              },
              required: ['id', 'topic', 'question', 'hint'],
            },
          },
        },
        required: ['interviewTitle', 'briefing', 'questions'],
      };

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction:
            'Bạn là Giám đốc Tuyển dụng & Chuyên gia Khảo thí Chứng chỉ tại Việt Nam. Hãy tạo đúng 5 câu hỏi phỏng vấn thực tế bằng tiếng Việt cho khóa học/chứng chỉ/vị trí được yêu cầu (gồm kiến thức chuyên môn cốt lõi, xử lý tình huống thực chiến và kiểm chứng tư duy áp dụng). Mỗi câu kèm 1 gợi ý ngắn (hint) về tiêu chí nhà tuyển dụng tìm kiếm. Chỉ trả về JSON hợp lệ theo schema.',
          input: JSON.stringify({
            targetCourseOrRole: roleOrCourse,
            certificate: certificateName,
            candidateLevel: level,
          }),
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: QUESTION_SCHEMA,
          },
        } as Parameters<typeof ai.interactions.create>[0]);

        const rawText = extractInteractionText(interaction);
        if (!rawText) {
          res.status(502).json({
            error: 'AI không tạo được bộ câu hỏi. Vui lòng thử lại.',
          });
          return;
        }
        const parsed = JSON.parse(rawText);
        res.json({
          interviewTitle: String(parsed.interviewTitle || roleOrCourse),
          briefing: String(parsed.briefing || ''),
          questions: Array.isArray(parsed.questions)
            ? parsed.questions.slice(0, 5)
            : [],
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Lỗi kết nối dịch vụ AI.';
        res.status(502).json({
          error: `Không thể tạo bộ câu hỏi phỏng vấn lúc này (${message.slice(0, 120)}).`,
        });
      }
      return;
    }

    // action === 'evaluate'
    const qaPairs = Array.isArray(body.qaPairs)
      ? body.qaPairs.slice(0, 5).map((item) => ({
          question: String(item?.question || '').slice(0, 500),
          answer: String(item?.answer || '').slice(0, 1500),
        }))
      : [];

    const answeredCount = qaPairs.filter((q) => q.answer.trim().length >= 5).length;
    if (answeredCount === 0) {
      res.status(400).json({
        error: 'Vui lòng trả lời ít nhất 1 câu hỏi trước khi gửi AI chấm điểm.',
      });
      return;
    }

    const EVAL_SCHEMA = {
      type: 'object',
      properties: {
        overallScore: { type: 'number' },
        verdict: { type: 'string' },
        strengths: { type: 'array', items: { type: 'string' } },
        improvements: { type: 'array', items: { type: 'string' } },
        perQuestion: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              questionIndex: { type: 'number' },
              score: { type: 'number' },
              feedback: { type: 'string' },
              betterAnswerTip: { type: 'string' },
            },
            required: ['questionIndex', 'score', 'feedback', 'betterAnswerTip'],
          },
        },
      },
      required: ['overallScore', 'verdict', 'strengths', 'improvements', 'perQuestion'],
    };

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'Bạn là Hội đồng Phỏng vấn Tuyển dụng khắt khe nhưng xây dựng tại Việt Nam. Hãy chấm điểm từng câu trả lời (thang 0-20 mỗi câu, tổng overallScore 0-100) của ứng viên cho bộ 5 câu hỏi phỏng vấn. Với câu bỏ trống hoặc quá sơ sài, cho điểm thấp tương ứng. Đưa ra nhận xét ngắn gọn, thực tế, và 1 gợi ý cách diễn đạt thuyết phục hơn cho từng câu. Chỉ trả về JSON hợp lệ theo schema.',
        input: JSON.stringify({
          targetCourseOrRole: roleOrCourse,
          certificate: certificateName,
          candidateLevel: level,
          qaPairs,
        }),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: EVAL_SCHEMA,
        },
      } as Parameters<typeof ai.interactions.create>[0]);

      const rawText = extractInteractionText(interaction);
      if (!rawText) {
        res.status(502).json({
          error: 'AI không trả về kết quả chấm điểm. Vui lòng thử lại.',
        });
        return;
      }
      const parsed = JSON.parse(rawText);
      res.json({
        overallScore: Math.max(
          0,
          Math.min(100, Math.round(Number(parsed.overallScore) || 0))
        ),
        verdict: String(parsed.verdict || ''),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3) : [],
        improvements: Array.isArray(parsed.improvements)
          ? parsed.improvements.slice(0, 3)
          : [],
        perQuestion: Array.isArray(parsed.perQuestion)
          ? parsed.perQuestion.slice(0, 5)
          : [],
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Lỗi kết nối dịch vụ AI.';
      res.status(502).json({
        error: `Không thể chấm điểm bài phỏng vấn lúc này (${message.slice(0, 120)}).`,
      });
    }
  });

  // Trusted server clock endpoint for Asia/Ho_Chi_Minh admission window evaluation
  app.get('/api/catalog/time', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      serverNowIso: new Date().toISOString(),
      timezone: 'Asia/Ho_Chi_Minh',
      source: 'server',
    });
  });

  // Server-side partner plan entitlement evaluator (sandbox-safe; never bills)
  app.post('/api/partner/check-entitlement', (req, res) => {
    const body = (req.body || {}) as {
      tier?: string;
      resource?: string;
      metric?: string;
      currentUsage?: number;
      usage?: { programsCount?: number; branchesCount?: number; counselorsCount?: number };
    };
    const validTiers = new Set(['free', 'pro', 'business', 'enterprise']);
    const validResources = new Set(['program', 'branch', 'counselor', 'analytics', 'qr', 'campaigns', 'api']);
    const resourceAlias: Record<string, string> = {
      programs: 'program',
      branches: 'branch',
      counselors: 'counselor',
    };
    const rawResource = body.resource || body.metric || '';
    const resource = resourceAlias[rawResource] || rawResource;
    if (!body.tier || !validTiers.has(body.tier)) {
      res.status(400).json({ error: 'Gói đối tác không hợp lệ.' });
      return;
    }
    if (!validResources.has(resource)) {
      res.status(400).json({ error: 'Chỉ số quyền hạn không hợp lệ.' });
      return;
    }
    const usage = {
      programsCount: Number(body.usage?.programsCount ?? (resource === 'program' ? body.currentUsage : 0)) || 0,
      branchesCount: Number(body.usage?.branchesCount ?? (resource === 'branch' ? body.currentUsage : 0)) || 0,
      counselorsCount: Number(body.usage?.counselorsCount ?? (resource === 'counselor' ? body.currentUsage : 0)) || 0,
    };
    const result = checkPlanEntitlement(
      body.tier as PartnerPlanTier,
      usage,
      resource as 'program' | 'branch' | 'counselor' | 'analytics' | 'qr' | 'campaigns' | 'api'
    );
    res.json({ ...result, billingActive: false });
  });

  // Server-side Gemini natural-language course search -> editable filters + grounded course IDs
  const NATURAL_SEARCH_SCHEMA = {
    type: 'object',
    properties: {
      searchQuery: { type: 'string' },
      selectedProgramType: {
        type: 'string',
        enum: ['all', 'chung-chi', 'chuyen-de', 'he-dao-tao', 'ky-nang'],
      },
      selectedEducationLevel: {
        type: 'string',
        enum: [
          'all', 'mam-non', 'tieu-hoc', 'thcs', 'thpt', 'gdtx', 'so-cap',
          'trung-cap', 'cao-dang', 'dai-hoc', 'sau-dai-hoc', 'ngan-han',
          'chung-chi', 'du-hoc', 'doanh-nghiep',
        ],
      },
      radiusFilter: { type: 'string', enum: ['all', 'online', '2', '5', '10', '20'] },
      maxTuitionVnd: { type: 'number' },
      onlyRecruiting: { type: 'boolean' },
      explanation: { type: 'string' },
      suggestedCourseIds: { type: 'array', items: { type: 'string' } },
    },
    required: ['searchQuery', 'selectedProgramType', 'selectedEducationLevel', 'radiusFilter', 'onlyRecruiting', 'explanation', 'suggestedCourseIds'],
  };

  app.post('/api/ai/natural-search', async (req, res) => {
    const body = (req.body || {}) as {
      query?: string;
      consentGiven?: boolean;
      catalogSummary?: Array<{ id: string; title: string; institution?: string; tuitionVnd?: number; city?: string; isOnline?: boolean }>;
    };
    if (body.consentGiven !== true) {
      res.status(400).json({ error: 'Cần xác nhận đồng ý gửi câu truy vấn tìm kiếm tới dịch vụ AI.' });
      return;
    }
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    if (query.length < 3 || query.length > 300) {
      res.status(400).json({ error: 'Câu hỏi tìm kiếm cần từ 3 đến 300 ký tự.' });
      return;
    }
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Bạn vẫn có thể dùng bộ lọc từ khóa trực tiếp.',
      });
      return;
    }

    const safeCatalog = Array.isArray(body.catalogSummary)
      ? body.catalogSummary
          .filter((item) => item && typeof item.id === 'string' && typeof item.title === 'string')
          .slice(0, 60)
          .map((item) => ({
            id: item.id.slice(0, 80),
            title: item.title.slice(0, 120),
            institution: typeof item.institution === 'string' ? item.institution.slice(0, 80) : '',
            tuitionVnd: typeof item.tuitionVnd === 'number' ? item.tuitionVnd : -1,
            city: typeof item.city === 'string' ? item.city.slice(0, 40) : '',
            isOnline: Boolean(item.isOnline),
          }))
      : [];
    const allowedIds = new Set(safeCatalog.map((c) => c.id));

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Bạn là bộ phân tích câu tìm kiếm khóa học tiếng Việt cho Học Hành Asia. Chỉ trả về JSON đúng schema. Chỉ được chọn suggestedCourseIds có thật trong catalogSummary. Không tự bịa khóa học hoặc học phí.',
        input: JSON.stringify({ query, catalogSummary: safeCatalog }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: NATURAL_SEARCH_SCHEMA,
        },
      });
      const text = extractInteractionText(interaction);
      if (!text) {
        res.status(502).json({ error: 'Dịch vụ AI không trả về dữ liệu phân tích.' });
        return;
      }
      const parsed = JSON.parse(text);
      res.json(sanitizeNaturalSearchResult(parsed, allowedIds, query));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Lỗi kết nối dịch vụ AI.';
      res.status(502).json({ error: `Không thể phân tích câu tìm kiếm lúc này (${message.slice(0, 100)}).` });
    }
  });

  // Dynamic robots.txt with absolute Sitemap URL
  app.get('/robots.txt', (req, res) => {
    const baseUrl = getRequestBaseUrl(req);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /cms',
      'Disallow: /api/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('text/plain').send(body);
  });

  // V6.0 Ecosystem Taxonomy & Sandbox Monetization Flags
  app.get('/api/v6/taxonomy', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      version: 'v6.0.0-rc1',
      categories: EDUCATION_ECOSYSTEM_CATEGORIES,
      monetizationFlags: DEFAULT_MONETIZATION_FLAGS,
      livePaymentsEnabled: false,
    });
  });

  // V6.0 AI Learning Navigator -> 7-stage roadmap distinguishing verified / reference / outdated
  const LEARNING_NAVIGATOR_SCHEMA = {
    type: 'object',
    properties: {
      summary: { type: 'string' },
      dataBasisNote: { type: 'string' },
      steps: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            order: { type: 'integer' },
            stage: {
              type: 'string',
              enum: ['goal', 'course', 'skill', 'certification', 'practice', 'career', 'advancement'],
            },
            stageLabel: { type: 'string' },
            title: { type: 'string' },
            detail: { type: 'string' },
            estimatedDuration: { type: 'string' },
            verificationStatus: {
              type: 'string',
              enum: ['verified', 'reference', 'outdated_or_unverified'],
            },
          },
          required: ['order', 'stage', 'stageLabel', 'title', 'detail', 'estimatedDuration', 'verificationStatus'],
        },
      },
      suggestedCourseIds: { type: 'array', items: { type: 'string' } },
    },
    required: ['summary', 'dataBasisNote', 'steps', 'suggestedCourseIds'],
  };

  app.post('/api/ai/learning-navigator', async (req, res) => {
    const body = (req.body || {}) as {
      consentGiven?: boolean;
      goal?: string;
      currentLevel?: string;
      budgetVnd?: number;
      timeAvailable?: string;
      location?: string;
      targetCareer?: string;
      catalogSummary?: Array<{
        id: string;
        title: string;
        institution?: string;
        tuitionVnd?: number;
        city?: string;
        isOnline?: boolean;
        verified?: boolean;
      }>;
    };
    if (body.consentGiven !== true) {
      res.status(400).json({ error: 'Cần xác nhận đồng ý gửi mục tiêu học tập tới dịch vụ AI phía máy chủ.' });
      return;
    }
    const goal = typeof body.goal === 'string' ? body.goal.trim() : '';
    if (goal.length < 5 || goal.length > 600) {
      res.status(400).json({ error: 'Mục tiêu học tập cần từ 5 đến 600 ký tự.' });
      return;
    }
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thử lại sau khi bật khóa trên Settings > Secrets.',
      });
      return;
    }

    const safeCatalog = Array.isArray(body.catalogSummary)
      ? body.catalogSummary
          .filter((i) => i && typeof i.id === 'string' && typeof i.title === 'string')
          .slice(0, 40)
          .map((i) => ({
            id: i.id.slice(0, 80),
            title: i.title.slice(0, 120),
            institution: typeof i.institution === 'string' ? i.institution.slice(0, 80) : '',
            tuitionVnd: typeof i.tuitionVnd === 'number' ? i.tuitionVnd : 0,
            city: typeof i.city === 'string' ? i.city.slice(0, 40) : '',
            isOnline: Boolean(i.isOnline),
            verified: Boolean(i.verified),
          }))
      : [];
    const allowedIds = new Set(safeCatalog.map((c) => c.id));

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'Bạn là chuyên gia tư vấn lộ trình học tập của Học Hành Asia (Việt Nam). Hãy trả về đúng JSON gồm lộ trình 7 bước tuần tự: goal, course, skill, certification, practice, career, advancement. QUY TẮC BẮT BUỘC: Không bịa đặt tỷ lệ có việc làm, lương cam kết, hay tuyên bố đề thi/chứng chỉ chính thức của nhà nước. Chỉ chọn suggestedCourseIds từ danh sách catalog cung cấp. Đánh dấu verificationStatus là "verified" chỉ khi khóa có verified:true trong catalog; dùng "reference" cho gợi ý biên tập tham khảo và "outdated_or_unverified" cho dữ liệu chưa có xác nhận.',
        input: JSON.stringify({
          goal,
          currentLevel: String(body.currentLevel || '').slice(0, 120),
          budgetVnd: Number(body.budgetVnd) || 0,
          timeAvailable: String(body.timeAvailable || '').slice(0, 120),
          location: String(body.location || '').slice(0, 80),
          targetCareer: String(body.targetCareer || '').slice(0, 120),
          catalog: safeCatalog,
        }),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: LEARNING_NAVIGATOR_SCHEMA,
        },
      });

      const raw = (interaction.output_text || '{}').trim();
      const parsed = JSON.parse(raw) as {
        summary?: string;
        dataBasisNote?: string;
        steps?: Array<Record<string, unknown>>;
        suggestedCourseIds?: string[];
      };
      const groundedIds = Array.isArray(parsed.suggestedCourseIds)
        ? parsed.suggestedCourseIds.filter((id): id is string => typeof id === 'string' && allowedIds.has(id))
        : [];
      res.json({
        summary: String(parsed.summary || 'Lộ trình học tập 7 bước đề xuất.'),
        dataBasisNote: String(
          parsed.dataBasisNote ||
            'Các bước gợi ý phân tách rõ thông tin đã xác minh, tham khảo và dữ liệu chưa cập nhật.'
        ),
        steps: Array.isArray(parsed.steps) ? parsed.steps.slice(0, 7) : [],
        suggestedCourseIds: groundedIds,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message.slice(0, 180) : 'Không gọi được dịch vụ Gemini.',
      });
    }
  });

  // Unknown /api/* routes MUST return JSON 404 (never SPA index.html)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint không tồn tại.' });
  });

  // Dynamic XML Sitemap for approved public routes
  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = getRequestBaseUrl(req);
    const todayIso = new Date().toISOString().slice(0, 10);
    const { institutions, courses } = await loadPublicCatalog();

    const entries: Array<{
      loc: string;
      lastmod: string;
      changefreq: string;
      priority: string;
    }> = [
      { loc: `${baseUrl}/`, lastmod: todayIso, changefreq: 'daily', priority: '1.0' },
      { loc: `${baseUrl}/lai-xe`, lastmod: todayIso, changefreq: 'weekly', priority: '0.9' },
      { loc: `${baseUrl}/hoc-nghe`, lastmod: todayIso, changefreq: 'weekly', priority: '0.9' },
      { loc: `${baseUrl}/nghiep-vu`, lastmod: todayIso, changefreq: 'weekly', priority: '0.9' },
      { loc: `${baseUrl}/chung-chi`, lastmod: todayIso, changefreq: 'weekly', priority: '0.9' },
      { loc: `${baseUrl}/lo-trinh-ai`, lastmod: todayIso, changefreq: 'weekly', priority: '0.8' },
      {
        loc: `${baseUrl}/cong-truong`,
        lastmod: todayIso,
        changefreq: 'weekly',
        priority: '0.6',
      },
      ...institutions.map((i) => ({
        loc: `${baseUrl}/truong/${encodeURIComponent(i.id)}`,
        lastmod: todayIso,
        changefreq: 'weekly',
        priority: '0.8',
      })),
      ...courses.map((c) => ({
        loc: `${baseUrl}/chuong-trinh/${encodeURIComponent(c.id)}`,
        lastmod:
          typeof c.postedDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(c.postedDate)
            ? c.postedDate.slice(0, 10)
            : todayIso,
        changefreq: 'weekly',
        priority: '0.7',
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
      .map(
        (e) =>
          `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n    <lastmod>${escapeXml(
            e.lastmod
          )}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${
            e.priority
          }</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>`;
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.type('application/xml').send(xml);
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
