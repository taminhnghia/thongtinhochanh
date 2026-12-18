export interface AdmissionScoreRecord {
  id: string;
  institutionId: string;
  institutionShort: string;
  majorName: string;
  majorCode: string;
  examBlocks: string[];
  city: 'TP.HCM' | 'Hà Nội' | 'Cần Thơ' | 'Đà Nẵng';
  scoresByYear: { year: number; score: number }[]; // 2022–2026 on 30-point scale
  dgnlCutoff?: number; // ĐHQG 1200-point scale
  ieltsBonusNote: string;
  ieltsMinBandForBonus: number;
  ieltsConverted10?: number; // equivalent English score on 10-pt scale for IELTS 6.5
  competitionRatio: string;
  tuitionYearM: number;
  forecast2027: string;
  relatedCategoryId: string;
}

export const ADMISSION_SCORE_BENCHMARKS: AdmissionScoreRecord[] = [
  {
    id: 'adm-ueh-mkt',
    institutionId: 'ueh',
    institutionShort: 'ĐH Kinh tế TP.HCM (UEH)',
    majorName: 'Marketing & Truyền thông Số',
    majorCode: '7340115',
    examBlocks: ['A00', 'A01', 'D01', 'D07'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 27.5 },
      { year: 2023, score: 27.0 },
      { year: 2024, score: 27.2 },
      { year: 2025, score: 27.4 },
      { year: 2026, score: 27.6 },
    ],
    dgnlCutoff: 960,
    ieltsBonusNote: 'IELTS 6.0+ quy đổi 9.5–10 điểm môn Tiếng Anh & ưu tiên xét tuyển kết hợp',
    ieltsMinBandForBonus: 6.0,
    ieltsConverted10: 10,
    competitionRatio: '1 : 6.4',
    tuitionYearM: 36,
    forecast2027: '27.4 – 27.8 (Ổn định ở nhóm đỉnh khối Kinh tế)',
    relatedCategoryId: 'kinh-doanh',
  },
  {
    id: 'adm-hcmut-cs',
    institutionId: 'hcmut',
    institutionShort: 'ĐH Bách Khoa TP.HCM',
    majorName: 'Khoa học Máy tính & Trí tuệ Nhân tạo',
    majorCode: '7480101',
    examBlocks: ['A00', 'A01'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 27.6 },
      { year: 2023, score: 27.9 },
      { year: 2024, score: 28.2 },
      { year: 2025, score: 28.4 },
      { year: 2026, score: 28.6 },
    ],
    dgnlCutoff: 1035,
    ieltsBonusNote: 'IELTS 6.0+ quy đổi 10 điểm Tiếng Anh trong tổ hợp A01/D01 (xét kết hợp)',
    ieltsMinBandForBonus: 6.0,
    ieltsConverted10: 10,
    competitionRatio: '1 : 8.2',
    tuitionYearM: 32,
    forecast2027: '28.5 – 28.9 (Tăng nhẹ do xu hướng AI & Bán dẫn)',
    relatedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'adm-hcmus-ds',
    institutionId: 'csc-hcmus',
    institutionShort: 'ĐH Khoa học Tự nhiên TP.HCM',
    majorName: 'Khoa học Dữ liệu & Trí tuệ Nhân tạo',
    majorCode: '7480107',
    examBlocks: ['A00', 'A01', 'D07'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 27.2 },
      { year: 2023, score: 27.5 },
      { year: 2024, score: 27.8 },
      { year: 2025, score: 28.0 },
      { year: 2026, score: 28.1 },
    ],
    dgnlCutoff: 990,
    ieltsBonusNote: 'Cộng ưu tiên xét tuyển thẳng kết hợp IELTS từ 6.0 trở lên',
    ieltsMinBandForBonus: 6.0,
    ieltsConverted10: 9.5,
    competitionRatio: '1 : 7.1',
    tuitionYearM: 34,
    forecast2027: '27.9 – 28.4 (Cạnh tranh cao với thí sinh ĐGNL)',
    relatedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'adm-ftu2-ib',
    institutionId: 'ftu-cs2',
    institutionShort: 'ĐH Ngoại thương CS2 (FTU2)',
    majorName: 'Kinh tế Đối ngoại & Logistics Quốc tế',
    majorCode: '7310106',
    examBlocks: ['A00', 'A01', 'D01', 'D07'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 28.2 },
      { year: 2023, score: 28.3 },
      { year: 2024, score: 28.1 },
      { year: 2025, score: 28.3 },
      { year: 2026, score: 28.5 },
    ],
    dgnlCutoff: 1010,
    ieltsBonusNote: 'IELTS 6.5+ quy đổi 10 điểm Tiếng Anh, xét kết hợp học bạ / SAT từ 1380+',
    ieltsMinBandForBonus: 6.5,
    ieltsConverted10: 10,
    competitionRatio: '1 : 7.9',
    tuitionYearM: 45,
    forecast2027: '28.3 – 28.7 (Rất cao, lợi thế lớn nếu có IELTS 6.5+)',
    relatedCategoryId: 'kinh-doanh',
  },
  {
    id: 'adm-hust-ai',
    institutionId: 'hust-hn',
    institutionShort: 'ĐH Bách Khoa Hà Nội (HUST)',
    majorName: 'Khoa học Dữ liệu & Trí tuệ Nhân tạo (IT-E10)',
    majorCode: 'IT-E10',
    examBlocks: ['A00', 'A01'],
    city: 'Hà Nội',
    scoresByYear: [
      { year: 2022, score: 28.1 },
      { year: 2023, score: 28.8 },
      { year: 2024, score: 28.5 },
      { year: 2025, score: 28.7 },
      { year: 2026, score: 28.9 },
    ],
    dgnlCutoff: 1020,
    ieltsBonusNote: 'IELTS 6.0+ quy đổi 9.5–10 điểm Tiếng Anh & cộng điểm xét tuyển tài năng',
    ieltsMinBandForBonus: 6.0,
    ieltsConverted10: 10,
    competitionRatio: '1 : 9.1',
    tuitionYearM: 64,
    forecast2027: '28.7 – 29.1 (Nhóm ngành điểm chuẩn cao nhất cả nước)',
    relatedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'adm-neu-fintech',
    institutionId: 'neu-hn',
    institutionShort: 'ĐH Kinh tế Quốc dân (NEU)',
    majorName: 'Công nghệ Tài chính (Fintech) & Kiểm toán',
    majorCode: '7340205',
    examBlocks: ['A00', 'A01', 'D01', 'D07'],
    city: 'Hà Nội',
    scoresByYear: [
      { year: 2022, score: 27.6 },
      { year: 2023, score: 27.4 },
      { year: 2024, score: 27.7 },
      { year: 2025, score: 27.9 },
      { year: 2026, score: 28.1 },
    ],
    dgnlCutoff: 970,
    ieltsBonusNote: 'IELTS 5.5+ được quy đổi điểm xét kết hợp; IELTS 6.5 quy đổi 10 điểm Tiếng Anh',
    ieltsMinBandForBonus: 5.5,
    ieltsConverted10: 10,
    competitionRatio: '1 : 6.8',
    tuitionYearM: 42,
    forecast2027: '27.9 – 28.3 (Tăng đều nhờ nhu cầu Fintech & Ngân hàng số)',
    relatedCategoryId: 'tai-chinh',
  },
  {
    id: 'adm-ump-med',
    institutionId: 'ump-hcm',
    institutionShort: 'ĐH Y Dược TP.HCM (UMP)',
    majorName: 'Y khoa & Dược học Chính quy',
    majorCode: '7720101',
    examBlocks: ['B00'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 27.55 },
      { year: 2023, score: 27.34 },
      { year: 2024, score: 27.8 },
      { year: 2025, score: 27.9 },
      { year: 2026, score: 28.05 },
    ],
    ieltsBonusNote: 'Xét tuyển kết hợp IELTS 6.0+ giúp giảm ngưỡng chuẩn đầu vào ~0.6–0.9 điểm',
    ieltsMinBandForBonus: 6.0,
    ieltsConverted10: 9.5,
    competitionRatio: '1 : 7.5',
    tuitionYearM: 82,
    forecast2027: '27.8 – 28.2 (Ổn định ở mức rất cao khối B00)',
    relatedCategoryId: 'the-thao-y-hoc',
  },
  {
    id: 'adm-ulaw-biz',
    institutionId: 'ulaw-hcm',
    institutionShort: 'ĐH Luật TP.HCM (ULAW)',
    majorName: 'Luật Thương mại Quốc tế',
    majorCode: '7380109',
    examBlocks: ['A01', 'D01', 'D66'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 26.8 },
      { year: 2023, score: 26.5 },
      { year: 2024, score: 26.9 },
      { year: 2025, score: 27.1 },
      { year: 2026, score: 27.3 },
    ],
    ieltsBonusNote: 'IELTS 5.5+ đủ điều kiện xét tuyển sớm phương thức 1 (kết hợp học bạ)',
    ieltsMinBandForBonus: 5.5,
    ieltsConverted10: 9.5,
    competitionRatio: '1 : 5.4',
    tuitionYearM: 38,
    forecast2027: '27.0 – 27.5 (Tăng nhẹ theo nhu cầu Pháp chế Doanh nghiệp)',
    relatedCategoryId: 'kinh-doanh',
  },
  {
    id: 'adm-hcmue-eng',
    institutionId: 'hcmue-hcm',
    institutionShort: 'ĐH Sư phạm TP.HCM (HCMUE)',
    majorName: 'Sư phạm Tiếng Anh',
    majorCode: '7140231',
    examBlocks: ['D01'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 26.4 },
      { year: 2023, score: 26.7 },
      { year: 2024, score: 27.01 },
      { year: 2025, score: 27.3 },
      { year: 2026, score: 27.6 },
    ],
    ieltsBonusNote: 'Miễn học phí & hỗ trợ sinh hoạt phí Nghị định 116; ưu tiên IELTS 6.5+',
    ieltsMinBandForBonus: 6.5,
    ieltsConverted10: 10,
    competitionRatio: '1 : 8.5',
    tuitionYearM: 0,
    forecast2027: '27.5 – 28.0 (Cạnh tranh rất cao do chính sách miễn học phí)',
    relatedCategoryId: 'tieng-anh',
  },
  {
    id: 'adm-ptit-sec',
    institutionId: 'ptit-hn',
    institutionShort: 'Học viện Công nghệ BCVT (PTIT)',
    majorName: 'An toàn Thông tin & Công nghệ Đa phương tiện',
    majorCode: '7480202',
    examBlocks: ['A00', 'A01'],
    city: 'Hà Nội',
    scoresByYear: [
      { year: 2022, score: 26.5 },
      { year: 2023, score: 26.0 },
      { year: 2024, score: 26.3 },
      { year: 2025, score: 26.6 },
      { year: 2026, score: 26.8 },
    ],
    dgnlCutoff: 890,
    ieltsBonusNote: 'Xét tuyển kết hợp IELTS 5.5+ giúp tăng tỷ lệ trúng tuyển sớm trên 70%',
    ieltsMinBandForBonus: 5.5,
    ieltsConverted10: 9.5,
    competitionRatio: '1 : 5.8',
    tuitionYearM: 31,
    forecast2027: '26.6 – 27.1 (Nhu cầu nhân lực An ninh mạng tăng mạnh)',
    relatedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'adm-ctu-it',
    institutionId: 'ctu-ct',
    institutionShort: 'ĐH Cần Thơ (CTU)',
    majorName: 'Công nghệ Thông tin & Kinh doanh Quốc tế',
    majorCode: '7480201',
    examBlocks: ['A00', 'A01', 'D01'],
    city: 'Cần Thơ',
    scoresByYear: [
      { year: 2022, score: 24.8 },
      { year: 2023, score: 24.5 },
      { year: 2024, score: 25.0 },
      { year: 2025, score: 25.3 },
      { year: 2026, score: 25.6 },
    ],
    dgnlCutoff: 810,
    ieltsBonusNote: 'Miễn 100% học phần Anh văn căn bản khi có IELTS 5.5+ hoặc VSTEP B2',
    ieltsMinBandForBonus: 5.5,
    ieltsConverted10: 9.0,
    competitionRatio: '1 : 4.2',
    tuitionYearM: 21,
    forecast2027: '25.4 – 25.9 (Lựa chọn tối ưu học phí & đầu ra ĐBSCL)',
    relatedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'adm-tdtu-design',
    institutionId: 'tdtu-hcm',
    institutionShort: 'ĐH Tôn Đức Thắng (TDTU)',
    majorName: 'Thiết kế Đồ họa & Kinh doanh Quốc tế',
    majorCode: '7210403',
    examBlocks: ['H00', 'A01', 'D01'],
    city: 'TP.HCM',
    scoresByYear: [
      { year: 2022, score: 25.2 },
      { year: 2023, score: 25.4 },
      { year: 2024, score: 25.6 },
      { year: 2025, score: 25.9 },
      { year: 2026, score: 26.1 },
    ],
    dgnlCutoff: 850,
    ieltsBonusNote: 'Chương trình chuẩn quốc tế ưu tiên IELTS 5.5+, xét học bạ 5 học kỳ',
    ieltsMinBandForBonus: 5.5,
    ieltsConverted10: 9.5,
    competitionRatio: '1 : 4.9',
    tuitionYearM: 33,
    forecast2027: '25.9 – 26.4 (Tăng ổn định nhờ chuẩn QS Stars)',
    relatedCategoryId: 'cntt-do-hoa',
  },
];

