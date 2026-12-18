export interface ExamScheduleItem {
  id: string;
  examName: string;
  category: 'Ngoại ngữ' | 'Tin học & Dữ liệu' | 'Tài chính – Kế toán' | 'Đánh giá năng lực';
  organizer: string;
  examDate: string;
  registrationDeadline: string;
  feeVnd: number;
  locations: string;
  format: 'Thi trên máy tính' | 'Thi giấy' | 'Trực tuyến có giám thị';
  relatedCategoryId: string;
  tips: string;
}

export interface MockTestQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MockTestPack {
  id: string;
  title: string;
  track: string;
  durationMinutes: number;
  level: 'Cơ bản' | 'Trung cấp' | 'Thực chiến';
  summary: string;
  recommendedCategoryId: string;
  questions: MockTestQuestion[];
}

export interface StudyDocumentItem {
  id: string;
  title: string;
  track: string;
  pages: string;
  format: 'PDF' | 'Excel Template' | 'Checklist';
  summary: string;
  highlights: string[];
  downloads: number;
}

export interface VerifiedReviewItem {
  id: string;
  courseTitle: string;
  institutionName: string;
  alumniName: string;
  batchLabel: string;
  rating: number;
  outcomeNote: string;
  comment: string;
  createdAt: string;
}

export interface StudyBuddyGroup {
  id: string;
  courseId: string;
  courseTitle: string;
  institutionName: string;
  leaderName: string;
  district: string;
  targetSize: number;
  currentMembers: string[];
  groupDiscountPercent: number;
  startDate: string;
  note: string;
}

export interface IndustryMentor {
  id: string;
  name: string;
  role: string;
  company: string;
  track: 'Dữ liệu & BI' | 'Tài chính – Kế toán' | 'Marketing & Sales' | 'CNTT & AI';
  experienceYears: number;
  alumniOf: string;
  bio: string;
  topics: string[];
  nextSlots: string[];
  feeLabel: string;
  rating: number;
  sessionsCompleted: number;
}

export interface MentorBookingRecord {
  id: string;
  mentorId: string;
  mentorName: string;
  mentorRole: string;
  slot: string;
  learnerName: string;
  phone: string;
  goal: string;
  bookingCode: string;
  createdAt: string;
}

export interface PartnerJobOpportunity {
  id: string;
  title: string;
  company: string;
  city: string;
  salaryRange: string;
  level: 'Thực tập sinh' | 'Junior / Fresher' | 'Chuyên viên';
  requiredSkills: string[];
  preferredCertificateKeyword: string;
  deadline: string;
  summary: string;
}

