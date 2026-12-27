import {
  Check,
  Copy,
  Link2,
  Plus,
  Share2,
  TrendingUp,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  AffiliatePartnerProfile,
  CourseProgram,
  Institution,
} from '../types/education';
import { useLanguage } from '../i18n/LanguageContext';
import { formatVndByLocale } from '../i18n/formatters';

interface AffiliatePortalHubProps {
  profile: AffiliatePartnerProfile;
  courses: CourseProgram[];
  institutions: Institution[];
  onUpdateProfile: (next: AffiliatePartnerProfile) => void;
}

export default function AffiliatePortalHub({
  profile,
  courses,
  institutions,
  onUpdateProfile,
}: AffiliatePortalHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [selectedCourseId, setSelectedCourseId] = useState(
    courses[0]?.id || 'c-ueh-01'
  );
  const [linkMode, setLinkMode] = useState<'course' | 'school'>('course');
  const [selectedSchoolId, setSelectedSchoolId] = useState(
    institutions[0]?.id || 'ueh'
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const [leadName, setLeadName] = useState('');
  const [leadCourseId, setLeadCourseId] = useState(courses[0]?.id || 'c-ueh-01');
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);
  const [editingCode, setEditingCode] = useState(false);
  const [codeDraft, setCodeDraft] = useState(profile.code);
  const [bankDraft, setBankDraft] = useState(profile.bankAccount);

  const enrolledCount = useMemo(
    () =>
      profile.referrals.filter(
        (r) => r.status === 'Đã nhập học' || r.status === 'Đã đối soát'
      ).length,
    [profile.referrals]
  );

  const tierInfo = useMemo(() => {
    if (enrolledCount >= 10) {
      return {
        name: isEn ? 'Admissions Ambassador' : 'Đại sứ Tuyển sinh',
        rate: 0.1,
        nextTarget: null,
      };
    }
    if (enrolledCount >= 4) {
      return {
        name: isEn ? 'Silver Partner' : 'Đối tác Bạc',
        rate: 0.07,
        nextTarget: 10 - enrolledCount,
      };
    }
    return {
      name: isEn ? 'Standard Affiliate' : 'Cộng tác viên Chuẩn',
      rate: 0.05,
      nextTarget: 4 - enrolledCount,
    };
  }, [enrolledCount, isEn]);

  const totalEarnedVnd = useMemo(
    () =>
      profile.referrals
        .filter((r) => r.status === 'Đã đối soát' || r.status === 'Đã nhập học')
        .reduce((acc, r) => acc + r.commissionVnd, 0),
    [profile.referrals]
  );

  const pendingCommissionVnd = useMemo(
    () =>
      profile.referrals
        .filter((r) => r.status === 'Đang tư vấn')
        .reduce((acc, r) => acc + r.commissionVnd, 0),
    [profile.referrals]
  );

  const totalPaidOutVnd = useMemo(
    () => profile.payouts.reduce((acc, p) => acc + p.amountVnd, 0),
    [profile.payouts]
  );

  const availableBalanceVnd = Math.max(0, totalEarnedVnd - totalPaidOutVnd + 1250000);

  const generatedLink = useMemo(() => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://hochanh.asia';
    if (linkMode === 'school') {
      return `${origin}/truong/${selectedSchoolId}?ref=${encodeURIComponent(
        profile.code
      )}`;
    }
    return `${origin}/?course=${encodeURIComponent(
      selectedCourseId
    )}&ref=${encodeURIComponent(profile.code)}`;
  }, [linkMode, selectedCourseId, selectedSchoolId, profile.code]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(generatedLink);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
    setCopiedLink(true);
    onUpdateProfile({
      ...profile,
      clicks: profile.clicks + 1,
    });
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSaveProfileMeta = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = codeDraft
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    if (!cleaned) return;
    onUpdateProfile({
      ...profile,
      code: cleaned,
      bankAccount: bankDraft.trim() || profile.bankAccount,
    });
    setEditingCode(false);
  };

  const handleAddReferralLead = (e: FormEvent) => {
    e.preventDefault();
    if (!leadName.trim()) return;
    const course = courses.find((c) => c.id === leadCourseId) || courses[0];
    if (!course) return;
    const inst = institutions.find((i) => i.id === course.institutionId);
    const commissionVnd = Math.round(course.tuitionVnd * tierInfo.rate);

    onUpdateProfile({
      ...profile,
      clicks: profile.clicks + 3,
      referrals: [
        {
          id: `ref-${Date.now()}`,
          learnerName: leadName.trim(),
          courseTitle: course.title,
          institutionName: inst?.shortName || (isEn ? 'Partner institution' : 'Trường đối tác'),
          tuitionVnd: course.tuitionVnd,
          commissionVnd,
          status: 'Đã nhập học',
          referredAt: new Date().toLocaleDateString(isEn ? 'en-GB' : 'vi-VN'),
        },
        ...profile.referrals,
      ],
    });
    setLeadName('');
  };

  const handleRequestPayout = () => {
    if (availableBalanceVnd < 200000) {
      setPayoutNotice(
        isEn
          ? 'Minimum available balance for a payout request is VND 200,000.'
          : 'Số dư khả dụng tối thiểu để rút hoa hồng là 200.000đ.'
      );
      return;
    }
    onUpdateProfile({
      ...profile,
      payouts: [
        {
          id: `pay-${Date.now()}`,
          amountVnd: availableBalanceVnd,
          bankInfo: profile.bankAccount,
          status: 'Đang xử lý',
          requestedAt: new Date().toLocaleDateString(isEn ? 'en-GB' : 'vi-VN'),
        },
        ...profile.payouts,
      ],
    });
    setPayoutNotice(
      isEn
        ? `Simulated payout request recorded for ${formatVndByLocale(availableBalanceVnd, lang)} to ${profile.bankAccount}. Live payouts are locked in v16.0.0-rc1.`
        : `Đã tạo lệnh đối soát mô phỏng rút ${formatVndByLocale(availableBalanceVnd, lang)} về ${profile.bankAccount}. Chi trả thật đang khóa trong v16.0.0-rc1.`
    );
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6">
      <div className="editorial-panel rounded-xl overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] bg-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0B3B8C] flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5 text-[#DC2626]" />
              {isEn
                ? 'Admissions Affiliate Portal (Demo Mode)'
                : 'Cổng Cộng tác viên Tuyển sinh (Chế độ mô phỏng)'}
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-1 text-balance">
              {isEn
                ? 'Share verified courses & track transparent 5%–10% commission tiers'
                : 'Chia sẻ khóa học uy tín & nhận hoa hồng giới thiệu minh bạch 5%–10%'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
              {isEn
                ? 'For alumni, students, HR specialists, and education creators: generate personal referral links and preview commission reconciliation. Real payouts are locked off until commercial launch.'
                : 'Dành cho cựu học viên, sinh viên, chuyên viên nhân sự và nhà sáng tạo nội dung giáo dục: tạo link giới thiệu gắn mã cá nhân và xem trước quy trình đối soát. Chi trả thật đang khóa cho tới khi mở thương mại.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-[#E2E8F0] tabular-nums">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                {isEn ? 'Tier · Rate' : 'Hạng CTV · Hoa hồng'}
              </div>
              <div className="font-serif text-xl font-bold text-[#0B3B8C]">
                {tierInfo.name} ({Math.round(tierInfo.rate * 100)}%)
              </div>
            </div>
            <div className="h-8 w-px bg-[#E2E8F0]" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                {isEn ? 'Simulated balance' : 'Số dư mô phỏng'}
              </div>
              <div className="font-serif text-xl font-bold text-[#DC2626]">
                {formatVndByLocale(availableBalanceVnd, lang)}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] bg-[#F8FAFC] border-b border-[#E2E8F0] tabular-nums">
          <div className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
              {isEn ? 'Personal code' : 'Mã CTV cá nhân'}
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-[#0B3B8C]">{profile.code}</span>
              <button
                type="button"
                onClick={() => setEditingCode((v) => !v)}
                className="text-[11px] font-semibold text-[#DC2626] hover:underline cursor-pointer"
              >
                {editingCode ? (isEn ? 'Close' : 'Đóng') : isEn ? 'Edit' : 'Tùy chỉnh'}
              </button>
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
              {isEn ? 'Referral clicks' : 'Lượt nhấn link giới thiệu'}
            </div>
            <div className="font-serif text-xl font-bold text-[#0F172A] mt-0.5">
              {profile.clicks.toLocaleString(isEn ? 'en-US' : 'vi-VN')}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
              {isEn ? 'Enrolled learners' : 'Học viên đã nhập học'}
            </div>
            <div className="font-serif text-xl font-bold text-[#0B3B8C] mt-0.5">
              {enrolledCount}{' '}
              <span className="font-sans text-xs font-normal text-[#64748B]">
                {tierInfo.nextTarget
                  ? isEn
                    ? `(${tierInfo.nextTarget} more to upgrade)`
                    : `(còn ${tierInfo.nextTarget} để lên hạng)`
                  : isEn
                  ? '(Top tier)'
                  : '(Hạng cao nhất)'}
              </span>
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
              {isEn ? 'Pending commission' : 'Hoa hồng chờ đối soát'}
            </div>
            <div className="font-serif text-xl font-bold text-[#0F172A] mt-0.5">
              {formatVndByLocale(pendingCommissionVnd, lang)}
            </div>
          </div>
        </div>

        {editingCode && (
          <form
            onSubmit={handleSaveProfileMeta}
            className="px-5 sm:px-6 py-4 bg-[#EEF4FF] border-b border-[#BFDBFE] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-[#0B3B8C] mb-1">
                {isEn ? 'Custom affiliate code (A–Z, 0–9)' : 'Mã CTV riêng (in hoa, không dấu)'}
              </label>
              <input
                type="text"
                value={codeDraft}
                onChange={(e) => setCodeDraft(e.target.value)}
                className="w-full h-10 px-3 text-xs font-mono bg-white border border-[#93C5FD] rounded-lg"
              />
            </div>
            <div className="md:col-span-6">
              <label className="block text-xs font-semibold text-[#0B3B8C] mb-1">
                {isEn ? 'Receiving bank account' : 'Tài khoản ngân hàng nhận hoa hồng'}
              </label>
              <input
                type="text"
                value={bankDraft}
                onChange={(e) => setBankDraft(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-white border border-[#93C5FD] rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full h-10 px-3 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-lg cursor-pointer"
              >
                {isEn ? 'Save' : 'Lưu cấu hình'}
              </button>
            </div>
          </form>
        )}

        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="p-4 sm:p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0B3B8C] flex items-center gap-1.5">
                  <Link2 className="w-4 h-4" />
                  {isEn
                    ? `Referral link generator (${profile.code})`
                    : `Trình tạo Link Giới thiệu gắn mã ${profile.code}`}
                </h3>

                <div className="flex items-center gap-1 p-0.5 bg-white border border-[#E2E8F0] rounded-md text-xs">
                  <button
                    type="button"
                    onClick={() => setLinkMode('course')}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                      linkMode === 'course' ? 'bg-[#0B3B8C] text-white' : 'text-[#475569]'
                    }`}
                  >
                    {isEn ? 'By course' : 'Theo Khóa học'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkMode('school')}
                    className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                      linkMode === 'school' ? 'bg-[#0B3B8C] text-white' : 'text-[#475569]'
                    }`}
                  >
                    {isEn ? 'By institution' : 'Theo Hồ sơ Trường'}
                  </button>
                </div>
              </div>

              {linkMode === 'course' ? (
                <select
                  aria-label={isEn ? 'Select course for referral link' : 'Chọn khóa học tạo link giới thiệu'}
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full h-11 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] cursor-pointer"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({formatVndByLocale(c.tuitionVnd, lang)} · ~{formatVndByLocale(Math.round(c.tuitionVnd * tierInfo.rate), lang)})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  aria-label={isEn ? 'Select institution for referral link' : 'Chọn trường tạo link giới thiệu'}
                  value={selectedSchoolId}
                  onChange={(e) => setSelectedSchoolId(e.target.value)}
                  className="w-full h-11 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] cursor-pointer"
                >
                  {institutions.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.name} ({inst.district}, {inst.city})
                    </option>
                  ))}
                </select>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  value={generatedLink}
                  aria-label={isEn ? 'Personal referral URL' : 'Đường dẫn giới thiệu cá nhân'}
                  className="flex-1 h-10 px-3 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A]"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      {isEn ? 'Copied' : 'Đã sao chép link'}
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      {isEn ? 'Copy link' : 'Sao chép Link CTV'}
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] mb-3 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#0B3B8C]" />
                {isEn
                  ? `Referral enrollment history (${profile.referrals.length})`
                  : `Lịch sử học viên ghi danh qua mã của bạn (${profile.referrals.length})`}
              </h3>
              <div className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-white divide-y divide-[#E2E8F0]">
                {profile.referrals.map((ref) => (
                  <div
                    key={ref.id}
                    className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0F172A]">
                        {ref.learnerName}{' '}
                        <span className="font-normal text-[#64748B]">
                          · {ref.institutionName} · {ref.referredAt}
                        </span>
                      </div>
                      <p className="text-[#475569] mt-0.5 truncate">{ref.courseTitle}</p>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 tabular-nums">
                      <span className="font-mono font-bold text-[#0B3B8C]">
                        +{formatVndByLocale(ref.commissionVnd, lang)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          ref.status === 'Đã đối soát'
                            ? 'text-[#0B3B8C]'
                            : ref.status === 'Đã nhập học'
                            ? 'text-[#0F172A]'
                            : 'text-[#64748B]'
                        }`}
                      >
                        {ref.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleAddReferralLead}
              className="p-5 bg-white border border-[#E2E8F0] border-t-2 border-t-[#0B3B8C] rounded-xl space-y-3"
            >
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#0B3B8C]" />
                {isEn ? 'Log a direct referral (demo)' : 'Ghi nhận học viên giới thiệu trực tiếp'}
              </h3>
              <p className="text-xs text-[#64748B]">
                {isEn
                  ? `Enter a learner name to attach code ${profile.code} and preview the ${Math.round(tierInfo.rate * 100)}% commission estimate.`
                  : `Nhập tên học viên bạn vừa tư vấn trực tiếp để gắn vào mã ${profile.code} và tính ngay mức hoa hồng ${Math.round(tierInfo.rate * 100)}%.`}
              </p>

              <input
                type="text"
                required
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder={isEn ? 'Referred learner full name' : 'Họ và tên học viên được giới thiệu'}
                className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
              />

              <select
                aria-label={isEn ? 'Select course' : 'Chọn khóa học học viên đăng ký'}
                value={leadCourseId}
                onChange={(e) => setLeadCourseId(e.target.value)}
                className="w-full h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C] focus:bg-white cursor-pointer"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({formatVndByLocale(c.tuitionVnd, lang)})
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {isEn ? 'Record & estimate commission' : 'Ghi nhận & cộng hoa hồng'}
              </button>
            </form>

            <div className="p-5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-[#DC2626]" />
                  {isEn ? 'Reconciliation & Payout (Demo)' : 'Đối soát & Rút hoa hồng'}
                </h3>
                <span className="font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                  {formatVndByLocale(availableBalanceVnd, lang)}
                </span>
              </div>

              <p className="text-xs text-[#475569]">
                {isEn ? 'Receiving account:' : 'Tài khoản nhận:'}{' '}
                <strong className="text-[#0F172A]">{profile.bankAccount}</strong>
              </p>

              {payoutNotice && (
                <p className="p-2.5 bg-[#EEF4FF] border border-[#BFDBFE] rounded-lg text-xs text-[#0B3B8C]">
                  {payoutNotice}
                </p>
              )}

              <button
                type="button"
                onClick={handleRequestPayout}
                className="w-full min-h-[40px] px-4 text-xs font-semibold text-[#0B3B8C] bg-white hover:bg-[#EEF4FF] border border-[#0B3B8C] rounded-lg transition-colors cursor-pointer"
              >
                {isEn ? 'Simulate payout request' : 'Tạo lệnh rút hoa hồng (mô phỏng)'}
              </button>

              {profile.payouts.length > 0 && (
                <div className="pt-2 border-t border-[#E2E8F0] space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    {isEn ? `Payout history (${profile.payouts.length})` : `Lịch sử chi trả (${profile.payouts.length})`}
                  </p>
                  {profile.payouts.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-xs bg-white p-2.5 rounded-lg border border-[#E2E8F0] tabular-nums"
                    >
                      <div>
                        <span className="font-semibold text-[#0F172A]">
                          {formatVndByLocale(p.amountVnd, lang)}
                        </span>
                        <span className="text-[#64748B] ml-1.5">· {p.requestedAt}</span>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#0B3B8C]">
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