/* ============================================================================
   FACT-CHECK DESK: ADMISSIONS WARNINGS & LIVE 7-POINT CLAIM AUDITOR
============================================================================ */
export interface FactCheckBulletin {
  id: string;
  date: string;
  severity: 'Cảnh báo cao' | 'Lưu ý pháp lý' | 'Đã xác minh';
  title: string;
  claimQuoted: string;
  verdict: string;
  legalBasis: string;
  safeAction: string;
}

export const FACT_CHECK_BULLETINS: FactCheckBulletin[] = [
  {
    id: 'fc-ielts-100',
    date: '18/12/2026',
    severity: 'Cảnh báo cao',
    title: 'Sự thật về lời quảng cáo "Bao đậu IELTS 6.5 – 7.0 sau 30 ngày không cần thi lại"',
    claimQuoted: '“Cam kết đầu ra IELTS 7.0 bằng văn bản chỉ sau 4 tuần, không đạt hoàn 200%”',
    verdict: 'SAI SỰ THẬT / DẤU HIỆU LỪA ĐẢO — Không đơn vị khảo thí nào (British Council, IDP) cho phép bao đậu. Hợp đồng thường cài điều kiện điểm danh 100% và làm bài kiểm tra nội bộ bất khả thi để từ chối hoàn tiền.',
    legalBasis: 'Thông tư 11/2022/TT-BGDĐT về liên kết tổ chức thi cấp chứng chỉ năng lực ngoại ngữ của nước ngoài.',
    safeAction: 'Chỉ học tại đơn vị minh bạch bài test đầu vào, lộ trình tối thiểu 120–200 giờ cho mỗi +1.0 band và đối chiếu hợp đồng hoàn học phí rõ ràng.',
  },
  {
    id: 'fc-ktt-3days',
    date: '16/12/2026',
    severity: 'Cảnh báo cao',
    title: 'Cẩn trọng dịch vụ "Cấp chứng chỉ Kế toán trưởng trong 3 ngày không cần đi học"',
    claimQuoted: '“Nhận phôi chứng chỉ Kế toán trưởng Bộ Tài chính sau 72h, miễn thi cuối khóa”',
    verdict: 'PHÔI GIẢ / KHÔNG CÓ GIÁ TRỊ PHÁP LÝ — Chứng chỉ Kế toán trưởng hợp pháp bắt buộc phải học đủ thời lượng quy định và thi sát hạch tại các trường/viện được Bộ Tài chính cấp phép.',
    legalBasis: 'Thông tư 199/2011/TT-BTC của Bộ Tài chính hướng dẫn tổ chức bồi dưỡng và cấp chứng chỉ Kế toán trưởng.',
    safeAction: 'Tra cứu mã phôi trực tiếp tại phòng đào tạo các trường Đại học (UEH, HVTC, HUB, ĐH Mở) hoặc công cụ xác thực QR trên ThôngTinHọcHành.',
  },
  {
    id: 'fc-ai-salary-guarantee',
    date: '14/12/2026',
    severity: 'Lưu ý pháp lý',
    title: 'Rà soát lời mời "Học lập trình AI 6 tuần, cam kết lương khởi điểm 35 triệu/tháng"',
    claimQuoted: '“Zero kinh nghiệm học 6 tuần ra trường nhận ngay lương 35–50 triệu”',
    verdict: 'THỔI PHỒNG QUÁ MỨC — Theo dữ liệu tuyển dụng 2026–2027, lương Junior lập trình / AI tại TP.HCM & Hà Nội thực tế dao động 15–22 triệu/tháng; mức 35+ triệu đòi hỏi 3–5 năm kinh nghiệm dự án thực.',
    legalBasis: 'Nghị định 38/2021/NĐ-CP về xử phạt hành vi quảng cáo sai sự thật, gây nhầm lẫn về chất lượng đào tạo.',
    safeAction: 'Kiểm chứng khung lương thực tế theo từng khu vực ở mục Lộ trình & Lương, đồng thời yêu cầu học thử 1 buổi trước khi đóng trọn gói.',
  },
  {
    id: 'fc-vstep-official',
    date: '12/12/2026',
    severity: 'Đã xác minh',
    title: 'Xác minh: Chứng chỉ VSTEP 6 bậc của các trường ĐH công lập đủ điều kiện thi công chức & Thạc sĩ',
    claimQuoted: '“Chứng chỉ VSTEP B1–B2 do ĐH Sư phạm TP.HCM, ULIS, HANU, ĐH Cần Thơ cấp có giá trị toàn quốc”',
    verdict: 'CHÍNH XÁC — Các trường Đại học có tên trong danh sách được Bộ GD&ĐT cấp phép tổ chức thi VSTEP đều có phôi chứng chỉ hợp lệ toàn quốc để xét đầu vào/đầu ra Thạc sĩ, Tiến sĩ và thi tuyển công chức.',
    legalBasis: 'Danh sách đơn vị đủ điều kiện tổ chức thi đánh giá năng lực ngoại ngữ theo Khung 6 bậc dùng cho Việt Nam — Bộ GD&ĐT.',
    safeAction: 'Đăng ký thi trực tiếp tại cổng chính thức của trường, tuyệt đối không chuyển khoản qua tài khoản cá nhân trung gian.',
  },
];