export const INITIAL_EXAM_SCHEDULES: ExamScheduleItem[] = [
  {
    id: 'ex-ielts-01',
    examName: 'Kỳ thi IELTS Academic & General Training (Thi máy)',
    category: 'Ngoại ngữ',
    organizer: 'IDP Education & British Council Việt Nam',
    examDate: '24/01/2027',
    registrationDeadline: '17/01/2027',
    feeVnd: 4664000,
    locations: 'TP.HCM (Q.1, Q.3, Q.10) · Hà Nội · Đà Nẵng',
    format: 'Thi trên máy tính',
    relatedCategoryId: 'ngoai-ngu',
    tips: 'Có kết quả sau 2–5 ngày làm việc, hỗ trợ thi lại 1 kỹ năng (One Skill Retake).',
  },
  {
    id: 'ex-vstep-02',
    examName: 'Kỳ thi Đánh giá năng lực Tiếng Anh 6 bậc VSTEP (B1–C1)',
    category: 'Ngoại ngữ',
    organizer: 'ĐH Khoa học Xã hội & Nhân văn – ĐHQG TP.HCM',
    examDate: '31/01/2027',
    registrationDeadline: '18/01/2027',
    feeVnd: 1800000,
    locations: 'Đinh Tiên Hoàng (Q.1) & Thủ Đức, TP.HCM',
    format: 'Thi trên máy tính',
    relatedCategoryId: 'ngoai-ngu',
    tips: 'Chứng chỉ chuẩn Bộ GD&ĐT dùng cho tốt nghiệp Đại học, đầu vào Thạc sĩ và thi công chức.',
  },
  {
    id: 'ex-mos-03',
    examName: 'Kỳ thi Chứng chỉ Tin học Văn phòng Quốc tế MOS (Excel / PowerPoint)',
    category: 'Tin học & Dữ liệu',
    organizer: 'IIG Việt Nam & Trung tâm Tin học ĐH KHTN',
    examDate: '19/01/2027',
    registrationDeadline: '12/01/2027',
    feeVnd: 920000,
    locations: 'Quận 5, Quận 10 (TP.HCM) · Cầu Giấy (Hà Nội)',
    format: 'Thi trên máy tính',
    relatedCategoryId: 'cntt',
    tips: 'Cấp chứng chỉ Microsoft có giá trị vĩnh viễn toàn cầu, miễn học phần tin học tại nhiều đại học.',
  },
  {
    id: 'ex-ktt-04',
    examName: 'Kỳ thi Cấp Chứng chỉ Kế toán trưởng Doanh nghiệp (Đợt 1/2027)',
    category: 'Tài chính – Kế toán',
    organizer: 'ĐH Kinh tế TP.HCM (UEH) theo khung Bộ Tài chính',
    examDate: '07/02/2027',
    registrationDeadline: '25/01/2027',
    feeVnd: 850000,
    locations: 'Cơ sở B – 279 Nguyễn Tri Phương, Q.10, TP.HCM',
    format: 'Thi giấy',
    relatedCategoryId: 'tai-chinh',
    tips: 'Yêu cầu tối thiểu 2 năm kinh nghiệm kế toán (hệ Đại học) hoặc 3 năm (Cao đẳng/Trung cấp).',
  },
  {
    id: 'ex-dgnl-05',
    examName: 'Kỳ thi Đánh giá năng lực ĐHQG TP.HCM (Đợt 1/2027)',
    category: 'Đánh giá năng lực',
    organizer: 'Trung tâm Khảo thí & Đánh giá Chất lượng ĐHQG TP.HCM',
    examDate: '28/03/2027',
    registrationDeadline: '28/02/2027',
    feeVnd: 300000,
    locations: '24 tỉnh thành từ Đà Nẵng đến Cà Mau',
    format: 'Thi giấy',
    relatedCategoryId: 'ky-nang',
    tips: 'Kết quả được hơn 100 trường Đại học, Cao đẳng sử dụng xét tuyển thẳng năm 2027.',
  },
  {
    id: 'ex-toeic-06',
    examName: 'Kỳ thi TOEIC 4 Kỹ năng Chuẩn Quốc tế (Listening, Reading, Speaking, Writing)',
    category: 'Ngoại ngữ',
    organizer: 'IIG Việt Nam',
    examDate: '26/01/2027',
    registrationDeadline: '19/01/2027',
    feeVnd: 1500000,
    locations: 'TP.HCM · Hà Nội · Đà Nẵng · Cần Thơ',
    format: 'Thi trên máy tính',
    relatedCategoryId: 'ngoai-ngu',
    tips: 'Đăng ký trực tuyến trước ít nhất 7 ngày, mang CCCD gắn chip bản gốc khi dự thi.',
  },
];

