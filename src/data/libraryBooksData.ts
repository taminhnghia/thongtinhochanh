export type BookCategoryId =
  | 'ai-data'
  | 'business'
  | 'language'
  | 'finance-law'
  | 'admissions-skills';

export interface BookChapter {
  number: string;
  title: string;
  readMinutes: number;
  paragraphs: string[];
  pullQuote?: string;
  keyTakeaways: string[];
  footnote?: string;
}

export interface LibraryBook {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  year: number;
  pages: number;
  readMinutes: number;
  format: 'E-Book & PDF' | 'PDF Giáo trình';
  categoryId: BookCategoryId;
  level: 'Nền tảng' | 'Thực chiến' | 'Chuyên sâu';
  language: 'VI' | 'Song ngữ VI–EN';
  coverImage?: string;
  coverTextTone?: 'light' | 'dark';
  spineColor: string;
  accentColor: string;
  featured?: boolean;
  summary: string;
  keywords: string[];
  recommendedCourseCategoryId: string;
  chapters: BookChapter[];
}

export interface CustomPdfBook {
  id: string;
  title: string;
  author: string;
  fileName: string;
  sizeLabel: string;
  addedAt: string;
  totalPages: number;
  sourceType: 'local-file' | 'external-url';
  pdfUrl: string; // blob: URL for session file or https:// URL
  categoryId: BookCategoryId;
}

export interface BookReadingProgress {
  chapterIndex: number;
  currentPage?: number;
  totalPages?: number;
  percent: number;
  lastReadAt: string;
}

export interface BookNoteItem {
  id: string;
  chapterTitle: string;
  text: string;
  createdAt: string;
}

export interface LibraryCategoryMeta {
  id: BookCategoryId;
  labelVi: string;
  labelEn: string;
}

export const LIBRARY_CATEGORIES: LibraryCategoryMeta[] = [
  { id: 'ai-data', labelVi: 'AI, Dữ liệu & CNTT', labelEn: 'AI, Data & Tech' },
  { id: 'business', labelVi: 'Kinh doanh & Quản trị', labelEn: 'Business & Leadership' },
  { id: 'language', labelVi: 'IELTS, VSTEP & Ngoại ngữ', labelEn: 'IELTS & Languages' },
  { id: 'finance-law', labelVi: 'Tài chính, Thuế & Pháp chế', labelEn: 'Finance & Law' },
  { id: 'admissions-skills', labelVi: 'Tuyển sinh & Phương pháp học', labelEn: 'Admissions & Study Skills' },
];

export const LIBRARY_BOOK_COVERS = {
  dataAi: '/src/assets/images/book_cover_data_ai_1797683261329.jpg',
  businessStrategy: '/src/assets/images/book_cover_business_strategy_1797683264270.jpg',
  ieltsAcademic: '/src/assets/images/book_cover_ielts_academic_1797683267458.jpg',
  financeLaw: '/src/assets/images/book_cover_finance_law_1797683267493.jpg',
};