export interface FactCheckAuditResult {
  score: number; // 0-100 credibility
  level: 'Đáng tin cậy' | 'Cần xác minh thêm' | 'Cảnh báo rủi ro cao';
  flags: { label: string; status: 'pass' | 'warn' | 'risk'; detail: string }[];
  recommendation: string;
}

export function auditAdmissionsClaim(inputText: string): FactCheckAuditResult {
  const lower = inputText.toLowerCase();
  const flags: FactCheckAuditResult['flags'] = [];
  let score = 88;

  const hasGuaranteedPass =
    lower.includes('bao đậu') ||
    lower.includes('100% đậu') ||
    lower.includes('không cần học') ||
    lower.includes('không cần thi') ||
    lower.includes('miễn thi');
  if (hasGuaranteedPass) {
    score -= 42;
    flags.push({
      label: 'Cam kết "bao đậu / miễn thi"',
      status: 'risk',
      detail: 'Dấu hiệu vi phạm quy chế khảo thí. Mọi chứng chỉ hợp pháp (IELTS, VSTEP, Kế toán trưởng, CNTT) đều bắt buộc dự thi sát hạch.',
    });
  } else {
    flags.push({
      label: 'Quy chế kiểm tra & sát hạch',
      status: 'pass',
      detail: 'Không phát hiện dấu hiệu rao bán phôi bằng hoặc cam kết bao đậu trái phép.',
    });
  }

  const hasUnrealisticSpeed =
    lower.includes('3 ngày') ||
    lower.includes('72h') ||
    lower.includes('1 tuần có bằng') ||
    lower.includes('2 tuần') ||
    lower.includes('siêu tốc');
  if (hasUnrealisticSpeed) {
    score -= 28;
    flags.push({
      label: 'Thời lượng đào tạo bất thường',
      status: 'risk',
      detail: 'Thời gian cấp chứng chỉ quá ngắn so với chuẩn tối thiểu của Bộ GD&ĐT / chương trình nghề thực chiến.',
    });
  } else {
    flags.push({
      label: 'Thời lượng chương trình',
      status: 'pass',
      detail: 'Chưa phát hiện bất thường về thời lượng cấp tốc phi thực tế.',
    });
  }

  const hasInflatedSalary =
    lower.includes('lương 50 triệu') ||
    lower.includes('lương 40 triệu') ||
    lower.includes('lương 35 triệu') ||
    lower.includes('thu nhập trăm triệu') ||
    lower.includes('cam kết việc làm 100%');
  if (hasInflatedSalary) {
    score -= 22;
    flags.push({
      label: 'Thổi phồng cam kết thu nhập',
      status: 'warn',
      detail: 'Nên đối chiếu với Bảng lương Thị trường thực tế trên ThôngTinHọcHành; yêu cầu xem tỷ lệ học viên có việc làm được kiểm chứng.',
    });
  } else {
    flags.push({
      label: 'Tính thực tế về đầu ra nghề nghiệp',
      status: 'pass',
      detail: 'Thông điệp không có dấu hiệu thổi phồng thu nhập phi thực tế.',
    });
  }

  const hasPersonalTransferRisk =
    lower.includes('chuyển khoản cá nhân') ||
    lower.includes('cọc ngay') ||
    lower.includes('không hoàn cọc') ||
    lower.includes('giữ suất trong 10 phút');
  if (hasPersonalTransferRisk) {
    score -= 20;
    flags.push({
      label: 'Áp lực đóng tiền & tài khoản nhận phí',
      status: 'risk',
      detail: 'Tránh chuyển học phí vào tài khoản cá nhân không rõ pháp nhân hoặc chịu áp lực ép cọc gấp.',
    });
  } else {
    flags.push({
      label: 'Minh bạch thanh toán & hóa đơn',
      status: 'warn',
      detail: 'Luôn yêu cầu xuất hóa đơn / phiếu thu có mộc đỏ pháp nhân Trường hoặc dùng Thẻ Học Thử 0đ trước khi đóng trọn gói.',
    });
  }

  const mentionsVerifiedUni =
    lower.includes('ueh') ||
    lower.includes('bách khoa') ||
    lower.includes('khtn') ||
    lower.includes('rmit') ||
    lower.includes('ftu') ||
    lower.includes('neu') ||
    lower.includes('british council') ||
    lower.includes('sư phạm') ||
    lower.includes('y dược') ||
    lower.includes('đại học');
  if (mentionsVerifiedUni) {
    score = Math.min(96, score + 8);
    flags.push({
      label: 'Đơn vị đào tạo định danh',
      status: 'pass',
      detail: 'Có nhắc tới cơ sở giáo dục chính quy — vẫn nên kiểm tra lại trên trang con /truong/ chính thức để tránh mạo danh.',
    });
  } else {
    flags.push({
      label: 'Kiểm tra pháp nhân & giấy phép Sở GD&ĐT',
      status: 'warn',
      detail: 'Chưa thấy tên Trường Đại học / Học viện cụ thể. Hãy yêu cầu đơn vị cung cấp Quyết định thành lập & mẫu phôi chứng chỉ trước khi đăng ký.',
    });
  }

  score = Math.max(8, Math.min(98, score));
  const level: FactCheckAuditResult['level'] =
    score >= 75 ? 'Đáng tin cậy' : score >= 48 ? 'Cần xác minh thêm' : 'Cảnh báo rủi ro cao';

  const recommendation =
    level === 'Đáng tin cậy'
      ? 'Thông tin ban đầu tương đối minh bạch. Bạn nên kiểm tra lịch khai giảng, học thử 1 buổi và đối chiếu học phí trên Cổng Trường trước khi đóng tiền.'
      : level === 'Cần xác minh thêm'
      ? 'Có một số chi tiết dễ gây hiểu lầm. Hãy yêu cầu xem hợp đồng học phí, chính sách hoàn tiền bằng văn bản và đối chiếu phôi chứng chỉ gốc.'
      : 'CẢNH BÁO RỦI RO CAO: Tuyệt đối không chuyển cọc trước khi xác minh trực tiếp qua hotline chính thức của trường hoặc chọn các khóa đã xác thực trên ThôngTinHọcHành.';

  return { score, level, flags, recommendation };
}

