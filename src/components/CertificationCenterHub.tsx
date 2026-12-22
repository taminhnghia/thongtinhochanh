import { AlertTriangle, ArrowLeft, Calendar, Search, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CERTIFICATION_CATALOG } from '../data/v6EcosystemData';
import { CertificateRecord } from '../types/education';
import { downloadCustomIcs } from '../utils/exportTools';

interface CertificationCenterHubProps {
  issuedCertificates: CertificateRecord[];
  onBackToPortal: () => void;
  onFilterPortalKeyword: (keyword: string) => void;
}

export default function CertificationCenterHub({
  issuedCertificates,
  onBackToPortal,
  onFilterPortalKeyword,
}: CertificationCenterHubProps) {
  const [issuerFilter, setIssuerFilter] = useState<'all' | 'quoc-te' | 'quoc-gia' | 'chuyen-nganh'>('all');
  const [verifyCode, setVerifyCode] = useState('');
  const [checkedCode, setCheckedCode] = useState<string | null>(null);

  const items = useMemo(
    () =>
      issuerFilter === 'all'
        ? CERTIFICATION_CATALOG
        : CERTIFICATION_CATALOG.filter((i) => i.issuerCategory === issuerFilter),
    [issuerFilter]
  );

  const matchedPlatformCert = useMemo(() => {
    if (!checkedCode) return null;
    const norm = checkedCode.trim().toLowerCase();
    return issuedCertificates.find((c) => c.code.toLowerCase() === norm) || null;
  }, [checkedCode, issuedCertificates]);

  return (
    <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <button
        type="button"
        onClick={onBackToPortal}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] mb-4 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Quay lại trang chủ
      </button>

      <header className="pb-5 border-b border-[#E2E8F0]">
        <p className="text-xs font-semibold text-[#DC2626]">
          HH09 · Trung tâm Chứng chỉ &amp; Tra cứu hiệu lực · Tham khảo biên tập
        </p>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#0F172A] mt-1 text-balance">
          Trung tâm Chứng chỉ &amp; Điều kiện dự thi
        </h1>
        <p className="text-sm text-[#475569] mt-2 max-w-3xl leading-relaxed">
          Tra cứu đơn vị cấp, điều kiện dự thi, thời hạn hiệu lực, quy định gia hạn, phạm vi sử dụng và lịch thi tham khảo.
        </p>
        <p className="mt-3 text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3.5 py-2 flex items-start gap-2 max-w-3xl">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
          <span>
            Học Hành Asia <strong>không tự phát hành hoặc mô phỏng chứng chỉ chính thức của cơ quan nhà nước hay hội đồng thi quốc tế</strong>. Công cụ tra cứu mã bên dưới chỉ đối chiếu chứng nhận hoàn thành được ghi nhận trong hệ thống cá nhân/nền tảng.
          </span>
        </p>
      </header>

      <div className="mt-6 bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-end gap-3">
        <label className="flex-1 text-xs font-semibold text-[#0F172A]">
          Tra cứu mã chứng nhận hoàn thành trên nền tảng (không phải mã chứng chỉ nhà nước)
          <div className="relative mt-1.5">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value)}
              placeholder="Nhập mã chứng nhận đã cấp trên tài khoản..."
              className="w-full h-10 pl-9 pr-3 border border-[#CBD5E1] rounded-lg text-sm font-normal"
            />
          </div>
        </label>
        <button
          type="button"
          onClick={() => setCheckedCode(verifyCode)}
          className="h-10 px-5 text-xs font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-lg cursor-pointer whitespace-nowrap"
        >
          Kiểm tra mã
        </button>
      </div>

      {checkedCode !== null && checkedCode.trim() !== '' && (
        <div className="mt-3 px-4 py-3 rounded-lg border text-xs bg-[#F8FAFC] border-[#CBD5E1]">
          {matchedPlatformCert ? (
            <div className="flex items-start gap-2 text-emerald-800">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Tìm thấy chứng nhận nội bộ nền tảng: <strong>{matchedPlatformCert.courseTitle}</strong> — {matchedPlatformCert.institutionShortName} (Mã: <code className="font-mono">{matchedPlatformCert.code}</code>).
              </span>
            </div>
          ) : (
            <span className="text-[#475569]">
              Không tìm thấy mã <code className="font-mono font-semibold">{checkedCode.trim()}</code> trong chứng nhận đã lưu của phiên hiện tại. Với chứng chỉ quốc gia/quốc tế, vui lòng xác minh trực tiếp tại cổng của đơn vị cấp.
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg mt-6 w-fit">
        {(
          [
            ['all', 'Tất cả'],
            ['quoc-te', 'Quốc tế'],
            ['quoc-gia', 'Quốc gia / Pháp lý'],
            ['chuyen-nganh', 'Chuyên ngành'],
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

      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <article key={item.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="text-xs text-[#0B3B8C] font-semibold">
                {item.issuerCategory === 'quoc-te'
                  ? 'Chứng chỉ quốc tế'
                  : item.issuerCategory === 'quoc-gia'
                  ? 'Chứng chỉ quốc gia / theo luật'
                  : 'Chứng nhận chuyên ngành'}{' '}
                · Tham khảo
              </div>
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">{item.name}</h2>
              <div className="text-xs text-[#334155] space-y-1 pt-1">
                <div><strong>Đơn vị cấp:</strong> {item.issuer}</div>
                <div><strong>Điều kiện dự thi:</strong> {item.prerequisites}</div>
                <div><strong>Thời hạn hiệu lực:</strong> {item.validityText}</div>
                <div><strong>Gia hạn:</strong> {item.renewalRule}</div>
                <div><strong>Phạm vi sử dụng:</strong> {item.scopeOfUse}</div>
                <div><strong>Lịch thi tham khảo:</strong> {item.upcomingExamWindow}</div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#64748B] flex-1 min-w-[180px]">{item.officialVerifyNote}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    downloadCustomIcs({
                      title: `Kiểm tra lịch thi & hạn chứng chỉ ${item.name}`,
                      institutionName: item.issuer,
                      startDate: '2027-02-01',
                      scheduleText: 'Nhắc rà soát lịch thi / gia hạn hiệu lực',
                      address: 'Kiểm tra tại cổng chính thức của đơn vị cấp',
                      description: item.officialVerifyNote,
                      filenameSlug: `chung-chi-${item.id}`,
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#CBD5E1] rounded-md text-[#334155] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Nhắc lịch (.ics)
                </button>
                <button
                  type="button"
                  onClick={() => onFilterPortalKeyword(item.name.split(' ')[0])}
                  className="font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
                >
                  Khóa ôn tập →
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