export const MOCK_TEST_PACKS: MockTestPack[] = [
  {
    id: 'mock-data-sql',
    title: 'Đề kiểm tra nhanh Tư duy Dữ liệu, Excel & SQL cơ bản',
    track: 'Dữ liệu & Power BI',
    durationMinutes: 5,
    level: 'Thực chiến',
    summary: 'Đánh giá nhanh khả năng đọc số liệu kinh doanh, viết truy vấn SQL và tư duy lập báo cáo KPI.',
    recommendedCategoryId: 'cntt',
    questions: [
      {
        id: 'q1',
        prompt: 'Trong SQL, mệnh đề nào dùng để lọc kết quả SAU KHI đã gom nhóm bằng GROUP BY?',
        options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
        correctIndex: 1,
        explanation: 'WHERE lọc từng dòng trước khi gom nhóm; HAVING dùng để lọc trên kết quả tổng hợp sau GROUP BY.',
      },
      {
        id: 'q2',
        prompt: 'Công thức Excel nào tìm giá trị từ phải sang trái linh hoạt nhất trong Excel 365 mà không cần đếm số cột?',
        options: ['VLOOKUP', 'HLOOKUP', 'XLOOKUP', 'SUMIF'],
        correctIndex: 2,
        explanation: 'XLOOKUP hỗ trợ tìm kiếm hai chiều (trái/phải), có sẵn giá trị mặc định nếu không tìm thấy.',
      },
      {
        id: 'q3',
        prompt: 'Chỉ số nào phản ánh tỷ lệ lợi nhuận còn lại sau khi trừ giá vốn hàng bán (COGS) trên doanh thu thuần?',
        options: [
          'Biên lợi nhuận gộp (Gross Margin)',
          'Tỷ suất hoàn vốn (ROI)',
          'Vòng quay tồn kho',
          'Chi phí thu hút khách hàng (CAC)',
        ],
        correctIndex: 0,
        explanation: 'Gross Margin = (Doanh thu thuần - Giá vốn hàng bán) / Doanh thu thuần.',
      },
      {
        id: 'q4',
        prompt: 'Trong Power BI, mô hình dữ liệu chuẩn giúp báo cáo chạy nhanh và viết hàm DAX ít lỗi nhất là gì?',
        options: [
          'Gộp tất cả vào 1 bảng phẳng duy nhất',
          'Mô hình hình sao (Star Schema: Fact & Dimension)',
          'Liên kết nhiều-nhiều giữa mọi bảng',
          'Lưu toàn bộ công thức trong Excel trước khi nạp',
        ],
        correctIndex: 1,
        explanation: 'Star Schema tách bảng giao dịch (Fact) và bảng danh mục (Dimension) giúp tối ưu hiệu năng DAX.',
      },
    ],
  },
  {
    id: 'mock-ielts-toeic',
    title: 'Mini-Test Đọc hiểu & Ngữ pháp Công sở (Chuẩn TOEIC 650+ / IELTS 6.0)',
    track: 'Ngoại ngữ Quốc tế',
    durationMinutes: 5,
    level: 'Trung cấp',
    summary: 'Kiểm tra vốn từ vựng thương mại, cấu trúc câu điều kiện và ngữ pháp hay gặp trong đề thi thật.',
    recommendedCategoryId: 'ngoai-ngu',
    questions: [
      {
        id: 'e1',
        prompt: 'The revised budget proposal must be submitted _______ Friday at 5:00 PM.',
        options: ['until', 'by', 'within', 'during'],
        correctIndex: 1,
        explanation: 'Dùng "by + mốc thời gian" để chỉ hạn chót (deadline) phải hoàn thành một hành động.',
      },
      {
        id: 'e2',
        prompt: 'Had the logistics team notified us earlier, we _______ the delivery schedule immediately.',
        options: [
          'would adjust',
          'will have adjusted',
          'would have adjusted',
          'adjusted',
        ],
        correctIndex: 2,
        explanation: 'Đảo ngữ câu điều kiện loại 3 (Had + S + V3, S + would have + V3) diễn tả giả định trái quá khứ.',
      },
      {
        id: 'e3',
        prompt: 'All participants are strongly encouraged to review the safety guidelines prior to _______ the laboratory.',
        options: ['enter', 'entering', 'entered', 'entrance'],
        correctIndex: 1,
        explanation: 'Sau giới từ "prior to" (trước khi) cần dùng V-ing (gerund) hoặc danh từ.',
      },
      {
        id: 'e4',
        prompt: 'Despite the tight deadline, the product launch was remarkably _______.',
        options: ['succeed', 'success', 'successful', 'successfully'],
        correctIndex: 2,
        explanation: 'Sau động từ "was" và trạng từ "remarkably" cần một tính từ (successful).',
      },
    ],
  },
  {
    id: 'mock-career-fit',
    title: 'Trắc nghiệm Định hướng Chuyển nghề & Chọn Khóa học (Holland nhanh)',
    track: 'Hướng nghiệp & Kỹ năng',
    durationMinutes: 4,
    level: 'Cơ bản',
    summary: 'Xác định nhanh thế mạnh tự nhiên của bạn thuộc nhóm Phân tích, Kinh doanh hay Sáng tạo – Công nghệ.',
    recommendedCategoryId: 'kinh-doanh',
    questions: [
      {
        id: 'c1',
        prompt: 'Khi nhận một vấn đề mới ở công ty, bước đầu tiên khiến bạn hứng thú nhất là:',
        options: [
          'Thu thập bảng số liệu, tìm nguyên nhân gốc rễ',
          'Trò chuyện với khách hàng và thuyết phục đối tác',
          'Thiết kế quy trình tự động hóa bằng công cụ số',
          'Lập kế hoạch ngân sách và kiểm soát rủi ro chặt chẽ',
        ],
        correctIndex: 0,
        explanation: 'Cả 4 phong cách đều tương ứng với các nhóm nghề thu nhập cao: Data, B2B Sales, AI/Tech và Tài chính.',
      },
      {
        id: 'c2',
        prompt: 'Mục tiêu ưu tiên nhất của bạn khi đi học thêm trong 6 tháng tới là gì?',
        options: [
          'Đạt chứng chỉ uy tín để nâng bậc lương hoặc thăng chức',
          'Chuyển sang ngành mới có nhu cầu tuyển dụng cao hơn',
          'Tự động hóa công việc hằng ngày tiết kiệm 5–8 giờ/tuần',
          'Mở rộng mối quan hệ chuyên môn và tìm cố vấn ngành',
        ],
        correctIndex: 0,
        explanation: 'Xác định rõ mục tiêu giúp bạn chọn đúng hệ đào tạo (Chứng chỉ ngắn hạn vs Chuyên đề thực chiến).',
      },
      {
        id: 'c3',
        prompt: 'Hình thức học nào giúp bạn duy trì kỷ luật hoàn thành trên 90% buổi học?',
        options: [
          'Học trực tiếp buổi tối gần nhà/cơ quan có giảng viên kèm',
          'Học Online Live tương tác 2 chiều có bài tập thực hành',
          'Học tập trung Thứ 7 – Chủ nhật cùng nhóm đồng nghiệp',
          'Tự học theo dự án cá nhân kèm mentor góp ý mỗi tuần',
        ],
        correctIndex: 0,
        explanation: 'Khoảng cách di chuyển dưới 5km hoặc lịch cuối tuần là yếu tố tăng gấp đôi tỷ lệ hoàn thành khóa học.',
      },
    ],
  },
];

