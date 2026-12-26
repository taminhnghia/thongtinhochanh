import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { CourseProgram, Institution } from '../types/education';
import type {
  ConnectedPartnerApplication,
  EducationBookingRecord,
  EducationPublicRequest,
} from '../types/v8Types';
import {
  loadEducationBookingsRepo,
  loadEducationRequestsRepo,
  loadPartnerApplicationsRepo,
} from '../services/connectedMarketplaceService';
import {
  auditMasterDataRecords,
  COMMERCIAL_TIER_BLUEPRINT,
  computePilotKpis,
  MODULE_INVENTORY,
  PILOT_PLAN_TARGETS,
  SIX_CORE_VERTICALS,
  type ModuleReadinessStatus,
} from '../utils/pilotMetrics';
import { useLanguage } from '../i18n/LanguageContext';

interface PilotOperationsPanelProps {
  courses: CourseProgram[];
  institutions: Institution[];
  userUid: string | null;
}

const STATUS_BADGE: Record<ModuleReadinessStatus, { label: string; cls: string }> = {
  fully_connected: { label: 'Fully connected', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  partially_connected: { label: 'Partially connected', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  sandbox_only: { label: 'Sandbox only', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  ui_only: { label: 'UI only', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  blocked: { label: 'Blocked / Locked', cls: 'bg-red-50 text-red-800 border-red-200' },
  deprecated: { label: 'Deprecated', cls: 'bg-zinc-100 text-zinc-500 border-zinc-200' },
};

export default function PilotOperationsPanel({
  courses,
  institutions,
  userUid,
}: PilotOperationsPanelProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [partnerApps, setPartnerApps] = useState<ConnectedPartnerApplication[]>([]);
  const [rfqs, setRfqs] = useState<EducationPublicRequest[]>([]);
  const [bookings, setBookings] = useState<EducationBookingRecord[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [incidentNote, setIncidentNote] = useState('');
  const [incidents, setIncidents] = useState<Array<{ id: string; atIso: string; note: string }>>([]);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    const nextErrors: string[] = [];
    const [pRes, rRes, bRes] = await Promise.all([
      loadPartnerApplicationsRepo(userUid, true),
      loadEducationRequestsRepo(userUid, true),
      loadEducationBookingsRepo(userUid, null),
    ]);
    if (pRes.ok) setPartnerApps(pRes.data);
    else nextErrors.push(`Partner Apps [${pRes.errorCode || pRes.status}]: ${pRes.message}`);
    if (rRes.ok) setRfqs(rRes.data);
    else nextErrors.push(`RFQ [${rRes.errorCode || rRes.status}]: ${rRes.message}`);
    if (bRes.ok) setBookings(bRes.data);
    else nextErrors.push(`Bookings [${bRes.errorCode || bRes.status}]: ${bRes.message}`);

    setErrors(nextErrors);
    setLastSyncedAt(new Date().toISOString());
    setLoading(false);
  }, [userUid]);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  const kpis = useMemo(
    () =>
      computePilotKpis({
        courses,
        partnerApps,
        rfqs,
        bookings,
        errorLogsCount: errors.length + incidents.length,
      }),
    [courses, partnerApps, rfqs, bookings, errors.length, incidents.length]
  );

  const dataAudit = useMemo(
    () => auditMasterDataRecords(courses, institutions),
    [courses, institutions]
  );

  const handleExportJson = () => {
    const payload = {
      exportedAtIso: new Date().toISOString(),
      release: 'v14.0.0-rc1',
      livePaymentsEnabled: false,
      pilotPlanTargets: PILOT_PLAN_TARGETS,
      kpis,
      dataAudit,
      sixCoreVerticals: SIX_CORE_VERTICALS,
      commercialReadinessBlueprint: COMMERCIAL_TIER_BLUEPRINT,
      errors,
      incidents,
      moduleInventory: MODULE_INVENTORY,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hochanh-pilot-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const rows = [
      ['metric', 'value', 'source'],
      ['verifiedPartners', String(kpis.verifiedPartners), 'partnerApplications'],
      ['pendingPartners', String(kpis.pendingPartners), 'partnerApplications'],
      ['verifiedCourses', String(kpis.verifiedCourses), 'courses'],
      ['referenceCourses', String(kpis.referenceCourses), 'courses'],
      ['totalRfqs', String(kpis.totalRfqs), 'educationRequests'],
      ['respondedRfqs', String(kpis.respondedRfqs), 'educationRequests'],
      ['rfqResponseRatePct', kpis.rfqResponseRatePct === null ? 'N/A' : String(kpis.rfqResponseRatePct), 'derived'],
      ['totalBookings', String(kpis.totalBookings), 'educationBookings'],
      ['confirmedBookings', String(kpis.confirmedBookings), 'educationBookings'],
      ['completedBookings', String(kpis.completedBookings), 'educationBookings'],
      ['errorLogsCount', String(kpis.errorLogsCount), 'runtime+incidents'],
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hochanh-pilot-kpi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addIncident = () => {
    const text = incidentNote.trim();
    if (!text) return;
    setIncidents((prev) => [{ id: `INC-${Date.now().toString(36).toUpperCase()}`, atIso: new Date().toISOString(), note: text }, ...prev]);
    setIncidentNote('');
  };

  return (
    <div className="bg-white border border-[#E4E1DA] p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E1DA]">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#18181B]">
            {isEn
              ? 'Pilot Operations Center (v14.0.0-rc1 · Bilingual Experience Candidate)'
              : 'Trung tâm Vận hành Thử nghiệm (v14.0.0-rc1 · Bản song ngữ hoàn chỉnh)'}
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            {isEn
              ? 'Live metrics straight from system state — showing 0 or N/A when empty. All 8 commercial flags remain locked to false.'
              : 'Số liệu thật trực tiếp từ trạng thái hệ thống — trả 0 hoặc N/A khi chưa có dữ liệu. Toàn bộ 8 cờ thanh toán đang khóa false.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBD5E1] text-[#0F172A] hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {isEn ? 'Refresh' : 'Làm mới'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#0B3B8C] text-[#0B3B8C] hover:bg-blue-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isEn ? 'Export CSV' : 'Xuất CSV'}
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B3B8C] text-white hover:bg-[#082C69] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {isEn ? 'Export JSON' : 'Xuất JSON'}
          </button>
        </div>
      </div>

      {lastSyncedAt && (
        <p className="text-[11px] text-[#64748B] tabular-nums">
          {isEn ? 'Last synced:' : 'Lần đồng bộ gần nhất:'}{' '}
          {new Date(lastSyncedAt).toLocaleString(isEn ? 'en-GB' : 'vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} (GMT+7)
        </p>
      )}

      {/* Real Pilot KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="border border-[#E2E8F0] p-3">
          <div className="text-[11px] text-[#64748B]">
            {isEn ? 'Verified / pending partners' : 'Đối tác xác minh / chờ duyệt'}
          </div>
          <div className="text-xl font-bold text-[#0F172A] mt-1">{kpis.verifiedPartners} / {kpis.pendingPartners}</div>
        </div>
        <div className="border border-[#E2E8F0] p-3">
          <div className="text-[11px] text-[#64748B]">
            {isEn ? 'Verified / reference courses' : 'Khóa học xác minh / tham khảo'}
          </div>
          <div className="text-xl font-bold text-[#0F172A] mt-1">{kpis.verifiedCourses} / {kpis.referenceCourses}</div>
        </div>
        <div className="border border-[#E2E8F0] p-3">
          <div className="text-[11px] text-[#64748B]">
            {isEn ? 'Responded / total quote requests' : 'Yêu cầu báo giá đã phản hồi / tổng'}
          </div>
          <div className="text-xl font-bold text-[#0F172A] mt-1">
            {kpis.respondedRfqs} / {kpis.totalRfqs}{' '}
            <span className="text-xs font-normal text-[#64748B]">
              ({kpis.rfqResponseRatePct === null ? 'N/A' : `${kpis.rfqResponseRatePct}%`})
            </span>
          </div>
        </div>
        <div className="border border-[#E2E8F0] p-3">
          <div className="text-[11px] text-[#64748B]">
            {isEn ? 'Confirmed / completed bookings' : 'Đặt lịch xác nhận / hoàn thành'}
          </div>
          <div className="text-xl font-bold text-[#0F172A] mt-1">
            {kpis.confirmedBookings} / {kpis.completedBookings}
          </div>
        </div>
      </div>

      {/* Pilot Plan Targets (strictly planning goals, NOT achieved) */}
      <div className="border border-amber-200 bg-amber-50/70 p-4 space-y-2">
        <div className="text-xs font-semibold text-amber-950">
          {PILOT_PLAN_TARGETS.label}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
          <div>
            Đơn vị xác minh: <strong>{kpis.verifiedPartners}</strong> / mục tiêu {PILOT_PLAN_TARGETS.verifiedProviders}
          </div>
          <div>
            Chương trình xác minh: <strong>{kpis.verifiedCourses}</strong> / mục tiêu {PILOT_PLAN_TARGETS.verifiedCourses}
          </div>
          <div>
            Người dùng thử nghiệm: <strong>chưa đo live</strong> / mục tiêu {PILOT_PLAN_TARGETS.pilotUsers}
          </div>
          <div>
            Nhu cầu học thực tế: <strong>{kpis.totalRfqs}</strong> / mục tiêu {PILOT_PLAN_TARGETS.realRfqs}
          </div>
        </div>
      </div>

      {/* Six Core Verticals mapped onto unified taxonomy */}
      <div className="border border-[#E2E8F0] p-4 space-y-2">
        <h3 className="text-sm font-semibold text-[#0F172A]">6 nhóm ngành trọng điểm (Unified Platform — HH01–HH16)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {SIX_CORE_VERTICALS.map((v) => (
            <div key={v.id} className="border border-[#E2E8F0] p-2.5 bg-[#FAF9F6]">
              <div className="font-semibold text-[#0B3B8C]">{v.title}</div>
              <div className="text-[11px] font-mono text-[#64748B] mt-0.5">{v.mappedCategories.join(', ')} · {v.route}</div>
              <div className="text-[11px] text-[#334155] mt-1">{v.focusAreas}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 8 Commercial Readiness Blueprint Items (all locked false) */}
      <div className="border border-[#E2E8F0] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {isEn ? 'Commercial readiness flags (v14.0.0-rc1)' : 'Cấu hình thương mại hóa (v14.0.0-rc1)'}
          </h3>
          <span className="text-[11px] font-semibold px-2 py-0.5 bg-red-50 border border-red-200 text-red-800">
            {isEn ? 'All 8 flags locked false' : 'Tất cả 8 mục khóa false'}
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
          {COMMERCIAL_TIER_BLUEPRINT.map((item) => (
            <div key={item.key} className="border border-[#E2E8F0] p-2">
              <div className="font-medium text-[#0F172A]">{item.label}</div>
              <div className="text-[11px] text-[#64748B] mt-0.5">{item.note}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Master Data Audit */}
      <div className="border border-[#E2E8F0] p-4 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <ShieldCheck className="w-4 h-4 text-[#0B3B8C]" />
          Đối soát Master Data ({dataAudit.totalCourses} khóa học · {dataAudit.totalInstitutions} đơn vị)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-[#334155] tabular-nums">
          <div>Khóa học đã xác minh: <strong>{dataAudit.verifiedCourses}</strong></div>
          <div>Khóa học tham khảo: <strong>{dataAudit.referenceCourses}</strong></div>
          <div>Đơn vị đã xác minh: <strong>{dataAudit.verifiedInstitutions}</strong></div>
          <div>Thiếu URL nguồn: <strong>{dataAudit.missingSourceUrlCourses}</strong></div>
          <div>Thiếu học phí có nguồn: <strong>{dataAudit.missingTuitionCourses}</strong></div>
          <div>Thiếu thông tin chứng chỉ: <strong>{dataAudit.missingCertificateCourses}</strong></div>
        </div>
      </div>

      {/* Runtime errors & Incident log */}
      <div className="border border-[#E2E8F0] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          Sự cố &amp; lỗi đồng bộ ({kpis.errorLogsCount})
        </div>
        {errors.length > 0 && (
          <ul className="space-y-1 text-xs text-red-700 bg-red-50 border border-red-200 p-3">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={incidentNote}
            onChange={(e) => setIncidentNote(e.target.value)}
            placeholder="Ghi nhận phản hồi pilot / sự cố vận hành (lưu tạm trong phiên admin)..."
            className="flex-1 h-9 px-3 text-xs border border-[#CBD5E1]"
          />
          <button
            type="button"
            onClick={addIncident}
            className="px-3 h-9 text-xs font-medium bg-[#0F172A] text-white hover:bg-slate-800 cursor-pointer"
          >
            Ghi nhận
          </button>
        </div>
        {incidents.length > 0 && (
          <ul className="divide-y divide-[#E2E8F0] text-xs">
            {incidents.map((inc) => (
              <li key={inc.id} className="py-1.5 flex justify-between gap-3">
                <span className="text-[#0F172A]"><strong>{inc.id}:</strong> {inc.note}</span>
                <span className="text-[#64748B] shrink-0 tabular-nums">{new Date(inc.atIso).toLocaleTimeString('vi-VN')}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Module inventory table */}
      <div className="overflow-x-auto">
        <h3 className="text-sm font-semibold text-[#0F172A] mb-2">Kiểm kê mức độ sẵn sàng module (V8.4)</h3>
        <table className="w-full text-left border-collapse text-xs min-w-[640px]">
          <thead>
            <tr className="border-b border-[#CBD5E1] text-[#475569]">
              <th className="py-2 pr-3">Module</th>
              <th className="py-2 pr-3">Vị trí / Route</th>
              <th className="py-2 pr-3">Trạng thái</th>
              <th className="py-2">Ghi chú trung thực</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {MODULE_INVENTORY.map((mod) => {
              const badge = STATUS_BADGE[mod.status];
              return (
                <tr key={mod.id}>
                  <td className="py-2 pr-3 font-medium text-[#0F172A]">{mod.name}</td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-[#475569]">{mod.routeOrLocation}</td>
                  <td className="py-2 pr-3">
                    <span className={`inline-block px-2 py-0.5 border text-[11px] font-medium ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </td>
                  <td className="py-2 text-[#475569]">{mod.note}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
