import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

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

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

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

  // Unknown /api/* routes MUST return JSON 404 (never SPA index.html)
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint không tồn tại.' });
  });

  // Dynamic XML Sitemap for approved public routes
  app.get('/sitemap.xml', async (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const staticUrls = ['/', '/cong-truong'];
    let dynamicUrls: string[] = [];
    try {
      const { INSTITUTIONS, INITIAL_COURSES } = await import('./src/data/educationData.js').catch(() =>
        import('./src/data/educationData')
      );
      dynamicUrls = [
        ...INSTITUTIONS.filter((i) => !i.isDeleted && i.isActive !== false && !i.isDemo).map(
          (i) => `/truong/${encodeURIComponent(i.id)}`
        ),
        ...INITIAL_COURSES.filter(
          (c) => (c.approvalStatus || 'approved') === 'approved' && !c.isDeleted && !c.isDemo && !c.isHidden
        ).map((c) => `/chuong-trinh/${encodeURIComponent(c.id)}`),
      ];
    } catch {
      dynamicUrls = [];
    }
    const allUrls = [...staticUrls, ...dynamicUrls];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allUrls
      .map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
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
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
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
