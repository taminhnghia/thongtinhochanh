import {
  CareerRoadmap,
  CertificateRecord,
  KnowledgeGuide,
  MarketSalaryRole,
} from '../types/education';

export const CAREER_ROADMAPS: CareerRoadmap[] = [
  {
    id: 'admin-to-tech-sales-manager',
    fromRole: 'Nhân viên Hành chính / Văn phòng',
    toRole: 'Trưởng phòng Kinh doanh Công ty Công nghệ (Tech Sales Manager)',
    industry: 'Công nghệ & SaaS B2B',
    headline:
      'Lộ trình chuyển đổi từ Hành chính văn phòng sang Trưởng phòng Kinh doanh Công nghệ trong 6–9 tháng',
    summary:
      'Tận dụng thế mạnh tổ chức quy trình, giao tiếp nội bộ và quản lý hồ sơ của nhân sự hành chính; bổ sung tư duy bán hàng giải pháp B2B, phân tích dữ liệu doanh số bằng Power BI/AI và năng lực lãnh đạo đội ngũ kinh doanh công nghệ.',
    currentSalaryM: '10 – 14 triệu/tháng',
    targetSalaryM: '32 – 55 triệu/tháng (+ hoa hồng)',
    salaryJumpPercent: '+210%',
    marketDemandTag: 'Nhu cầu tăng +34% năm 2026–2027',
    hiringVolumeNote: '3.800+ vị trí B2B Tech Sales & Sales Manager đang tuyển tại TP.HCM & Hà Nội',
    estimatedMonths: '6 – 9 tháng',
    estimatedBudgetVnd: 14500000,
    roiPaybackNote: 'Hoàn vốn học phí chỉ sau ~1 tháng đầu nhận lương vị trí mới',
    transferableSkills: [
      'Quản lý hồ sơ, hợp đồng & quy trình nội bộ bài bản',
      'Giao tiếp đa phòng ban & chăm sóc đối tác chu đáo',
      'Kỷ luật báo cáo, tổng hợp lịch trình & kiểm soát ngân sách nhỏ',
    ],
    missingSkills: [
      { name: 'Tư duy Bán hàng Giải pháp B2B & Phễu CRM (Pipeline)', priority: 'Bắt buộc' },
      { name: 'Thuyết trình giải pháp, Đàm phán hợp đồng doanh nghiệp', priority: 'Bắt buộc' },
      { name: 'Phân tích số liệu doanh thu, KPI & dự báo doanh số (Power BI)', priority: 'Bắt buộc' },
      { name: 'Hiểu sản phẩm Số / AI Automation & Quản trị đội nhóm Sales', priority: 'Bắt buộc' },
      { name: 'Tiếng Anh thương mại / Giao tiếp khách hàng quốc tế', priority: 'Tăng lợi thế' },
    ],
    stages: [
      {
        stageNumber: 1,
        title: 'Giai đoạn 1: Xây nền Bán hàng, Marketing B2B & Thuyết trình chốt hợp đồng',
        duration: 'Tháng 1 – 2',
        objective:
          'Chuyển đổi tư duy từ hỗ trợ vận hành sang tư duy tạo doanh thu, hiểu hành trình mua hàng doanh nghiệp và tự tin trình bày giải pháp trước khách hàng.',
        skillsGained: ['Hành trình khách hàng B2B', 'Thuyết trình thuyết phục', 'Xử lý từ chối'],
        courseIds: ['c-marketing-pr', 'c-giaotiep-thuyettrinh'],
        fallbackCategoryId: 'kinh-doanh',
      },
      {
        stageNumber: 2,
        title: 'Giai đoạn 2: Làm chủ Dữ liệu Doanh số, Công cụ AI & Hiểu ngôn ngữ Công nghệ',
        duration: 'Tháng 3 – 5',
        objective:
          'Xây Dashboard theo dõi phễu bán hàng, dự báo doanh số bằng dữ liệu thực và ứng dụng AI tự động hóa đề xuất báo giá, email B2B cho công ty công nghệ.',
        skillsGained: ['Power BI Sales Dashboard', 'AI tự động hóa quy trình', 'Phân tích tỷ lệ chuyển đổi'],
        courseIds: ['c-khtn-python', 'c-hust-ai'],
        fallbackCategoryId: 'cntt-do-hoa',
      },
      {
        stageNumber: 3,
        title: 'Giai đoạn 3: Nâng tầm Quản trị Chiến lược, KPI & Tiếng Anh Thương mại',
        duration: 'Tháng 6 – 9',
        objective:
          'Hoàn thiện năng lực hoạch định chiến lược kinh doanh, quản trị ngân sách phòng Sales, huấn luyện nhân viên và giao tiếp đối tác công nghệ nước ngoài.',
        skillsGained: ['Quản trị chiến lược & P&L', 'Xây KPI đội nhóm', 'IELTS / Tiếng Anh đối tác'],
        courseIds: ['c-ueh-mba', 'c-ielts-65'],
        fallbackCategoryId: 'dai-han',
      },
    ],
  },
  {
    id: 'accountant-to-data-analyst',
    fromRole: 'Kế toán viên / Tài chính nội bộ',
    toRole: 'Chuyên viên Phân tích Dữ liệu Kinh doanh (Business / Data Analyst)',
    industry: 'Dữ liệu & Fintech',
    headline:
      'Chuyển mình từ Kế toán truyền thống sang Business / Data Analyst lương cao',
    summary:
      'Tận dụng tư duy con số, độ chính xác và hiểu biết báo cáo tài chính sẵn có; bổ sung Python, SQL, Power BI và tự động hóa AI để trở thành cầu nối quyết định chiến lược cho ban giám đốc.',
    currentSalaryM: '12 – 17 triệu/tháng',
    targetSalaryM: '25 – 42 triệu/tháng',
    salaryJumpPercent: '+145%',
    marketDemandTag: 'Nhu cầu tăng +41% tại Ngân hàng & Thương mại điện tử',
    hiringVolumeNote: '2.900+ vị trí BI/Data Analyst ưu tiên ứng viên hiểu Tài chính – Kế toán',
    estimatedMonths: '4 – 6 tháng',
    estimatedBudgetVnd: 12300000,
    roiPaybackNote: 'Hoàn vốn học phí sau ~1,5 tháng chênh lệch thu nhập',
    transferableSkills: [
      'Đọc hiểu sâu Báo cáo tài chính, chi phí & dòng tiền',
      'Thành thạo Excel nâng cao và kiểm tra sai lệch dữ liệu',
      'Kỷ luật chuẩn hóa số liệu & tuân thủ quy trình',
    ],
    missingSkills: [
      { name: 'Python (Pandas) & SQL truy vấn dữ liệu lớn', priority: 'Bắt buộc' },
      { name: 'Trực quan hóa Dashboard quản trị trên Power BI', priority: 'Bắt buộc' },
      { name: 'Kể chuyện bằng dữ liệu (Data Storytelling) cho lãnh đạo', priority: 'Bắt buộc' },
      { name: 'Tự động hóa báo cáo & AI Workflow', priority: 'Tăng lợi thế' },
    ],
    stages: [
      {
        stageNumber: 1,
        title: 'Giai đoạn 1: Làm chủ Python, SQL & Power BI cho dữ liệu kinh doanh',
        duration: 'Tháng 1 – 2',
        objective: 'Tự động hóa tổng hợp dữ liệu hàng trăm nghìn dòng thay thế thao tác Excel thủ công.',
        skillsGained: ['Python Pandas', 'SQL căn bản', 'Power BI Dashboard'],
        courseIds: ['c-khtn-python', 'c-hust-ai'],
        fallbackCategoryId: 'cntt-do-hoa',
      },
      {
        stageNumber: 2,
        title: 'Giai đoạn 2: Nâng chuẩn Quản trị Tài chính & Thuyết trình số liệu',
        duration: 'Tháng 3 – 6',
        objective: 'Kết hợp dữ liệu tài chính với trình bày chiến lược trực tiếp trước Ban Giám đốc.',
        skillsGained: ['Phân tích tài chính nâng cao', 'Data Storytelling', 'Tư duy chiến lược'],
        courseIds: ['c-ketoan-truong', 'c-giaotiep-thuyettrinh'],
        fallbackCategoryId: 'tai-chinh',
      },
    ],
  },
  {
    id: 'sales-to-digital-marketing-lead',
    fromRole: 'Nhân viên Kinh doanh / CSKH',
    toRole: 'Trưởng nhóm Digital Marketing & Tăng trưởng (Growth Marketing Lead)',
    industry: 'Marketing & Thương mại điện tử',
    headline:
      'Từ Kinh doanh trực tiếp sang Quản lý Digital Marketing & Thiết kế truyền thông',
    summary:
      'Người từng bán hàng hiểu rõ nỗi đau khách hàng nhất — chỉ cần trang bị thêm kỹ năng lập kế hoạch đa kênh, tư duy hình ảnh thương hiệu và đo lường dữ liệu chuyển đổi.',
    currentSalaryM: '11 – 16 triệu/tháng',
    targetSalaryM: '26 – 45 triệu/tháng',
    salaryJumpPercent: '+165%',
    marketDemandTag: 'Top 5 ngành tuyển dụng nhiều nhất 2026–2027',
    hiringVolumeNote: '5.100+ tin tuyển dụng Performance & Brand Marketing trên toàn quốc',
    estimatedMonths: '5 – 7 tháng',
    estimatedBudgetVnd: 16200000,
    roiPaybackNote: 'Hoàn vốn học phí sau ~1,5 – 2 tháng tại vị trí mới',
    transferableSkills: [
      'Hiểu sâu tâm lý mua hàng & lý do khách hàng từ chối',
      'Kỹ năng giao tiếp, thuyết phục và chăm sóc tệp khách hàng',
      'Nhạy bén với mục tiêu doanh số và chương trình khuyến mãi',
    ],
    missingSkills: [
      { name: 'Hoạch định chiến lược Marketing tích hợp & phễu chuyển đổi', priority: 'Bắt buộc' },
      { name: 'Tư duy thị giác, thiết kế ấn phẩm thương hiệu & nội dung số', priority: 'Bắt buộc' },
      { name: 'Đo lường ROAS, CAC & phân tích dữ liệu chiến dịch', priority: 'Bắt buộc' },
      { name: 'Ứng dụng AI sản xuất nội dung & tự động hóa báo cáo', priority: 'Tăng lợi thế' },
    ],
    stages: [
      {
        stageNumber: 1,
        title: 'Giai đoạn 1: Hệ thống hóa Marketing Dịch vụ, PR & Quảng cáo số',
        duration: 'Tháng 1 – 2',
        objective: 'Nắm trọn khung lập kế hoạch chiến dịch, tối ưu ngân sách và thông điệp thương hiệu.',
        skillsGained: ['Kế hoạch Marketing tổng thể', 'Tối ưu chuyển đổi', 'PR đa kênh'],
        courseIds: ['c-marketing-pr'],
        fallbackCategoryId: 'kinh-doanh',
      },
      {
        stageNumber: 2,
        title: 'Giai đoạn 2: Làm chủ Tư duy Thiết kế Đồ họa & Phân tích Hiệu quả Chiến dịch',
        duration: 'Tháng 3 – 7',
        objective: 'Tự kiểm duyệt chất lượng hình ảnh thương hiệu và đọc báo cáo dữ liệu khách hàng bằng Power BI.',
        skillsGained: ['Nhận diện thương hiệu', 'Phân tích hành vi khách hàng', 'Tự động hóa báo cáo'],
        courseIds: ['c-ktv-dohoa', 'c-khtn-python'],
        fallbackCategoryId: 'cntt-do-hoa',
      },
    ],
  },
  {
    id: 'staff-to-supply-chain-manager',
    fromRole: 'Nhân viên Chứng từ / Điều phối kho',
    toRole: 'Quản lý Xuất nhập khẩu & Chuỗi cung ứng Quốc tế',
    industry: 'Logistics & Ngoại thương',
    headline:
      'Thăng tiến từ Nhân viên Chứng từ lên Quản lý Xuất nhập khẩu & Logistics toàn cầu',
    summary:
      'Việt Nam tiếp tục là trung tâm sản xuất – xuất khẩu trọng điểm Đông Nam Á, tạo nhu cầu lớn cho nhân sự vững nghiệp vụ hải quan điện tử, tiếng Anh/Nhật thương mại và phân tích tối ưu chi phí chuỗi cung ứng.',
    currentSalaryM: '10 – 15 triệu/tháng',
    targetSalaryM: '28 – 48 triệu/tháng',
    salaryJumpPercent: '+180%',
    marketDemandTag: 'Nhu cầu tăng +29% tại cụm cảng TP.HCM, Hải Phòng, Đà Nẵng',
    hiringVolumeNote: '2.400+ vị trí Logistics Supervisor & Supply Chain Manager đang tuyển',
    estimatedMonths: '5 – 8 tháng',
    estimatedBudgetVnd: 16900000,
    roiPaybackNote: 'Hoàn vốn học phí sau ~1,5 tháng nhận mức lương quản lý',
    transferableSkills: [
      'Cẩn trọng trong xử lý chứng từ, vận đơn và tiến độ giao nhận',
      'Kinh nghiệm phối hợp nhà cung cấp và hãng vận tải',
      'Khả năng xử lý sự cố thực địa linh hoạt',
    ],
    missingSkills: [
      { name: 'Incoterms 2020, thanh toán quốc tế L/C & khai báo VNACCS', priority: 'Bắt buộc' },
      { name: 'Tiếng Anh giao dịch thương mại (IELTS 6.5+) hoặc Tiếng Nhật', priority: 'Bắt buộc' },
      { name: 'Phân tích tồn kho, tối ưu chi phí vận tải bằng dữ liệu', priority: 'Tăng lợi thế' },
    ],
    stages: [
      {
        stageNumber: 1,
        title: 'Giai đoạn 1: Chuẩn hóa Nghiệp vụ Xuất nhập khẩu & Hải quan Điện tử',
        duration: 'Tháng 1 – 2',
        objective: 'Thành thạo toàn bộ bộ chứng từ ngoại thương và xử lý thông quan điện tử không sai sót.',
        skillsGained: ['Incoterms 2020', 'Khai báo VNACCS', 'Thanh toán L/C'],
        courseIds: ['c-online-xnk'],
        fallbackCategoryId: 'kinh-doanh',
      },
      {
        stageNumber: 2,
        title: 'Giai đoạn 2: Ngoại ngữ Thương mại & Dữ liệu Quản trị Chuỗi cung ứng',
        duration: 'Tháng 3 – 8',
        objective: 'Giao dịch trực tiếp với đối tác quốc tế và dự báo tồn kho bằng Power BI.',
        skillsGained: ['IELTS Học thuật & Thương mại', 'Nhật ngữ giao tiếp doanh nghiệp', 'Phân tích dữ liệu kho'],
        courseIds: ['c-ielts-65', 'c-nhat-n4', 'c-khtn-python'],
        fallbackCategoryId: 'tieng-anh',
      },
    ],
  },
];

