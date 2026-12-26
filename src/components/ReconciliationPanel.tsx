import { AlertTriangle, CheckCircle2, Clock, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type {
  CatalogLoadState,
  CourseProgram,
  Institution,
} from '../types/education';
import { buildReconciliationSnapshot } from '../utils/catalogCounting';

interface ReconciliationPanelProps {
  source: 'firestore' | 'editorial_seed' | 'mixed';
  catalogLoadState: CatalogLoadState;
  courses: CourseProgram[];
  institutions: Institution[];
  loadedCount: number;
  hasMoreCourses: boolean;
  clockSource?: 'server' | 'device';
  nowUtcIso?: string;
  onRefresh: () => void;
}

const EXCLUSION_LABELS: Record<string, { vi: string; en: string }> = {
  missing_approval: { vi: 'Thiếu trạng thái duyệt', en: 'Missing approval status' },
  missing_window: { vi: 'Thiếu / chưa xác nhận hạn tuyển', en: 'Missing / unconfirmed window' },
  draft_or_pending: { vi: 'Nháp / chờ duyệt', en: 'Draft / pending review' },
  rejected_or_flagged: { vi: 'Từ chối / gắn cờ', en: 'Rejected / flagged' },
  demo: { vi: 'Bản ghi thử nghiệm / biên tập tĩnh', en: 'Demo / static editorial seed' },
  deleted: { vi: 'Đã xóa mềm', en: 'Soft-deleted' },
  hidden: { vi: 'Đang ẩn', en: 'Hidden' },
  paused: { vi: 'Tạm dừng tuyển', en: 'Enrollment paused' },
  inactive_institution: { vi: 'Đơn vị ngừng hoạt động', en: 'Inactive institution' },
  not_yet_open: { vi: 'Chưa đến ngày mở', en: 'Not yet open' },
  expired: { vi: 'Hết hạn tuyển sinh', en: 'Enrollment expired' },
  full: { vi: 'Đã đủ chỉ tiêu', en: 'At full capacity' },
};

export default function ReconciliationPanel({
  source,
  catalogLoadState,
  courses,
  institutions,
  loadedCount,
  hasMoreCourses,
  clockSource = 'device',
  nowUtcIso,
  onRefresh,
}: ReconciliationPanelProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [selectedReason, setSelectedReason] = useState<string>('matching');

  const snapshot = useMemo(
    () => buildReconciliationSnapshot(source, courses, institutions, nowUtcIso),
    [source, courses, institutions, nowUtcIso]
  );

  const { metrics } = snapshot;
  const drilldownExcluded = useMemo(
    () =>
      selectedReason === 'matching'
        ? []
        : snapshot.excludedRows.filter((r) => r.reason === selectedReason),
    [snapshot.excludedRows, selectedReason]
  );

  const reasonEntries = [
    { key: 'missing_approval', val: metrics.excluded.missingApproval },
    { key: 'missing_window', val: metrics.excluded.missingWindow },
    { key: 'draft_or_pending', val: metrics.excluded.draftOrPending },
    { key: 'rejected_or_flagged', val: metrics.excluded.rejectedOrFlagged },
    { key: 'demo', val: metrics.excluded.demo },
    { key: 'deleted', val: metrics.excluded.deleted },
    { key: 'hidden', val: metrics.excluded.hidden },
    { key: 'paused', val: metrics.excluded.paused },
    { key: 'inactive_institution', val: metrics.excluded.inactiveInstitution },
    { key: 'not_yet_open', val: metrics.excluded.notYetOpen },
    { key: 'expired', val: metrics.excluded.expired },
    { key: 'full', val: metrics.excluded.full },
  ];

  const stats = [
    { label: isEn ? 'Recruiting institutions' : 'Đơn vị đang tuyển', value: metrics.recruitingInstitutionsCount },
    { label: isEn ? 'Verified institutions' : 'Đơn vị đã xác minh', value: metrics.verifiedInstitutionsCount },
    { label: isEn ? 'Recruiting programs' : 'Chương trình đang tuyển', value: metrics.recruitingProgramsCount },
    { label: isEn ? 'Open cohorts' : 'Đợt tuyển sinh đang mở', value: metrics.openCohortsCount },
    { label: isEn ? 'Open classes' : 'Lớp đang mở', value: metrics.openClassesCount },
    { label: isEn ? 'Campuses / branches' : 'Cơ sở / chi nhánh', value: metrics.branchesCount },
    { label: isEn ? 'Waitlist cohorts' : 'Đợt danh sách chờ', value: metrics.waitlistCohortsCount },
    { label: isEn ? 'Legacy unmapped items' : 'Tin cũ chưa tách đợt', value: metrics.legacyUnmappedPostingsCount },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#0F172A]">
            {isEn ? 'Live Data Reconciliation' : 'Đối soát số liệu thực'}
          </h2>
          <p className="text-xs text-[#64748B] mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>
              {isEn ? 'Source:' : 'Nguồn:'} <strong className="text-[#0F172A]">{source}</strong>
            </span>
            <span>
              · {isEn ? 'Timezone:' : 'Múi giờ:'}{' '}
              <strong className="text-[#0F172A]">{metrics.timezone}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              · <Clock className="w-3 h-3" /> {isEn ? 'Clock:' : 'Giờ đối soát:'}{' '}
              <strong className={clockSource === 'server' ? 'text-[#166534]' : 'text-[#92400E]'}>
                {clockSource === 'server'
                  ? isEn
                    ? 'server'
                    : 'máy chủ'
                  : isEn
                  ? 'device (unsynced)'
                  : 'thiết bị (chưa đồng bộ máy chủ)'}
              </strong>
            </span>
            <span className="font-mono tabular-nums">{snapshot.snapshotAtIso}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B3B8C] border border-[#CBD5E1] rounded hover:bg-[#F8FAFC] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {isEn ? 'Refresh reconciliation' : 'Làm mới đối soát'}
        </button>
      </div>

      {source !== 'firestore' || catalogLoadState === 'error' ? (
        <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg flex items-start gap-2.5 text-xs text-[#92400E]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>
              {isEn
                ? 'Production counts are not yet verified.'
                : 'Chưa xác minh số lượng dữ liệu thật.'}
            </strong>{' '}
            {catalogLoadState === 'error'
              ? isEn
                ? 'Firestore connection failed, so live counts cannot be confirmed.'
                : 'Kết nối Firestore đang lỗi nên không thể xác nhận số liệu trực tiếp.'
              : isEn
              ? 'Currently reading static editorial reference data (or mixed sources), not full live Firestore records.'
              : 'Dữ liệu hiện đang đọc từ danh mục biên tập tĩnh (hoặc kết hợp), chưa phải toàn bộ bản ghi Firestore trực tiếp.'}
          </div>
        </div>
      ) : (
        <div className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg flex items-start gap-2.5 text-xs text-[#166534]">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            {isEn ? 'Loaded' : 'Đã tải'} <strong>{loadedCount}</strong>{' '}
            {isEn ? 'record(s) from Firestore' : 'bản ghi từ Firestore'}
            {hasMoreCourses
              ? isEn
                ? ' (more pages available).'
                : ' (vẫn còn trang tiếp theo — chưa quét hết danh mục).'
              : isEn
              ? ' (all queried records loaded).'
              : ' (đã đọc hết truy vấn hiện tại).'}
          </div>
        </div>
      )}

      <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3">
        <strong>{isEn ? 'Counting rule:' : 'Tiêu chí tính:'}</strong> {snapshot.criteriaSummary}
      </p>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
        {stats.map((stat) => (
          <div key={stat.label} className="p-3 bg-white border border-[#E2E8F0] rounded-lg">
            <dt className="text-[#64748B]">{stat.label}</dt>
            <dd className="font-mono text-xl font-bold text-[#0F172A] mt-1">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-lg p-3.5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
              {isEn ? 'Excluded records' : 'Bản ghi bị loại trừ'} ({snapshot.excludedRows.length})
            </h3>
            {selectedReason !== 'matching' && (
              <button
                type="button"
                onClick={() => setSelectedReason('matching')}
                className="text-[11px] font-semibold text-[#0B3B8C] hover:underline cursor-pointer"
              >
                {isEn ? 'View matching' : 'Xem khớp'} ({snapshot.matchingRows.length})
              </button>
            )}
          </div>
          <dl className="space-y-1 text-xs tabular-nums">
            {reasonEntries.map((item) => {
              const labelObj = EXCLUSION_LABELS[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSelectedReason(item.key)}
                  className={`w-full flex items-center justify-between px-2 py-1 rounded text-left cursor-pointer transition-colors ${
                    selectedReason === item.key
                      ? 'bg-[#EFF6FF] text-[#0B3B8C] font-semibold'
                      : 'hover:bg-[#F8FAFC] text-[#475569]'
                  }`}
                >
                  <dt>{isEn ? labelObj.en : labelObj.vi}</dt>
                  <dd className="font-mono font-semibold text-[#0F172A]">{item.val}</dd>
                </button>
              );
            })}
          </dl>
        </div>

        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-lg p-3.5 overflow-x-auto">
          {selectedReason === 'matching' ? (
            <>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2">
                {isEn ? 'Matching records' : 'Bản ghi khớp tiêu chí'} ({snapshot.matchingRows.length})
              </h3>
              {snapshot.matchingRows.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  {isEn
                    ? 'No records currently qualify for official open enrollment. Select an exclusion reason on the left to inspect details.'
                    : 'Không có bản ghi nào đủ điều kiện mở tuyển chính thức ở thời điểm đối soát này. Nhấn một lý do loại trừ ở cột trái để kiểm tra chi tiết.'}
                </p>
              ) : (
                <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'ID' : 'Mã'}</th>
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'Program' : 'Chương trình / Tin'}</th>
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'Source' : 'Nguồn'}</th>
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'Window' : 'Khung mở'}</th>
                      <th className="py-1.5 font-semibold">{isEn ? 'Capacity' : 'Chỉ tiêu'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                    {snapshot.matchingRows.slice(0, 30).map((row) => (
                      <tr key={row.id}>
                        <td className="py-1.5 pr-2 font-mono text-[11px] text-[#0B3B8C]">{row.id}</td>
                        <td className="py-1.5 pr-2 text-[#0F172A] max-w-[210px] truncate">
                          {row.title}
                          {!row.mapped ? (
                            <span className="ml-1 text-[10px] text-[#94A3B8]">
                              {isEn ? '(legacy)' : '(tin cũ)'}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-1.5 pr-2 font-mono text-[11px]">{row.dataSource}</td>
                        <td className="py-1.5 pr-2 text-[#475569]">{row.openWindowLabel}</td>
                        <td className="py-1.5 font-medium">{row.seatsLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2">
                {isEn ? 'Excluded detail:' : 'Chi tiết bị loại:'}{' '}
                {EXCLUSION_LABELS[selectedReason]
                  ? isEn
                    ? EXCLUSION_LABELS[selectedReason].en
                    : EXCLUSION_LABELS[selectedReason].vi
                  : selectedReason}{' '}
                ({drilldownExcluded.length})
              </h3>
              {drilldownExcluded.length === 0 ? (
                <p className="text-xs text-[#64748B] py-6 text-center">
                  {isEn ? 'No records under this reason.' : 'Không có bản ghi nào thuộc lý do này.'}
                </p>
              ) : (
                <table className="w-full text-left text-xs border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'ID' : 'Mã'}</th>
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'Program' : 'Tên chương trình'}</th>
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'Institution' : 'Đơn vị'}</th>
                      <th className="py-1.5 pr-2 font-semibold">{isEn ? 'Source' : 'Nguồn'}</th>
                      <th className="py-1.5 font-semibold">{isEn ? 'Window' : 'Khung hạn'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
                    {drilldownExcluded.slice(0, 40).map((row) => (
                      <tr key={row.id}>
                        <td className="py-1.5 pr-2 font-mono text-[11px] text-[#B91C1C]">{row.id}</td>
                        <td className="py-1.5 pr-2 text-[#0F172A] max-w-[220px] truncate">{row.title}</td>
                        <td className="py-1.5 pr-2 font-mono text-[11px]">{row.institutionId}</td>
                        <td className="py-1.5 pr-2 font-mono text-[11px]">{row.dataSource}</td>
                        <td className="py-1.5 text-[#475569]">{row.openWindowLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
