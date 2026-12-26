import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  History,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { CourseProgram, Institution } from '../types/education';
import type { CsvImportPreviewRow, DataGovernanceStatus } from '../types/v8Types';
import { EDUCATION_ECOSYSTEM_CATEGORIES } from '../data/v6EcosystemData';
import { useLanguage } from '../i18n/LanguageContext';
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
import {
  buildMasterDataCompletenessReport,
  exportMasterDataCsv,
  normalizeCourseMetadata,
} from '../utils/masterDataLocalization';
import { getTodayVnIsoDate } from '../utils/vnDateTime';

const DRY_RUN_HISTORY_BASE_KEY = 'hha_cms_import_dryrun_history_v2';

interface DataQualityCenterPanelProps {
  courses: CourseProgram[];
  institutions: Institution[];
  userUid?: string | null;
  tenantId?: string | null;
}

const STATUS_LABELS: Record<DataGovernanceStatus, { vi: string; en: string }> = {
  reference: { vi: 'Tham khảo', en: 'Reference' },
  draft: { vi: 'Bản nháp', en: 'Draft' },
  pending_verification: { vi: 'Chờ xác minh', en: 'Pending Verification' },
  verified: { vi: 'Đã xác minh', en: 'Verified' },
  published: { vi: 'Đang mở', en: 'Published' },
  expired: { vi: 'Hết hạn', en: 'Expired' },
  archived: { vi: 'Lưu trữ', en: 'Archived' },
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
  const cleanTenant =
    (tenantId || 'platform').trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'platform';
  if (!cleanUid) return null;
  return `${cleanUid}__tenant__${cleanTenant}`;
}