export const MARKET_SALARY_BENCHMARKS: MarketSalaryRole[] = [
  {
    id: 'ms-tech-sales-mgr',
    roleTitle: 'Trưởng phòng Kinh doanh Công nghệ (Tech Sales Manager)',
    industry: 'Công nghệ & SaaS',
    juniorSalaryM: '14 – 20 tr',
    midSalaryM: '24 – 35 tr',
    managerSalaryM: '38 – 65 tr',
    demandGrowth: '+34%',
    demandLevel: 'Rất cao',
    openJobsEstimate: '3.800+ tin/quý',
    topSkills: ['B2B SaaS Sales', 'CRM & Forecast', 'Đàm phán hợp đồng', 'Power BI'],
    recommendedCategoryId: 'kinh-doanh',
  },
  {
    id: 'ms-data-bi',
    roleTitle: 'Chuyên viên Phân tích Dữ liệu (Business / Data Analyst)',
    industry: 'Công nghệ & SaaS',
    juniorSalaryM: '13 – 18 tr',
    midSalaryM: '22 – 32 tr',
    managerSalaryM: '35 – 55 tr',
    demandGrowth: '+41%',
    demandLevel: 'Rất cao',
    openJobsEstimate: '2.900+ tin/quý',
    topSkills: ['Python', 'SQL', 'Power BI', 'Tư duy tài chính'],
    recommendedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'ms-ai-automation',
    roleTitle: 'Chuyên viên Tự động hóa Quy trình & Ứng dụng AI',
    industry: 'Công nghệ & SaaS',
    juniorSalaryM: '15 – 22 tr',
    midSalaryM: '26 – 38 tr',
    managerSalaryM: '42 – 70 tr',
    demandGrowth: '+58%',
    demandLevel: 'Rất cao',
    openJobsEstimate: '2.100+ tin/quý',
    topSkills: ['AI Workflow', 'No-code Automation', 'Python', 'Bảo mật dữ liệu'],
    recommendedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'ms-digital-mkt',
    roleTitle: 'Quản lý Digital Marketing & Tăng trưởng',
    industry: 'Kinh doanh & Marketing',
    juniorSalaryM: '11 – 16 tr',
    midSalaryM: '20 – 30 tr',
    managerSalaryM: '32 – 52 tr',
    demandGrowth: '+27%',
    demandLevel: 'Rất cao',
    openJobsEstimate: '5.100+ tin/quý',
    topSkills: ['Performance Ads', 'Brand Strategy', 'Content & PR', 'Analytics'],
    recommendedCategoryId: 'kinh-doanh',
  },
  {
    id: 'ms-chief-acc',
    roleTitle: 'Kế toán trưởng & Kiểm soát Tài chính Doanh nghiệp',
    industry: 'Tài chính – Kế toán',
    juniorSalaryM: '12 – 16 tr',
    midSalaryM: '20 – 28 tr',
    managerSalaryM: '32 – 55 tr',
    demandGrowth: '+18%',
    demandLevel: 'Cao',
    openJobsEstimate: '3.200+ tin/quý',
    topSkills: ['Chứng chỉ KTT Bộ TC', 'Thuế TNDN/GTGT', 'BCTC hợp nhất', 'Quản trị dòng tiền'],
    recommendedCategoryId: 'tai-chinh',
  },
  {
    id: 'ms-supply-chain',
    roleTitle: 'Quản lý Xuất nhập khẩu & Chuỗi cung ứng',
    industry: 'Logistics & Chuỗi cung ứng',
    juniorSalaryM: '11 – 15 tr',
    midSalaryM: '19 – 28 tr',
    managerSalaryM: '30 – 50 tr',
    demandGrowth: '+29%',
    demandLevel: 'Cao',
    openJobsEstimate: '2.400+ tin/quý',
    topSkills: ['Incoterms 2020', 'VNACCS', 'IELTS 6.5+', 'Tối ưu tồn kho'],
    recommendedCategoryId: 'kinh-doanh',
  },
  {
    id: 'ms-brand-designer',
    roleTitle: 'Trưởng nhóm Thiết kế Đồ họa & Nhận diện Thương hiệu',
    industry: 'Thiết kế & Sáng tạo',
    juniorSalaryM: '10 – 15 tr',
    midSalaryM: '18 – 26 tr',
    managerSalaryM: '28 – 44 tr',
    demandGrowth: '+22%',
    demandLevel: 'Cao',
    openJobsEstimate: '1.950+ tin/quý',
    topSkills: ['Illustrator / InDesign', 'Brand Guidelines', 'UI Visual', 'Art Direction'],
    recommendedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'ms-exec-chef',
    roleTitle: 'Bếp trưởng Điều hành & Quản lý Chuỗi F&B',
    industry: 'F&B & Khách sạn',
    juniorSalaryM: '11 – 15 tr',
    midSalaryM: '18 – 28 tr',
    managerSalaryM: '30 – 55 tr',
    demandGrowth: '+24%',
    demandLevel: 'Cao',
    openJobsEstimate: '2.600+ tin/quý',
    topSkills: ['HACCP', 'Định lượng Food Cost', 'Thiết kế Menu', 'Quản lý vận hành bếp'],
    recommendedCategoryId: 'du-lich-nhks',
  },
];

