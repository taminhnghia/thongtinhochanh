import { Calendar, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CERTIFICATION_CATALOG } from '../data/v6EcosystemData';
import { useLanguage } from '../i18n/LanguageContext';
import type { CertificateRecord } from '../types/education';
import type { CourseWithDistance } from './CourseBoard';
import DynamicAcademyShell from './DynamicAcademyShell';
import { downloadCustomIcs } from '../utils/exportTools';
import { addDaysVnIsoDate, formatVnDisplayDate } from '../utils/vnDateTime';

interface CertificationCenterHubProps {
  issuedCertificates: CertificateRecord[];
  allCourses?: CourseWithDistance[];
  onBackToPortal: () => void;
  onFilterPortalKeyword: (keyword: string) => void;
  onSelectCourse?: (course: CourseWithDistance) => void;
  onToggleCompare?: (course: CourseWithDistance) => void;
  compareCourseIds?: string[];
}

export default function CertificationCenterHub({
  issuedCertificates,
  allCourses = [],
  onBackToPortal,
  onFilterPortalKeyword,
  onSelectCourse,
  onToggleCompare,
  compareCourseIds,
}: CertificationCenterHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [issuerFilter, setIssuerFilter] = useState<'all' | 'quoc-te' | 'quoc-gia' | 'chuyen-nganh'>('all');
  const [query, setQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [verifyCode, setVerifyCode] = useState('');
  const [checkedCode, setCheckedCode] = useState<string | null>(null);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CERTIFICATION_CATALOG.filter((i) => {
      const catOk = issuerFilter === 'all' || i.issuerCategory === issuerFilter;
      const qOk = !q || `${i.name} ${i.issuer} ${i.scopeOfUse}`.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [issuerFilter, query]);

  const matchedCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCourses.filter((c) => {
      const cityOk =
        cityFilter === 'all'
          ? true
          : cityFilter === 'online'
          ? c.isOnline
          : c.city === cityFilter;
      if (!cityOk) return false;
      const hay = `${c.title} ${c.certificateName} ${c.subcategory}`.toLowerCase();
      if (q) return hay.includes(q);
      return (
        c.programType === 'chung-chi' ||
        hay.includes('ielts') ||
        hay.includes('toeic') ||
        hay.includes('mos') ||
        hay.includes('pmp') ||
        hay.includes('vstep')
      );
    });
  }, [allCourses, cityFilter, query]);

  const matchedPlatformCert = useMemo(() => {
    if (!checkedCode) return null;
    const norm = checkedCode.trim().toLowerCase();
    return issuedCertificates.find((c) => c.code.toLowerCase() === norm) || null;
  }, [checkedCode, issuedCertificates]);

  const reminderDate = addDaysVnIsoDate(30);

  return (
    <DynamicAcademyShell
      sectorCode={isEn ? 'HH09 · CERTIFICATION TRUST CENTER' : 'HH09 · TRUNG TÂM CHỨNG CHỈ'}
      title={isEn ? 'Certification Center & Exam Eligibility' : 'Trung tâm Chứng chỉ và Điều kiện dự thi'}
      subtitle={
        isEn
          ? 'Browse certification catalogs, issuing authorities, eligibility prerequisites, scope of use, validity windows, and renewal procedures.'
          : 'Quản lý danh mục chứng chỉ, đơn vị cấp, điều kiện đăng ký, phạm vi sử dụng, thời hạn và quy trình gia hạn.'
      }
      trustNotice={
        isEn
          ? 'Hoc Hanh Asia does NOT issue or online-verify government or international testing board certificates. Without an official issuer API, the platform directs users to manual verification — never marking a code Verified purely from text entry. Note: editorial certificate records below remain in Vietnamese until full translation.'
          : 'Học Hành Asia không tự phát hành hoặc xác thực trực tuyến chứng chỉ của cơ quan nhà nước hay hội đồng thi quốc tế. Nếu chưa có giao diện lập trình chính thức từ đơn vị cấp, hệ thống chỉ hướng dẫn xác minh thủ công — không bao giờ gắn nhãn Đã xác minh chỉ dựa trên việc nhập mã.'
      }
      onBack={onBackToPortal}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder={
        isEn
          ? 'Search certificates: IELTS, TOEIC, VSTEP, MOS, PMP...'
          : 'Tìm chứng chỉ: IELTS, TOEIC, VSTEP, MOS, PMP...'
      }
      cityFilter={cityFilter}
      onCityFilterChange={setCityFilter}
      matchedCourses={matchedCourses}
      onSelectCourse={onSelectCourse}
      onToggleCompare={onToggleCompare}
      compareCourseIds={compareCourseIds}
      headerBadge={isEn ? 'Transparent verification' : 'Xác minh minh bạch'}
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-end gap-3">
        <label className="flex-1 text-xs font-semibold text-[#0F172A]">
          {isEn
            ? 'Check internal platform record code (searches current account session only)'
            : 'Đối soát mã chứng nhận nội bộ nền tảng (chỉ kiểm tra bản ghi trong tài khoản hiện tại)'}
          <div className="relative mt-1.5">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              placeholder={
                isEn
                  ? 'Enter internal completion certificate code...'
                  : 'Nhập mã chứng nhận hoàn thành nội bộ...'
              }
              className="w-full h-10 pl-9 pr-3 border border-[#CBD5E1] rounded-lg text-sm font-normal"
            />
          </div>
        </label>
        <button
          type="button"
          onClick={() => setCheckedCode(verifyCode)}
          className="h-10 px-5 text-xs font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer whitespace-nowrap"
        >
          {isEn ? 'Check internal record' : 'Đối soát nội bộ'}
        </button>
      </div>

      {checkedCode !== null && checkedCode.trim() !== '' && (
        <div className="px-4 py-3 rounded-lg border text-xs bg-[#F8FAFC] border-[#CBD5E1]">
          {matchedPlatformCert ? (
            <div className="flex items-start gap-2 text-amber-900">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>
                {isEn ? (
                  <>
                    Found internal session record: <strong>{matchedPlatformCert.courseTitle}</strong> —{' '}
                    {matchedPlatformCert.institutionShortName} (Code:{' '}
                    <code className="font-mono">{matchedPlatformCert.code}</code>).{' '}
                    <em>Status: verify against original issuer records for legal or employment purposes.</em>
                  </>
                ) : (
                  <>
                    Tìm thấy bản ghi nội bộ phiên hiện tại: <strong>{matchedPlatformCert.courseTitle}</strong> —{' '}
                    {matchedPlatformCert.institutionShortName} (Mã:{' '}
                    <code className="font-mono">{matchedPlatformCert.code}</code>).{' '}
                    <em>Trạng thái: cần đối chiếu hồ sơ gốc tại cơ sở đào tạo khi sử dụng cho mục đích pháp lý/tuyển dụng.</em>
                  </>
                )}
              </span>
            </div>
          ) : (
            <div className="flex items-start gap-2 text-[#475569]">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#64748B]" />
              <span>
                {isEn ? (
                  <>
                    No public verification API is available for code{' '}
                    <code className="font-mono font-semibold">{checkedCode.trim()}</code>. Please use{' '}
                    <strong>manual verification</strong> directly on the official issuer portal.
                  </>
                ) : (
                  <>
                    Không có giao diện lập trình xác minh công khai cho mã{' '}
                    <code className="font-mono font-semibold">{checkedCode.trim()}</code>. Vui lòng chuyển sang{' '}
                    <strong>xác minh thủ công</strong> trực tiếp tại cổng thông tin chính thức của đơn vị cấp chứng chỉ.
                  </>
                )}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg w-fit overflow-x-auto no-scrollbar max-w-full">
        {(
          [
            ['all', isEn ? 'All' : 'Tất cả'],
            ['quoc-te', isEn ? 'International' : 'Quốc tế'],
            ['quoc-gia', isEn ? 'National / Statutory' : 'Quốc gia / Pháp lý'],
            ['chuyen-nganh', isEn ? 'Specialized' : 'Chuyên ngành'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setIssuerFilter(id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              issuerFilter === id
                ? 'bg-white text-[#0B3B8C] font-semibold shadow-2xs'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <article key={item.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs text-[#0B3B8C] font-semibold">
                {item.issuerCategory === 'quoc-te'
                  ? isEn ? 'International certificate' : 'Chứng chỉ quốc tế'
                  : item.issuerCategory === 'quoc-gia'
                  ? isEn ? 'National / statutory certificate' : 'Chứng chỉ quốc gia / theo luật'
                  : isEn ? 'Specialized certificate' : 'Chứng nhận chuyên ngành'}{' '}
                · {isEn ? 'Editorial reference' : 'Nguồn tham khảo biên tập'}
              </div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{item.name}</h2>
              <div className="text-xs text-[#334155] space-y-1 pt-1">
                <div><strong>{isEn ? 'Issuer:' : 'Đơn vị cấp:'}</strong> {item.issuer}</div>
                <div><strong>{isEn ? 'Prerequisites:' : 'Điều kiện đăng ký:'}</strong> {item.prerequisites}</div>
                <div><strong>{isEn ? 'Validity:' : 'Thời hạn hiệu lực:'}</strong> {item.validityText}</div>
                <div><strong>{isEn ? 'Renewal:' : 'Quy trình gia hạn:'}</strong> {item.renewalRule}</div>
                <div><strong>{isEn ? 'Scope of use:' : 'Phạm vi sử dụng:'}</strong> {item.scopeOfUse}</div>
                <div><strong>{isEn ? 'Exam window:' : 'Lịch thi tham khảo:'}</strong> {item.upcomingExamWindow}</div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#64748B] flex-1 min-w-[180px]">{item.officialVerifyNote}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadCustomIcs(
                      {
                        title: isEn
                          ? `Check exam schedule & validity: ${item.name}`
                          : `Kiểm tra lịch thi và hạn chứng chỉ ${item.name}`,
                        institutionName: item.issuer,
                        startDate: reminderDate,
                        scheduleText: isEn
                          ? `Reminder to check exam dates or renewal (from ${formatVnDisplayDate(reminderDate, lang)})`
                          : `Nhắc rà soát lịch thi / gia hạn hiệu lực (từ ${formatVnDisplayDate(reminderDate, lang)})`,
                        address: isEn
                          ? 'Verify on the official issuer portal'
                          : 'Kiểm tra tại cổng chính thức của đơn vị cấp',
                        description: item.officialVerifyNote,
                        filenameSlug: isEn ? `certificate-${item.id}` : `chung-chi-${item.id}`,
                      },
                      lang
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#CBD5E1] rounded-md text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {isEn ? 'Add reminder (.ics)' : 'Nhắc lịch (.ics)'}
                </button>
                <button
                  type="button"
                  onClick={() => onFilterPortalKeyword(item.name.split(' ')[0])}
                  className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
                >
                  {isEn ? 'Prep courses →' : 'Khóa ôn tập →'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </DynamicAcademyShell>
  );
}
