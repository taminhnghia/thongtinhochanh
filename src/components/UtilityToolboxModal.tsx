import {
  Bell,
  Calculator,
  CheckCircle2,
  QrCode,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { VERIFIED_CERTIFICATES } from '../data/careerMarketData';
import { CATEGORY_GROUPS } from '../data/educationData';
import { CertificateRecord, LearnerLocation } from '../types/education';
import { formatVnd } from '../utils/distance';
import { UtilityTab } from './HeroMasthead';

interface UtilityToolboxModalProps {
  open: boolean;
  initialTab: UtilityTab;
  learnerLocation: LearnerLocation;
  extraCertificates?: CertificateRecord[];
  onClose: () => void;
}

const ALERT_STORAGE_KEY = 'tthh_opening_alert_prefs_v1';

export default function UtilityToolboxModal({
  open,
  initialTab,
  learnerLocation,
  extraCertificates = [],
  onClose,
}: UtilityToolboxModalProps) {
  const [activeTab, setActiveTab] = useState<UtilityTab>(initialTab);
  const allCertificates = [...extraCertificates, ...VERIFIED_CERTIFICATES];

  // Tab 1: Certificate Verification
  const [certQuery, setCertQuery] = useState('TTHH-UEH-2026-0891');
  const [certResult, setCertResult] = useState<CertificateRecord | null>(
    VERIFIED_CERTIFICATES[0]
  );
  const [certSearched, setCertSearched] = useState(true);

  // Tab 2: Tuition ROI & Career Payback Calculator
  const [currentSalaryM, setCurrentSalaryM] = useState('12');
  const [targetSalaryM, setTargetSalaryM] = useState('32');
  const [totalTuitionM, setTotalTuitionM] = useState('14.5');
  const [studyMonths, setStudyMonths] = useState('6');

  // Tab 3: Opening & Scholarship Alert Subscription
  const [alertChannel, setAlertChannel] = useState<'zalo' | 'email'>('zalo');
  const [alertContact, setAlertContact] = useState('');
  const [alertRadius, setAlertRadius] = useState('5');
  const [alertLeadTime, setAlertLeadTime] = useState('24h');
  const [alertCategory, setAlertCategory] = useState(CATEGORY_GROUPS[1].id);
  const [alertSaved, setAlertSaved] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(ALERT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.contact) setAlertContact(parsed.contact);
        if (parsed.radius) setAlertRadius(parsed.radius);
        if (parsed.channel) setAlertChannel(parsed.channel);
      }
    } catch {
      // ignore
    }
  }, []);

  if (!open) return null;

  const handleSearchCert = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = certQuery.trim().toUpperCase();
    const found =
      allCertificates.find((c) => c.code.toUpperCase() === cleaned) || null;
    setCertResult(found);
    setCertSearched(true);
  };

  // ROI Calculations
  const cur = Math.max(0, Number(currentSalaryM) || 0);
  const tgt = Math.max(0, Number(targetSalaryM) || 0);
  const tuition = Math.max(0, Number(totalTuitionM) || 0);
  const months = Math.max(1, Number(studyMonths) || 1);
  const monthlyGain = Math.max(0, tgt - cur);
  const paybackMonths = monthlyGain > 0 ? tuition / monthlyGain : 0;
  const yearOneNetGain = Math.max(0, monthlyGain * 12 - tuition);

  const handleSaveAlert = (e: FormEvent) => {
    e.preventDefault();
    if (!alertContact.trim()) return;
    try {
      window.localStorage.setItem(
        ALERT_STORAGE_KEY,
        JSON.stringify({
          channel: alertChannel,
          contact: alertContact.trim(),
          radius: alertRadius,
          leadTime: alertLeadTime,
          categoryId: alertCategory,
          district: learnerLocation.district,
        })
      );
    } catch {
      // ignore
    }
    setAlertSaved(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bộ công cụ tiện ích học viên & tuyển dụng"
      className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E2E8F0] w-full sm:max-w-3xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 bg-[#CBD5E1] rounded-full" />
        </div>

        <div className="sticky top-0 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 z-10">
          <div>
            <p className="text-xs font-semibold text-[#0B3B8C]">
              Bộ công cụ tiện ích ThôngTinHọcHành
            </p>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A]">
              Tra cứu Chứng chỉ · Tính ROI Học phí · Nhắc lịch Khai giảng
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng công cụ tiện ích"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#475569] hover:text-[#0F172A] hover:bg-[#EEF2F7] rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Utility Tabs */}
        <div className="px-4 sm:px-6 pt-4">
          <div className="flex flex-nowrap sm:flex-wrap gap-1 p-1 bg-[#EEF2F7] rounded-md overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('certificate')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'certificate'
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Xác thực Chứng chỉ QR
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('roi')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'roi'
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              Tính Hoàn vốn (ROI)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'alerts'
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              Nhắc lịch &amp; Học bổng
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          {/* ==============================================================
              TAB 1: CERTIFICATE QR / CODE VERIFIER
             ============================================================== */}
          {activeTab === 'certificate' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#475569]">
                Dành cho doanh nghiệp tuyển dụng và học viên xác thực mã văn bằng / chứng chỉ được cấp tại các trường đối tác.
              </p>

              <form onSubmit={handleSearchCert} className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={certQuery}
                    onChange={(e) => setCertQuery(e.target.value)}
                    placeholder="Nhập mã chứng chỉ (VD: TTHH-UEH-2026-0891)..."
                    className="w-full h-11 pl-9 pr-3 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded focus:outline-none focus:border-[#0B3B8C] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded cursor-pointer whitespace-nowrap"
                >
                  Kiểm tra ngay
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span>Mã mẫu để thử:</span>
                {allCertificates.slice(0, 4).map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      setCertQuery(c.code);
                      setCertResult(c);
                      setCertSearched(true);
                    }}
                    className="font-mono text-[#0B3B8C] hover:underline cursor-pointer"
                  >
                    {c.code}
                  </button>
                ))}
              </div>

              {certSearched &&
                (certResult ? (
                  <div className="p-4 sm:p-5 bg-[#F7F9FC] border border-[#15803D]/40 flex flex-col sm:flex-row gap-4 items-start justify-between">
                    <div className="space-y-2 text-xs sm:text-sm">
                      <div className="inline-flex items-center gap-1.5 font-semibold text-[#15803D]">
                        <CheckCircle2 className="w-4 h-4" />
                        Chứng chỉ hợp lệ · Đã xác thực điện tử
                      </div>
                      <h3 className="font-serif text-lg font-bold text-[#0F172A]">
                        {certResult.holderName}
                      </h3>
                      <p className="font-medium text-[#0B3B8C]">
                        {certResult.courseTitle}
                      </p>
                      <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 pt-1 text-xs tabular-nums">
                        <div>
                          <dt className="text-[#64748B]">Đơn vị cấp</dt>
                          <dd className="font-semibold text-[#0F172A]">
                            {certResult.institutionShortName}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#64748B]">Ngày cấp</dt>
                          <dd className="font-semibold text-[#0F172A]">
                            {certResult.issueDate}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#64748B]">Xếp loại</dt>
                          <dd className="font-semibold text-[#15803D]">
                            {certResult.grade}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#64748B]">Số hiệu</dt>
                          <dd className="font-mono font-semibold text-[#0F172A]">
                            {certResult.code}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="shrink-0 bg-white border border-[#E2E8F0] p-3 text-center self-center sm:self-start">
                      <QrCode className="w-16 h-16 text-[#0F172A] mx-auto" />
                      <div className="font-mono text-[10px] text-[#64748B] mt-1">
                        {certResult.code}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-[#FEF2F2] border border-[#DC2626]/30 text-xs text-[#DC2626]">
                    Không tìm thấy mã chứng chỉ <strong>{certQuery}</strong> trong cơ sở dữ liệu đối tác. Vui lòng kiểm tra lại số hiệu trên phôi bằng.
                  </div>
                ))}
            </div>
          )}

          {/* ==============================================================
              TAB 2: TUITION ROI & CAREER SWITCH PAYBACK CALCULATOR
             ============================================================== */}
          {activeTab === 'roi' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#475569]">
                Tính toán bài toán tài chính khi đầu tư học chuyển nghề hoặc nâng bậc chứng chỉ (đơn vị: triệu VNĐ).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Thu nhập hiện tại (triệu đ/tháng)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={currentSalaryM}
                    onChange={(e) => setCurrentSalaryM(e.target.value)}
                    className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Mức lương mục tiêu sau khóa học (triệu đ/tháng)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={targetSalaryM}
                    onChange={(e) => setTargetSalaryM(e.target.value)}
                    className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Tổng học phí dự kiến cho lộ trình (triệu đ)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={totalTuitionM}
                    onChange={(e) => setTotalTuitionM(e.target.value)}
                    className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Thời gian hoàn thành lộ trình (tháng)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={48}
                    value={studyMonths}
                    onChange={(e) => setStudyMonths(e.target.value)}
                    className="w-full h-11 px-3 text-sm font-mono tabular-nums bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#F7F9FC] border border-[#E2E8F0] tabular-nums">
                <div>
                  <dt className="text-xs text-[#64748B]">Chênh lệch thu nhập / tháng</dt>
                  <dd className="font-mono text-lg font-bold text-[#15803D] mt-0.5">
                    +{formatVnd(Math.round(monthlyGain * 1_000_000))}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Thời gian hoàn vốn học phí</dt>
                  <dd className="font-mono text-lg font-bold text-[#0B3B8C] mt-0.5">
                    {monthlyGain > 0 ? `${paybackMonths.toFixed(1)} tháng` : '—'}
                  </dd>
                  <dd className="text-[11px] text-[#64748B]">
                    Sau {months} tháng học tập
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Lợi nhuận ròng năm đầu tiên</dt>
                  <dd className="font-mono text-lg font-bold text-[#DC2626] mt-0.5">
                    +{formatVnd(Math.round(yearOneNetGain * 1_000_000))}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* ==============================================================
              TAB 3: OPENING & SCHOLARSHIP ALERTS NEAR LEARNER
             ============================================================== */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <p className="text-xs sm:text-sm text-[#475569]">
                Nhận thông báo tự động khi có lớp sắp khai giảng hoặc suất học bổng giảm 10–30% gần{' '}
                <strong className="text-[#0F172A]">{learnerLocation.label}</strong>.
              </p>

              {alertSaved ? (
                <div className="p-4 bg-[#F7F9FC] border border-[#15803D]/40 text-xs sm:text-sm text-[#15803D] flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Đã kích hoạt nhắc lịch khai giảng!</p>
                    <p className="text-[#334155] mt-1">
                      Hệ thống sẽ gửi cảnh báo qua{' '}
                      <strong>{alertChannel === 'zalo' ? 'Zalo OA' : 'Email'}</strong> ({alertContact}) trước{' '}
                      <strong>{alertLeadTime === '24h' ? '24 giờ' : '3 ngày'}</strong> cho các khóa học trong bán kính{' '}
                      <strong>{alertRadius} km</strong> quanh {learnerLocation.district}.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveAlert} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Kênh nhận thông báo
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAlertChannel('zalo')}
                        className={`h-11 text-xs font-semibold rounded border cursor-pointer ${
                          alertChannel === 'zalo'
                            ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white'
                            : 'border-[#CBD5E1] bg-white text-[#475569]'
                        }`}
                      >
                        Zalo OA (SĐT)
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlertChannel('email')}
                        className={`h-11 text-xs font-semibold rounded border cursor-pointer ${
                          alertChannel === 'email'
                            ? 'border-[#0B3B8C] bg-[#0B3B8C] text-white'
                            : 'border-[#CBD5E1] bg-white text-[#475569]'
                        }`}
                      >
                        Email định kỳ
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      {alertChannel === 'zalo' ? 'Số điện thoại Zalo *' : 'Địa chỉ Email *'}
                    </label>
                    <input
                      required
                      type={alertChannel === 'zalo' ? 'tel' : 'email'}
                      value={alertContact}
                      onChange={(e) => setAlertContact(e.target.value)}
                      placeholder={
                        alertChannel === 'zalo' ? '0909 xxx xxx' : 'hocvien@email.com'
                      }
                      className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Nhóm ngành quan tâm
                    </label>
                    <select
                      value={alertCategory}
                      onChange={(e) => setAlertCategory(e.target.value)}
                      className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    >
                      {CATEGORY_GROUPS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-[#334155] mb-1">
                        Bán kính gần bạn
                      </label>
                      <select
                        value={alertRadius}
                        onChange={(e) => setAlertRadius(e.target.value)}
                        className="w-full h-11 px-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                      >
                        <option value="2">≤ 2 km</option>
                        <option value="5">≤ 5 km</option>
                        <option value="10">≤ 10 km</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#334155] mb-1">
                        Nhắc trước
                      </label>
                      <select
                        value={alertLeadTime}
                        onChange={(e) => setAlertLeadTime(e.target.value)}
                        className="w-full h-11 px-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                      >
                        <option value="24h">24 giờ</option>
                        <option value="3d">3 ngày</option>
                      </select>
                    </div>
                  </div>

                  <div className="sm:col-span-2 pt-1 flex justify-end">
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded cursor-pointer"
                    >
                      Đăng ký nhận nhắc lịch miễn phí
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