export const STUDY_DOCUMENTS: StudyDocumentItem[] = [
  {
    id: 'doc-01',
    title: 'Sổ tay 35 Hàm Excel & Power Query Thực chiến cho Người đi làm 2027',
    track: 'Dữ liệu & Văn phòng',
    pages: '28 trang',
    format: 'PDF',
    summary: 'Tổng hợp công thức XLOOKUP, SUMIFS, PivotTable và mẫu tự động gộp 12 sheet báo cáo tháng.',
    highlights: [
      'Minh họa trực quan từng bước bằng dữ liệu bán hàng Việt Nam',
      'Kèm bảng xử lý 10 lỗi #N/A, #VALUE!, #REF! thường gặp',
      'Áp dụng ngay cho Kế toán, Nhân sự, Sales Admin và Marketing',
    ],
    downloads: 1840,
  },
  {
    id: 'doc-02',
    title: 'Bộ đề & Cấu trúc Viết IELTS Writing Task 2 ăn điểm 6.5–7.5',
    track: 'Ngoại ngữ Quốc tế',
    pages: '22 trang',
    format: 'PDF',
    summary: 'Khung dàn ý 5 dạng đề phổ biến kèm 120 cụm từ học thuật tự nhiên (Collocations) tránh lỗi dịch từng chữ.',
    highlights: [
      'Phân tích bài mẫu Band 6.0 nâng cấp lên Band 7.5 từng câu',
      'Checklist tự kiểm tra Coherence & Cohesion trong 3 phút cuối',
      'Phù hợp người đi làm tự ôn 45 phút mỗi tối',
    ],
    downloads: 2390,
  },
  {
    id: 'doc-03',
    title: 'Mẫu File Dự báo Dòng tiền & Đọc nhanh Báo cáo Tài chính SME',
    track: 'Tài chính – Kế toán',
    pages: '6 sheets',
    format: 'Excel Template',
    summary: 'File chuẩn hóa giúp quản lý và kế toán theo dõi P&L, công nợ, điểm hòa vốn theo tháng.',
    highlights: [
      'Tự động vẽ biểu đồ dòng tiền vào/ra 12 tháng',
      'Có sẵn cảnh báo ngưỡng tồn quỹ an toàn cho doanh nghiệp nhỏ',
      'Dễ dàng tùy biến cho ngành thương mại, dịch vụ và F&B',
    ],
    downloads: 1275,
  },
  {
    id: 'doc-04',
    title: 'Checklist 15 Tiêu chí Đánh giá Khóa học Uy tín Trước khi Đóng Học phí',
    track: 'Cẩm nang Học viên',
    pages: '1 trang A4',
    format: 'Checklist',
    summary: 'Giúp học viên tránh bẫy học phí ẩn, kiểm tra giá trị pháp lý của chứng chỉ và chính sách học bù/bảo lưu.',
    highlights: [
      'Cách kiểm tra mã kiểm định và đơn vị cấp phôi bằng',
      'Bộ câu hỏi bắt buộc nên hỏi tư vấn viên trước khi ghi danh',
      'Tính điểm hoàn vốn (ROI) sau khi hoàn thành khóa học',
    ],
    downloads: 3120,
  },
];