/* ============================================================================
   HOLLAND (RIASEC) 12-QUESTION CAREER TEST + 2026–2030 AI-RESILIENCE INDEX
============================================================================ */
export type HollandCode = 'R' | 'I' | 'A' | 'S' | 'E' | 'C';

export interface HollandQuestion {
  id: string;
  code: HollandCode;
  textVi: string;
  textEn: string;
}

export const HOLLAND_QUESTIONS: HollandQuestion[] = [
  {
    id: 'hq-r1',
    code: 'R',
    textVi: 'Tôi thích làm việc với thiết bị thực tế, hệ thống kỹ thuật, ẩm thực/vận hành hoặc sản phẩm hữu hình.',
    textEn: 'I enjoy hands-on work with technical systems, hardware, culinary/operations, or tangible products.',
  },
  {
    id: 'hq-r2',
    code: 'R',
    textVi: 'Tôi thích trực tiếp bắt tay sửa lỗi, lắp ráp, điều phối hiện trường hoặc thực hành phòng lab hơn là họp bàn lý thuyết.',
    textEn: 'I prefer troubleshooting, lab practice, or on-site execution over abstract discussions.',
  },
  {
    id: 'hq-i1',
    code: 'I',
    textVi: 'Tôi hứng thú phân tích dữ liệu, tìm quy luật ẩn sau con số, viết mã lập trình hoặc nghiên cứu AI.',
    textEn: 'I enjoy analyzing data, finding patterns in numbers, coding, or researching AI systems.',
  },
  {
    id: 'hq-i2',
    code: 'I',
    textVi: 'Khi gặp vấn đề phức tạp, tôi luôn muốn đào sâu nguyên nhân gốc rễ bằng tư duy logic và bằng chứng thực tế.',
    textEn: 'When facing complex problems, I dig into root causes with logic and empirical evidence.',
  },
  {
    id: 'hq-a1',
    code: 'A',
    textVi: 'Tôi nhạy bén với màu sắc, bố cục hình ảnh, thiết kế giao diện sản phẩm (UI/UX), nội dung truyền thông hoặc kể chuyện thương hiệu.',
    textEn: 'I have a strong sense for visuals, UI/UX design, brand storytelling, or creative media.',
  },
  {
    id: 'hq-a2',
    code: 'A',
    textVi: 'Tôi thích tự do sáng tạo ý tưởng mới thay vì làm theo quy trình rập khuôn giống hệt nhau mỗi ngày.',
    textEn: 'I prefer creating original ideas over repeating rigid, identical daily routines.',
  },
  {
    id: 'hq-s1',
    code: 'S',
    textVi: 'Tôi thấy có năng lượng khi giảng dạy, hướng dẫn người khác tiến bộ, tư vấn hoặc chăm sóc sức khỏe cộng đồng.',
    textEn: 'I feel energized when teaching, coaching others, counseling, or supporting healthcare & education.',
  },
  {
    id: 'hq-s2',
    code: 'S',
    textVi: 'Tôi giỏi lắng nghe, thấu hiểu tâm lý người đối diện và kết nối mọi người cùng hợp tác hiệu quả.',
    textEn: 'I listen empathetically and help people communicate and collaborate effectively.',
  },
  {
    id: 'hq-e1',
    code: 'E',
    textVi: 'Tôi thích thuyết trình, đàm phán chốt hợp đồng, dẫn dắt đội nhóm kinh doanh hoặc xây chiến lược tăng trưởng doanh thu.',
    textEn: 'I enjoy pitching solutions, negotiating deals, leading business teams, or driving revenue growth.',
  },
  {
    id: 'hq-e2',
    code: 'E',
    textVi: 'Tôi sẵn sàng chịu trách nhiệm mục tiêu KPI, ra quyết định nhanh và tìm kiếm cơ hội thị trường mới.',
    textEn: 'I embrace KPI targets, make decisive calls, and spot new business opportunities.',
  },
  {
    id: 'hq-c1',
    code: 'C',
    textVi: 'Tôi làm việc rất chỉn chu với bảng tính tài chính, chứng từ xuất nhập khẩu, hợp đồng pháp lý hoặc chuẩn mực kế toán – thuế.',
    textEn: 'I excel at structured financial sheets, trade documents, legal compliance, and accounting standards.',
  },
  {
    id: 'hq-c2',
    code: 'C',
    textVi: 'Tôi ưu tiên sự chính xác, minh bạch số liệu, tuân thủ quy trình kiểm soát rủi ro và sắp xếp hệ thống khoa học.',
    textEn: 'I prioritize accuracy, risk control, regulatory compliance, and systematic organization.',
  },
];

