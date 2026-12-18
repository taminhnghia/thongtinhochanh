import {
  Award,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { FlashSeatClaimRecord, FlashSeatDeal } from '../types/education';
import { formatVnd, parseDateParts } from '../utils/distance';

interface FlashScholarshipHubProps {
  deals: FlashSeatDeal[];
  claims: FlashSeatClaimRecord[];
  defaultLearnerName: string;
  onClaimDeal: (payload: {
    deal: FlashSeatDeal;
    learnerName: string;
    phone: string;
  }) => FlashSeatClaimRecord;
  onOpenCourseById: (courseId: string) => void;
  onOpenSchoolSubpage: (institutionId: string) => void;
}

type DealFilter = 'all' | FlashSeatDeal['dealType'];

const DEAL_TYPE_LABELS: Record<DealFilter, string> = {
  all: 'Tất cả suất ưu đãi',
  scholarship: 'Quỹ Học bổng',
  'urgent-open': 'Khai giảng gấp',
  weekend: 'Ưu đãi Cuối tuần',
};

function formatCountdown(targetIso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((new Date(targetIso).getTime() - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
    secs
  ).padStart(2, '0')}`;
}

export default function FlashScholarshipHub({
  deals,
  claims,
  defaultLearnerName,
  onClaimDeal,
  onOpenCourseById,
  onOpenSchoolSubpage,
}: FlashScholarshipHubProps) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [filter, setFilter] = useState<DealFilter>('all');
  const [claimingDealId, setClaimingDealId] = useState<string | null>(null);
  const [learnerName, setLearnerName] = useState(defaultLearnerName);
  const [phone, setPhone] = useState('');
  const [latestClaim, setLatestClaim] = useState<FlashSeatClaimRecord | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (defaultLearnerName && !learnerName) {
      setLearnerName(defaultLearnerName);
    }
  }, [defaultLearnerName, learnerName]);

  const visibleDeals = useMemo(() => {
    if (filter === 'all') return deals;
    return deals.filter((d) => d.dealType === filter);
  }, [deals, filter]);

  const totalSeatsRemaining = useMemo(
    () => deals.reduce((acc, d) => acc + Math.max(0, d.seatsRemaining), 0),
    [deals]
  );

  const totalSavingsAvailable = useMemo(
    () =>
      deals.reduce(
        (acc, d) =>
          acc + Math.max(0, d.originalTuitionVnd - d.flashTuitionVnd) * d.seatsRemaining,
        0
      ),
    [deals]
  );

  const handleSubmitClaim = (e: FormEvent, deal: FlashSeatDeal) => {
    e.preventDefault();
    if (!learnerName.trim() || !phone.trim() || deal.seatsRemaining <= 0) return;
    const record = onClaimDeal({
      deal,
      learnerName: learnerName.trim(),
      phone: phone.trim(),
    });
    setLatestClaim(record);
    setClaimingDealId(null);
    setPhone('');
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6">
      <div className="editorial-panel rounded-xl overflow-hidden">
        {/* Top Masthead Bar */}
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] bg-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#DC2626] flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              Quỹ Học bổng &amp; Săn Suất Flash-Seat 2027
            </p>
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] mt-1 text-balance">
              Giữ suất học bổng &amp; ưu đãi khai giảng gấp trực tiếp từ trường
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
              Các suất tài trợ học phí giới hạn dành cho học viên ghi danh sớm hoặc lấp đầy lớp sắp khai giảng. Mã giữ suất có hiệu lực 48 giờ để hoàn tất thủ tục tại trường.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-[#E2E8F0] tabular-nums">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                Suất còn mở
              </div>
              <div className="font-serif text-2xl font-bold text-[#DC2626]">
                {totalSeatsRemaining} suất
              </div>
            </div>
            <div className="h-8 w-px bg-[#E2E8F0]" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                Tổng quỹ tài trợ
              </div>
              <div className="font-serif text-2xl font-bold text-[#0B3B8C]">
                {formatVnd(totalSavingsAvailable)}
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-5 sm:px-6 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Lọc suất học bổng"
            className="flex flex-nowrap sm:flex-wrap items-center gap-1 p-1 bg-white border border-[#E2E8F0] rounded-lg overflow-x-auto no-scrollbar"
          >
            {(Object.keys(DEAL_TYPE_LABELS) as DealFilter[]).map((key) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(key)}
                  className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#0B3B8C] text-white'
                      : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {DEAL_TYPE_LABELS[key]}
                </button>
              );
            })}
          </div>

          <p className="text-xs text-[#64748B] tabular-nums">
            Đang mở <strong className="text-[#0F172A]">{visibleDeals.length}</strong> đợt học bổng · Cập nhật theo giây
          </p>
        </div>

        {/* Instant Claim Confirmation Banner */}
        {latestClaim && (
          <div className="mx-5 sm:mx-6 mt-5 p-4 bg-[#EEF4FF] border border-[#BFDBFE] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#0B3B8C] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-[#0F172A]">
                <p className="font-semibold text-[#0B3B8C]">
                  Đã giữ suất học bổng thành công cho {latestClaim.learnerName}!
                </p>
                <p className="text-[#334155] mt-0.5">
                  Khóa: <strong>{latestClaim.courseTitle}</strong> · Học phí ưu đãi:{' '}
                  <strong className="text-[#DC2626] tabular-nums">
                    {formatVnd(latestClaim.flashTuitionVnd)}
                  </strong>
                </p>
                <p className="text-xs text-[#475569] mt-1">
                  Mã xác nhận tại trường:{' '}
                  <code className="font-mono font-bold text-[#0B3B8C] bg-white px-2 py-0.5 rounded border border-[#BFDBFE]">
                    {latestClaim.voucherCode}
                  </code>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLatestClaim(null)}
              aria-label="Đóng thông báo"
              className="self-start sm:self-center p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Deals Grid */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {visibleDeals.map((deal) => {
            const countdown = formatCountdown(deal.endsAtIso, nowMs);
            const isExpired = countdown === '00:00:00';
            const isSoldOut = deal.seatsRemaining <= 0;
            const claimedPct = Math.round(
              ((deal.totalFlashSeats - deal.seatsRemaining) / deal.totalFlashSeats) * 100
            );
            const dateParts = parseDateParts(deal.startDate);
            const isFormOpen = claimingDealId === deal.id;
            const savedAmount = Math.max(0, deal.originalTuitionVnd - deal.flashTuitionVnd);

            return (
              <article
                key={deal.id}
                className="editorial-card rounded-xl p-4 sm:p-5 flex flex-col justify-between"
              >
                <div>
                  {/* Metadata Line (Zero-pill editorial typography) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                    <div className="text-xs text-[#64748B]">
                      <span className="font-semibold text-[#0B3B8C]">
                        {DEAL_TYPE_LABELS[deal.dealType]}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{deal.categoryLabel}</span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#DC2626] tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{isExpired ? 'Đã hết hạn' : `Còn ${countdown}`}</span>
                    </div>
                  </div>

                  {/* Course & Institution Title */}
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => onOpenSchoolSubpage(deal.institutionId)}
                      className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] transition-colors cursor-pointer text-left"
                    >
                      {deal.institutionName}
                    </button>
                    <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] leading-snug mt-1">
                      <button
                        type="button"
                        onClick={() => onOpenCourseById(deal.courseId)}
                        className="text-left hover:text-[#0B3B8C] transition-colors cursor-pointer"
                      >
                        {deal.courseTitle}
                      </button>
                    </h3>
                    <p className="text-xs text-[#475569] mt-1.5 flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0" />
                      <span>{deal.scholarshipSponsor}</span>
                    </p>
                    <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5 tabular-nums">
                      <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                      <span>
                        {deal.campusLabel} · Khai giảng {dateParts.day}/{dateParts.monthYear}
                      </span>
                    </p>
                  </div>

                  {/* Pricing & Seat Progress */}
                  <div className="mt-4 p-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
                      <div>
                        <span className="text-xs text-[#64748B] line-through mr-2">
                          {formatVnd(deal.originalTuitionVnd)}
                        </span>
                        <span className="font-serif text-xl font-bold text-[#DC2626]">
                          {formatVnd(deal.flashTuitionVnd)}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#0B3B8C]">
                        Giảm {deal.discountPercent}% · Tiết kiệm {formatVnd(savedAmount)}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between text-[11px] text-[#475569] tabular-nums mb-1">
                        <span>
                          Còn lại{' '}
                          <strong className="text-[#DC2626]">{deal.seatsRemaining}</strong>/
                          {deal.totalFlashSeats} suất ưu đãi
                        </span>
                        <span>Đã giữ {claimedPct}%</span>
                      </div>
                      <div className="h-1.5 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#DC2626] transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(8, claimedPct))}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Inline Claim Form or Primary Action */}
                <div className="mt-4 pt-3 border-t border-[#E2E8F0]">
                  {isFormOpen ? (
                    <form
                      onSubmit={(e) => handleSubmitClaim(e, deal)}
                      className="space-y-2.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={learnerName}
                          onChange={(e) => setLearnerName(e.target.value)}
                          placeholder="Họ và tên học viên"
                          className="h-10 px-3 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0B3B8C]"
                        />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Số điện thoại nhận mã"
                          className="h-10 px-3 text-xs bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0B3B8C]"
                        />
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setClaimingDealId(null)}
                          className="min-h-[38px] px-3 text-xs font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-lg transition-colors cursor-pointer"
                        >
                          Xác nhận giữ suất ngay
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCourseById(deal.courseId)}
                        className="text-xs font-medium text-[#0B3B8C] hover:underline cursor-pointer"
                      >
                        Xem đề cương chi tiết
                      </button>

                      <button
                        type="button"
                        disabled={isSoldOut || isExpired}
                        onClick={() => setClaimingDealId(deal.id)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] disabled:bg-[#94A3B8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        {isSoldOut
                          ? 'Đã hết suất ưu đãi'
                          : isExpired
                          ? 'Hết thời gian'
                          : 'Giữ suất học bổng'}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Claimed Vouchers Ledger */}
        {claims.length > 0 && (
          <div className="px-5 sm:px-6 pb-6">
            <div className="border-t border-[#E2E8F0] pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#0B3B8C] flex items-center gap-1.5 mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                Mã giữ suất học bổng của bạn ({claims.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {claims.slice(0, 4).map((claim) => (
                  <div
                    key={claim.id}
                    className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">
                        {claim.courseTitle}
                      </p>
                      <p className="text-[#64748B] mt-0.5 tabular-nums">
                        {claim.institutionName} · {claim.claimedAt} ·{' '}
                        <strong className="text-[#DC2626]">
                          {formatVnd(claim.flashTuitionVnd)}
                        </strong>
                      </p>
                    </div>
                    <code className="font-mono font-bold text-[#0B3B8C] bg-white px-2.5 py-1 rounded border border-[#CBD5E1] shrink-0">
                      {claim.voucherCode}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
