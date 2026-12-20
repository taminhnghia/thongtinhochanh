import {
  AlumniOutcomeStats,
  OnlineEventItem,
  PlacementTrack,
  VoucherCampaign,
} from '../types/education';

export const INITIAL_ONLINE_EVENTS: OnlineEventItem[] = [
  {
    id: 'ev-tech-sales-2027',
    title: 'Workshop Trực tuyến: Lộ trình từ Hành chính sang Trưởng phòng Kinh doanh Công nghệ',
    category: 'workshop',
    institutionId: 'ueh',
    institutionName: 'Đại học Kinh tế TP.HCM (UEH)',
    speakerName: 'ThS. Trần Hoàng Nam',
    speakerRole: 'VP of Enterprise Sales · 12 năm kinh nghiệm B2B SaaS',
    date: '2026-12-22',
    timeRange: '19:30 – 21:30',
    platform: 'Phòng Live TTHH',
    feeVnd: 0,
    seatsLeft: 18,
    registeredCount: 142,
    isLiveNow: true,
    summary:
      'Phân tích trực tiếp bảng lương Tech Sales 2027, thực hành xây phễu B2B Pipeline và giải đáp 1-1 cho người đi làm muốn chuyển ngành.',
    agenda: [
      '19:30 – 20:00: Giải mã nhu cầu tuyển dụng Sales B2B / SaaS tại TP.HCM & Hà Nội',
      '20:00 – 20:45: Case study thực chiến chốt hợp đồng doanh nghiệp trên bảng tương tác',
      '20:45 – 21:30: Hỏi đáp trực tiếp & tặng bộ mẫu CRM Pipeline',
    ],
    relatedCategoryId: 'quan-tri-kinh-doanh',
  },
  {
    id: 'ev-ielts-trial-2027',
    title: 'Lớp học thử Online (Demo Class): Chiến thuật IELTS Speaking & Writing 7.0+ cho người bận rộn',
    category: 'trial-class',
    institutionId: 'hcmussh',
    institutionName: 'Trung tâm Ngoại ngữ ĐH KHXH&NV',
    speakerName: 'Cô Nguyễn Minh Thư (IELTS 8.5)',
    speakerRole: 'Giảng viên cao cấp IELTS học thuật',
    date: '2026-12-24',
    timeRange: '20:00 – 21:30',
    platform: 'Phòng Live TTHH',
    feeVnd: 0,
    seatsLeft: 12,
    registeredCount: 88,
    isLiveNow: false,
    summary:
      'Trải nghiệm 90 phút học tương tác trực tiếp, chấm chữa bài mẫu ngay trên bảng trắng và nhận lộ trình cá nhân hóa sau lớp.',
    agenda: [
      '20:00 – 20:25: Chẩn đoán 4 lỗi mất điểm phổ biến của người Việt ở band 5.5–6.0',
      '20:25 – 21:05: Thực hành sửa bài Writing Task 2 trực tiếp trên màn hình',
      '21:05 – 21:30: Đánh giá năng lực & ưu đãi học phí nhóm',
    ],
    relatedCategoryId: 'ngoai-ngu',
  },
  {
    id: 'ev-powerbi-ai-live',
    title: 'Khóa học Online trực tiếp 4 buổi: Tự động hóa báo cáo bằng Power BI & AI cho Quản lý',
    category: 'online-course',
    institutionId: 'hcmus',
    institutionName: 'Trung tâm Tin học ĐH KHTN',
    speakerName: 'KS. Lê Quốc Bảo',
    speakerRole: 'Lead Data Analytics Instructor · ĐH KHTN',
    date: '2026-12-27',
    timeRange: '19:00 – 21:30 (T7 & CN)',
    platform: 'Phòng Live TTHH',
    feeVnd: 1450000,
    seatsLeft: 9,
    registeredCount: 64,
    isLiveNow: false,
    summary:
      'Lớp học trực tuyến tương tác trực tiếp qua phòng Live TTHH, thực hành xây dựng Dashboard doanh thu thực tế và cấp giấy chứng nhận hoàn thành.',
    agenda: [
      'Buổi 1–2: Chuẩn hóa dữ liệu bán hàng & mô hình dữ liệu chuẩn doanh nghiệp',
      'Buổi 3: Xây dựng Dashboard theo dõi KPI tự động cập nhật',
      'Buổi 4: Ứng dụng AI viết công thức DAX & thuyết trình báo cáo quản trị',
    ],
    relatedCategoryId: 'cong-nghe-thong-tin',
  },
  {
    id: 'ev-mba-openday-2027',
    title: 'Ngày hội Tuyển sinh Trực tuyến (Online Open Day): Sau Đại học & Chứng chỉ Quản trị 2027',
    category: 'webinar',
    institutionId: 'ftu',
    institutionName: 'ĐH Ngoại thương (FTU) & Đối tác',
    speakerName: 'PGS.TS. Đỗ Thanh Hải',
    speakerRole: 'Trưởng ban Đào tạo Sau Đại học',
    date: '2026-12-29',
    timeRange: '09:00 – 11:00',
    platform: 'Zoom Live',
    feeVnd: 0,
    seatsLeft: 45,
    registeredCount: 215,
    isLiveNow: false,
    summary:
      'Giải đáp toàn bộ điều kiện xét tuyển MBA, Văn bằng 2, chính sách miễn giảm môn học và học bổng đầu vào đến 30%.',
    agenda: [
      '09:00 – 09:40: Thông tin tuyển sinh chính thức đợt Xuân 2027',
      '09:40 – 10:20: Giao lưu cựu học viên MBA & cơ hội kết nối doanh nghiệp',
      '10:20 – 11:00: Tư vấn hồ sơ trực tiếp theo từng chuyên ngành',
    ],
    relatedCategoryId: 'sau-dai-hoc',
  },
];

