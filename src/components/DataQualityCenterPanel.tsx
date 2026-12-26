import { AlertTriangle, CheckCircle2, Database, FileSpreadsheet, History, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { CourseProgram, Institution } from '../types/education';
import type { CsvImportPreviewRow, DataGovernanceStatus } from '../types/v8Types';
import { readScopedStorage, writeScopedStorage } from '../utils/accountStorage';
import {
  buildDataQualityReport,
  countUniqueEligibilityStats,
  createImportDryRunSnapshot,
  parseDelimitedImportText,
  parseJsonImportText,
  validateAndDetectCsvDuplicates,
  type ImportDryRunSnapshot,
} from '../utils/dataQuality';
import { getTodayVnIsoDate } from '../utils/vnDateTime';

const DRY_RUN_HISTORY_BASE_KEY = 'hha_cms_import_dryrun_history_v2';

interface DataQualityCenterPanelProps {
  courses: CourseProgram[];
  institutions: Institution[];
  userUid?: string | null;
  tenantId?: string | null;
}

const STATUS_LABELS: Record<DataGovernanceStatus, string> = {
  reference: 'Reference (Tham khảo)',
  draft: 'Draft (Bản nháp)',
  pending_verification: 'Pending Verification',
  verified: 'Verified (Đã xác minh)',
  published: 'Published (Đang mở)',
  expired: 'Expired (Hết hạn)',
  archived: 'Archived (Lưu trữ)',
};

const DEFAULT_CSV_SAMPLE =
  'title,institutionId,tuitionVnd,startDate\nKhóa học Pha chế Cơ bản,hha_demo_01,6500000,2027-01-15\nKhóa học Pha chế Cơ bản,hha_demo_01,6500000,2027-01-15';

const DEFAULT_JSON_SAMPLE = JSON.stringify(
  [
    {
      title: 'Kỹ thuật Điện lạnh Dân dụng (Dry-Run)',
      institutionId: 'hha_demo_01',
      tuitionVnd: 8500000,
      startDate: '2027-02-10',
      officialSourceUrl: 'https://example.edu.vn/chuong-trinh-dien-lanh',
    },
  ],
  null,
  2
);

function buildScopeToken(userUid?: string | null, tenantId?: string | null): string | null {
  if (!userUid || !userUid.trim()) return null;
  const cleanUid = userUid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanTenant = (tenantId || 'platform').trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'platform';
  if (!cleanUid) return null;
  return `${cleanUid}__tenant__${cleanTenant}`;
}

export default function DataQualityCenterPanel({
  courses,
  institutions,
  userUid = null,
  tenantId = 'platform',
}: DataQualityCenterPanelProps) {
  const todayIso = getTodayVnIsoDate();
  const report = useMemo(
    () => buildDataQualityReport(courses, institutions, todayIso),
    [courses, institutions, todayIso]
  );

  const eligibilityStats = useMemo(
    () => countUniqueEligibilityStats(courses, institutions, todayIso, Date.now()),
    [courses, institutions, todayIso]
  );

  const scopeToken = useMemo(() => buildScopeToken(userUid, tenantId), [userUid, tenantId]);

  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importText, setImportText] = useState(DEFAULT_CSV_SAMPLE);
  const [titleCol, setTitleCol] = useState('title');
  const [institutionCol, setInstitutionCol] = useState('institutionId');
  const [tuitionCol, setTuitionCol] = useState('tuitionVnd');
  const [startDateCol, setStartDateCol] = useState('startDate');
  const [snapshots, setSnapshots] = useState<ImportDryRunSnapshot[]>([]);

  useEffect(() => {
    if (!scopeToken || typeof window === 'undefined') {
      setSnapshots([]);
      return;
    }
    const loaded = readScopedStorage<ImportDryRunSnapshot[]>(
      window.localStorage,
      DRY_RUN_HISTORY_BASE_KEY,
      scopeToken,
      []
    );
    setSnapshots(Array.isArray(loaded) ? loaded.slice(0, 20) : []);
  }, [scopeToken]);

  const parsed = useMemo(() => {
    if (importFormat === 'json') return parseJsonImportText(importText);
    return { ...parseDelimitedImportText(importText), error: undefined };
  }, [importFormat, importText]);

  const previewRows: CsvImportPreviewRow[] = useMemo(
    () =>
      validateAndDetectCsvDuplicates(
        parsed.rows,
        { titleCol, institutionCol, tuitionCol, startDateCol },
        courses
      ),
    [parsed.rows, titleCol, institutionCol, tuitionCol, startDateCol, courses]
  );

  const invalidCount = previewRows.filter((r) => r.issues.length > 0).length;

  const handleSwitchFormat = (next: 'csv' | 'json') => {
    if (next === importFormat) return;
    setImportFormat(next);
    setImportText(next === 'json' ? DEFAULT_JSON_SAMPLE : DEFAULT_CSV_SAMPLE);
  };

  const handleSaveSnapshot = () => {
    if (previewRows.length === 0 || !scopeToken || typeof window === 'undefined') return;
    const snap = createImportDryRunSnapshot(importFormat, previewRows, importText);
    setSnapshots((prev) => {
      const next = [snap, ...prev].slice(0, 20);
      writeScopedStorage(window.localStorage, DRY_RUN_HISTORY_BASE_KEY, scopeToken, next);
      return next;
    });
  };

  const handleRollbackSnapshot = (snap: ImportDryRunSnapshot) => {
    setImportFormat(snap.format);
    setImportText(snap.rawPayload);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E1DA] pb-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
              <Database className="w-5 h-5 text-[#0B3B8C]" />
              Real Data Engine &amp; Data Quality Center (V9.2)
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Rà soát {report.totalCourses} khóa học &amp; {report.totalInstitutions} đơn vị theo 7 trạng thái quản trị. Có URL nguồn KHÔNG tự động xác minh bản ghi.
            </p>
          </div>
          <span className="font-mono text-sm font-bold text-[#0B3B8C]">
            Độ đầy đủ dữ liệu: {report.completenessPct}%
          </span>
        </div>

        {/* Strict 3-tier eligibility distinction */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-sky-200 bg-sky-50 text-sky-950">
            <div className="font-semibold">1. Verified Provider (Đơn vị duy nhất)</div>
            <div className="font-mono text-lg font-bold mt-0.5">{eligibilityStats.verifiedProviderCount}</div>
            <div className="text-[11px] opacity-80">Đếm theo institutionId duy nhất · Không đồng nghĩa Verified Course</div>
          </div>
          <div className="p-3 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-950">
            <div className="font-semibold">2. Verified Course</div>
            <div className="font-mono text-lg font-bold mt-0.5">{eligibilityStats.verifiedCourseCount}</div>
            <div className="text-[11px] opacity-80">Không đồng nghĩa Open Enrollment</div>
          </div>
          <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-950">
            <div className="font-semibold">3. Open Enrollment (Đủ điều kiện tuyển sinh)</div>
            <div className="font-mono text-lg font-bold mt-0.5">{eligibilityStats.openEnrollmentCount}</div>
            <div className="text-[11px] opacity-80">Phải đạt cả 1 + 2 + còn hạn &amp; không tạm dừng</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
          {(Object.keys(STATUS_LABELS) as DataGovernanceStatus[]).map((st) => (
            <div key={st} className="p-2.5 rounded-lg border border-[#E4E1DA] bg-[#FAF9F6]">
              <div className="text-[11px] text-[#57534E]">{STATUS_LABELS[st]}</div>
              <div className="font-mono text-lg font-bold text-[#18181B] mt-0.5">
                {report.byStatus[st]}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pt-1">
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            Thiếu học phí rõ: <strong>{report.missingTuitionCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            Thiếu ngày khai giảng: <strong>{report.missingStartDateCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            Thiếu tên chứng chỉ: <strong>{report.missingCertificateCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            Chưa xác nhận hạn tuyển: <strong>{report.missingVerifiedWindowCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            Cơ sở chưa xác minh: <strong>{report.unverifiedInstitutionsCount}</strong>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-base font-bold text-[#18181B] flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#0B3B8C]" />
            Kiểm tra &amp; ánh xạ CSV / Excel TSV / JSON (Dry-Run Import)
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchFormat('csv')}
              className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                importFormat === 'csv' ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]' : 'bg-white border-[#CBD5E1] text-[#334155]'
              }`}
            >
              CSV / Excel TSV
            </button>
            <button
              type="button"
              onClick={() => handleSwitchFormat('json')}
              className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                importFormat === 'json' ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]' : 'bg-white border-[#CBD5E1] text-[#334155]'
              }`}
            >
              JSON
            </button>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-900">
              Không tự ghi production
            </span>
          </div>
        </div>

        <textarea
          rows={5}
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          className="w-full p-3 border border-[#CBD5E1] rounded-lg font-mono text-xs"
          placeholder={
            importFormat === 'json'
              ? 'Dán mảng JSON [{ "title": "...", "institutionId": "...", ... }]...'
              : 'Dán dữ liệu CSV hoặc TSV (Excel copy/paste) để kiểm tra trước khi nhập...'
          }
        />

        {parsed.error && (
          <div className="p-2.5 text-xs rounded border border-red-200 bg-red-50 text-red-700">
            {parsed.error}
          </div>
        )}

        {parsed.headers.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="block">Cột tên khóa
              <select value={titleCol} onChange={(e) => setTitleCol(e.target.value)} className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white">
                {parsed.headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </label>
            <label className="block">Cột đơn vị
              <select value={institutionCol} onChange={(e) => setInstitutionCol(e.target.value)} className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white">
                {parsed.headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </label>
            <label className="block">Cột học phí
              <select value={tuitionCol} onChange={(e) => setTuitionCol(e.target.value)} className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white">
                {parsed.headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </label>
            <label className="block">Cột khai giảng
              <select value={startDateCol} onChange={(e) => setStartDateCol(e.target.value)} className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white">
                {parsed.headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <div>
            Phát hiện <strong>{previewRows.length}</strong> dòng ·{' '}
            <strong className={invalidCount > 0 ? 'text-[#DC2626]' : 'text-emerald-700'}>
              {invalidCount} dòng có cảnh báo / trùng lặp
            </strong>
          </div>
          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={previewRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#0B3B8C] text-[#0B3B8C] hover:bg-blue-50 cursor-pointer disabled:opacity-50"
          >
            <History className="w-3.5 h-3.5" />
            Lưu bản chụp phiên bản (Dry-Run)
          </button>
        </div>

        <div className="overflow-x-auto border border-[#E4E1DA] rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF9F6] border-b border-[#E4E1DA]">
              <tr>
                <th className="p-2">#</th>
                <th className="p-2">Khóa học</th>
                <th className="p-2">Đơn vị</th>
                <th className="p-2">Học phí</th>
                <th className="p-2">Khai giảng</th>
                <th className="p-2">Kết quả kiểm tra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {previewRows.slice(0, 20).map((row) => (
                <tr key={row.rowIndex}>
                  <td className="p-2 font-mono">{row.rowIndex}</td>
                  <td className="p-2 font-medium">{row.mappedTitle || '—'}</td>
                  <td className="p-2 font-mono">{row.mappedInstitution || '—'}</td>
                  <td className="p-2 font-mono">{row.mappedTuition || '—'}</td>
                  <td className="p-2 font-mono">{row.mappedStartDate || '—'}</td>
                  <td className="p-2">
                    {row.issues.length === 0 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Hợp lệ (chờ duyệt thủ công)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#DC2626]">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {row.issues.join('; ')}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {snapshots.length > 0 && (
          <div className="border-t border-[#E4E1DA] pt-3 space-y-2">
            <h4 className="text-xs font-semibold text-[#18181B] flex items-center gap-1.5">
              <History className="w-3.5 h-3.5" /> Lịch sử phiên bản Dry-Run &amp; Rollback cục bộ ({snapshots.length})
            </h4>
            <ul className="divide-y divide-[#E4E1DA] text-xs">
              {snapshots.map((snap) => (
                <li key={snap.versionId} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-[#0B3B8C]">{snap.versionId}</span>{' '}
                    <span className="uppercase text-[10px] px-1.5 py-0.5 border border-[#CBD5E1] rounded">{snap.format}</span>{' '}
                    · {snap.validCount}/{snap.rowCount} dòng hợp lệ ·{' '}
                    <span className="text-[#64748B]">{new Date(snap.createdAtIso).toLocaleTimeString('vi-VN')}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRollbackSnapshot(snap)}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-[#CBD5E1] rounded hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Rollback bản nháp
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