export const INITIAL_VERIFIED_REVIEWS: VerifiedReviewItem[] = [
  {
    id: 'vrev-1',
    courseTitle: 'Phân tích Dữ liệu Kinh doanh với Python & Power BI',
    institutionName: 'ĐH Kinh tế TP.HCM (UEH)',
    alumniName: 'Nguyễn Minh Quân',
    batchLabel: 'Cựu học viên K26 · Đã xác thực chứng chỉ',
    rating: 5,
    outcomeNote: 'Chuyển từ Sales Admin sang Business Analyst (+38% thu nhập)',
    comment: 'Giảng viên dạy rất sát dữ liệu doanh nghiệp thật, không lan man lý thuyết. Mình dùng ngay đồ án cuối khóa để phỏng vấn và đậu vị trí BA sau 3 tuần tốt nghiệp.',
    createdAt: '14/12/2026',
  },
  {
    id: 'vrev-2',
    courseTitle: 'Luyện thi IELTS 6.5+ Chuyên sâu cho Người đi làm',
    institutionName: 'TT Ngoại ngữ ĐH KHXH&NV',
    alumniName: 'Trần Thảo Linh',
    batchLabel: 'Cựu học viên K19 · Đạt 7.0 IELTS',
    rating: 5,
    outcomeNote: 'Đạt Overall 7.0 (Writing 6.5) sau 10 tuần học tối',
    comment: 'Thầy cô sửa bài Writing cực kỳ chi tiết từng lỗi diễn đạt. Sĩ số lớp khoảng 14 người nên buổi nào cũng được luyện Speaking trực tiếp.',
    createdAt: '16/12/2026',
  },
  {
    id: 'vrev-3',
    courseTitle: 'Ứng dụng AI Tạo sinh & Tự động hóa Quy trình Văn phòng',
    institutionName: 'TT Tin học ĐH KHTN (CSC)',
    alumniName: 'Phạm Đức Anh',
    batchLabel: 'Cựu học viên K12 · Trưởng nhóm Vận hành',
    rating: 4.8,
    outcomeNote: 'Giảm 6 giờ/tuần cho khâu tổng hợp báo cáo & email',
    comment: 'Khóa học ngắn gọn cuối tuần nhưng thực hành chiếm 80%. Rất đáng tiền cho anh chị em văn phòng muốn ứng dụng AI vào Excel và quy trình hằng ngày.',
    createdAt: '17/12/2026',
  },
];

export const INITIAL_STUDY_BUDDY_GROUPS: StudyBuddyGroup[] = [
  {
    id: 'sbg-1',
    courseId: 'c-ueh-01',
    courseTitle: 'Phân tích Dữ liệu Kinh doanh với Python & Power BI',
    institutionName: 'ĐH Kinh tế TP.HCM (UEH)',
    leaderName: 'Hoàng Minh (Q.10)',
    district: 'Quận 10, TP.HCM',
    targetSize: 4,
    currentMembers: ['Hoàng Minh', 'Ngọc Ánh', 'Tuấn Kiệt'],
    groupDiscountPercent: 12,
    startDate: '12/01/2027',
    note: 'Cần thêm 1 bạn đăng ký chung lớp Tối 2-4-6 để đủ nhóm 4 người giảm 12% học phí!',
  },
  {
    id: 'sbg-2',
    courseId: 'c-vnu-01',
    courseTitle: 'Luyện thi IELTS 6.5+ Chuyên sâu cho Người đi làm',
    institutionName: 'TT Ngoại ngữ ĐH KHXH&NV',
    leaderName: 'Lan Phương (Q.1)',
    district: 'Quận 1, TP.HCM',
    targetSize: 3,
    currentMembers: ['Lan Phương', 'Gia Bảo'],
    groupDiscountPercent: 10,
    startDate: '16/01/2027',
    note: 'Tìm thêm 1 bạn học cùng lớp cuối tuần & lập nhóm luyện Speaking 30 phút mỗi tối.',
  },
  {
    id: 'sbg-3',
    courseId: 'c-csc-01',
    courseTitle: 'Ứng dụng AI Tạo sinh & Tự động hóa Quy trình Văn phòng',
    institutionName: 'TT Tin học ĐH KHTN (CSC)',
    leaderName: 'Quốc Huy (Q.5)',
    district: 'Quận 5, TP.HCM',
    targetSize: 3,
    currentMembers: ['Quốc Huy'],
    groupDiscountPercent: 15,
    startDate: '09/01/2027',
    note: 'Đang gom nhóm 3 anh chị đi làm đăng ký chung đợt khai giảng gấp để giảm 15%.',
  },
];