export const PLACEMENT_TRACKS: PlacementTrack[] = [
  {
    id: 'track-tech-sales',
    title: 'Kinh doanh B2B & Quản trị Bán hàng Công nghệ',
    subtitle: 'Dành cho người chuyển ngành từ Hành chính/CSKH hoặc Sales muốn lên Trưởng phòng',
    durationText: '3 phút · 5 câu thực chiến',
    relatedCategoryId: 'quan-tri-kinh-doanh',
    questions: [
      {
        id: 'ts-1',
        prompt: 'Khi tiếp cận khách hàng doanh nghiệp B2B lần đầu, bước nào nên ưu tiên nhất?',
        options: [
          { label: 'Gửi ngay bảng báo giá chi tiết và chương trình khuyến mãi', score: 1 },
          { label: 'Khảo sát nỗi đau vận hành (Discovery) và xác định người ra quyết định', score: 3 },
          { label: 'Giới thiệu đầy đủ lịch sử hình thành công ty trong 30 phút', score: 2 },
        ],
      },
      {
        id: 'ts-2',
        prompt: 'Chỉ số nào phản ánh chính xác nhất sức khỏe phễu bán hàng (Sales Pipeline) theo tháng?',
        options: [
          { label: 'Tổng số cuộc gọi đã thực hiện trong tuần', score: 1 },
          { label: 'Tỷ lệ chuyển đổi từng giai đoạn (Conversion Rate) × Giá trị deal trung bình', score: 3 },
          { label: 'Số lượng danh thiếp thu thập tại hội thảo', score: 1 },
        ],
      },
      {
        id: 'ts-3',
        prompt: 'Bạn đang dùng công cụ nào để theo dõi doanh số và hiệu suất đội ngũ?',
        options: [
          { label: 'Ghi chép sổ tay hoặc file Excel rời rạc', score: 1 },
          { label: 'Excel/Google Sheets có bảng tổng hợp cơ bản', score: 2 },
          { label: 'CRM (HubSpot/Salesforce) kết hợp Dashboard Power BI theo dõi KPI', score: 3 },
        ],
      },
      {
        id: 'ts-4',
        prompt: 'Khi khách hàng B2B chê giải pháp phần mềm "giá cao hơn đối thủ", bạn xử lý thế nào?',
        options: [
          { label: 'Xin sếp giảm giá ngay để chốt hợp đồng', score: 1 },
          { label: 'Tính toán ROI tiết kiệm chi phí/thời gian trong 12 tháng để chứng minh giá trị', score: 3 },
          { label: 'Dừng theo dõi vì khách không đủ ngân sách', score: 1 },
        ],
      },
      {
        id: 'ts-5',
        prompt: 'Kinh nghiệm quản lý nhóm kinh doanh & thiết lập KPI của bạn hiện tại?',
        options: [
          { label: 'Chưa từng làm sales hoặc chưa từng quản lý nhóm', score: 1 },
          { label: 'Đã làm kinh doanh cá nhân 1–2 năm, muốn học quản trị đội ngũ', score: 2 },
          { label: 'Đã dẫn dắt nhóm nhỏ 3–5 người, muốn chuẩn hóa lên cấp Trưởng phòng', score: 3 },
        ],
      },
    ],
    levels: [
      {
        minScore: 5,
        maxScore: 8,
        levelLabel: 'Cấp độ Nền tảng (Chuyển ngành bài bản)',
        summary:
          'Bạn cần bắt đầu từ nền tảng Quản trị Kinh doanh B2B, kỹ năng tư vấn giải pháp và đọc hiểu số liệu bán hàng trước khi lên quản lý.',
        recommendedKeywords: ['Kinh doanh', 'Quản trị', 'Sales', 'Kỹ năng'],
      },
      {
        minScore: 9,
        maxScore: 12,
        levelLabel: 'Cấp độ Trung cấp (Sẵn sàng bứt phá Team Lead)',
        summary:
          'Bạn đã có tư duy thương mại tốt. Nên bổ sung Power BI/Phân tích dữ liệu bán hàng và kỹ năng đàm phán B2B để lên cấp quản lý.',
        recommendedKeywords: ['Power BI', 'Quản trị', 'Kinh doanh', 'MBA'],
      },
      {
        minScore: 13,
        maxScore: 15,
        levelLabel: 'Cấp độ Nâng cao (Mục tiêu Trưởng phòng / Giám đốc)',
        summary:
          'Nền tảng rất vững! Các chương trình Quản trị điều hành, MBA thực chiến và Chiến lược chuyển đổi số sẽ giúp bạn tối đa hóa thu nhập.',
        recommendedKeywords: ['MBA', 'Quản trị', 'CEO', 'Phân tích'],
      },
    ],
  },
  {
    id: 'track-data-ai',
    title: 'Phân tích Dữ liệu (Data) & AI Văn phòng',
    subtitle: 'Đo năng lực xử lý số liệu, Excel/SQL/Power BI và ứng dụng AI vào công việc',
    durationText: '3 phút · 5 câu thực chiến',
    relatedCategoryId: 'cong-nghe-thong-tin',
    questions: [
      {
        id: 'da-1',
        prompt: 'Khi cần tổng hợp báo cáo từ 12 file Excel bán hàng hàng tháng, bạn thường làm gì?',
        options: [
          { label: 'Copy & paste thủ công từng sheet vào 1 file tổng', score: 1 },
          { label: 'Dùng VLOOKUP / PivotTable thủ công hàng tháng', score: 2 },
          { label: 'Dùng Power Query / Python tự động gộp và làm sạch dữ liệu', score: 3 },
        ],
      },
      {
        id: 'da-2',
        prompt: 'Mức độ quen thuộc của bạn với SQL để truy vấn cơ sở dữ liệu?',
        options: [
          { label: 'Chưa từng viết câu lệnh SQL', score: 1 },
          { label: 'Biết SELECT, WHERE cơ bản', score: 2 },
          { label: 'Thành thạo JOIN, GROUP BY, CTE và Window Functions', score: 3 },
        ],
      },
      {
        id: 'da-3',
        prompt: 'Bạn đã từng xây dựng Dashboard trực quan hóa (Power BI / Looker / Tableau)?',
        options: [
          { label: 'Chưa từng, chủ yếu làm biểu đồ trong Excel/PowerPoint', score: 1 },
          { label: 'Đã tạo biểu đồ cơ bản nhưng chưa viết được công thức DAX phức tạp', score: 2 },
          { label: 'Đã triển khai Dashboard tự động cho phòng ban/ban giám đốc', score: 3 },
        ],
      },
      {
        id: 'da-4',
        prompt: 'Cách bạn sử dụng công cụ AI (Gemini, ChatGPT, Copilot) trong công việc?',
        options: [
          { label: 'Chủ yếu hỏi đáp chung chung, chưa áp dụng vào quy trình', score: 1 },
          { label: 'Dùng viết email, tóm tắt tài liệu và hỗ trợ công thức Excel', score: 2 },
          { label: 'Thiết kế prompt có cấu trúc, phân tích file dữ liệu và tự động hóa workflow', score: 3 },
        ],
      },
      {
        id: 'da-5',
        prompt: 'Mục tiêu chính của bạn trong 6 tháng tới với dữ liệu & AI?',
        options: [
          { label: 'Làm việc văn phòng nhanh hơn, tiết kiệm 5–10 giờ mỗi tuần', score: 1 },
          { label: 'Trở thành Business / Data Analyst phân tích dữ liệu kinh doanh', score: 2 },
          { label: 'Xây dựng hệ thống BI/AI nội bộ cho doanh nghiệp', score: 3 },
        ],
      },
    ],
    levels: [
      {
        minScore: 5,
        maxScore: 8,
        levelLabel: 'Nền tảng Tin học & AI Văn phòng',
        summary:
          'Bắt đầu ngay từ khóa AI Văn phòng, Excel chuyên sâu & Power BI nhập môn để tăng tốc năng suất làm việc ngay lập tức.',
        recommendedKeywords: ['AI', 'Tin học', 'Python', 'Power BI'],
      },
      {
        minScore: 9,
        maxScore: 12,
        levelLabel: 'Chuyên viên Phân tích Dữ liệu (Junior–Mid DA/BI)',
        summary:
          'Bạn đã sẵn sàng học chuyên sâu Python phân tích dữ liệu, SQL thực chiến và thiết kế Dashboard quản trị Power BI.',
        recommendedKeywords: ['Python', 'Power BI', 'Dữ liệu', 'Công nghệ'],
      },
      {
        minScore: 13,
        maxScore: 15,
        levelLabel: 'Chuyên gia Dữ liệu & Ứng dụng AI Nâng cao',
        summary:
          'Năng lực dữ liệu xuất sắc! Hãy chọn các khóa chuyên đề AI tạo sinh, Machine Learning ứng dụng hoặc quản trị hệ thống.',
        recommendedKeywords: ['Python', 'AI', 'Chứng chỉ', 'Dữ liệu'],
      },
    ],
  },
  {
    id: 'track-ielts',
    title: 'Tiếng Anh Giao tiếp & Chứng chỉ IELTS',
    subtitle: 'Xác định nhanh band điểm ước lượng và lớp luyện thi phù hợp lịch đi làm',
    durationText: '3 phút · 5 câu trắc nghiệm',
    relatedCategoryId: 'ngoai-ngu',
    questions: [
      {
        id: 'ie-1',
        prompt: 'Chọn câu đúng ngữ pháp trong văn phong học thuật (IELTS Writing):',
        options: [
          { label: 'Despite of the high cost, many students enroll in evening classes.', score: 1 },
          { label: 'Although the high cost, many students enroll in evening classes.', score: 1 },
          { label: 'Despite the high cost, many students enroll in evening classes.', score: 3 },
        ],
      },
      {
        id: 'ie-2',
        prompt: 'Khả năng nghe hiểu video chuyên ngành hoặc họp tiếng Anh của bạn?',
        options: [
          { label: 'Cần phụ đề tiếng Việt, chỉ nắm được từ khóa rời rạc', score: 1 },
          { label: 'Hiểu khoảng 60–70% ý chính khi người nói nói tốc độ vừa', score: 2 },
          { label: 'Hiểu trên 85% ý chính và có thể ghi chú phản hồi trực tiếp', score: 3 },
        ],
      },
      {
        id: 'ie-3',
        prompt: 'Chọn từ đồng nghĩa chính xác nhất với "mitigate" trong báo cáo kinh tế:',
        options: [
          { label: 'Alleviate / Reduce the severity of', score: 3 },
          { label: 'Accelerate rapidly', score: 1 },
          { label: 'Investigate thoroughly', score: 1 },
        ],
      },
      {
        id: 'ie-4',
        prompt: 'Khi cần viết bài luận 250 từ trong 40 phút, bạn cảm thấy thế nào?',
        options: [
          { label: 'Thường bí ý tưởng và dịch từng câu từ tiếng Việt sang', score: 1 },
          { label: 'Viết đủ độ dài nhưng từ vựng còn lặp và thiếu liên kết mượt', score: 2 },
          { label: 'Lập dàn ý nhanh trong 5 phút và diễn đạt mạch lạc bằng collocations', score: 3 },
        ],
      },
      {
        id: 'ie-5',
        prompt: 'Mục tiêu chứng chỉ tiếng Anh bạn cần đạt?',
        options: [
          { label: 'Giao tiếp công sở / TOEIC 600+ để xin việc & thăng tiến', score: 1 },
          { label: 'IELTS 6.0 – 6.5 để tốt nghiệp, xét học bổng hoặc làm công ty đa quốc gia', score: 2 },
          { label: 'IELTS 7.0 – 8.0+ cho du học sau đại học hoặc giảng dạy', score: 3 },
        ],
      },
    ],
    levels: [
      {
        minScore: 5,
        maxScore: 8,
        levelLabel: 'Ước lượng IELTS 4.0 – 5.0 (Củng cố nền tảng)',
        summary:
          'Nên chọn lớp lấy lại nền tảng ngữ pháp, phát âm và giao tiếp thực tế trước khi bước vào giai đoạn giải đề IELTS chuyên sâu.',
        recommendedKeywords: ['IELTS', 'Tiếng Anh', 'TOEIC', 'Ngoại ngữ'],
      },
      {
        minScore: 9,
        maxScore: 12,
        levelLabel: 'Ước lượng IELTS 5.5 – 6.5 (Tăng tốc luyện đề)',
        summary:
          'Nền tảng khá tốt! Lớp IELTS 6.5+ cấp tốc buổi tối hoặc cuối tuần sẽ giúp bạn nâng điểm Speaking & Writing nhanh nhất.',
        recommendedKeywords: ['IELTS', 'Ngoại ngữ', 'Chứng chỉ'],
      },
      {
        minScore: 13,
        maxScore: 15,
        levelLabel: 'Ước lượng IELTS 7.0+ (Chuyên sâu học thuật)',
        summary:
          'Trình độ xuất sắc! Bạn phù hợp với lớp IELTS Intensive 7.5+ hoặc các chương trình MBA/Chuyên ngành giảng dạy bằng tiếng Anh.',
        recommendedKeywords: ['IELTS', 'MBA', 'Quốc tế'],
      },
    ],
  },
];