export interface HollandProfileMeta {
  code: HollandCode;
  nameVi: string;
  nameEn: string;
  taglineVi: string;
  aiResilienceScore: number; // 0-100
  aiOutlookVi: string;
  aiAdviceVi: string;
  topCareers: string[];
  recommendedRoadmapId: string;
  matchKeywords: string[];
  recommendedCategoryIds: string[];
}

export const HOLLAND_PROFILES: Record<HollandCode, HollandProfileMeta> = {
  I: {
    code: 'I',
    nameVi: 'Nghiên cứu & Dữ liệu (Investigative)',
    nameEn: 'Investigative & Analytical',
    taglineVi: 'Tư duy logic, phân tích dữ liệu, AI & giải quyết bài toán phức tạp',
    aiResilienceScore: 91,
    aiOutlookVi: 'Kháng AI rất cao — Là nhóm trực tiếp xây dựng, kiểm chứng và điều phối công cụ AI & Dữ liệu.',
    aiAdviceVi: 'Kết hợp Python/SQL/Power BI với hiểu biết nghiệp vụ Tài chính hoặc Vận hành để đạt mức lương top đầu.',
    topCareers: ['Business / Data Analyst', 'Fullstack & AI Engineer', 'Chuyên viên An toàn Thông tin'],
    recommendedRoadmapId: 'accountant-to-data-analyst',
    matchKeywords: ['python', 'power bi', 'data', 'ai', 'lập trình', 'fullstack', 'an toàn'],
    recommendedCategoryIds: ['cntt-do-hoa'],
  },
  E: {
    code: 'E',
    nameVi: 'Quản lý & Kinh doanh (Enterprising)',
    nameEn: 'Enterprising & Leadership',
    taglineVi: 'Lãnh đạo đội ngũ, đàm phán B2B, chiến lược tăng trưởng & khởi nghiệp',
    aiResilienceScore: 89,
    aiOutlookVi: 'Kháng AI rất cao — Đàm phán phức tạp, xây niềm tin khách hàng B2B và ra quyết định chiến lược không thể thay thế bằng máy.',
    aiAdviceVi: 'Ứng dụng AI để tăng tốc phân tích khách hàng và trang bị thêm MBA / Quản trị KPI / Tiếng Anh thương mại.',
    topCareers: ['Tech Sales Manager B2B', 'Growth Marketing Lead', 'Giám đốc Vận hành / Mini-MBA'],
    recommendedRoadmapId: 'admin-to-tech-sales-manager',
    matchKeywords: ['kinh doanh', 'marketing', 'mba', 'ceo', 'thuyết trình', 'bán hàng'],
    recommendedCategoryIds: ['kinh-doanh', 'ky-nang'],
  },
  A: {
    code: 'A',
    nameVi: 'Nghệ thuật & Sáng tạo (Artistic)',
    nameEn: 'Artistic & Creative',
    taglineVi: 'Thiết kế sản phẩm UI/UX, thương hiệu, đa phương tiện & sáng tạo nội dung',
    aiResilienceScore: 82,
    aiOutlookVi: 'Kháng AI cao nếu chuyển từ "vẽ kỹ thuật" sang Tư duy Sản phẩm (UX Research), Art Direction & Chiến lược Thương hiệu.',
    aiAdviceVi: 'Làm chủ Figma Design System, tư duy trải nghiệm người dùng và kết hợp công cụ AI tạo ý tưởng nhanh.',
    topCareers: ['UI/UX Product Designer', 'Brand & Creative Lead', 'Multimedia & 3D Designer'],
    recommendedRoadmapId: 'graphic-to-uiux-creative-lead',
    matchKeywords: ['ui/ux', 'đồ họa', 'figma', 'thiết kế', 'multimedia', '3d', 'thương hiệu'],
    recommendedCategoryIds: ['cntt-do-hoa', 'van-hoa-nghe-thuat'],
  },
  S: {
    code: 'S',
    nameVi: 'Xã hội & Giáo dục (Social)',
    nameEn: 'Social, Education & Health',
    taglineVi: 'Giảng dạy quốc tế TESOL/IELTS, cố vấn học thuật, nhân sự & quản lý y tế',
    aiResilienceScore: 93,
    aiOutlookVi: 'Kháng AI cao nhất — Tương tác đồng cảm, truyền cảm hứng học tập và chăm sóc y tế trực tiếp luôn cần con người dẫn dắt.',
    aiAdviceVi: 'Chuẩn hóa chứng chỉ quốc tế (TESOL, IELTS 7.5+, Quản lý bệnh viện) để tăng thu nhập vượt bậc.',
    topCareers: ['Giảng viên IELTS / TESOL Lead', 'Quản lý Vận hành Phòng khám', 'Chuyên viên Đào tạo & L&D'],
    recommendedRoadmapId: 'english-to-tesol-academic-lead',
    matchKeywords: ['tesol', 'ielts', 'sư phạm', 'y dược', 'bệnh viện', 'nhân sự', 'tiếng anh'],
    recommendedCategoryIds: ['tieng-anh', 'the-thao-y-hoc'],
  },
  C: {
    code: 'C',
    nameVi: 'Nghiệp vụ & Chuẩn hóa (Conventional)',
    nameEn: 'Conventional, Finance & Compliance',
    taglineVi: 'Kế toán trưởng, IFRS, Kiểm soát tài chính, Pháp chế & Chuỗi cung ứng',
    aiResilienceScore: 76,
    aiOutlookVi: 'Cần nâng cấp kịp thời — AI sẽ tự động hóa nhập liệu thủ công, nhưng nhu cầu Kiểm soát Thuế, IFRS, Pháp chế & Chuỗi cung ứng tăng mạnh.',
    aiAdviceVi: 'Sớm lên chuẩn Kế toán trưởng Bộ TC / IFRS / Incoterms VNACCS và kết hợp Power BI để thoát khỏi công việc nhập liệu.',
    topCareers: ['Kế toán trưởng & Finance Controller', 'Quản lý Xuất nhập khẩu & Hải quan', 'Pháp chế Doanh nghiệp'],
    recommendedRoadmapId: 'acc-to-cfo-chief-accountant',
    matchKeywords: ['kế toán', 'thuế', 'ifrs', 'tài chính', 'xuất nhập khẩu', 'luật', 'pháp chế'],
    recommendedCategoryIds: ['tai-chinh', 'kinh-doanh'],
  },
  R: {
    code: 'R',
    nameVi: 'Thực hành & Kỹ thuật (Realistic)',
    nameEn: 'Realistic, Engineering & Operations',
    taglineVi: 'Vận hành chuỗi cung ứng, kỹ thuật ứng dụng, ẩm thực – khách sạn & thực địa',
    aiResilienceScore: 86,
    aiOutlookVi: 'Kháng AI cao — Công việc vận hành thực địa, kỹ thuật hệ thống, bếp trưởng điều hành và logistics thực chiến khó bị thay thế.',
    aiAdviceVi: 'Kết hợp tay nghề thực chiến chuẩn quốc tế (HACCP, Logistics, Kỹ thuật Cloud/IoT) với ngoại ngữ để lên cấp quản lý.',
    topCareers: ['Quản lý Logistics & Cảng biển', 'Bếp trưởng Điều hành & F&B Manager', 'Kỹ sư Hệ thống & IoT'],
    recommendedRoadmapId: 'staff-to-supply-chain-manager',
    matchKeywords: ['logistics', 'xuất nhập khẩu', 'bếp', 'khách sạn', 'ẩm thực', 'kỹ thuật', 'kiến trúc'],
    recommendedCategoryIds: ['du-lich-nhks', 'kinh-doanh', 'nghe-pho-thong'],
  },
};