export const LIBRARY_BOOKS: LibraryBook[] = [
  {
    id: 'bk-data-ai-2027',
    code: 'TT-2026-01',
    title: 'Cẩm nang Phân tích Dữ liệu & AI Ứng dụng',
    subtitle: 'Từ Excel, SQL, Power BI đến quy trình tự động hóa công việc thực tế tại Việt Nam',
    author: 'ThS. Nguyễn Hoàng Minh · Ban Biên tập Dữ liệu',
    publisher: 'Tủ sách ThôngTinHọcHành',
    year: 2026,
    pages: 184,
    readMinutes: 28,
    format: 'E-Book & PDF',
    categoryId: 'ai-data',
    level: 'Thực chiến',
    language: 'VI',
    coverImage: LIBRARY_BOOK_COVERS.dataAi,
    coverTextTone: 'light',
    spineColor: '#0B3B8C',
    accentColor: '#D4AF37',
    featured: true,
    summary:
      'Cuốn cẩm nang hệ thống hóa lộ trình học phân tích dữ liệu trong 16 tuần cho người trái ngành: cách đặt câu hỏi kinh doanh, làm sạch dữ liệu bẩn, thiết kế dashboard Power BI thuyết phục sếp và ứng dụng AI đúng chuẩn bảo mật.',
    keywords: ['data', 'power bi', 'sql', 'python', 'ai', 'phân tích dữ liệu'],
    recommendedCourseCategoryId: 'cntt-do-hoa',
    chapters: [
      {
        number: '01',
        title: 'Tư duy dữ liệu trước công cụ: Đặt đúng câu hỏi kinh doanh',
        readMinutes: 7,
        paragraphs: [
          'Sai lầm phổ biến nhất của người mới học phân tích dữ liệu là lao ngay vào các hàm Python phức tạp hoặc biểu đồ ba chiều hào nhoáng trước khi hiểu rõ vấn đề doanh nghiệp đang gặp phải. Một báo cáo xuất sắc không đo bằng số dòng mã mà bằng tốc độ giúp nhà quản lý đưa ra quyết định đúng.',
          'Trước khi mở bảng tính hay Power BI, hãy viết ra một câu hỏi có thể kiểm chứng bằng số liệu. Thay vì hỏi “Tại sao doanh thu giảm?”, hãy tách thành “Doanh thu giảm ở nhóm khách hàng nào, kênh bán nào, và biến động bắt đầu từ tuần thứ mấy?”. Khi câu hỏi đủ cụ thể, 70% cấu trúc dữ liệu cần lấy đã hiện rõ.',
          'Trong môi trường doanh nghiệp Việt Nam giai đoạn 2026–2027, nhà tuyển dụng ưu tiên ứng viên biết nối dữ liệu với KPI thực tế như tỷ lệ giữ chân khách hàng, chi phí thu hút một đơn hàng (CAC), vòng quay hàng tồn kho và biên lợi nhuận gộp theo khu vực.',
        ],
        pullQuote:
          'Dữ liệu không tự kể chuyện; chính câu hỏi kinh doanh sắc bén mới buộc con số phải lên tiếng.',
        keyTakeaways: [
          'Xác định rõ người đọc báo cáo (Ban giám đốc, Sales hay Vận hành) trước khi chọn chỉ số.',
          'Luôn chia câu hỏi lớn thành 3 nhánh nguyên nhân: sản phẩm, kênh phân phối và nhóm khách hàng.',
          'Gắn mọi biểu đồ với một khuyến nghị hành động có thời hạn và đơn vị chịu trách nhiệm.',
        ],
        footnote: 'Tổng hợp từ khung năng lực Data Analyst tại TP.HCM & Hà Nội năm 2026.',
      },
      {
        number: '02',
        title: 'Quy trình làm sạch dữ liệu 5 bước với Excel & SQL',
        readMinutes: 8,
        paragraphs: [
          'Thực tế tại đa số công ty SME lẫn tập đoàn lớn, nhân sự phân tích dành khoảng 60% thời gian chỉ để xử lý dữ liệu thô: tên tỉnh thành viết không thống nhất (TPHCM, TP.HCM, Sài Gòn), định dạng ngày tháng lẫn lộn DD/MM và MM/DD, giá trị trùng lặp hoặc ô trống không rõ nguyên nhân.',
          'Với SQL, nắm chắc 6 nhóm lệnh gồm SELECT/WHERE, GROUP BY/HAVING, JOIN, CTE (WITH), Window Functions (ROW_NUMBER, LAG/LEAD) và xử lý NULL đã đủ giải quyết phần lớn bài toán báo cáo hàng ngày nhanh hơn gấp nhiều lần so với thao tác thủ công trên Excel.',
          'Nguyên tắc vàng là không bao giờ sửa đè lên tệp dữ liệu gốc. Mọi bước làm sạch cần ghi thành truy vấn SQL hoặc Power Query để tháng sau chỉ cần bấm Refresh là toàn bộ báo cáo tự cập nhật chính xác và kiểm tra lại được.',
        ],
        keyTakeaways: [
          'Tách biệt 3 tầng: dữ liệu thô (Raw), dữ liệu đã chuẩn hóa (Clean) và bảng báo cáo (Output).',
          'Kiểm tra tổng dòng, tổng tiền và tỷ lệ giá trị trùng trước và sau mỗi phép nối bảng (JOIN).',
          'Chuẩn hóa bảng danh mục mã hóa (tỉnh/thành, kênh bán, mã SKU) thay vì sửa tay từng dòng.',
        ],
      },
      {
        number: '03',
        title: 'Thiết kế Dashboard Power BI dễ đọc trong 30 giây',
        readMinutes: 7,
        paragraphs: [
          'Một bảng điều khiển (dashboard) tốt tuân theo nguyên tắc chữ F: góc trên bên trái đặt 3–4 chỉ số tổng quan quan trọng nhất kèm so sánh cùng kỳ; khu vực giữa trình bày xu hướng theo thời gian; khu vực dưới hoặc bên phải cho phép đào sâu theo chi nhánh, nhân viên hoặc nhóm sản phẩm.',
          'Hãy hạn chế tối đa việc phối quá 3 màu chủ đạo trên một trang báo cáo. Màu trung tính dành cho dữ liệu nền và lịch sử; màu xanh đậm đánh dấu chỉ số đạt chuẩn; chỉ dùng màu đỏ hoặc cam cảnh báo cho những điểm lệch mục tiêu cần chú ý ngay.',
        ],
        keyTakeaways: [
          'Mỗi trang báo cáo chỉ nên giải quyết đúng một chủ đề quản trị rõ ràng.',
          'Đặt tiêu đề biểu đồ dạng kết luận (ví dụ: “Kênh Online tăng 24% so với quý trước”).',
          'Sử dụng số liệu canh lề thẳng cột (tabular numerals) và ghi rõ đơn vị tính trên trục.',
        ],
      },
      {
        number: '04',
        title: 'Ứng dụng AI tạo sinh an toàn & Xây dựng Portfolio xin việc',
        readMinutes: 6,
        paragraphs: [
          'AI giúp bạn viết nhanh công thức DAX, gỡ lỗi truy vấn SQL và tóm tắt xu hướng sơ bộ, nhưng bạn vẫn phải là người kiểm chứng số liệu đầu ra và tuyệt đối không dán dữ liệu định danh khách hàng hay báo cáo tài chính mật lên các công cụ công cộng.',
          'Khi ứng tuyển vị trí phân tích dữ liệu, 2–3 dự án thực tế được trình bày mạch lạc (bối cảnh bài toán, nguồn dữ liệu sạch, dashboard tương tác, kết quả định lượng) có sức nặng gấp nhiều lần danh sách chứng chỉ lý thuyết dài dòng.',
        ],
        keyTakeaways: [
          'Ẩn danh toàn bộ thông tin cá nhân và doanh số mật trước khi hỏi AI về cú pháp xử lý.',
          'Xây tối thiểu 1 dự án bằng bộ dữ liệu ngành bạn muốn ứng tuyển (Bán lẻ, Tài chính, Logistics).',
          'Luôn đính kèm bản tóm tắt 1 trang PDF giải thích tác động kinh doanh của phân tích.',
        ],
      },
    ],
  },
  {
    id: 'bk-business-lead-2026',
    code: 'TT-2026-02',
    title: 'Quản trị Tăng trưởng & Năng lực Lãnh đạo Mới',
    subtitle: 'Thiết kế KPI, đàm phán B2B và vận hành đội ngũ tinh gọn trong kỷ nguyên số',
    author: 'TS. Trần Quốc Bảo',
    publisher: 'Nhà xuất bản Kinh tế & Quản trị',
    year: 2026,
    pages: 212,
    readMinutes: 25,
    format: 'E-Book & PDF',
    categoryId: 'business',
    level: 'Thực chiến',
    language: 'VI',
    coverImage: LIBRARY_BOOK_COVERS.businessStrategy,
    coverTextTone: 'light',
    spineColor: '#14382B',
    accentColor: '#C5A059',
    featured: true,
    summary:
      'Sách hướng dẫn dành cho quản lý cấp trung, trưởng nhóm kinh doanh và người chuẩn bị lên vị trí điều hành: chuyển hóa chiến lược thành OKR/KPI khả thi, làm chủ quy trình bán hàng giá trị cao và phản hồi nhân sự đúng trọng tâm.',
    keywords: ['mba', 'quản trị', 'lãnh đạo', 'kpi', 'okr', 'b2b', 'kinh doanh'],
    recommendedCourseCategoryId: 'kinh-doanh',
    chapters: [
      {
        number: '01',
        title: 'Từ mục tiêu doanh thu đến hệ thống OKR/KPI cân bằng',
        readMinutes: 8,
        paragraphs: [
          'Nhiều đội ngũ kiệt sức vì KPI chỉ dồn toàn bộ áp lực vào chỉ số kết quả cuối kỳ (doanh số chốt đơn) mà bỏ quên chỉ số dẫn dắt hàng tuần (số cuộc hẹn chất lượng, tỷ lệ chuyển đổi từ dùng thử sang trả phí). Quản trị hiện đại bắt đầu bằng việc thiết kế cân bằng giữa chỉ số dẫn dắt và chỉ số kết quả.',
          'Một khung mục tiêu hiệu quả không quá 3 trọng tâm trong mỗi quý. Khi mọi việc đều gắn nhãn “ưu tiên khẩn cấp”, thực chất đội nhóm không có ưu tiên nào rõ ràng và dễ đánh mất năng lượng thực thi.',
        ],
        pullQuote:
          'Chỉ số dẫn dắt giúp bạn sửa đường chạy ngay trong tuần, thay vì đợi cuối quý mới đọc biên bản.',
        keyTakeaways: [
          'Ghép mỗi KPI kết quả (Lag) với 2 hoạt động dẫn dắt (Lead) đo được hàng tuần.',
          'Giới hạn tối đa 3 mục tiêu chiến lược cho mỗi phòng ban trong một quý.',
          'Họp rà soát ngắn 20 phút đầu tuần tập trung gỡ vướng thay vì đọc lại báo cáo giấy.',
        ],
      },
      {
        number: '02',
        title: 'Kịch bản đàm phán B2B theo giá trị thay vì giảm giá',
        readMinutes: 9,
        paragraphs: [
          'Khi khách hàng doanh nghiệp nói “giá cao quá”, phần lớn trường hợp họ chưa nhìn thấy rõ chi phí của việc tiếp tục giữ nguyên hiện trạng. Người đàm phán giỏi đặt câu hỏi để cùng khách hàng lượng hóa khoản tiền hoặc giờ công tiết kiệm được sau 6 tháng triển khai.',
          'Thay vì hạ đơn giá ngay lập tức làm xói mòn biên lợi nhuận, hãy chuẩn bị sẵn 3 gói đề xuất (Tiêu chuẩn, Mở rộng, Đối tác dài hạn) gắn với cam kết SLA, đào tạo đội ngũ hoặc tiến độ thanh toán linh hoạt.',
        ],
        keyTakeaways: [
          'Luôn lượng hóa bài toán hoàn vốn (ROI) bằng số liệu thực tế của chính khách hàng.',
          'Chỉ nhượng bộ giá khi nhận lại điều kiện tương ứng (hợp đồng dài hơn, thanh toán sớm).',
          'Chốt biên bản bước tiếp theo rõ ngày giờ ngay cuối mỗi cuộc họp đàm phán.',
        ],
      },
      {
        number: '03',
        title: 'Trao quyền & phản hồi hiệu quả cho nhân sự nòng cốt',
        readMinutes: 8,
        paragraphs: [
          'Chuyển từ chuyên viên giỏi sang người quản lý đòi hỏi thay đổi định nghĩa thành tích: từ “tự mình làm tốt nhất” sang “xây được đội ngũ tự giải quyết việc khó mà không cần đợi bạn duyệt từng dòng”.',
          'Mô hình phản hồi SBI (Tình huống – Hành vi – Tác động) giúp bạn góp ý thẳng thắn mà không gây phòng vệ. Hãy tách bạch con người khỏi hành vi cụ thể và luôn thống nhất 1 hành động cải thiện rõ ràng cho lần tới.',
        ],
        keyTakeaways: [
          'Trao quyền kèm tiêu chuẩn đầu ra mong đợi và mốc kiểm tra giữa kỳ.',
          'Ghi nhận cụ thể ngay khi nhân sự làm tốt để nhân bản chuẩn mực trong nhóm.',
          'Dành 30 phút 1-1 mỗi hai tuần để lắng nghe rào cản nghề nghiệp của từng thành viên.',
        ],
      },
    ],
  },
  {
    id: 'bk-ielts-academic-2026',
    code: 'TT-2026-03',
    title: 'Chiến lược IELTS Học thuật Band 6.5 – 7.5+',
    subtitle: 'Tư duy lập luận Writing Task 2, phản xạ Speaking & kỹ thuật đọc nhanh bài báo khoa học',
    author: 'Cô Lê Phương Anh (IELTS 8.5 · TESOL)',
    publisher: 'Tủ sách Ngoại ngữ Học thuật',
    year: 2026,
    pages: 248,
    readMinutes: 30,
    format: 'E-Book & PDF',
    categoryId: 'language',
    level: 'Thực chiến',
    language: 'Song ngữ VI–EN',
    coverImage: LIBRARY_BOOK_COVERS.ieltsAcademic,
    coverTextTone: 'dark',
    spineColor: '#5B6770',
    accentColor: '#9A3412',
    featured: true,
    summary:
      'Lộ trình tự học và ôn thi IELTS tập trung đúng tiêu chí chấm điểm chính thức của British Council & IDP, loại bỏ học tủ mẫu câu sáo rỗng, kèm bản đối chiếu quy đổi điểm xét tuyển Đại học 2026–2027.',
    keywords: ['ielts', 'writing', 'speaking', 'reading', 'vstep', 'tiếng anh'],
    recommendedCourseCategoryId: 'tieng-anh',
    chapters: [
      {
        number: '01',
        title: 'Hiểu đúng 4 tiêu chí chấm điểm để tiết kiệm 50% thời gian ôn',
        readMinutes: 8,
        paragraphs: [
          'Rất nhiều thí sinh kẹt ở mức 6.0 suốt nhiều tháng vì cố gắng nhồi nhét từ vựng hiếm nhưng lại trả lời lạc trọng tâm hoặc lập luận đứt gãy. Trong IELTS Writing & Speaking, độ rõ ràng của mạch ý (Coherence & Task Response) luôn chiếm đúng một nửa tổng điểm.',
          'Trước khi mở rộng vốn từ nâng cao, hãy đảm bảo mọi đoạn văn thân bài của bạn đều đi qua 3 mắt xích chặt chẽ: Câu chủ đề nêu luận điểm rõ ràng, câu giải thích cơ chế vì sao, và 1 ví dụ cụ thể có thể kiểm chứng.',
        ],
        pullQuote:
          'Từ vựng tự nhiên dùng đúng ngữ cảnh luôn đạt điểm cao hơn những cụm từ đao to búa lớn dùng sai chỗ.',
        keyTakeaways: [
          'Dành trọn 5 phút đầu tiên lập dàn ý cho cả Writing Task 2 trước khi viết câu đầu tiên.',
          'Đa dạng hóa cấu trúc câu phức (mệnh đề quan hệ, đảo ngữ vừa phải) nhưng không làm rối nghĩa.',
          'Ghi âm bài nói Part 2 mỗi ngày và tự đánh dấu các lỗi lặp từ hoặc thiếu đuôi số nhiều.',
        ],
      },
      {
        number: '02',
        title: 'Kỹ thuật đọc chủ động (Skimming & Mapping) cho Reading 7.5+',
        readMinutes: 7,
        paragraphs: [
          'Đừng đọc toàn bộ bài dài 900 từ như đọc tiểu thuyết ngay khi nhận đề. Hãy đọc tiêu đề, câu đầu tiên mỗi đoạn để vẽ bản đồ ý chính trong 90 giây, sau đó gạch chân từ khóa không đổi (tên riêng, năm, số liệu) trong câu hỏi để định vị đoạn văn mục tiêu.',
          'Với dạng bài khó như True/False/Not Given, hãy phân biệt rõ hai tình huống: nếu bài đọc nói ngược hoàn toàn hoặc loại trừ giả thiết thì chọn False; nếu bài đọc không đủ thông tin để khẳng định đúng hay sai thì chọn Not Given — tuyệt đối không suy diễn bằng kiến thức ngoài bài.',
        ],
        keyTakeaways: [
          'Phân bổ thời gian chuẩn: 17 phút Passage 1, 20 phút Passage 2, 23 phút Passage 3.',
          'Lập sổ tay cặp từ đồng nghĩa (paraphrase) sau mỗi bài đọc thay vì chép từng từ đơn lẻ.',
          'Kiểm soát chính tả đáp án điền từ khi chép vào phiếu trả lời cuối giờ.',
        ],
      },
      {
        number: '03',
        title: 'Lộ trình 12 tuần nâng 1.0 Band cho người đi làm & sinh viên',
        readMinutes: 8,
        paragraphs: [
          'Với quỹ thời gian 75–90 phút mỗi ngày, bạn nên xen kẽ ngày luyện đầu vào (Listening/Reading) với ngày luyện đầu ra (Writing/Speaking). Nhịp độ đều đặn 6 ngày/tuần hiệu quả hơn gấp đôi so với học dồn 6 tiếng vào cuối tuần.',
          'Kết thúc mỗi 3 tuần, hãy thực hiện một bài thi thử bấm giờ đầy đủ để đo chính xác kỹ năng đang kéo tụt điểm trung bình và điều chỉnh giáo trình kịp thời.',
        ],
        keyTakeaways: [
          'Tuần 1–4: Chữa dứt điểm lỗi ngữ pháp nền tảng và thói quen nghe bắt từ khóa.',
          'Tuần 5–8: Luyện viết hoàn chỉnh 2 bài/tuần có người chấm chữa chi tiết tiêu chí.',
          'Tuần 9–12: Thi thử theo giờ thật mỗi cuối tuần, rèn tâm lý và tốc độ xử lý đề.',
        ],
      },
    ],
  },
  {
    id: 'bk-finance-tax-law',
    code: 'TT-2026-04',
    title: 'Đọc Hiểu Báo cáo Tài chính, Thuế & Pháp chế',
    subtitle: 'Sổ tay thực hành cho Kế toán trưởng, chuyên viên tài chính và chủ doanh nghiệp nhỏ',
    author: 'LS. & CPA Phạm Đức Thịnh',
    publisher: 'Viện Nghiên cứu Tài chính & Luật',
    year: 2026,
    pages: 196,
    readMinutes: 24,
    format: 'PDF Giáo trình',
    categoryId: 'finance-law',
    level: 'Chuyên sâu',
    language: 'VI',
    coverImage: LIBRARY_BOOK_COVERS.financeLaw,
    coverTextTone: 'light',
    spineColor: '#3F1A20',
    accentColor: '#C5A059',
    featured: true,
    summary:
      'Phân tích cấu trúc 3 báo cáo tài chính cốt lõi, nhận diện rủi ro dòng tiền trước khi quá muộn, các điểm mới về hóa đơn điện tử, thuế TNDN/GTGT và điều khoản pháp lý bắt buộc trong hợp đồng thương mại.',
    keywords: ['tài chính', 'kế toán', 'thuế', 'ifrs', 'luật', 'pháp chế', 'hợp đồng'],
    recommendedCourseCategoryId: 'tai-chinh',
    chapters: [
      {
        number: '01',
        title: 'Lợi nhuận cao nhưng cạn tiền mặt: Đọc đúng Báo cáo Lưu chuyển Tiền tệ',
        readMinutes: 8,
        paragraphs: [
          'Rất nhiều doanh nghiệp báo lãi tăng trưởng 30% trên Báo cáo Kết quả Kinh doanh nhưng vẫn mất khả năng thanh toán lương và nợ nhà cung cấp. Nguyên nhân nằm ở dòng tiền kinh doanh âm kéo dài do phải thu khách hàng phình to hoặc tồn kho chậm luân chuyển.',
          'Hãy luôn đặt 3 con số cạnh nhau mỗi tháng: lợi nhuận ròng, dòng tiền thuần từ hoạt động kinh doanh và số ngày thu tiền bình quân (DSO). Khi lợi nhuận tăng nhưng dòng tiền kinh doanh liên tục đi xuống, đó là tín hiệu cảnh báo đỏ cần rà soát công nợ ngay.',
        ],
        pullQuote:
          'Doanh thu là ý kiến kế toán, lợi nhuận là ước tính hợp lý, còn tiền mặt trong tài khoản mới là sự thật.',
        keyTakeaways: [
          'Phân tách rõ dòng tiền kinh doanh, dòng tiền đầu tư và dòng tiền tài trợ vay nợ.',
          'Theo dõi tỷ lệ hàng tồn kho quá hạn 90 ngày và tuổi nợ phải thu theo từng khách hàng lớn.',
          'Lập dự báo dòng tiền 13 tuần (cuốn chiếu) thay vì chỉ nhìn báo cáo quý.',
        ],
      },
      {
        number: '02',
        title: 'Kiểm soát rủi ro Thuế & Hóa đơn điện tử đúng chuẩn pháp luật',
        readMinutes: 8,
        paragraphs: [
          'Với hệ thống hóa đơn điện tử đối soát tự động, mọi chứng từ thiếu hợp đồng gốc, thiếu biên bản nghiệm thu hoặc thanh toán không qua ngân hàng đối với giao dịch trên ngưỡng quy định đều có thể bị loại khỏi chi phí hợp lý khi quyết toán thuế.',
          'Doanh nghiệp cần thiết lập danh mục kiểm tra 4 chứng từ bắt buộc cho từng gói chi phí dịch vụ, quảng cáo, thuê ngoài và lưu trữ đồng bộ theo mã hợp đồng ngay khi phát sinh giao dịch.',
        ],
        keyTakeaways: [
          'Lưu trữ song song hóa đơn điện tử XML/PDF kèm hợp đồng, nghiệm thu và chứng từ chuyển khoản.',
          'Đối chiếu công nợ thuế và tờ khai GTGT hàng quý trước ngày nộp báo cáo chính thức.',
          'Cập nhật lộ trình chuyển đổi chuẩn mực IFRS nếu công ty định hướng gọi vốn hoặc niêm yết.',
        ],
      },
      {
        number: '03',
        title: '5 điều khoản sống còn trong hợp đồng thương mại & đào tạo',
        readMinutes: 8,
        paragraphs: [
          'Trước khi đặt bút ký bất kỳ hợp đồng dịch vụ, cung ứng hay chuyển giao nào, hãy đọc kỹ 5 điều khoản: phạm vi bàn giao chi tiết, tiến độ nghiệm thu – thanh toán, phạt vi phạm và giới hạn trách nhiệm, bảo mật thông tin/quyền sở hữu trí tuệ, và cơ quan giải quyết tranh chấp.',
          'Những tranh chấp tốn kém nhất thường không xuất phát từ chữ ký, mà từ các thuật ngữ mơ hồ như “hỗ trợ tối đa”, “chất lượng tốt” hoặc “hoàn tiền theo thỏa thuận”. Hãy luôn thay bằng mốc thời gian, con số và tiêu chí nghiệm thu cụ thể.',
        ],
        keyTakeaways: [
          'Ghi rõ tên pháp nhân đầy đủ, mã số thuế và thẩm quyền người ký trên hợp đồng.',
          'Tách điều kiện hoàn tiền/hủy hợp đồng thành phụ lục định lượng rõ ràng.',
          'Rà soát điều khoản bảo mật dữ liệu khách hàng đối với mọi đối tác công nghệ.',
        ],
      },
    ],
  },
  {
    id: 'bk-admissions-2027',
    code: 'TT-2026-05',
    title: 'Sổ tay Chiến lược Tuyển sinh Đại học 2026–2027',
    subtitle: 'Phân tích phương thức ĐGNL, xét kết hợp IELTS & cách sắp xếp nguyện vọng thông minh',
    author: 'Ban Tư vấn Tuyển sinh ThôngTinHọcHành',
    publisher: 'Tủ sách ThôngTinHọcHành',
    year: 2026,
    pages: 152,
    readMinutes: 18,
    format: 'E-Book & PDF',
    categoryId: 'admissions-skills',
    level: 'Nền tảng',
    language: 'VI',
    spineColor: '#1E3A8A',
    accentColor: '#E2E8F0',
    summary:
      'Hướng dẫn từng bước cho học sinh lớp 11–12 và phụ huynh: giải mã quy chế xét tuyển sớm, phân biệt học phí chuẩn với chương trình quốc tế, chiến thuật chọn 3 nhóm nguyện vọng (Ước mơ – Phù hợp – An toàn).',
    keywords: ['tuyển sinh', 'đại học', 'đgnl', 'nguyện vọng', 'điểm chuẩn', 'học bổng'],
    recommendedCourseCategoryId: 'ky-nang',
    chapters: [
      {
        number: '01',
        title: 'Chiến thuật 3 tầng nguyện vọng chống trượt oan',
        readMinutes: 6,
        paragraphs: [
          'Thay vì dàn trải 20 nguyện vọng không theo thứ tự ưu tiên rõ ràng, bạn nên sắp xếp theo nguyên tắc 3 tầng: tầng 1 (nguyện vọng 1–3) là ngành bạn yêu thích nhất có điểm chuẩn cao hơn năng lực dự đoán 0.5–1.0 điểm; tầng 2 (nguyện vọng 4–7) là các ngành sát điểm chuẩn 5 năm gần nhất; tầng 3 (nguyện vọng 8–10) là phương án an toàn tuyệt đối.',
          'Hệ thống lọc ảo xét từ trên xuống dưới theo đúng thứ tự yêu thích, vì vậy hãy luôn đặt ngành bạn thực sự muốn học lên vị trí số 1 mà không cần lo lắng bị mất lợi thế ở các nguyện vọng sau.',
        ],
        keyTakeaways: [
          'Luôn đối chiếu xu hướng điểm chuẩn 5 năm liên tiếp thay vì chỉ nhìn duy nhất năm trước.',
          'Tính toán tổng học phí 4 năm (gồm mức tăng hàng năm) và chi phí sinh hoạt trước khi chốt.',
          'Ưu tiên phương thức kết hợp IELTS / ĐGNL để tăng số cửa trúng tuyển chính quy.',
        ],
      },
      {
        number: '02',
        title: 'Chuẩn bị hồ sơ săn Học bổng Đại học & Nghị định hỗ trợ',
        readMinutes: 6,
        paragraphs: [
          'Ngoài học bổng khuyến khích theo điểm đầu vào, thí sinh hoàn toàn có thể tiếp cận học bổng tài năng, học bổng doanh nghiệp đồng hành hoặc chính sách miễn học phí khối ngành Sư phạm theo quy định nhà nước hiện hành.',
          'Điểm cộng lớn nhất của một bộ hồ sơ học bổng nằm ở sự nhất quán: bảng điểm học bạ ổn định, chứng chỉ ngoại ngữ đạt chuẩn trước hạn nộp và bài luận thể hiện mục tiêu nghề nghiệp rõ ràng gắn với giá trị cộng đồng.',
        ],
        keyTakeaways: [
          'Hoàn thành bài thi IELTS / VSTEP hoặc ĐGNL sớm tối thiểu 2 tháng trước hạn chót hồ sơ.',
          'Lập bảng Excel theo dõi hạn nộp học bổng của từng trường để tránh bỏ sót.',
        ],
      },
      {
        number: '03',
        title: '3 tiêu chí nhận diện khóa học ngắn hạn & chứng chỉ uy tín',
        readMinutes: 6,
        paragraphs: [
          'Trước khi đăng ký bất kỳ trung tâm ngoại ngữ, tin học hay chứng chỉ nghề nào, hãy kiểm tra đủ 3 yếu tố: pháp nhân cấp chứng chỉ hợp lệ (có tra cứu phôi gốc), chương trình học công khai rõ thời lượng thực hành và chính sách học thử/hoàn phí minh bạch bằng văn bản.',
          'Hãy cảnh giác với mọi lời quảng cáo “bao đậu không cần thi” hoặc “cam kết thu nhập phi thực tế” và luôn đối chiếu lại qua Bàn Kiểm chứng Tuyển sinh trên ThôngTinHọcHành.',
        ],
        keyTakeaways: [
          'Không chuyển học phí vào tài khoản cá nhân không có phiếu thu/hóa đơn pháp nhân.',
          'Ưu tiên chương trình có kiểm tra đầu vào rõ ràng và giảng viên có kinh nghiệm thực chiến.',
        ],
      },
    ],
  },
  {
    id: 'bk-python-prompting',
    code: 'TT-2026-06',
    title: 'Lập trình Python & Tự động hóa cho Người đi làm',
    subtitle: 'Xử lý bảng tính, tạo báo cáo PDF tự động và kết nối API AI trong 10 buổi thực hành',
    author: 'KS. Đặng Gia Huy',
    publisher: 'Học viện Công nghệ Ứng dụng',
    year: 2026,
    pages: 168,
    readMinutes: 20,
    format: 'PDF Giáo trình',
    categoryId: 'ai-data',
    level: 'Nền tảng',
    language: 'VI',
    spineColor: '#0F172A',
    accentColor: '#38BDF8',
    summary:
      'Sách nhập môn Python thân thiện dành cho nhân sự văn phòng, kế toán, marketing muốn tự động hóa thao tác lặp lại hàng ngày thay vì học lý thuyết khoa học máy tính hàn lâm.',
    keywords: ['python', 'pandas', 'tự động hóa', 'api', 'excel', 'code'],
    recommendedCourseCategoryId: 'cntt-do-hoa',
    chapters: [
      {
        number: '01',
        title: 'Tại sao nhân sự không chuyên công nghệ vẫn nên học Python?',
        readMinutes: 7,
        paragraphs: [
          'Bạn không cần trở thành kỹ sư phần mềm để hưởng lợi từ Python. Chỉ với khoảng 30 dòng mã ngắn gọn cùng thư viện pandas, bạn có thể gộp 25 tệp báo cáo Excel từ các chi nhánh, loại bỏ dữ liệu lỗi và xuất ra một bảng tổng hợp sạch sẽ trong chưa đầy 2 giây.',
          'Điểm mạnh nhất của Python là cộng đồng khổng lồ và khả năng kết hợp mượt mà với trợ lý AI để kiểm tra lỗi, viết giải thích từng dòng mã dễ hiểu.',
        ],
        keyTakeaways: [
          'Bắt đầu từ một tác vụ lặp lại tốn nhiều giờ nhất trong công việc hiện tại của bạn.',
          'Tập trung nắm vững biến, vòng lặp, điều kiện và thư viện pandas trước khi học khung lớn.',
        ],
      },
      {
        number: '02',
        title: 'Xử lý hàng loạt tệp CSV/Excel sạch sẽ bằng pandas',
        readMinutes: 7,
        paragraphs: [
          'Quy trình tiêu chuẩn gồm 4 bước: đọc dữ liệu bằng read_excel, kiểm tra thông tin cột và ô trống bằng info() và isna().sum(), chuẩn hóa kiểu ngày/số tiền, sau đó nhóm thống kê bằng groupby() và xuất báo cáo chuẩn hóa.',
          'Đặt tên biến rõ nghĩa bằng tiếng Anh ngắn gọn giúp bạn quay lại đọc kịch bản sau 6 tháng vẫn hiểu ngay từng bước xử lý mà không cần viết lại từ đầu.',
        ],
        keyTakeaways: [
          'Luôn kiểm tra 5 dòng đầu và 5 dòng cuối dữ liệu sau mỗi phép biến đổi.',
          'Lưu bản đầu ra sang tên tệp mới để bảo toàn nguyên vẹn dữ liệu gốc.',
        ],
      },
      {
        number: '03',
        title: 'Giữ an toàn khóa API và quản lý dự án tự động hóa',
        readMinutes: 6,
        paragraphs: [
          'Khi kết nối Python với dịch vụ ngoài hoặc mô hình AI, tuyệt đối không ghi trực tiếp mật khẩu hay API key trong tệp mã nguồn. Luôn đọc cấu hình thông qua biến môi trường (.env) và thêm tệp này vào danh sách bỏ qua (.gitignore).',
        ],
        keyTakeaways: [
          'Tách dữ liệu cấu hình và khóa truy cập khỏi tệp mã nguồn chính.',
          'Thêm nhật ký (log) đơn giản ghi rõ số dòng đã xử lý và thời gian hoàn tất.',
        ],
      },
    ],
  },
  {
    id: 'bk-digital-marketing',
    code: 'TT-2026-07',
    title: 'Chiến lược Digital Marketing & Nội dung Chuyển đổi',
    subtitle: 'Xây phễu khách hàng, đo lường ROAS/CAC và tối ưu SEO bền vững cho thương hiệu Việt',
    author: 'ThS. Vũ Thảo Nguyên',
    publisher: 'Tủ sách Kinh doanh Thực chiến',
    year: 2026,
    pages: 176,
    readMinutes: 19,
    format: 'E-Book & PDF',
    categoryId: 'business',
    level: 'Thực chiến',
    language: 'VI',
    spineColor: '#7C2D12',
    accentColor: '#FDE68A',
    summary:
      'Góc nhìn hệ thống từ nghiên cứu chân dung khách hàng, định vị thông điệp đến xây dựng kênh nội dung tự nhiên (SEO/Social) và tối ưu chi phí quảng cáo theo lợi nhuận ròng.',
    keywords: ['marketing', 'digital', 'seo', 'quảng cáo', 'content', 'roas'],
    recommendedCourseCategoryId: 'kinh-doanh',
    chapters: [
      {
        number: '01',
        title: 'Đừng đốt ngân sách quảng cáo trước khi rõ thông điệp cốt lõi',
        readMinutes: 6,
        paragraphs: [
          'Quảng cáo trả phí chỉ là chiếc loa phóng đại: nếu sản phẩm và thông điệp định vị chưa giải quyết đúng nỗi đau thực tế của khách hàng, việc tăng gấp đôi ngân sách chỉ làm bạn đốt tiền nhanh hơn gấp đôi.',
          'Hãy viết gọn lời hứa giá trị trong một câu: giúp ai, giải quyết vấn đề cụ thể nào, bằng cơ chế khác biệt gì và có bằng chứng kiểm chứng nào đi kèm.',
        ],
        keyTakeaways: [
          'Phỏng vấn trực tiếp 10 khách hàng gần nhất để lấy ngôn từ thật đưa vào nội dung.',
          'Kiểm thử thông điệp trên trang đích gọn nhẹ trước khi mở rộng ngân sách đa kênh.',
        ],
      },
      {
        number: '02',
        title: 'Phân bổ cân bằng giữa kênh tạo nhu cầu nhanh và tài sản dài hạn',
        readMinutes: 7,
        paragraphs: [
          'Một hệ thống marketing khỏe mạnh luôn có hai chân: kênh hiệu suất (tìm kiếm trả phí, quảng cáo chuyển đổi) mang khách hàng ngay trong tháng và tài sản dài hạn (SEO, bản tin email, cộng đồng chuyên môn) giúp giảm dần chi phí mua khách theo từng quý.',
        ],
        keyTakeaways: [
          'Đo hiệu quả theo lợi nhuận gộp thu về sau chi phí quảng cáo và hoàn hủy.',
          'Gắn mã theo dõi nguồn (UTM) chuẩn hóa cho toàn bộ chiến dịch.',
        ],
      },
      {
        number: '03',
        title: 'Viết nội dung bán hàng đáng tin cậy không cần giật tít',
        readMinutes: 6,
        paragraphs: [
          'Người đọc ngày càng miễn nhiễm với những khẩu hiệu phóng đại. Cấu trúc thuyết phục bền vững gồm: nêu đúng bài toán người đọc đang trăn trở, chia sẻ góc nhìn dữ liệu hoặc kinh nghiệm thật, đưa bằng chứng đo lường được và đặt một lời kêu gọi hành động rõ ràng.',
        ],
        keyTakeaways: [
          'Mỗi bài viết nên giải quyết trọn vẹn một thắc mắc cụ thể của khách hàng.',
          'Đặt thông tin minh bạch về giá, chính sách bảo hành và quy trình hỗ trợ.',
        ],
      },
    ],
  },
  {
    id: 'bk-uiux-design-system',
    code: 'TT-2026-08',
    title: 'Thiết kế Giao diện & Trải nghiệm Người dùng (UI/UX)',
    subtitle: 'Hệ thống lưới, tương phản màu sắc, typography đọc lâu và quy trình nghiên cứu sản phẩm trên Figma',
    author: 'KTS. & Product Designer Bùi Quang Khải',
    publisher: 'Xưởng Thiết kế & Sản phẩm Số',
    year: 2026,
    pages: 190,
    readMinutes: 18,
    format: 'E-Book & PDF',
    categoryId: 'ai-data',
    level: 'Thực chiến',
    language: 'Song ngữ VI–EN',
    spineColor: '#312E81',
    accentColor: '#E0E7FF',
    summary:
      'Sổ tay thiết kế sản phẩm số dành cho Designer và Frontend Developer: phân cấp thị giác rõ ràng, thiết kế dễ tiếp cận chuẩn WCAG, xây Design System gọn nhẹ và kiểm thử nguyên mẫu với người dùng thật.',
    keywords: ['ui', 'ux', 'figma', 'thiết kế', 'design system', 'typography'],
    recommendedCourseCategoryId: 'cntt-do-hoa',
    chapters: [
      {
        number: '01',
        title: 'Phân cấp thị giác: Hướng mắt người đọc trong 3 giây đầu',
        readMinutes: 6,
        paragraphs: [
          'Giao diện đẹp nhưng rối mắt là giao diện thất bại. Trước khi chọn màu sắc trang trí, hãy chuyển toàn bộ bản vẽ sang thang độ xám (grayscale). Nếu người dùng vẫn phân biệt được đâu là tiêu đề chính, thông tin phụ và nút hành động quan trọng nhất thì cấu trúc của bạn đã đạt chuẩn.',
          'Khoảng trắng không phải phần đất trống lãng phí — nó là công cụ tạo nhịp thở, gom nhóm nội dung liên quan và giảm mệt mỏi nhận thức khi đọc lâu trên màn hình.',
        ],
        keyTakeaways: [
          'Áp dụng quy tắc 60-30-10 cho màu nền trung tính, bề mặt cấu trúc và màu nhấn hành động.',
          'Đảm bảo độ tương phản chữ/nền tối thiểu 4.5:1 cho nội dung đọc chính.',
        ],
      },
      {
        number: '02',
        title: 'Xây dựng Design System thực dụng không cồng kềnh',
        readMinutes: 6,
        paragraphs: [
          'Một Design System hữu ích cho đội ngũ vừa và nhỏ chỉ cần bắt đầu với 4 lớp token cốt lõi: bảng màu ngữ nghĩa, thang chữ, khoảng cách (bội số 4/8px) và 12 thành phần tương tác thường dùng nhất kèm đầy đủ trạng thái hover, focus, disabled và lỗi.',
        ],
        keyTakeaways: [
          'Đặt tên token theo vai trò (surface-primary, text-muted) thay vì theo tên màu cứng.',
          'Luôn kiểm thử giao diện trên cả màn hình máy tính rộng và điện thoại nhỏ 375px.',
        ],
      },
      {
        number: '03',
        title: 'Kiểm thử nhanh với 5 người dùng thật',
        readMinutes: 6,
        paragraphs: [
          'Không cần khảo sát hàng trăm người mới tìm được lỗi trải nghiệm nghiêm trọng. Chỉ cần quan sát 5 người dùng thật thực hiện 3 tác vụ cốt lõi trên nguyên mẫu Figma và ghi chú lại chỗ họ ngập ngừng, bạn đã phát hiện được đa số điểm nghẽn lớn nhất.',
        ],
        keyTakeaways: [
          'Đặt câu hỏi mở về mục tiêu thay vì chỉ đường người thử bấm vào nút nào.',
          'Ưu tiên sửa những lỗi làm đứt gãy luồng hoàn tất tác vụ chính trước tiên.',
        ],
      },
    ],
  },
  {
    id: 'bk-vstep-english',
    code: 'TT-2026-09',
    title: 'Hướng dẫn Ôn thi VSTEP B1–B2 Chuẩn Bộ GD&ĐT',
    subtitle: 'Cấu trúc 4 kỹ năng, thư tín giao tiếp, bài luận xã hội & mẫu câu phản xạ nói tự nhiên',
    author: 'ThS. Hoàng Ngọc Lan',
    publisher: 'Tủ sách Ngoại ngữ Quốc gia',
    year: 2026,
    pages: 144,
    readMinutes: 16,
    format: 'PDF Giáo trình',
    categoryId: 'language',
    level: 'Nền tảng',
    language: 'Song ngữ VI–EN',
    spineColor: '#0F4C5C',
    accentColor: '#E2E8F0',
    summary:
      'Tài liệu súc tích dành cho sinh viên chuẩn bị tốt nghiệp Đại học, học viên Cao học và thí sinh thi tuyển công chức cần chứng chỉ VSTEP bậc 3 (B1) hoặc bậc 4 (B2) trong 6–8 tuần.',
    keywords: ['vstep', 'b1', 'b2', 'tiếng anh', 'công chức', 'thạc sĩ'],
    recommendedCourseCategoryId: 'tieng-anh',
    chapters: [
      {
        number: '01',
        title: 'Chiến thuật phân bổ điểm: Điểm nào dễ kéo lên B2 nhất?',
        readMinutes: 5,
        paragraphs: [
          'Bài thi VSTEP tính trung bình cộng 4 kỹ năng làm tròn đến 0.5 (đạt 4.0 là B1, đạt 6.0 là B2). Vì thế, thí sinh không cần xuất sắc đồng đều mọi kỹ năng khó mà nên tập trung giữ vững điểm Reading, tối ưu khung bài Writing Task 1 (viết thư) và luyện phản xạ nói mạch lạc Part 1.',
        ],
        keyTakeaways: [
          'Làm đúng toàn bộ câu hỏi ý chính và từ vựng cơ bản trong 2 bài đọc đầu tiên.',
          'Nắm vững cấu trúc mở – thân – kết của cả thư thân mật và thư trang trọng.',
        ],
      },
      {
        number: '02',
        title: 'Cấu trúc viết thư Task 1 & bài luận ngắn Task 2 rõ mạch',
        readMinutes: 6,
        paragraphs: [
          'Mỗi bức thư Task 1 chỉ nên dài 130–160 từ nhưng bắt buộc trả lời đầy đủ tất cả gạch đầu dòng trong đề bài. Hãy dùng câu chuyển ý tự nhiên và tách đoạn rõ ràng để giám khảo chấm điểm bố cục ngay lập tức.',
        ],
        keyTakeaways: [
          'Dành 20 phút cho Task 1 và 40 phút cho Task 2, chừa 3 phút cuối rà soát thì động từ.',
          'Kiểm tra độ hợp lý của lời chào mở đầu và kết thư theo đúng mức độ trang trọng.',
        ],
      },
      {
        number: '03',
        title: 'Luyện thi trên máy tính: Quản lý tai nghe & tốc độ gõ',
        readMinutes: 5,
        paragraphs: [
          'Do VSTEP thi hoàn toàn trên máy tính, hãy luyện đánh máy không dấu sai và kiểm tra âm lượng tai nghe cẩn thận ở bước test thiết bị trước giờ thi. Với phần Speaking ghi âm trực tiếp, hãy giữ giọng nói đều, phát âm rõ âm cuối và tránh im lặng quá 3 giây.',
        ],
        keyTakeaways: [
          'Tập gõ trực tiếp bài viết trên màn hình thay vì chỉ luyện viết tay trên giấy.',
          'Ghi chú từ khóa nhanh ra giấy nháp trong 1 phút chuẩn bị Speaking Part 3.',
        ],
      },
    ],
  },
  {
    id: 'bk-logistics-supply',
    code: 'TT-2026-10',
    title: 'Xuất nhập khẩu & Chuỗi cung ứng Thực chiến',
    subtitle: 'Incoterms 2020, bộ chứng từ L/C, khai báo hải quan VNACCS và tối ưu chi phí vận tải',
    author: 'ThS. Ngô Thành Đạt',
    publisher: 'Viện Logistics & Thương mại',
    year: 2026,
    pages: 204,
    readMinutes: 21,
    format: 'PDF Giáo trình',
    categoryId: 'business',
    level: 'Thực chiến',
    language: 'VI',
    spineColor: '#334155',
    accentColor: '#F59E0B',
    summary:
      'Giải thích dễ hiểu toàn bộ vòng đời một lô hàng xuất nhập khẩu đường biển và đường hàng không: từ ký hợp đồng ngoại thương, chọn điều kiện giao hàng đến thông quan và xử lý phát sinh phí lưu container.',
    keywords: ['logistics', 'xuất nhập khẩu', 'incoterms', 'hải quan', 'vnaccs', 'chuỗi cung ứng'],
    recommendedCourseCategoryId: 'kinh-doanh',
    chapters: [
      {
        number: '01',
        title: 'So sánh nhanh 4 điều kiện Incoterms 2020 dùng nhiều nhất',
        readMinutes: 7,
        paragraphs: [
          'Trong giao dịch xuất nhập khẩu tại Việt Nam, 4 điều kiện chiếm tỷ trọng lớn nhất gồm EXW, FOB, CIF và DDP. Sự khác biệt cốt lõi không chỉ là ai trả tiền cước vận tải, mà còn nằm ở thời điểm chuyển giao rủi ro mất mát hàng hóa và trách nhiệm thông quan hai đầu.',
          'Người mua mới thường nhầm lẫn giữa CIF và DDP — với CIF, người bán chịu cước biển và bảo hiểm tới cảng dỡ, nhưng người mua vẫn phải tự làm thủ tục nhập khẩu, đóng thuế và chịu chi phí địa phương (local charges) tại Việt Nam.',
        ],
        keyTakeaways: [
          'Luôn ghi kèm tên cảng/địa điểm cụ thể và phiên bản “Incoterms 2020” trên hợp đồng.',
          'Yêu cầu báo giá chi tiết phụ phí địa phương (local charges) trước khi chốt hãng tàu.',
        ],
      },
      {
        number: '02',
        title: 'Bộ chứng từ gốc không được sai lệch một ký tự',
        readMinutes: 7,
        paragraphs: [
          'Bốn chứng từ cốt lõi gồm Commercial Invoice, Packing List, Bill of Lading (B/L) và Giấy chứng nhận xuất xứ (C/O). Khi thanh toán bằng L/C hoặc xin ưu đãi thuế quan từ FTA, chỉ một sai khác nhỏ về trọng lượng, mã HS hoặc tên địa chỉ cũng có thể dẫn tới phạt phí sửa chứng từ hoặc mất ưu đãi thuế.',
        ],
        keyTakeaways: [
          'Đối chiếu chéo tên hàng, số kiện, trọng lượng và mã HS giữa bản nháp B/L với Invoice/PL.',
          'Xác nhận form C/O phù hợp (Form D, E, EUR.1, CPTPP) ngay khi chốt nhà cung cấp.',
        ],
      },
      {
        number: '03',
        title: 'Phòng tránh phí lưu container (DEM/DET) tốn kém tại cảng',
        readMinutes: 7,
        paragraphs: [
          'Phí DEM/DET có thể ngốn sạch biên lợi nhuận của lô hàng nếu chứng từ gốc về chậm hoặc thông quan trễ. Giải pháp an toàn là thương lượng xin tối thiểu 14–21 ngày miễn phí lưu container kết hợp (combined free time) khi ký đặt chỗ vận tải.',
        ],
        keyTakeaways: [
          'Theo dõi lịch tàu cập cảng hàng ngày qua mã vận đơn của hãng tàu.',
          'Chuẩn bị sẵn giấy tờ chuyên ngành (nếu có) trước khi hàng cập cảng.',
        ],
      },
    ],
  },
  {
    id: 'bk-career-roadmap-2030',
    code: 'TT-2026-11',
    title: 'Bản đồ Nghề nghiệp & Kỹ năng Kháng AI 2026–2030',
    subtitle: 'Cách chuyển ngành an toàn, thương lượng lương thực tế và học tập suốt đời có định hướng',
    author: 'Ban Nghiên cứu Lao động & Nghề nghiệp',
    publisher: 'Tủ sách ThôngTinHọcHành',
    year: 2026,
    pages: 162,
    readMinutes: 18,
    format: 'E-Book & PDF',
    categoryId: 'admissions-skills',
    level: 'Nền tảng',
    language: 'VI',
    spineColor: '#4C1D24',
    accentColor: '#FDE68A',
    summary:
      'Phân tích những nhóm việc bị tự động hóa nhanh nhất và những vai trò có thu nhập tăng mạnh nhờ biết kết hợp chuyên môn ngành, tư duy phản biện, ngoại ngữ và công cụ AI.',
    keywords: ['chuyển ngành', 'holland', 'ai', 'lương', 'phỏng vấn', 'nghề nghiệp'],
    recommendedCourseCategoryId: 'ky-nang',
    chapters: [
      {
        number: '01',
        title: 'Những kỹ năng lõi tăng giá trị khi AI phổ cập',
        readMinutes: 6,
        paragraphs: [
          'Các tác vụ lặp đi lặp lại theo mẫu cố định như nhập liệu, dịch thô, viết báo cáo mô tả đơn thuần đang giảm giá trị rất nhanh. Ngược lại, 4 năng lực lõi tăng giá mạnh gồm: định nghĩa đúng bài toán trong bối cảnh mơ hồ, kiểm chứng chất lượng đầu ra, đàm phán xây niềm tin giữa con người và chịu trách nhiệm quyết định cuối cùng.',
        ],
        keyTakeaways: [
          'Chuyển từ vị trí “người thao tác” sang “người kiểm soát chất lượng & điều phối công cụ”.',
          'Kết hợp 1 kỹ năng chuyên môn sâu với năng lực Dữ liệu hoặc Ngoại ngữ thương mại.',
        ],
      },
      {
        number: '02',
        title: 'Chiến lược chuyển ngành hình chữ T không mất thu nhập',
        readMinutes: 6,
        paragraphs: [
          'Đừng đột ngột nghỉ việc khi chưa có dự án thực hành hoặc mối quan hệ trong lĩnh vực mới. Cách an toàn nhất là chuyển dịch từng bước: giữ thế mạnh nghiệp vụ cũ và ứng dụng công cụ mới (ví dụ Kế toán học Power BI/SQL để lên Data Analyst tài chính) nhằm đạt mức lương khởi điểm chuyển ngành cao hơn đáng kể.',
        ],
        keyTakeaways: [
          'Thực hiện 3 dự án nhỏ có sản phẩm hoàn chỉnh để chứng minh năng lực mới.',
          'Kết nối mentor đang làm đúng vị trí mục tiêu để hiểu rõ kỳ vọng tuyển dụng thật.',
        ],
      },
      {
        number: '03',
        title: 'Đàm phán thu nhập dựa trên dữ liệu thị trường',
        readMinutes: 6,
        paragraphs: [
          'Trước mỗi buổi thương lượng lương, hãy đối chiếu khung lương theo cấp bậc và thành phố làm việc trên ThôngTinHọcHành, chuẩn bị sẵn 3 kết quả đo được bằng số (doanh thu, giờ tiết kiệm, chi phí giảm) và hỏi rõ tổng gói đãi ngộ (thưởng năm, bảo hiểm, ngân sách đào tạo).',
        ],
        keyTakeaways: [
          'Luôn nêu biên độ mong muốn có cơ sở số liệu thị trường rõ ràng.',
          'Cân nhắc thêm lộ trình xét tăng lương sau thử việc hoặc hỗ trợ học chứng chỉ.',
        ],
      },
    ],
  },
  {
    id: 'bk-personal-finance-vn',
    code: 'TT-2026-12',
    title: 'Quản lý Tài chính Cá nhân & Quỹ Học tập Thông minh',
    subtitle: 'Lập kế hoạch học phí Đại học, quỹ dự phòng 6 tháng và đầu tư tích sản kỷ luật',
    author: 'CFA Nguyễn Thanh Tú',
    publisher: 'Viện Giáo dục Tài chính Việt Nam',
    year: 2026,
    pages: 138,
    readMinutes: 15,
    format: 'E-Book & PDF',
    categoryId: 'finance-law',
    level: 'Nền tảng',
    language: 'VI',
    spineColor: '#1E293B',
    accentColor: '#93C5FD',
    summary:
      'Sách hướng dẫn lập ngân sách thực tế cho sinh viên và người đi làm trẻ: cách phân bổ thu nhập, đánh giá ROI trước khi đóng học phí khóa học lớn và tránh bẫy trả góp lãi suất ẩn.',
    keywords: ['tài chính cá nhân', 'học phí', 'trả góp', 'roi', 'tiết kiệm', 'ngân sách'],
    recommendedCourseCategoryId: 'tai-chinh',
    chapters: [
      {
        number: '01',
        title: 'Tách riêng quỹ học tập nâng cấp thu nhập hàng tháng',
        readMinutes: 5,
        paragraphs: [
          'Đầu tư vào tri thức đúng mục tiêu thường mang lại tỷ suất sinh lời cao nhất ở giai đoạn 20–35 tuổi. Tuy nhiên, việc đóng trọn gói khóa học quá lớn mà chưa rõ lộ trình áp dụng có thể gây áp lực dòng tiền. Hãy duy trì thói quen trích 8–12% thu nhập ròng vào một tài khoản riêng dành cho sách, chứng chỉ và khóa học thực chiến.',
        ],
        keyTakeaways: [
          'Tính thời gian hoàn vốn học phí dựa trên mức tăng thu nhập thực tế tại thành phố bạn sống.',
          'Ưu tiên học thử, săn học bổng sớm hoặc xin doanh nghiệp đồng tài trợ.',
        ],
      },
      {
        number: '02',
        title: 'Nhận diện chi phí ẩn trong các gói trả góp học phí',
        readMinutes: 5,
        paragraphs: [
          'Trước khi chọn trả góp “0% lãi suất”, hãy hỏi rõ phí chuyển đổi ban đầu, phí quản lý hồ sơ và điều khoản hủy/bảo lưu khóa học nếu đổi lịch công tác. Luôn cộng tổng tất cả các khoản phải thanh toán trong suốt kỳ hạn rồi mới so sánh với giá đóng một lần.',
        ],
        keyTakeaways: [
          'Tổng tiền trả góp hàng tháng cho mọi khoản không nên vượt quá 25–30% thu nhập ròng.',
          'Giữ bản sao hợp đồng trả góp và biên lai thanh toán từng kỳ.',
        ],
      },
      {
        number: '03',
        title: 'Xây quỹ dự phòng 6 tháng trước khi đầu tư rủi ro cao',
        readMinutes: 5,
        paragraphs: [
          'Một quỹ dự phòng tương đương 4–6 tháng chi tiêu thiết yếu giúp bạn vững tâm học tập, chuyển việc hoặc vượt qua biến động mà không buộc phải bán tháo tài sản hay vay lãi suất cao trong thời điểm khó khăn.',
        ],
        keyTakeaways: [
          'Gửi quỹ dự phòng ở kênh thanh khoản nhanh, an toàn và tách biệt khỏi tài khoản chi tiêu hàng ngày.',
          'Rà soát lại định kỳ 6 tháng mỗi lần khi mức chi phí sinh hoạt thay đổi.',
        ],
      },
    ],
  },
];

export function downloadBookAsMarkdown(book: LibraryBook): void {
  const sections: string[] = [
    `# ${book.title}`,
    `*${book.subtitle}*`,
    '',
    `- Mã lưu trữ: ${book.code}`,
    `- Tác giả: ${book.author}`,
    `- Nhà xuất bản: ${book.publisher} (${book.year})`,
    `- Số trang: ${book.pages} · Ngôn ngữ: ${book.language}`,
    '',
    '## Tóm tắt',
    book.summary,
    '',
  ];

  book.chapters.forEach((ch) => {
    sections.push(`## Chương ${ch.number}: ${ch.title}`);
    sections.push('');
    ch.paragraphs.forEach((p) => {
      sections.push(p);
      sections.push('');
    });
    if (ch.pullQuote) {
      sections.push(`> “${ch.pullQuote}”`);
      sections.push('');
    }
    sections.push('### Ý chính cần nhớ');
    ch.keyTakeaways.forEach((t) => sections.push(`- ${t}`));
    sections.push('');
  });

  const blob = new Blob([sections.join('\n')], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${book.id}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