export const INITIAL_VOUCHERS: VoucherCampaign[] = [
  {
    id: 'vc-early-2027',
    code: 'TUYENSINH2027',
    institutionId: 'ueh',
    institutionName: 'Đại học Kinh tế TP.HCM (UEH)',
    title: 'Ưu đãi đăng ký sớm đợt Xuân 2027 (Early Bird)',
    type: 'early-bird',
    discountPercent: 10,
    maxUses: 100,
    usedCount: 42,
    expiresAt: '2027-01-31',
    active: true,
  },
  {
    id: 'vc-group-khtn',
    code: 'NHOM3KHTN',
    institutionId: 'hcmus',
    institutionName: 'Trung tâm Tin học ĐH KHTN',
    title: 'Giảm học phí nhóm từ 3 học viên (Lớp CNTT & Data)',
    type: 'group',
    discountPercent: 15,
    maxUses: 60,
    usedCount: 19,
    expiresAt: '2027-02-28',
    active: true,
  },
  {
    id: 'vc-hb-ielts',
    code: 'HOCBONG12',
    institutionId: 'hcmussh',
    institutionName: 'TT Ngoại ngữ ĐH KHXH&NV',
    title: 'Học bổng khuyến học Sinh viên & Người chuyển nghề',
    type: 'scholarship',
    discountPercent: 12,
    maxUses: 50,
    usedCount: 27,
    expiresAt: '2027-01-25',
    active: true,
  },
  {
    id: 'vc-b2b-corp',
    code: 'DOANHNGHIEP20',
    institutionId: 'ftu',
    institutionName: 'Đại học Ngoại thương (FTU)',
    title: 'Gói đào tạo doanh nghiệp B2B (từ 5 nhân sự)',
    type: 'b2b',
    discountPercent: 20,
    maxUses: 30,
    usedCount: 8,
    expiresAt: '2027-03-15',
    active: true,
  },
];

