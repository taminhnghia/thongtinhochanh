import { Lock, ShieldCheck } from 'lucide-react';
import { DEFAULT_COMMERCIAL_FLAGS, isAnyLiveBillingEnabled } from '../utils/dataQuality';
import { formatVndByLocale } from '../i18n/formatters';
import { useLanguage } from '../i18n/LanguageContext';

const FLAG_ROWS: Array<{
  key: keyof typeof DEFAULT_COMMERCIAL_FLAGS;
  label: string;
  vi: string;
  en: string;
}> = [
  { key: 'livePaymentsEnabled', label: 'livePaymentsEnabled', vi: 'Cổng thanh toán trực tuyến thật', en: 'Live online payment gateway' },
  { key: 'subscriptionBillingEnabled', label: 'subscriptionBillingEnabled', vi: 'Thu phí gói đối tác định kỳ', en: 'Recurring partner subscription billing' },
  { key: 'commissionEnabled', label: 'commissionEnabled', vi: 'Thu hoa hồng tuyển sinh thành công', en: 'Successful enrollment commissions' },
  { key: 'leadBillingEnabled', label: 'leadBillingEnabled', vi: 'Tính phí theo yêu cầu tư vấn', en: 'Per-lead billing' },
  { key: 'premiumListingEnabled', label: 'premiumListingEnabled', vi: 'Vị trí hiển thị ưu tiên trả phí', en: 'Paid featured listings' },
  { key: 'partnerAdsEnabled', label: 'partnerAdsEnabled', vi: 'Quảng cáo đối tác trong nền tảng', en: 'In-platform partner ads' },
  { key: 'aiPremiumEnabled', label: 'aiPremiumEnabled', vi: 'Thu phí gói AI tư vấn nâng cao', en: 'Paid advanced AI advisory tier' },
  { key: 'corporateBillingEnabled', label: 'corporateBillingEnabled', vi: 'Thanh toán hợp đồng đào tạo doanh nghiệp', en: 'Corporate B2B contract billing' },
];

export default function CommercialActivationPanel() {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const anyLive = isAnyLiveBillingEnabled(DEFAULT_COMMERCIAL_FLAGS);
  const pricing = DEFAULT_COMMERCIAL_FLAGS.sandboxPricingConfig;

  return (
    <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E4E1DA] pb-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#0B3B8C]" />
            {isEn
              ? 'Commercial Activation Center (Locked)'
              : 'Trung tâm Kích hoạt Thương mại (Đang khóa)'}
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            {isEn ? (
              <>
                All 8 live billing flags are strictly locked OFF in both source code and{' '}
                <code>firestore.rules</code>. PayOS webhook verification (HMAC-SHA256) is ready for activation after approval.
              </>
            ) : (
              <>
                Tất cả 8 cờ phát sinh thanh toán thật đều bị khóa cứng ở cả mã nguồn lẫn{' '}
                <code>firestore.rules</code>. Bộ xác thực chữ ký HMAC-SHA256 cho PayOS webhook đã sẵn sàng khi có phê duyệt.
              </>
            )}
          </p>
        </div>
        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          {anyLive ? (isEn ? 'LIVE ON' : 'ĐANG MỞ') : isEn ? 'ALL BILLING OFF' : 'ĐÃ KHÓA THANH TOÁN'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        {FLAG_ROWS.map((row) => {
          const val = Boolean(DEFAULT_COMMERCIAL_FLAGS[row.key]);
          return (
            <div key={row.key} className="p-3 rounded-lg border border-[#E4E1DA] bg-[#FAF9F6] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <code className="text-[11px] font-bold text-[#18181B] truncate">{row.label}</code>
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-[#334155]">
                  {val ? 'ON' : 'OFF'}
                </span>
              </div>
              <div className="text-[11px] text-[#57534E]">{isEn ? row.en : row.vi}</div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
          {isEn
            ? 'Reference pricing tiers (planning only — no live charges)'
            : 'Cấu hình biểu phí tham khảo (chỉ lập kế hoạch — chưa thu tiền thật)'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {(
            [
              ['Partner Basic', pricing.partner_basic],
              ['Partner Pro', pricing.partner_pro],
              ['Partner Enterprise', pricing.partner_enterprise],
            ] as const
          ).map(([name, cfg]) => (
            <div key={name} className="p-3.5 rounded-lg border border-[#E4E1DA] bg-white space-y-1">
              <div className="font-serif text-sm font-bold text-[#0F172A]">{name}</div>
              <div>
                {isEn ? 'Reference monthly fee:' : 'Phí gói tham khảo:'}{' '}
                <strong className="font-mono">
                  {formatVndByLocale(cfg.monthlyVndRef, lang)}/{isEn ? 'month' : 'tháng'}
                </strong>
              </div>
              <div>
                {isEn ? 'Reference lead fee:' : 'Phí mỗi yêu cầu tham khảo:'}{' '}
                <strong className="font-mono">{formatVndByLocale(cfg.leadFeeVndRef, lang)}</strong>
              </div>
              <div>
                {isEn ? 'Reference commission:' : 'Hoa hồng tham khảo:'}{' '}
                <strong className="font-mono">{cfg.commissionPctRef}%</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