export const INDUSTRY_MENTORS: IndustryMentor[] = [
  {
    id: 'mt-01',
    name: 'Lê Hoàng Nam',
    role: 'Senior Data Analytics Manager',
    company: 'Tập đoàn Bán lẻ & Thương mại điện tử TP.HCM',
    track: 'Dữ liệu & BI',
    experienceYears: 9,
    alumniOf: 'Cựu học viên & Giảng viên thỉnh giảng UEH',
    bio: 'Từng chuyển ngành từ Kinh tế sang Data Analytics, đã hướng dẫn hơn 60 học viên xây portfolio Power BI/SQL và phỏng vấn thành công.',
    topics: [
      'Lộ trình chuyển nghề Data cho người trái ngành không biết code',
      'Review CV & chọn dự án thực tế gây ấn tượng với nhà tuyển dụng',
      'Nên học Python, SQL hay Power BI trước?',
    ],
    nextSlots: ['Tối Thứ 5 (20:00)', 'Sáng Thứ 7 (09:30)', 'Chiều Chủ nhật (15:00)'],
    feeLabel: 'Miễn phí 20 phút đầu',
    rating: 4.9,
    sessionsCompleted: 84,
  },
  {
    id: 'mt-02',
    name: 'Nguyễn Thị Thanh Hương',
    role: 'Kế toán trưởng & Cố vấn Tài chính SME',
    company: 'Công ty Kiểm toán & Tư vấn Tài chính Việt Nam',
    track: 'Tài chính – Kế toán',
    experienceYears: 12,
    alumniOf: 'Thạc sĩ Tài chính UEH · Chứng chỉ CPA Việt Nam',
    bio: 'Chuyên cố vấn lộ trình từ Kế toán viên lên Kế toán tổng hợp, Kế toán trưởng và chuẩn bị hồ sơ thi chứng chỉ Bộ Tài chính.',
    topics: [
      'Lộ trình nâng bậc từ Kế toán nội bộ lên Kế toán trưởng',
      'Kinh nghiệm ôn thi chứng chỉ Kế toán trưởng & CPA',
      'Kỹ năng phân tích tài chính để nhảy sang vị trí Financial Analyst',
    ],
    nextSlots: ['Tối Thứ 6 (19:30)', 'Sáng Chủ nhật (10:00)'],
    feeLabel: 'Miễn phí 20 phút đầu',
    rating: 5.0,
    sessionsCompleted: 62,
  },
  {
    id: 'mt-03',
    name: 'Trần Nhật Minh',
    role: 'AI Solutions Architect & Tech Lead',
    company: 'Công ty Phần mềm & Chuyển đổi số Khu Công nghệ cao',
    track: 'CNTT & AI',
    experienceYears: 8,
    alumniOf: 'Cựu sinh viên ĐH Khoa học Tự nhiên TP.HCM',
    bio: 'Tư vấn thực tế chọn khóa học Lập trình, AI Automation và đánh giá chứng chỉ công nghệ nào thực sự có giá trị khi tuyển dụng.',
    topics: [
      'Chọn khóa AI Văn phòng hay AI Engineering theo nền tảng hiện tại',
      'Cách xây dựng sản phẩm thực tế thay vì chỉ học lý thuyết',
      'Mức lương thực tế & yêu cầu tuyển dụng ngành Tech 2027',
    ],
    nextSlots: ['Tối Thứ 4 (20:30)', 'Chiều Thứ 7 (14:30)'],
    feeLabel: 'Miễn phí 20 phút đầu',
    rating: 4.9,
    sessionsCompleted: 51,
  },
  {
    id: 'mt-04',
    name: 'Võ Mai Anh',
    role: 'Performance Marketing & Growth Lead',
    company: 'Agency Truyền thông & Thương mại số Q.1',
    track: 'Marketing & Sales',
    experienceYears: 7,
    alumniOf: 'Cựu học viên MBA & IELTS 8.0',
    bio: 'Đồng hành cùng bạn trẻ và người đi làm muốn chuyển sang Digital Marketing, B2B Growth hoặc nâng tiếng Anh để làm việc tại công ty đa quốc gia.',
    topics: [
      'So sánh khóa Digital Marketing tổng quan vs chuyên sâu Performance',
      'Chiến lược luyện IELTS 6.5+ khi chỉ có 1 giờ mỗi ngày',
      'Cách đàm phán tăng lương 25–40% sau khi nâng cấp kỹ năng',
    ],
    nextSlots: ['Tối Thứ 5 (19:30)', 'Sáng Thứ 7 (10:30)'],
    feeLabel: 'Miễn phí 20 phút đầu',
    rating: 4.8,
    sessionsCompleted: 47,
  },
];