/**
 * @deprecated Synthetic demo helper only — MUST NOT be rendered on live course pages.
 * Use `getVerifiedOutcomeIfPublishable(course)` from `src/utils/catalogCounting.ts`.
 */
export function getAlumniOutcomeForCourse(courseId: string, tuitionVnd: number): AlumniOutcomeStats {
  const hash = courseId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const completionRate = 89 + (hash % 9);
  const instructorRating = Number((4.6 + ((hash % 4) * 0.1)).toFixed(1));
  const facilityRating = Number((4.5 + ((hash % 5) * 0.1)).toFixed(1));
  const salaryBeforeM = 11 + (hash % 6);
  const salaryJump = tuitionVnd > 10_000_000 ? 12 + (hash % 8) : 6 + (hash % 6);
  const quotes = [
    {
      quote:
        'Giảng viên dạy sát case thực tế tại doanh nghiệp, học xong tuần thứ 6 mình đã áp dụng ngay vào báo cáo và được đề xuất tăng lương.',
      name: 'Nguyễn Thị Lan Anh',
      role: 'Trưởng nhóm Kinh doanh · Công ty SaaS Quận 1',
    },
    {
      quote:
        'Lịch học buổi tối gần chỗ làm rất tiện di chuyển, giáo trình rõ ràng, đội ngũ trợ giảng sửa bài kỹ kể cả ngoài giờ.',
      name: 'Trần Minh Quân',
      role: 'Chuyên viên Phân tích Dữ liệu · Fintech TP.HCM',
    },
    {
      quote:
        'Chứng chỉ được nhà tuyển dụng công nhận rộng rãi, đặc biệt phần dự án cuối khóa giúp CV mình nổi bật hẳn khi phỏng vấn chuyển ngành.',
      name: 'Lê Hoàng Phúc',
      role: 'Quản lý Vận hành · Doanh nghiệp Logistics',
    },
  ];
  const picked = quotes[hash % quotes.length];
  return {
    completionRate,
    instructorRating,
    facilityRating,
    salaryBeforeM,
    salaryAfterM: salaryBeforeM + salaryJump,
    verifiedCount: 38 + (hash % 95),
    highlightQuote: picked.quote,
    alumniName: picked.name,
    alumniRoleAfter: picked.role,
  };
}
