import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type { CourseProgram, Institution } from '../types/education';
import { evaluateInstitutionTrust } from '../utils/dataQuality';

interface TrustCenterPanelProps {
  institutions: Institution[];
  courses: CourseProgram[];
}

export default function TrustCenterPanel({ institutions, courses }: TrustCenterPanelProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [selectedId, setSelectedId] = useState(institutions[0]?.id || '');
  const selected = institutions.find((i) => i.id === selectedId) || institutions[0];

  const evaluation = useMemo(() => {
    if (!selected) return null;
    const instCourses = courses.filter((c) => c.institutionId === selected.id);
    return evaluateInstitutionTrust(selected, instCourses, 0);
  }, [selected, courses]);

  return (
    <section className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#E4E1DA] pb-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0B3B8C]" />
            {isEn
              ? 'Education Trust Center — Transparent Scoring'
              : 'Trung tâm Minh bạch Giáo dục — Phương pháp đánh giá'}
          </h2>
          <p className="text-xs text-[#57534E] mt-0.5">
            {isEn
              ? 'Verification status is never sold. Paid partner plans do NOT increase trust scores.'
              : 'Không bán trạng thái xác minh. Gói trả phí đối tác KHÔNG làm tăng điểm uy tín.'}
          </p>
        </div>
        {institutions.length > 0 && (
          <select
            value={selected?.id || ''}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label={isEn ? 'Select training institution' : 'Chọn đơn vị đào tạo'}
            className="h-9 px-3 border border-[#CBD5E1] rounded-lg text-xs bg-white max-w-xs"
          >
            {institutions.slice(0, 80).map((i) => (
              <option key={i.id} value={i.id}>
                {i.shortName}{' '}
                {i.verified
                  ? isEn
                    ? '(Verified)'
                    : '(Đã xác minh)'
                  : isEn
                  ? '(Unverified)'
                  : '(Chưa xác minh)'}
              </option>
            ))}
          </select>
        )}
      </div>

      {!selected || !evaluation ? (
        <p className="text-xs text-[#64748B]">
          {isEn
            ? 'No training institution data available to evaluate.'
            : 'Chưa có dữ liệu đơn vị đào tạo để đánh giá.'}
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg bg-[#FAF9F6] border border-[#E4E1DA]">
            <div>
              <div className="font-bold text-sm text-[#18181B]">{selected.name}</div>
              <div className="text-xs text-[#57534E]">
                {selected.address} · {isEn ? 'Hotline:' : 'Đường dây nóng:'}{' '}
                {selected.hotline || (isEn ? 'Not updated' : 'Chưa cập nhật')}
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-2xl font-bold text-[#0B3B8C]">
                {evaluation.scorePct}/100
              </div>
              <div className="text-[11px] text-[#64748B]">
                {isEn ? 'Data transparency score' : 'Điểm minh bạch dữ liệu'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {evaluation.criteria.map((c) => (
              <div
                key={c.key}
                className={`p-3 rounded-lg border flex items-start gap-2 ${
                  c.passed
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-white border-[#E4E1DA] text-[#44403C]'
                }`}
              >
                {c.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold">
                    {c.label}{' '}
                    <span className="font-mono text-[11px] text-[#64748B]">
                      ({c.weight} {isEn ? 'pts' : 'điểm'})
                    </span>
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">{c.note}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
