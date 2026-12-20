import { AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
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
  onRefresh: () => void;
}

const EXCLUSION_LABELS: Record<string, string> = {
  draft_or_pending: 'Nháp / chờ duyệt',
  rejected_or_flagged: 'Từ chối / gắn cờ',
  demo: 'Bản ghi demo',
  deleted: 'Đã xóa mềm',
  hidden: 'Đang ẩn',
  paused: 'Tạm dừng tuyển',
  inactive_institution: 'Đơn vị ngừng hoạt động',
  not_yet_open: 'Chưa đến ngày mở',
  expired: 'Hết hạn tuyển sinh',
  full: 'Đã đủ chỉ tiêu',
};

export default function ReconciliationPanel({
  source,
  catalogLoadState,
  courses,
  institutions,
  loadedCount,
  hasMoreCourses,
  onRefresh,
}: ReconciliationPanelProps) {
  const snapshot = useMemo(
    () => buildReconciliationSnapshot(source, courses, institutions),
    [source, courses, institutions]
  );

  const { metrics } = snapshot;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#0F172A]">
            Đối soát số liệu thực (Reconciliation)
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Nguồn: <strong className="text-[#0F172A]">{source}</strong> · Múi giờ chuẩn:{' '}
            <strong className="text-[#0F172A]">{metrics.timezone}</strong> · Thời điểm chụp:{' '}
            <span className="font-mono tabular-nums">{snapshot.snapshotAtIso}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B3B8C] border border-[#CBD5E1] rounded hover:bg-[#F8FAFC] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Làm mới đối soát
        </button>
      </div>

      {source !== 'firestore' || catalogLoadState === 'error' ? (
        <div className="p-3.5 bg-[#FFFBEB] border border-[#FDE68A] rounded-lg flex items-start gap-2.5 text-xs text-[#92400E]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Chưa xác minh số lượng production.</strong>{' '}
            {catalogLoadState === 'error'
              ? 'Kết nối Firestore đang lỗi nên không thể xác nhận số liệu live.'
              : 'Dữ liệu hiện đang đọc từ danh mục biên tập tĩnh (hoặc kết hợp), chưa phải toàn bộ bản ghi Firestore live.'}
          </div>
        </div>
      ) : (
        <div className="p-3.5 bg-[#F0FDF4] border border-[#BBF7D0] rounded-lg flex items-start gap-2.5 text-xs text-[#166534]">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            Đã tải <strong>{loadedCount}</strong> bản ghi từ Firestore
            {hasMoreCourses ? ' (vẫn còn trang tiếp theo — chưa quét hết catalog).' : ' (đã đọc hết truy vấn hiện tại).'}
          </div>
        </div>
      )}

      <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3">
        <strong>Tiêu chí tính:</strong> {snapshot.criteriaSummary}
      </p>

      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
        {[
          { label: 'Đơn vị đang tuyển', value: metrics.recruitingInstitutionsCount },
          { label: 'Đơn vị đã xác minh', value: metrics.verifiedInstitutionsCount },
          { label: 'Chương trình đang tuyển', value: metrics.recruitingProgramsCount },
          { label: 'Đợt tuyển sinh đang mở', value: metrics.openCohortsCount },
          { label: 'Lớp đang mở', value: metrics.openClassesCount },
          { label: 'Cơ sở / chi nhánh', value: metrics.branchesCount },
          { label: 'Đợt danh sách chờ', value: metrics.waitlistCohortsCount },
          { label: 'Tin cũ chưa tách đợt', value: metrics.legacyUnmappedPostingsCount },
        ].map((stat) => (
          <div key={stat.label} className="p-3 bg-white border border-[#E2E8F0] rounded-lg">
            <dt className="text-[#64748B]">{stat.label}</dt>
            <dd className="font-mono text-xl font-bold text-[#0F172A] mt-1">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-lg p-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2">
            Bản ghi bị loại trừ ({snapshot.excludedRows.length})
          </h3>
          <dl className="space-y-1.5 text-xs tabular-nums">
            {Object.entries({
              'Nháp / chờ duyệt': metrics.excluded.draftOrPending,
              'Từ chối / gắn cờ': metrics.excluded.rejectedOrFlagged,
              'Demo': metrics.excluded.demo,
              'Đã xóa': metrics.excluded.deleted,
              'Đang ẩn': metrics.excluded.hidden,
              'Tạm dừng': metrics.excluded.paused,
              'Đơn vị ngừng': metrics.excluded.inactiveInstitution,
              'Chưa mở': metrics.excluded.notYetOpen,
              'Hết hạn': metrics.excluded.expired,
              'Đủ chỉ tiêu': metrics.excluded.full,
            }).map(([k, v]) => (
              <div key={k} className="flex items-center justify-between border-b border-[#F1F5F9] pb-1 last:border-b-0">
                <dt className="text-[#475569]">{k}</dt>
                <dd className="font-mono font-semibold text-[#0F172A]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-8 bg-white border border-[#E2E8F0] rounded-lg p-3.5 overflow-x-auto">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] mb-2">
            Mẫu bản ghi khớp tiêu chí ({snapshot.matchingRows.length} dòng)
          </h3>
          <table className="w-full text-left text-xs border-collapse min-w-[540px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                <th className="py-1.5 pr-2 font-semibold">Mã</th>
                <th className="py-1.5 pr-2 font-semibold">Chương trình / Tin</th>
                <th className="py-1.5 pr-2 font-semibold">Đơn vị</th>
                <th className="py-1.5 pr-2 font-semibold">Khung mở</th>
                <th className="py-1.5 font-semibold">Chỉ tiêu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] tabular-nums">
              {snapshot.matchingRows.slice(0, 25).map((row) => (
                <tr key={row.id}>
                  <td className="py-1.5 pr-2 font-mono text-[11px] text-[#0B3B8C]">{row.id}</td>
                  <td className="py-1.5 pr-2 text-[#0F172A] max-w-[210px] truncate">
                    {row.title}
                    {!row.mapped ? (
                      <span className="ml-1 text-[10px] text-[#94A3B8]">(tin tuyển sinh)</span>
                    ) : null}
                  </td>
                  <td className="py-1.5 pr-2 font-mono text-[11px]">{row.institutionId}</td>
                  <td className="py-1.5 pr-2 text-[#475569]">{row.openWindowLabel}</td>
                  <td className="py-1.5 font-medium">{row.seatsLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {snapshot.excludedRows.length > 0 && (
            <div className="mt-3 pt-2 border-t border-[#E2E8F0] text-[11px] text-[#64748B]">
              <strong>Ví dụ bị loại:</strong>{' '}
              {snapshot.excludedRows
                .slice(0, 5)
                .map((r) => `${r.id} (${EXCLUSION_LABELS[r.reason] || r.reason})`)
                .join(' · ')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