export const KNOWLEDGE_GUIDES: KnowledgeGuide[] = [
  {
    id: 'kg-b2b-tech-sales',
    track: 'Bán hàng B2B & Lãnh đạo',
    title: 'Cẩm nang xây phễu bán hàng B2B (Sales Pipeline) & KPI cho Trưởng phòng Kinh doanh Công nghệ',
    readTime: '6 phút đọc',
    level: 'Quản lý',
    summary:
      'Cách thiết kế 5 giai đoạn phễu bán hàng phần mềm/giải pháp doanh nghiệp, công thức tính tỷ lệ chuyển đổi và khung họp dự báo doanh số hàng tuần.',
    keySkills: ['MEDDIC / BANT', 'Sales Pipeline', 'Forecasting', 'Đàm phán SLA'],
    sections: [
      {
        heading: '1. Khác biệt cốt lõi giữa bán hàng thông thường và Tech Sales B2B',
        content:
          'Sản phẩm công nghệ (SaaS, ERP, CRM, giải pháp AI) có chu kỳ chốt từ 30–120 ngày và nhiều bên quyết định (CEO, CFO, Trưởng phòng IT, người dùng cuối). Người làm hành chính chuyển sang có lợi thế rất lớn ở khả năng lập hồ sơ thầu, ghi nhận yêu cầu chi tiết và bám sát tiến độ nhiều phòng ban.',
      },
      {
        heading: '2. Công thức quản trị KPI theo phễu 5 tầng',
        content:
          'Thay vì chỉ nhìn doanh số cuối tháng, Trưởng phòng Kinh doanh kiểm soát 4 chỉ số dẫn dắt: (1) Số khách hàng tiềm năng đạt chuẩn MQL/SQL, (2) Tỷ lệ đặt được buổi Demo giải pháp, (3) Tỷ lệ gửi đề xuất thương mại (Proposal), và (4) Tốc độ đóng hợp đồng (Sales Velocity).',
      },
      {
        heading: '3. Lộ trình 90 ngày đầu khi nhận vai trò quản lý kinh doanh',
        content:
          '30 ngày đầu: chuẩn hóa quy trình CRM và đi gặp trực tiếp 15 khách hàng trọng điểm cùng đội ngũ. 30 ngày tiếp theo: thiết lập bảng Dashboard Power BI theo dõi tỷ lệ thắng từng nhân sự. 30 ngày cuối: xây kịch bản xử lý từ chối chuẩn và chương trình thưởng theo biên lợi nhuận.',
      },
    ],
    checklist: [
      'Chuẩn hóa bảng tiêu chí chấm điểm khách hàng BANT (Budget – Authority – Need – Timeline)',
      'Xây mẫu Proposal giải pháp gồm bài toán hiện tại, ROI dự kiến và lộ trình triển khai',
      'Thiết lập lịch họp rà soát phễu bán hàng 30 phút mỗi sáng Thứ Hai',
    ],
    relatedCategoryId: 'kinh-doanh',
  },
  {
    id: 'kg-career-switch-cv',
    track: 'Chuyển đổi Nghề nghiệp',
    title: 'Cách viết CV & trả lời phỏng vấn chuyển ngành không bị ép lương khởi điểm',
    readTime: '5 phút đọc',
    level: 'Thực chiến',
    summary:
      'Phương pháp chuyển dịch kinh nghiệm cũ (Transferable Skills) thành thành tích đo đếm được bằng số liệu và chứng minh năng lực ngay bằng đồ án khóa học.',
    keySkills: ['Transferable Skills', 'Portfolio Dự án', 'Đàm phán lương', 'STAR Method'],
    sections: [
      {
        heading: '1. Đừng liệt kê mô tả công việc — hãy chuyển hóa sang ngôn ngữ ngành mới',
        content:
          'Ví dụ: Thay vì ghi "Quản lý văn phòng phẩm và hợp đồng hành chính", hãy lượng hóa thành "Đàm phán 18 nhà cung cấp dịch vụ giúp tiết kiệm 14% chi phí vận hành năm và chuẩn hóa quy trình phê duyệt hợp đồng rút ngắn 35% thời gian xử lý".',
      },
      {
        heading: '2. Biến đồ án tốt nghiệp khóa học thành Portfolio thực chiến',
        content:
          'Nhà tuyển dụng ngành công nghệ và dữ liệu đánh giá cao minh chứng thực tế hơn lời hứa. Hãy đính kèm 1 Dashboard Power BI phân tích doanh số mẫu, 1 kế hoạch Sales B2B 90 ngày hoặc 1 bộ nhận diện thương hiệu hoàn chỉnh từ các lớp chuyên đề uy tín.',
      },
    ],
    checklist: [
      'Ghi rõ các chứng chỉ uy tín kèm tên trường đại học/viện đào tạo ở phần đầu CV',
      'Chuẩn bị sẵn 3 câu chuyện giải quyết vấn đề theo cấu trúc STAR có con số cụ thể',
      'Tham khảo khung lương thị trường theo cấp bậc trước khi bước vào vòng thương lượng',
    ],
    relatedCategoryId: 'ky-nang',
  },
  {
    id: 'kg-data-excel-to-bi',
    track: 'Dữ liệu & Công cụ số',
    title: 'Lộ trình từ Excel văn phòng lên Python & Power BI trong 6 tuần cho người không chuyên IT',
    readTime: '7 phút đọc',
    level: 'Nền tảng',
    summary:
      'Khung kỹ năng dữ liệu thiết yếu giúp nhân sự Kinh doanh, Hành chính và Kế toán rút ngắn 70% thời gian làm báo cáo định kỳ.',
    keySkills: ['Power Query', 'DAX cơ bản', 'Python Pandas', 'Trực quan hóa KPI'],
    sections: [
      {
        heading: '1. Tuần 1–2: Tư duy mô hình dữ liệu chuẩn (Data Modeling)',
        content:
          'Sai lầm lớn nhất của người quen Excel là gộp tất cả vào một bảng phẳng khổng lồ. Hãy tách rõ bảng danh mục (Khách hàng, Sản phẩm, Khu vực) và bảng giao dịch (Đơn hàng, Chi phí) để báo cáo luôn chính xác khi mở rộng.',
      },
      {
        heading: '2. Tuần 3–6: Tự động hóa làm sạch dữ liệu & trình bày Dashboard điều hành',
        content:
          'Sử dụng Python Pandas hoặc Power Query để nối tự động hàng chục file báo cáo chi nhánh trong vài giây, sau đó hiển thị xu hướng doanh thu, biên lợi nhuận và cảnh báo khu vực sụt giảm ngay trên một trang Power BI trực quan.',
      },
    ],
    checklist: [
      'Chuẩn hóa quy ước đặt tên cột và định dạng ngày tháng YYYY-MM-DD',
      'Xây ít nhất 1 Dashboard theo dõi Doanh thu – Chi phí – Tăng trưởng theo khu vực',
      'Kiểm tra đối chiếu tổng số liệu tự động trước khi chia sẻ cho cấp quản lý',
    ],
    relatedCategoryId: 'cntt-do-hoa',
  },
  {
    id: 'kg-certificate-legal',
    track: 'Pháp lý & Chứng chỉ',
    title: 'Phân biệt Chứng chỉ Quốc gia, Chứng chỉ Quốc tế và Giấy chứng nhận hoàn thành khóa học',
    readTime: '4 phút đọc',
    level: 'Nền tảng',
    summary:
      'Hướng dẫn kiểm tra phôi bằng, thẩm quyền cấp phép và giá trị pháp lý của từng loại chứng chỉ khi nộp hồ sơ tuyển dụng hoặc thi công chức.',
    keySkills: ['Pháp lý văn bằng', 'Kiểm định chất lượng', 'Tra cứu mã chứng chỉ'],
    sections: [
      {
        heading: '1. Chứng chỉ có giá trị hành nghề theo luật định',
        content:
          'Các ngành như Kế toán trưởng (phôi Bộ Tài chính), Hướng dẫn viên Du lịch (đủ điều kiện đổi thẻ Sở Du lịch), hay Sơ cấp/Trung cấp nghề (Tổng cục GDNN) bắt buộc phải do đơn vị được cơ quan quản lý nhà nước cấp phép đào tạo và tổ chức thi.',
      },
      {
        heading: '2. Chứng chỉ quốc tế & Chứng nhận chuyên đề đại học',
        content:
          'IELTS, JLPT, PMP có giá trị toàn cầu nhờ đơn vị khảo thí độc lập. Trong khi đó, Giấy chứng nhận hoàn thành chuyên đề từ các trường Đại học lớn (UEH, ĐH KHTN, ĐH Bách Khoa) mang lại độ tin cậy học thuật cao khi ứng tuyển vào doanh nghiệp lớn.',
      },
    ],
    checklist: [
      'Kiểm tra rõ tên cơ quan cấp phôi chứng chỉ trước khi đóng học phí',
      'Hỏi trước lệ phí thi sát hạch và thời gian trả bằng gốc sau khi kết thúc khóa',
      'Ưu tiên cơ sở đào tạo hỗ trợ tra cứu xác thực mã chứng chỉ trực tuyến',
    ],
    relatedCategoryId: 'tai-chinh',
  },
  {
    id: 'kg-negotiation-exec',
    track: 'Bán hàng B2B & Lãnh đạo',
    title: 'Kỹ thuật Thuyết trình Kim tự tháp (Minto Pyramid) & Đàm phán win-win trước Ban Giám đốc',
    readTime: '5 phút đọc',
    level: 'Quản lý',
    summary:
      'Cách trình bày đề xuất kinh doanh đi thẳng vào kết luận chỉ trong 60 giây đầu tiên để thuyết phục lãnh đạo phê duyệt ngân sách hoặc ký hợp đồng.',
    keySkills: ['Minto Pyramid', 'Executive Presence', 'BATNA', 'Phản biện số liệu'],
    sections: [
      {
        heading: '1. Nói kết luận trước — chứng minh sau',
        content:
          'Lãnh đạo cấp cao và khách hàng B2B có rất ít thời gian. Hãy mở đầu bằng đề xuất hành động và lợi ích định lượng rõ ràng, tiếp theo là 3 luận điểm trụ cột, cuối cùng mới đến phụ lục số liệu chi tiết.',
      },
      {
        heading: '2. Chuẩn bị phương án thay thế tốt nhất (BATNA) khi đàm phán giá',
        content:
          'Khi khách hàng yêu cầu giảm giá 15–20%, không giảm đơn giá vô điều kiện mà hãy đổi bằng điều kiện thương mại tương ứng: ký hợp đồng dài hạn 12 tháng, thanh toán trước 100%, hoặc cho phép sử dụng tên thương hiệu làm Case Study.',
      },
    ],
    checklist: [
      'Tóm gọn thông điệp chính của bài thuyết trình trong đúng 1 câu dưới 25 từ',
      'Luôn chuẩn bị 3 phương án gói dịch vụ (Tiêu chuẩn – Tối ưu – Doanh nghiệp)',
      'Ghi biên bản thống nhất hành động tiếp theo (Next Steps) trong vòng 2 giờ sau cuộc họp',
    ],
    relatedCategoryId: 'ky-nang',
  },
  {
    id: 'kg-ielts-working-adults',
    track: 'Ngoại ngữ & Hội nhập',
    title: 'Chiến lược luyện IELTS 6.5+ & Tiếng Anh Thương mại cho người đi làm bận rộn (60 phút/ngày)',
    readTime: '6 phút đọc',
    level: 'Thực chiến',
    summary:
      'Phân bổ thời gian học ngoại ngữ thông minh cho nhân sự văn phòng: kết hợp lớp cuối tuần gần nhà và thói quen nghe – viết 60 phút mỗi ngày.',
    keySkills: ['IELTS 6.5+', 'Business Email', 'Phát âm chuẩn', 'Quản lý thời gian'],
    sections: [
      {
        heading: '1. Nguyên tắc học gần nơi làm việc hoặc nhà dưới 5 km',
        content:
          'Thống kê từ học viên đi làm cho thấy lớp học cách nhà/công ty dưới 5 km có tỷ lệ hoàn thành khóa cao gấp 2,3 lần so với lớp cách trên 10 km do tránh được kẹt xe giờ tan tầm.',
      },
      {
        heading: '2. Chu kỳ 60 phút/ngày bền vững',
        content:
          '20 phút sáng nghe podcast chuyên ngành kinh doanh; 20 phút trưa ôn 15 cụm từ học thuật theo ngữ cảnh; 20 phút tối viết đoạn văn phân tích biểu đồ hoặc luyện nói ghi âm 2 phút.',
      },
    ],
    checklist: [
      'Làm bài kiểm tra đầu vào để xác định đúng trình độ trước khi chọn lớp',
      'Ưu tiên lớp có lịch Thứ 7 – Chủ Nhật hoặc tối gần tuyến đường đi làm về',
      'Đăng ký lịch thi mục tiêu ngay tuần thứ 6 để tạo động lực hoàn thành',
    ],
    relatedCategoryId: 'tieng-anh',
  },
];

