import { AlertTriangle, CheckCircle2, Database, FileSpreadsheet } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { CourseProgram, Institution } from '../types/education';
import type { CsvImportPreviewRow, DataGovernanceStatus } from '../types/v8Types';
import {
  buildDataQualityReport,
  parseDelimitedImportText,
  validateAndDetectCsvDuplicates,
} from '../utils/dataQuality';
import { getTodayVnIsoDate } from '../utils/vnDateTime';

interface DataQualityCenterPanelProps {
  courses: CourseProgram[];
  institutions: Institution[];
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

export default function DataQualityCenterPanel({
  courses,
  institutions,
}: DataQualityCenterPanelProps) {
  const report = useMemo(
    () => buildDataQualityReport(courses, institutions, getTodayVnIsoDate()),
    [courses, institutions]
  );

  const [csvText, setCsvText] = useState(
    'title,institutionId,tuitionVnd,startDate\nKhóa học Pha chế Cơ bản,hha_demo_01,6500000,2027-01-15\nKhóa học Pha chế Cơ bản,hha_demo_01,6500000,2027-01-15'
  );
  const [titleCol, setTitleCol] = useState('title');
  const [institutionCol, setInstitutionCol] = useState('institutionId');
  const [tuitionCol, setTuitionCol] = useState('tuitionVnd');
  const [startDateCol, setStartDateCol] = useState('startDate');

  const parsed = useMemo(() => parseDelimitedImportText(csvText), [csvText]);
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

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E1DA] pb-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
              <Database className="w-5 h-5 text-[#0B3B8C]" />
              Trung tâm Chất lượng Dữ liệu (Data Quality Center)
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Rà soát {report.totalCourses} khóa học &amp; {report.totalInstitutions} đơn vị đào tạo hiện có theo 7 trạng thái quản trị.
            </p>
          </div>
          <span className="font-mono text-sm font-bold text-[#0B3B8C]">
            Độ đầy đủ dữ liệu: {report.completenessPct}%
          </span>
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
            Kiểm tra &amp; ánh xạ CSV/Excel (Dry-Run Import)
          </h3>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-amber-900">
            Không tự động import vào production
          </span>
        </div>

        <textarea
          rows={5}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full p-3 border border-[#CBD5E1] rounded-lg font-mono text-xs"
          placeholder="Dán dữ liệu CSV hoặc TSV (Excel copy/paste) để kiểm tra trước khi nhập..."
        />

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

        <div className="text-xs text-[#475569]">
          Phát hiện <strong>{previewRows.length}</strong> dòng ·{' '}
          <strong className={invalidCount > 0 ? 'text-[#DC2626]' : 'text-emerald-700'}>
            {invalidCount} dòng có cảnh báo / trùng lặp
          </strong>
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
                        <CheckCircle2 className="w-3.5 h-3.5" /> Hợp lệ (chờ duyệt)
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
      </div>
    </div>
  );
}
