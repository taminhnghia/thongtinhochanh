export interface ReleaseNote {
  version: string;
  date: string;
  summary: string;
}

export const APP_VERSION = 'v17.0.0-rc2';
export const APP_RELEASE_DATE = '31/12/2026';

export const APP_CHANGELOG: ReleaseNote[] = [
  {
    version: 'v17.0.0-rc2',
    date: '31/12/2026',
    summary: 'Học Hành Asia V17.0 RC2 (Final Production Hardening — giữ nguyên LIVE_PAYMENTS_ENABLED=false): Bổ sung Migration 004 siết chặt RLS, 10 trigger chống tự cấp quyền xác minh/tự duyệt khóa học/giả mạo đánh giá đã học/đổi trạng thái đăng ký trái phép/sửa hồ sơ hoặc báo giá chéo đơn vị, chặn path traversal và thêm UPDATE policy trên Storage, áp dụng ma trận GRANT/REVOKE Data API tối thiểu cho anon/authenticated/service_role, thêm RPC công khai không PII list_public_course_reviews; hỗ trợ đầy đủ khóa Supabase Publishable Key (sb_publishable_*) và Secret Key (sb_secret_*) kèm chặn đặt secret key vào biến VITE_; bổ sung bộ kiểm thử PostgreSQL thực tế (PGlite) cho đủ 5 vai trò anonymous, learner, school_manager, editor, super_admin.',
  },
  {
    version: 'v17.0.0-rc1',
    date: '29/12/2026',
    summary: 'Học Hành Asia V17.0 (Supabase Production Migration RC — chưa cắt traffic production): Bổ sung 3 SQL migration được version hóa (29 bảng PostgreSQL, indexes, constraints, triggers, RLS default-deny, RPC bootstrap Super Admin xác minh email taminhnghia.com@gmail.com, RPC payOS webhook service_role-only, 4 Storage buckets & policies), seed demo tách biệt tuyệt đối và script rollback; tích hợp lớp client Supabase Auth/DB/Storage hỗ trợ đăng ký/đăng nhập/đăng xuất/quên mật khẩu/Google OAuth và công tắc rollback dự phòng VITE_BACKEND_PROVIDER=firebase; bổ sung API server-side /api/auth/me, /api/auth/bootstrap-admin, /api/admin/roles và nâng cấp webhook payOS bền vững qua PostgreSQL; nâng Production Control Center lên 18 hạng mục trung thực và loại bỏ phụ thuộc bắt buộc vào Gemini trả phí. Bảo toàn toàn bộ dữ liệu/file Firebase cũ và giữ khóa cứng thanh toán thật = false.',
  },
  {
    version: 'v16.0.0-rc1',
    date: '27/12/2026',
    summary: 'Học Hành Asia V16.0 (Pre-Commercial Release Candidate — chưa tuyên bố Commercial GA): Đồng bộ phiên bản v16.0.0-rc1 trên package.json, API health/readiness, UI, E2E và 10 tài liệu V16; gia cố PayOS webhook engine (HMAC-SHA256 timingSafeEqual, idempotency chống xử lý lặp, kiểm tra số tiền & orderCode, chống webhook sai thứ tự/hạ trạng thái, xử lý hủy đơn và audit log không PII); chuẩn hóa 5 trạng thái READY / NOT_CONFIGURED / DEGRADED / FAILED / UNVERIFIED trên Production Control Center 17 hạng mục; mở rộng song ngữ VI/EN cho B2BTrainingHub, AffiliatePortalHub và Production Control Center; hoàn thiện .env.example phân loại đầy đủ 7 nhãn biến môi trường. Vẫn khóa cứng thanh toán thật và 8 cờ thương mại = false.',
  },
  {
    version: 'v15.0.0-rc1',
    date: '26/12/2026',
    summary: 'Học Hành Asia V15.0 (Production Readiness Candidate — chưa tuyên bố Commercial GA): Đồng bộ phiên bản v15.0.0-rc1 trên package.json, API health, UI và tài liệu; mở rộng chuẩn hóa Master Data song ngữ (229 khóa học, 70 đơn vị, HH01–HH16) phân tách trung thực DEMO / REFERENCE / VERIFIED / ARCHIVED và không tự bịa học phí/kiểm định/bản dịch; thêm tầng provider interfaces (PayOS HMAC-SHA256 webhook verification, idempotency, Email, SMS, Storage, Maps, Rate Limiter, Analytics, Monitoring) và endpoint /api/system/readiness + /api/payments/payos-webhook (khóa cứng thanh toán thật); nâng cấp Production Control Center trong Admin CMS với trạng thái trung thực READY / NOT CONFIGURED / DEMO / FAILED / UNVERIFIED; nâng cấp SEO server-side song ngữ theo ?lang=en; tiếp tục di trú chuỗi giao diện VI/EN trên các module ưu tiên (CommercialActivationPanel, DataQualityCenterPanel, PilotOperationsPanel, AdminCms, CourseModals, DrivingAcademyHub, PartnerPortalHub, LearningPassportHub, EducationRequestMarketplaceHub, SchoolStorefrontHub, EditorialJournalismHub, LiveTeachingStudioModal, LearnerToolsModal, ReaderUtilitySuiteHub, CareerTransitionHub, SchoolGrowthTools); nâng cấp scripts/auditLanguage.ts phân loại rõ nguồn tồn dư A/B/C/E.',
  },
  {
    version: 'v14.0.0-rc1',
    date: '26/12/2026',
    summary: 'Học Hành Asia V13.1–V14.0 (Bilingual Experience Candidate — chưa tuyên bố Production Ready): Chuẩn hóa kiến trúc đa ngôn ngữ 25 namespace (common, navigation, home, courses, institutions, driving, vocational, professional, languages, digital, corporate, map, booking, learner, passport, partner, admin, crm, payments, ai, errors, notifications, reports, legal, seo) với ánh xạ khóa 1:1 VI/EN và tuyệt đối không fallback chéo ngôn ngữ; thêm GLOSSARY_VI_EN.md, định dạng Intl chuẩn Asia/Ho_Chi_Minh (dd/mm/yyyy vs 26 Dec 2026, 1.500.000 ₫ vs VND 1,500,000, không quy đổi tiền tệ); script pre-hydration đồng bộ thẻ html[lang] tránh nháy ngôn ngữ; nâng cấp toàn bộ 4 AI API handlers (/api/ai/*) và /api/partner/check-entitlement hỗ trợ locale vi/en, system prompt/fallback/errorCode song ngữ; bổ sung xhtml:link hreflang="vi|en|x-default" trong sitemap.xml và đồng bộ SEO meta/canonical/hreflang trong App; việt/anh hóa điều hướng, Hero, Bản đồ 360, Bảng khóa học, 6 học viện (Ngoại ngữ, Công nghệ, Doanh nghiệp, Nghề, Nghiệp vụ, Chứng chỉ), các tiêu đề/tab chính của Lái xe, Hồ sơ học tập, Cổng đối tác và Trung tâm Vận hành; bổ sung công cụ kiểm toán scripts/auditLanguage.ts (bun run audit:i18n) báo cáo trung thực các chuỗi tiếng Việt cũ còn tồn đọng ở phân hệ legacy. Toàn bộ 8 cờ thương mại vẫn khóa false.',
  },
  {
    version: 'v13.0.0-rc1',
    date: '25/12/2026',
    summary: 'Học Hành Asia V12.1–V13.0 (Pilot Acceptance Candidate — chưa tuyên bố Production Ready): Hoàn thiện nghiệp vụ Đặt lịch học lái xe chính thức (bắt buộc chọn trung tâm có institutionId hợp lệ, đi qua giao dịch nguyên tử educationBookings + resourceLocks chống đặt trùng, bảng điều phối tenant-scoped cho trường đối tác xác nhận/từ chối/đổi lịch/phân công giáo viên & phương tiện, append-only statusHistory trên firestore.rules); tách 4 môi trường demo/sandbox/staging/production với khóa ghi thật tự động trên production khi thiếu đủ bộ 6 biến VITE_FIREBASE_* và tuyệt đối không trộn 2 project Firebase; gỡ sạch PII email/provider khỏi log lỗi handleFirestoreError; gia cố Upstash Redis bằng Lua script nguyên tử (INCR + EXPIRE cùng lệnh), kiểm tra từng phần tử pipeline, giới hạn trần chi phí AI ở chế độ degraded và bổ sung unit test cho toàn bộ 4 AI API handlers; thay bản đồ tĩnh bằng Bản đồ Giáo dục 360 tương tác thật (Leaflet + OSM tải lười, gom cụm theo zoom, không tạo tọa độ giả, đồng bộ lọc & chỉ đường ngoài); nâng cấp Learning Workspace 360 (4 tab gọn nhẹ); bổ sung bộ kiểm thử trình duyệt Playwright E2E và job e2e trong GitHub Actions CI. Toàn bộ 8 cờ thương mại vẫn khóa false.',
  },
  {
    version: 'v12.0.0-rc1',
    date: '25/12/2026',
    summary: 'Học Hành Asia V11.1–V12.0 (Pilot Launch Candidate — chưa tuyên bố Production Ready): Nâng GitHub Actions CI từ Java 21 lên Java 25 (đáp ứng firebase-tools yêu cầu JDK 25+) với Bun 1.4.5 --frozen-lockfile và Node 22.14.0; đấu nối thật Upstash Redis distributed rate limiter (atomic INCR + EXPIRE NX) vào toàn bộ 4 AI API handlers kèm tách rõ trạng thái configured vs connected trên /api/health và trả header Retry-After / X-RateLimit-Mode khi 429; siết chặt drivingPracticeBookings (khóa bất biến bookingKind, cấm học viên xóa lịch chính thức, bắt buộc luồng cancel_requested lưu lịch sử & người xử lý, cấp quyền quản lý đúng tenant school_manager); cô lập lịch sử Dry-Run import trong DataQualityCenterPanel theo userUid + tenantId; bổ sung tách 3 môi trường sandbox/staging/production (src/utils/envConfig.ts & optional VITE_FIREBASE_* override trong src/firebase.ts); bọc try/catch decodeURIComponent tránh crash URL lỗi; tạo mapProviderAdapter trung thực (OSM Leaflet mặc định vs Google Maps khi có key). Toàn bộ 8 cờ thương mại vẫn khóa false.',
  },
  {
    version: 'v11.0.0-rc1',
    date: '25/12/2026',
    summary: 'Học Hành Asia V10.1–V11.0 (RC1 — chưa tuyên bố Production): Sửa CI/CD (.github/workflows/ci.yml & vercel.json) sang Bun với --frozen-lockfile giữ Node 22 + Java 21; sửa bộ đếm Verified Provider trong DataQualityCenterPanel theo institutionId duy nhất; nâng cấp kiểm tra [openAt, closeAt) chính xác theo giờ Việt Nam và loại bỏ đơn vị xóa/ngừng/demo; hoàn thiện đồng bộ Firestore tải lại/sửa/hủy lịch thực hành lái xe và khóa chặn học viên tự xác nhận hoàn thành buổi tập chính thức ở cả client lẫn firestore.rules; bổ sung 3 Learning Hubs chuyên biệt (/ngoai-ngu, /cong-nghe, /dao-tao-doanh-nghiep) và trang 404; chuẩn bị adapter Upstash Redis distributed rate limiter; lưu bền vững lịch sử Dry-Run import; tạo ONE_TIME_SETUP.md và hoàn thiện .env.example (vẫn khóa toàn bộ 8 cờ thương mại = false).',
  },
  {
    version: 'v10.0.0-rc1',
    date: '25/12/2026',
    summary: 'Học Hành Asia V9.1–V10.0 (Commercial Readiness Candidate — chưa công nhận V10.0 Production): Hoàn thiện Real Data Engine (CSV/TSV + JSON dry-run import, bản chụp lịch sử phiên bản & rollback cục bộ, phân biệt rõ Verified Provider ≠ Verified Course ≠ Open Enrollment, URL nguồn không tự xác minh); bổ sung 6 nhóm ngành trọng điểm (Driving, Vocational, Professional, Language, Digital, Corporate) ánh xạ trực tiếp lên HH01–HH16; cập nhật Pilot Operations Center với mục tiêu kế hoạch pilot đề xuất (tách khỏi số liệu thật) và 8 mục cấu hình thương mại khóa cứng false; tối ưu lazy-loading các hub phụ giảm kích thước entry chunk; bổ sung 4 tài liệu mới (DATA_SOURCE_REGISTRY.md, PARTNER_ONBOARDING_GUIDE.md, VERCEL_SMOKE_TEST_REPORT.md, COMMERCIAL_ACTIVATION_CHECKLIST.md) và cập nhật toàn bộ 10 báo cáo release gates.',
  },
  {
    version: 'v9.0.0-rc1',
    date: '23/12/2026',
    summary: 'Học Hành Asia V8.1–V9.0 (Operational RC1): Siết chặt bảo mật Firestore (resourceLocks immutable, requestPrivateContacts consent bool + hàm thu hồi quyền, educationOpportunities chặn tự gắn verified), mở rộng ma trận kiểm thử rules + CI Java 21; khắc phục silent sandbox fallback & lỗi thứ tự đọc-trước-ghi trong Firestore transaction của connectedMarketplaceService.ts kèm requestId/errorCode; nâng cấp Booking Engine với khóa khoảng thời gian 30 phút atomic đa tài nguyên và kiểm tra hết hạn giờ VN; bổ sung /api/health không lộ secret, X-Request-Id và structured JSON logging; tinh gọn MobileBottomNav theo hành trình học viên (Trang chủ – Khám phá – AI – Lịch học – Cá nhân); thêm Pilot Operations Center trong Admin CMS (số liệu thật, kiểm kê module, xuất CSV/JSON). Chưa tuyên bố Pilot Ready do còn chờ emulator Java 21, E2E 3 phiên và Vercel staging.',
  },
  {
    version: 'v8.0.0-rc1',
    date: '22/12/2026',
    summary: 'Học Hành Asia V7.1–V8.0 (RC1): Chuyển toàn bộ nghiệp vụ chia sẻ giữa người học – đối tác – quản trị viên sang shared repository layer (connectedMarketplaceService.ts) hỗ trợ 2 chế độ minh bạch Connected (Firebase Firestore) và Sandbox (cục bộ có nhãn rõ); hoàn thiện đăng ký & xét duyệt đối tác 12 loại hình (PartnerReviewQueuePanel) kèm Partner Workspace Pro bị khóa RBAC/Multi-Tenant thực tế; nâng cấp Sàn nhu cầu RFQ hai chiều tách biệt dữ liệu công khai và liên hệ riêng tư (requestPrivateContacts); thêm Education Booking Engine kiểm tra trùng tài nguyên bằng Firestore transaction (resourceLocks); bổ sung Learning Wallet (chỉ lập kế hoạch, không thanh toán thật), Skill Graph, Data Quality Center (7 trạng thái & CSV dry-run), Trust Center (8 tiêu chí minh bạch), và Commercial Activation Center khóa toàn bộ 8 cờ thu phí = false.',
  },
  {
    version: 'v7.0.0-rc1',
    date: '22/12/2026',
    summary: 'Học Hành Asia V6.1–V7.0 (RC1): Hợp nhất toàn bộ 9 API/SEO endpoint giữa Express và Vercel Serverless Functions (sharedHandlers.ts kèm rate limit, timeout và gợi ý theo quy tắc khi AI chưa khả dụng); hoàn thiện Dynamic Academy Engine (DynamicAcademyShell) cho Học lái xe, Học nghề, Nghiệp vụ và Chứng chỉ; nâng cấp Driving Academy Pro (ngày hợp lệ giờ VN, phân biệt lịch tự lập / yêu cầu đặt lịch / trung tâm xác nhận, giáo viên & phương tiện); Vocational Pro (so sánh nghề & tính ngân sách); Certification Trust Center (không gắn Verified giả); ra mắt Cổng Đối tác (/doi-tac) đa đối tác cô lập theo tenant & Sàn Đăng Nhu cầu Học tập (/dang-nhu-cau) chống spam có đồng ý chia sẻ liên hệ; nâng cấp AI Career Intelligence 10 chế độ, Learning Passport 360 kèm adapter thứ 4 ROAR Coffee, danh mục địa giới hành chính có phiên bản, và tách nhỏ bundle tối ưu tốc độ tải đầu trang. Vẫn khóa livePaymentsEnabled = false.',
  },
  {
    version: 'v6.0.0-rc1',
    date: '22/12/2026',
    summary: 'Nâng cấp Học Hành Asia V6.0 (Unified Education Super Platform): bổ sung 16 nhóm ngành đào tạo (HH01–HH16) mở rộng từ CMS, trang chủ 10 nhu cầu học thực tế & Mega Menu gọn gàng; ra mắt 4 phân hệ chuyên biệt tải lười (/lai-xe Driving Academy, /hoc-nghe Vocational Academy, /nghiep-vu Professional Academy, /chung-chi Certification Center); nâng cấp So sánh khóa học thông minh 2–4 khóa; ra mắt AI Learning Navigator (/lo-trinh-ai) gọi Gemini phía máy chủ phân biệt dữ liệu đã xác minh/tham khảo/chưa cập nhật; mở rộng Learning Passport 360 (/ho-so-hoc-tap) kèm adapter ViecAI/NEXO ERP/VinaOffice độc lập; thêm cờ tính năng kiếm tiền khóa tắt hoàn toàn ở chế độ Vercel sandbox (livePaymentsEnabled: false). Vẫn giữ chế độ xem tạm toàn bộ 229 khóa học & 70 cơ sở tham khảo với nhãn rõ ràng.',
  },
  {
    version: 'v5.0.0-rc1',
    date: '21/12/2026',
    summary: 'Bản ứng viên V5.0 (RC1): hợp nhất danh sách, bộ đếm, cấp học và bản đồ qua selector duy nhất selectCatalogSnapshot (tách rõ Chính thức vs Tham khảo); sửa onlyRecruiting và bổ sung gdtx/so-cap; thêm đồng bộ giờ máy chủ /api/catalog/time và kiểm tra request.time trong firestore.rules; chặn gửi hồ sơ chính thức lên bản ghi tham khảo/editorial_seed; thêm phân hệ phụ huynh quản lý nhiều hồ sơ con với bản chụp chia sẻ có thể thu hồi (FamilyProfilesPanel); thêm gói đối tác sandbox không thu phí (/api/partner/check-entitlement), bộ phân tích tìm kiếm tự nhiên Gemini (/api/ai/natural-search), ma trận CRM 12 trạng thái, script migration dry-run và firestore.indexes.json. Chưa phát hành GA cho tới khi hoàn tất kiểm thử emulator Java 21, staging và đối soát production.',
  },
  {
    version: 'v4.1.1',
    date: '21/12/2026',
    summary: 'Củng cố độ chính xác số liệu & luồng gửi hồ sơ: tách nhỏ firestore.rules khắc phục lỗi biên dịch emulator và bổ sung cấu hình kiểm thử 16 trường hợp độc lập; chuyển đăng ký lần đầu sang cơ chế create-first có kiểm tra hạn/đợt/trường và khôi phục an toàn cùng UID; tách nguồn dữ liệu live khỏi danh mục biên tập tham khảo (trả đúng 0 khi Firestore rỗng); bỏ mặc định approved và yêu cầu xác nhận thời hạn tuyển sinh hợp lệ; gỡ giới hạn cắt 1.000/2.000 bản ghi và đồng bộ đếm theo thời gian thực; ẩn mọi lượt xem/đánh giá/chỗ trống mô phỏng; cách ly toàn bộ dữ liệu cá nhân theo UID khi đổi tài khoản; chặn SPA fallback cho /api/* trên Vercel.',
  },
  {
    version: 'v4.1.0',
    date: '19/12/2026',
    summary: 'Mở rộng thực tế lên 70 cơ sở đào tạo & 229 khóa học (bổ sung 30 trường/trung tâm thực tế và 100 khóa tuyển sinh 2026–2027) phủ trọn 12 cấp học: Mầm non, Tiểu học, THCS, THPT, Trung cấp, Cao đẳng, Đại học, Sau đại học, Khóa ngắn hạn, Chứng chỉ, Du học và Đào tạo doanh nghiệp; tạo mới 16 ảnh lớp học – khuôn viên chuyên biệt (tổng 33 ảnh nền không lặp đơn điệu); gắn logo chính thức & tên miền xác thực cho toàn bộ 30 cơ sở mới; thêm thanh lọc 12 cấp học đồng bộ URL (?level=) và bổ sung 6 điểm tin tuyển sinh hàng ngày (19/12/2026) có nút đồng bộ trực tiếp vào Firestore / Admin CMS.',
  },
  {
    version: 'v4.0.0',
    date: '19/12/2026',
    summary: 'Nâng cấp toàn diện độ tin cậy số liệu thật, bảo mật & kiến trúc: loại bỏ hoàn toàn số liệu cộng khống (+30.980) và thống kê cựu học viên giả lập; tách bộ đếm thật theo phân cấp Trường → Chương trình → Đợt → Lớp (khung [openAt, closeAt) theo Asia/Ho_Chi_Minh); thay giới hạn cứng bằng cursor pagination; bổ sung màn hình Đối soát số liệu trong Admin CMS; đảm bảo gửi đăng ký có khóa idempotency, xác nhận từ Firestore và giữ nguyên form khi chưa đăng nhập; tách hoàn toàn dữ liệu cá nhân khỏi localStorage dùng chung và chống race condition khi đổi tài khoản; tách ghi chú nội bộ sang collection riêng registrationInternalNotes và bổ sung auditLogs trong firestore.rules; bổ sung URL chia sẻ (/truong/:id, /chuong-trinh/:id, /dot/:id), sitemap động, đồng ý bảo mật trước khi gửi CV cho AI và code splitting bằng React.lazy.',
  },
  {
    version: 'v3.5.0',
    date: '19/12/2026',
    summary: 'Ra mắt Kho Thư viện Sách Giáo dục & Trình đọc PDF Cá nhân: 12 đầu sách & giáo trình đa chương (4 bìa minh họa nghệ thuật tuyển chọn + 8 đầu sách bìa vải biên tập) thuộc 5 chuyên đề (AI & Dữ liệu, Kinh doanh, IELTS/VSTEP, Tài chính & Pháp chế, Tuyển sinh & Kỹ năng); trình đọc E-book với 4 nền giấy (Giấy kem / Sáng / Sepia / Ban đêm), chỉnh cỡ chữ, mục lục chương, nghe sách nói Audio, ghi chú lề lưu tự động, tải bản Markdown (.md) và in/xuất PDF; hỗ trợ kéo-thả tệp PDF từ máy tính hoặc gắn liên kết PDF trực tuyến vào Tủ PDF cá nhân.',
  },
  {
    version: 'v3.4.0',
    date: '18/12/2026',
    summary: 'Ra mắt trọn bộ 6 tính năng báo chí giáo dục & tiện ích độc giả vượt trội: Trình phát Điểm tin Audio rảnh tay (tùy chỉnh tốc độ 1x–1.5x cho điểm tin, bài báo & số báo tuần); Báo chí Dữ liệu Điểm chuẩn 5 năm (2022–2026) kèm bộ giả lập quy đổi IELTS/ĐGNL & dự báo 2027; Bàn Kiểm chứng Tuyển sinh & công cụ rà soát pháp lý lời quảng cáo khóa học; Số báo Giáo dục Cá nhân hóa có thể nghe Audio, sao chép hoặc in PDF; Trắc nghiệm Holland (RIASEC) 12 câu với biểu đồ Radar & Chỉ số Kháng AI 2026–2030 nối trực tiếp tới Lộ trình & 108 khóa học; và Bộ 3 Máy tính nhanh (Quy đổi IELTS/TOEIC/VSTEP/CEFR, Tính GPA 10↔4.0 & Dự toán ngân sách trả góp).',
  },
  {
    version: 'v3.3.0',
    date: '18/12/2026',
    summary: 'Đồng bộ linh hoạt Lộ trình chuyển nghề, Bảng lương theo khu vực & 16 tin tuyển dụng thực tế với toàn bộ 108+ khóa học đang tuyển sinh (tự tính học phí, thời lượng, tỷ lệ khớp kỹ năng & tháng hoàn vốn theo khóa người học chọn); bổ sung 6 ảnh khuôn viên/chuyên ngành mới (tổng 17 ảnh không trùng lặp); nâng cấp logo chính thức đa tầng tại Cổng Trường & toàn hệ thống; thêm bộ chuyển đổi song ngữ VI / EN.',
  },
  {
    version: 'v3.2.0',
    date: '18/12/2026',
    summary: 'Mở rộng dữ liệu thực lên 108 khóa học đang tuyển sinh tại 40 trường đại học & cơ sở đào tạo uy tín toàn quốc (bổ sung RMIT, TDTU, HUTECH, Văn Lang, UEF, ĐH Mở TP.HCM, ĐH Sư phạm TP.HCM, ĐH Y Dược TP.HCM, PTIT, Học viện Ngân hàng, ULIS, TMU, HANU, PACE, FPT Arena, FPT Aptech, MindX, British Council, ILA, ĐH Cần Thơ) cùng logo chính thức và bộ ảnh lớp học – khuôn viên thực tế.',
  },
  {
    version: 'v3.1.0',
    date: '18/12/2026',
    summary: 'Ra mắt thêm 4 tính năng đột phá: Phòng Phỏng vấn Thử bằng AI 5 câu theo chứng chỉ (chấm điểm thang 100 & gợi ý diễn đạt), Bản đồ Học phí & Thước đo Giá Thị trường theo nhóm ngành, Săn Học bổng Nhóm & Mua chung giảm 10–20%, và Radar Cảnh báo Sắp hết chỗ – Early Bird – Ca cuối tuần gần bạn.',
  },
  {
    version: 'v3.0.0',
    date: '18/12/2026',
    summary: 'Mở rộng dữ liệu thực lên 58 khóa học tại 20 trường đại học & trung tâm uy tín (UEH, ĐH KHTN, ĐH KHXH&NV, FTU2, HUB, ĐH Luật, HCMUTE, UIT, HSU, FPT Skillking, Học viện Tài chính...) và ra mắt trọn bộ 5 tính năng vượt trội: Trợ lý AI đọc CV/JD định vị lỗ hổng kỹ năng, Chấm điểm Minh bạch & Giá trị (Trust & Value Index), Thẻ Học Thử 1 Buổi 0đ & Bảo chứng cọc, Ví Trả góp 0% kèm Trình tạo Đơn xin Công ty tài trợ, và Lịch học chống trùng ca xuất file .ics.',
  },
  {
    version: 'v2.9.1',
    date: '18/12/2026',
    summary: 'Tinh gọn toàn diện giao diện theo phong cách Editorial Premium: hợp nhất thanh tìm kiếm liền khối tích hợp GPS ngay trong ô vị trí, bỏ các nút bấm rối mắt, chuyển thanh phân loại sang tab gạch chân tinh tế và cân đối lại chiều cao toàn trang.',
  },
  {
    version: 'v2.9.0',
    date: '18/12/2026',
    summary: 'Khắc phục lỗi phân quyền tải dữ liệu CMS (đồng bộ Firestore Security Rules và phiên đăng nhập), tinh gọn bố cục trang chủ gọn nhẹ hơn, và ra mắt trọn bộ 5 phân hệ học tập mới: Lịch thi Chứng chỉ, Đề thi thử & Kho tài liệu, Review & Ghép nhóm học chung, Cố vấn 1-1 Mentor và Hồ sơ Học tập – Việc làm.',
  },
  {
    version: 'v2.8.1',
    date: '18/12/2026',
    summary: 'Đổi cách gọi từ "Gian hàng Trường" sang "Cổng Trường / Hồ sơ Trường" và đường dẫn #/cong-truong chuẩn mực, trang trọng cho hệ sinh thái giáo dục.',
  },
  {
    version: 'v2.8.0',
    date: '18/12/2026',
    summary: 'Triển khai trọn bộ 4 phân hệ mở rộng: Quỹ Học bổng & Săn suất Flash-Seat đếm ngược, Báo giá Đào tạo Doanh nghiệp B2B tự động, Cổng Cộng tác viên Tuyển sinh (Affiliate) và Mini-LMS Điểm danh QR tự cấp chứng chỉ điện tử; nâng cấp giao diện biên tập cao cấp toàn trang.',
  },
  {
    version: 'v2.7.0',
    date: '17/12/2026',
    summary: 'Ra mắt Cổng Trường Đối tác (tự quản lý hồ sơ trường, đăng/sửa/nhân bản khóa học, phản hồi học viên, mã nhúng & QR) và nâng cấp tương tác Theo dõi trường, Đặt lịch tham quan 1-1, Hỏi đáp trực tiếp.',
  },
  {
    version: 'v2.6.3',
    date: '17/12/2026',
    summary: 'Mở cấu hình allowedHosts trong Vite và thêm vercel.json để chạy ổn định trên Vercel Production & Preview.',
  },
  {
    version: 'v2.6.2',
    date: '17/12/2026',
    summary: 'Tăng kích thước logo và cân chỉnh tỷ lệ hài hòa với tên thương hiệu ở đầu và chân trang.',
  },
  {
    version: 'v2.6.1',
    date: '17/12/2026',
    summary: 'Giữ sạch logo trang chủ, chỉ hiển thị số phiên bản dưới tên tài khoản đăng nhập và ở chân trang.',
  },
  {
    version: 'v2.6.0',
    date: '17/12/2026',
    summary: 'Bổ sung hệ thống hiển thị phiên bản, bộ nhận diện thương hiệu (Logo, Avatar, Thumbnail 16:9, App Icon, Favicon SVG).',
  },
  {
    version: 'v2.5.0',
    date: '17/12/2026',
    summary: 'Tinh gọn giao diện trang chủ, gom cụm Khám phá theo tab, phân trang bảng khóa học và tối ưu kết nối Firestore.',
  },
  {
    version: 'v2.4.0',
    date: '17/12/2026',
    summary: 'Ra mắt Sự kiện & Phòng dạy trực tuyến Live Studio, bộ công cụ học viên & bộ tăng trưởng tuyển sinh cho trường.',
  },
  {
    version: 'v2.3.0',
    date: '17/12/2026',
    summary: 'Chế độ tìm kiếm tập trung, phối 3 màu sáng–xanh navy–đỏ, Lộ trình chuyển nghề theo lương và Kho kiến thức.',
  },
];