export const VERIFIED_CERTIFICATES: CertificateRecord[] = [
  {
    code: 'TTHH-UEH-2026-0891',
    holderName: 'Nguyễn Minh Quân',
    courseTitle: 'Đào tạo Chuyên viên Marketing Dịch vụ, Digital Marketing & Truyền thông PR',
    institutionShortName: 'ĐH Kinh tế TP.HCM (UEH)',
    issueDate: '28/11/2026',
    grade: 'Xuất sắc (9.2/10)',
    status: 'Hợp lệ',
  },
  {
    code: 'TTHH-KHTN-2026-0412',
    holderName: 'Trần Thị Lan Anh',
    courseTitle: 'Khóa chuyên đề Phân tích Dữ liệu & Tự động hóa Báo cáo bằng Python + Power BI',
    institutionShortName: 'TT Tin học ĐH KHTN',
    issueDate: '05/12/2026',
    grade: 'Giỏi (8.8/10)',
    status: 'Hợp lệ',
  },
  {
    code: 'TTHH-IABM-2026-1120',
    holderName: 'Lê Hoàng Phúc',
    courseTitle: 'Bồi dưỡng Nghiệp vụ Kế toán trưởng Doanh nghiệp (Chứng chỉ Bộ Tài chính)',
    institutionShortName: 'Viện Kế toán & QT IABM',
    issueDate: '19/11/2026',
    grade: 'Giỏi (8.6/10)',
    status: 'Hợp lệ',
  },
  {
    code: 'TTHH-MTTT-2026-0305',
    holderName: 'Phạm Bảo Ngọc',
    courseTitle: 'Kỹ thuật viên Thiết kế Đồ họa Ứng dụng & Nhận diện Thương hiệu',
    institutionShortName: 'CĐ Mỹ thuật Trang trí',
    issueDate: '02/12/2026',
    grade: 'Xuất sắc (9.4/10)',
    status: 'Hợp lệ',
  },
  {
    code: 'TTHH-HUST-2026-0774',
    holderName: 'Vũ Đức Thịnh',
    courseTitle: 'Khóa chuyên đề Ứng dụng AI & Tự động hóa Quy trình cho Kỹ sư và Văn phòng',
    institutionShortName: 'ĐH Bách Khoa Hà Nội',
    issueDate: '10/12/2026',
    grade: 'Giỏi (8.9/10)',
    status: 'Hợp lệ',
  },
];