export const PARTNER_JOB_OPPORTUNITIES: PartnerJobOpportunity[] = [
  {
    id: 'job-01',
    title: 'Chuyên viên Phân tích Dữ liệu Kinh doanh (Junior BI Analyst)',
    company: 'Công ty CP Bán lẻ Minh Phát',
    city: 'Quận 1, TP.HCM',
    salaryRange: '16 – 22 triệu/tháng',
    level: 'Junior / Fresher',
    requiredSkills: ['Power BI', 'SQL cơ bản', 'Excel nâng cao'],
    preferredCertificateKeyword: 'Dữ liệu',
    deadline: '30/01/2027',
    summary: 'Ưu tiên ứng viên có chứng chỉ Phân tích Dữ liệu QR từ UEH hoặc TT Tin học KHTN, chấp nhận chuyển ngành có đồ án thực tế.',
  },
  {
    id: 'job-02',
    title: 'Chuyên viên Tự động hóa Quy trình & Trợ lý AI Vận hành',
    company: 'Tập đoàn Logistics Đông Nam Á',
    city: 'Quận 7, TP.HCM',
    salaryRange: '15 – 20 triệu/tháng',
    level: 'Chuyên viên',
    requiredSkills: ['AI Tạo sinh', 'Automation Workflow', 'Excel'],
    preferredCertificateKeyword: 'AI',
    deadline: '05/02/2027',
    summary: 'Xây dựng mẫu báo cáo tự động và hỗ trợ đào tạo nội bộ công cụ AI cho khối văn phòng.',
  },
  {
    id: 'job-03',
    title: 'Kế toán Tổng hợp / Phó phòng Kế toán (Có phụ cấp chứng chỉ)',
    company: 'Công ty TNHH Sản xuất & Xuất khẩu Á Châu',
    city: 'Quận 3, TP.HCM',
    salaryRange: '20 – 28 triệu/tháng',
    level: 'Chuyên viên',
    requiredSkills: ['Báo cáo Tài chính', 'Kế toán Thuế', 'Chứng chỉ KTT'],
    preferredCertificateKeyword: 'Kế toán',
    deadline: '10/02/2027',
    summary: 'Ưu tiên hồ sơ đã hoàn thành hoặc đang theo học bồi dưỡng Kế toán trưởng; thưởng thêm 10% khi có chứng chỉ xác thực.',
  },
  {
    id: 'job-04',
    title: 'Thực tập sinh Kinh doanh Quốc tế & Điều phối Khách hàng (Tiếng Anh tốt)',
    company: 'Global Trade Hub Vietnam',
    city: 'Quận 1, TP.HCM · Hybrid',
    salaryRange: '8 – 12 triệu + thưởng',
    level: 'Thực tập sinh',
    requiredSkills: ['IELTS 6.5+ / TOEIC 750+', 'Giao tiếp B2B', 'PowerPoint'],
    preferredCertificateKeyword: 'IELTS',
    deadline: '28/01/2027',
    summary: 'Cơ hội lên chính thức sau 3 tháng, làm việc trực tiếp với đối tác Singapore và Nhật Bản.',
  },
];