export default function DataQualityCenterPanel({
  courses,
  institutions,
  userUid = null,
  tenantId = 'platform',
}: DataQualityCenterPanelProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const todayIso = getTodayVnIsoDate();

  const report = useMemo(
    () => buildDataQualityReport(courses, institutions, todayIso),
    [courses, institutions, todayIso]
  );

  const eligibilityStats = useMemo(
    () => countUniqueEligibilityStats(courses, institutions, todayIso, Date.now()),
    [courses, institutions, todayIso]
  );

  const completeness = useMemo(
    () =>
      buildMasterDataCompletenessReport(
        courses,
        institutions,
        EDUCATION_ECOSYSTEM_CATEGORIES
      ),
    [courses, institutions]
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

  const handleExportMasterCsv = () => {
    const csv = exportMasterDataCsv(courses, institutions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hochanh-master-data-${todayIso}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMasterJson = () => {
    const payload = {
      exportedAtIso: new Date().toISOString(),
      release: 'v15.0.0-rc1',
      completeness,
      courses: courses.map(normalizeCourseMetadata),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hochanh-master-data-${todayIso}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E1DA] pb-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
              <Database className="w-5 h-5 text-[#0B3B8C]" />
              {isEn
                ? 'Master Data & Quality Center (v15.0.0-rc1)'
                : 'Trung tâm Dữ liệu Gốc & Chất lượng (v15.0.0-rc1)'}
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              {isEn
                ? `Auditing ${report.totalCourses} courses & ${report.totalInstitutions} institutions across 7 governance statuses and 4 tiers. Having a source URL does NOT automatically verify a record.`
                : `Rà soát ${report.totalCourses} khóa học & ${report.totalInstitutions} đơn vị theo 7 trạng thái quản trị và 4 cấp dữ liệu. Có URL nguồn KHÔNG tự động xác minh bản ghi.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[#0B3B8C] mr-1">
              {isEn
                ? `Completeness: ${report.completenessPct}% · EN: ${completeness.englishCoveragePct}%`
                : `Độ đầy đủ: ${report.completenessPct}% · Dịch EN: ${completeness.englishCoveragePct}%`}
            </span>
            <button
              type="button"
              onClick={handleExportMasterCsv}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded border border-[#0B3B8C] text-[#0B3B8C] hover:bg-blue-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={handleExportMasterJson}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded bg-[#0B3B8C] text-white hover:bg-[#082C69] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> JSON
            </button>
          </div>
        </div>

        {/* Strict 4-tier classification (DEMO / REFERENCE / VERIFIED / ARCHIVED) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
          {(['VERIFIED', 'REFERENCE', 'DEMO', 'ARCHIVED'] as const).map((tier) => (
            <div key={tier} className="p-2.5 rounded-lg border border-[#E4E1DA] bg-[#FAF9F6]">
              <div className="font-mono text-[11px] font-bold text-[#0B3B8C]">{tier}</div>
              <div className="mt-0.5 text-[#18181B]">
                {isEn ? 'Courses' : 'Khóa'}: <strong>{completeness.courseTiers[tier]}</strong> ·{' '}
                {isEn ? 'Inst.' : 'Đơn vị'}: <strong>{completeness.institutionTiers[tier]}</strong>
              </div>
            </div>
          ))}
        </div>

        {/* Strict 3-tier eligibility distinction */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-sky-200 bg-sky-50 text-sky-950">
            <div className="font-semibold">
              {isEn ? '1. Verified Provider (Unique)' : '1. Đơn vị đã xác minh (Duy nhất)'}
            </div>
            <div className="font-mono text-lg font-bold mt-0.5">
              {eligibilityStats.verifiedProviderCount}
            </div>
            <div className="text-[11px] opacity-80">
              {isEn
                ? 'Counted by unique institutionId · Separate from verified courses'
                : 'Đếm theo institutionId duy nhất · Không đồng nghĩa khóa đã xác minh'}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-950">
            <div className="font-semibold">
              {isEn ? '2. Verified Course' : '2. Khóa học đã xác minh'}
            </div>
            <div className="font-mono text-lg font-bold mt-0.5">
              {eligibilityStats.verifiedCourseCount}
            </div>
            <div className="text-[11px] opacity-80">
              {isEn ? 'Separate from open enrollment' : 'Không đồng nghĩa đang mở tuyển sinh'}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-950">
            <div className="font-semibold">
              {isEn ? '3. Open Enrollment' : '3. Đủ điều kiện tuyển sinh'}
            </div>
            <div className="font-mono text-lg font-bold mt-0.5">
              {eligibilityStats.openEnrollmentCount}
            </div>
            <div className="text-[11px] opacity-80">
              {isEn
                ? 'Requires 1 + 2 + active window & not paused'
                : 'Phải đạt cả 1 + 2 + còn hạn & không tạm dừng'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
          {(Object.keys(STATUS_LABELS) as DataGovernanceStatus[]).map((st) => (
            <div key={st} className="p-2.5 rounded-lg border border-[#E4E1DA] bg-[#FAF9F6]">
              <div className="text-[11px] text-[#57534E]">
                {isEn ? STATUS_LABELS[st].en : STATUS_LABELS[st].vi}
              </div>
              <div className="font-mono text-lg font-bold text-[#18181B] mt-0.5">
                {report.byStatus[st]}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs pt-1 tabular-nums">
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            {isEn ? 'Missing tuition:' : 'Thiếu học phí rõ:'} <strong>{report.missingTuitionCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            {isEn ? 'Missing start date:' : 'Thiếu khai giảng:'} <strong>{report.missingStartDateCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            {isEn ? 'Missing certificate:' : 'Thiếu chứng chỉ:'} <strong>{report.missingCertificateCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            {isEn ? 'Unconfirmed window:' : 'Chưa xác nhận hạn:'} <strong>{report.missingVerifiedWindowCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            {isEn ? 'Unverified providers:' : 'Cơ sở chưa xác minh:'} <strong>{report.unverifiedInstitutionsCount}</strong>
          </div>
          <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-950">
            {isEn ? 'Duplicate groups:' : 'Nhóm trùng lặp:'} <strong>{completeness.duplicateGroups.length}</strong>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-base font-bold text-[#18181B] flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#0B3B8C]" />
            {isEn
              ? 'Validate & Map CSV / Excel TSV / JSON (Dry-Run Import)'
              : 'Kiểm tra & ánh xạ CSV / Excel TSV / JSON (Nhập thử)'}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchFormat('csv')}
              className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                importFormat === 'csv'
                  ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                  : 'bg-white border-[#CBD5E1] text-[#334155]'
              }`}
            >
              CSV / Excel TSV
            </button>
            <button
              type="button"
              onClick={() => handleSwitchFormat('json')}
              className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                importFormat === 'json'
                  ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                  : 'bg-white border-[#CBD5E1] text-[#334155]'
              }`}
            >
              JSON
            </button>
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-900">
              {isEn ? 'Never auto-writes production' : 'Không tự ghi vào dữ liệu thật'}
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
              ? isEn
                ? 'Paste JSON array [{ "title": "...", "institutionId": "...", ... }]...'
                : 'Dán mảng JSON [{ "title": "...", "institutionId": "...", ... }]...'
              : isEn
              ? 'Paste CSV or TSV rows to validate before import...'
              : 'Dán dữ liệu CSV hoặc TSV để kiểm tra trước khi nhập...'
          }
        />

        {parsed.error && (
          <div className="p-2.5 text-xs rounded border border-red-200 bg-red-50 text-red-700">
            {parsed.error}
          </div>
        )}

        {parsed.headers.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label className="block">
              {isEn ? 'Course title column' : 'Cột tên khóa'}
              <select
                value={titleCol}
                onChange={(e) => setTitleCol(e.target.value)}
                className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </label>
            <label className="block">
              {isEn ? 'Institution column' : 'Cột đơn vị'}
              <select
                value={institutionCol}
                onChange={(e) => setInstitutionCol(e.target.value)}
                className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </label>
            <label className="block">
              {isEn ? 'Tuition column' : 'Cột học phí'}
              <select
                value={tuitionCol}
                onChange={(e) => setTuitionCol(e.target.value)}
                className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </label>
            <label className="block">
              {isEn ? 'Start date column' : 'Cột khai giảng'}
              <select
                value={startDateCol}
                onChange={(e) => setStartDateCol(e.target.value)}
                className="mt-1 w-full h-8 px-2 border border-[#CBD5E1] rounded bg-white"
              >
                {parsed.headers.map((h) => (
                  <option key={h} value={h}>{h}</option>
                ))}
              </select>
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <div>
            {isEn ? 'Detected' : 'Phát hiện'} <strong>{previewRows.length}</strong>{' '}
            {isEn ? 'row(s)' : 'dòng'} ·{' '}
            <strong className={invalidCount > 0 ? 'text-[#DC2626]' : 'text-emerald-700'}>
              {invalidCount}{' '}
              {isEn ? 'row(s) with warnings / duplicates' : 'dòng có cảnh báo / trùng lặp'}
            </strong>
          </div>
          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={previewRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#0B3B8C] text-[#0B3B8C] hover:bg-blue-50 cursor-pointer disabled:opacity-50"
          >
            <History className="w-3.5 h-3.5" />
            {isEn ? 'Save dry-run snapshot' : 'Lưu bản chụp phiên bản thử'}
          </button>
        </div>

        <div className="overflow-x-auto border border-[#E4E1DA] rounded-lg">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF9F6] border-b border-[#E4E1DA]">
              <tr>
                <th className="p-2">#</th>
                <th className="p-2">{isEn ? 'Course' : 'Khóa học'}</th>
                <th className="p-2">{isEn ? 'Institution' : 'Đơn vị'}</th>
                <th className="p-2">{isEn ? 'Tuition' : 'Học phí'}</th>
                <th className="p-2">{isEn ? 'Start date' : 'Khai giảng'}</th>
                <th className="p-2">{isEn ? 'Validation result' : 'Kết quả kiểm tra'}</th>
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
                        <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                        {isEn ? 'Valid (pending manual review)' : 'Hợp lệ (chờ duyệt thủ công)'}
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
              <History className="w-3.5 h-3.5" />{' '}
              {isEn
                ? `Local dry-run snapshot history (${snapshots.length})`
                : `Lịch sử phiên bản nhập thử & khôi phục cục bộ (${snapshots.length})`}
            </h4>
            <ul className="divide-y divide-[#E4E1DA] text-xs">
              {snapshots.map((snap) => (
                <li
                  key={snap.versionId}
                  className="py-2 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <span className="font-mono font-semibold text-[#0B3B8C]">{snap.versionId}</span>{' '}
                    <span className="uppercase text-[10px] px-1.5 py-0.5 border border-[#CBD5E1] rounded">
                      {snap.format}
                    </span>{' '}
                    · {snap.validCount}/{snap.rowCount}{' '}
                    {isEn ? 'valid row(s)' : 'dòng hợp lệ'} ·{' '}
                    <span className="text-[#64748B]">
                      {new Date(snap.createdAtIso).toLocaleTimeString(isEn ? 'en-GB' : 'vi-VN')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRollbackSnapshot(snap)}
                    className="inline-flex items-center gap-1 px-2 py-1 border border-[#CBD5E1] rounded hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />{' '}
                    {isEn ? 'Restore draft' : 'Khôi phục bản nháp'}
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