/* ============================================================================
   ENGLISH SCORE CONVERSION TABLE (IELTS <-> TOEIC <-> VSTEP <-> CEFR)
============================================================================ */
export interface EnglishConversionRow {
  cefr: 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  ielts: number;
  toeicLR: string;
  vstep: string;
  vnAdmissionNote: string;
}

export const ENGLISH_CONVERSION_TABLE: EnglishConversionRow[] = [
  {
    cefr: 'A2',
    ielts: 4.0,
    toeicLR: '250 – 445',
    vstep: 'Bậc 2 (3.0 – 3.5)',
    vnAdmissionNote: 'Nền tảng giao tiếp cơ bản — cần nâng lên B1/5.5 để đạt chuẩn tốt nghiệp ĐH.',
  },
  {
    cefr: 'B1',
    ielts: 5.0,
    toeicLR: '550 – 650',
    vstep: 'Bậc 3 (4.0 – 5.5)',
    vnAdmissionNote: 'Đạt chuẩn đầu ra tốt nghiệp đa số trường Đại học & điều kiện dự tuyển Thạc sĩ.',
  },
  {
    cefr: 'B2',
    ielts: 6.0,
    toeicLR: '785 – 850',
    vstep: 'Bậc 4 (6.0 – 8.0)',
    vnAdmissionNote: 'Quy đổi 9.0–10 điểm môn Anh xét tuyển ĐH; miễn học phần tiếng Anh tại UEH, HCMUT, NEU, CTU.',
  },
  {
    cefr: 'B2',
    ielts: 6.5,
    toeicLR: '860 – 920',
    vstep: 'Bậc 4 cao (7.5 – 8.0)',
    vnAdmissionNote: 'Quy đổi 10 điểm tuyệt đối tại FTU, UEH, HUST; tăng +18% mặt bằng lương tuyển dụng B2B/Tech.',
  },
  {
    cefr: 'C1',
    ielts: 7.5,
    toeicLR: '945 – 990',
    vstep: 'Bậc 5 (8.5 – 9.5)',
    vnAdmissionNote: 'Đủ chuẩn giảng dạy IELTS / TESOL, săn học bổng Thạc sĩ quốc tế & làm việc Global Remote.',
  },
  {
    cefr: 'C2',
    ielts: 8.5,
    toeicLR: '990',
    vstep: 'Bậc 6 (10.0)',
    vnAdmissionNote: 'Trình độ chuyên gia ngôn ngữ / Học thuật quốc tế cấp cao.',
  },
];
