import { Lock, ShieldCheck } from 'lucide-react';
import { DEFAULT_COMMERCIAL_FLAGS, isAnyLiveBillingEnabled } from '../utils/dataQuality';
import { formatVnd } from '../utils/distance';

const FLAG_ROWS: Array<{ key: keyof typeof DEFAULT_COMMERCIAL_FLAGS; label: string; desc: string }> = [
  { key: 'livePaymentsEnabled', label: 'livePaymentsEnabled', desc: 'Cổng thanh toán trực tuyến thật' },
  { key: 'subscriptionBillingEnabled', label: 'subscriptionBillingEnabled', desc: 'Thu phí gói Basic/Pro/Enterprise' },
  { key: 'commissionEnabled', label: 'commissionEnabled', desc: 'Thu hoa hồng tuyển sinh thành công' },
  { key: 'leadBillingEnabled', label: 'leadBillingEnabled', desc: 'Tính phí theo yêu cầu tư vấn (lead)' },
  { key: 'premiumListingEnabled', label: 'premiumListingEnabled', desc: 'Vị trí hiển thị ưu tiên trả phí' },
  { key: 'partnerAdsEnabled', label: 'partnerAdsEnabled', desc: 'Quảng cáo đối tác trong nền tảng' },
  { key: 'aiPremiumEnabled', label: 'aiPremiumEnabled', desc: 'Thu phí gói AI tư vấn nâng cao' },
  { key: 'corporateBillingEnabled', label: 'corporateBillingEnabled', desc: 'Thanh toán hợp đồng đào tạo B2B' },
];

export default function CommercialActivationPanel() {
  const anyLive = isAnyLiveBillingEnabled(DEFAULT_COMMERCIAL_FLAGS);
  const pricing = DEFAULT_COMMERCIAL_FLAGS.sandboxPricingConfig;

  return (
    <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E4E1DA] pb-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#0B3B8C]" />
            Commercial Activation Center (Sandbox Lock)
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            Tất cả 8 cờ phát sinh thanh toán thật đều bị khóa cứng ở cả mã nguồn lẫn <code>firestore.rules</code>.
          </p>
        </div>
        <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" />
          {anyLive ? 'LIVE ON' : 'ALL BILLING OFF'}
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
              <div className="text-[11px] text-[#57534E]">{row.desc}</div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#18181B]">
          Cấu hình biểu phí tham khảo (chỉ lưu Sandbox — chưa thu thật)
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
              <div>Subscription tham khảo: <strong className="font-mono">{formatVnd(cfg.monthlyVndRef)}/tháng</strong></div>
              <div>Phí lead tham khảo: <strong className="font-mono">{formatVnd(cfg.leadFeeVndRef)}</strong></div>
              <div>Hoa hồng tham khảo: <strong className="font-mono">{cfg.commissionPctRef}%</strong></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
