import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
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
import {
  buildMasterDataCompletenessReport,
  csvSafeCell,
} from '../utils/masterDataLocalization';
import { EDUCATION_ECOSYSTEM_CATEGORIES } from '../data/v6EcosystemData';
import { useLanguage } from '../i18n/LanguageContext';

interface PilotOperationsPanelProps {
  courses: CourseProgram[];
  institutions: Institution[];
  userUid: string | null;
}

type HonestStatus = 'READY' | 'NOT_CONFIGURED' | 'DEGRADED' | 'FAILED' | 'UNVERIFIED';

interface ReadinessService {
  id: string;
  labelVi: string;
  labelEn: string;
  status: HonestStatus;
  detailVi: string;
  detailEn: string;
  configured: boolean;
  requiredEnvKeys: string[];
}

interface SystemReadinessPayload {
  version: string;
  environmentMode: 'DEMO' | 'STAGING' | 'PRODUCTION';
  generatedAtIso: string;
  overallStatus: HonestStatus;
  livePaymentsEnabled: boolean;
  summaryCounts?: Record<HonestStatus, number>;
  webhookAuditCount?: number;
  services: ReadinessService[];
}

const HONEST_STATUS_BADGE: Record<HonestStatus, { vi: string; en: string; cls: string }> = {
  READY: { vi: 'SẴN SÀNG', en: 'READY', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  NOT_CONFIGURED: { vi: 'CHƯA CẤU HÌNH', en: 'NOT_CONFIGURED', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  DEGRADED: { vi: 'GIẢM CẤP / FALLBACK', en: 'DEGRADED', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  FAILED: { vi: 'LỖI / THIẾU BẮT BUỘC', en: 'FAILED', cls: 'bg-red-50 text-red-800 border-red-200' },
  UNVERIFIED: { vi: 'CHƯA XÁC MINH', en: 'UNVERIFIED', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
};

const MODULE_STATUS_BADGE: Record<ModuleReadinessStatus, { vi: string; en: string; cls: string }> = {
  fully_connected: { vi: 'Kết nối đầy đủ', en: 'Fully connected', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  partially_connected: { vi: 'Kết nối một phần', en: 'Partially connected', cls: 'bg-sky-50 text-sky-800 border-sky-200' },
  sandbox_only: { vi: 'Chỉ môi trường thử', en: 'Sandbox only', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  ui_only: { vi: 'Chỉ giao diện', en: 'UI only', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  blocked: { vi: 'Đang khóa / Chặn', en: 'Blocked / Locked', cls: 'bg-red-50 text-red-800 border-red-200' },
  deprecated: { vi: 'Ngừng dùng', en: 'Deprecated', cls: 'bg-zinc-100 text-zinc-500 border-zinc-200' },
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
  const [readiness, setReadiness] = useState<SystemReadinessPayload | null>(null);
  const [readinessError, setReadinessError] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [incidentNote, setIncidentNote] = useState('');
  const [incidents, setIncidents] = useState<Array<{ id: string; atIso: string; note: string }>>([]);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    const nextErrors: string[] = [];
    const [pRes, rRes, bRes, rdyRes] = await Promise.all([
      loadPartnerApplicationsRepo(userUid, true),
      loadEducationRequestsRepo(userUid, true),
      loadEducationBookingsRepo(userUid, null),
      fetch('/api/system/readiness', { cache: 'no-store' })
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return (await res.json()) as SystemReadinessPayload;
        })
        .catch((err) => err as Error),
    ]);
    if (pRes.ok) setPartnerApps(pRes.data);
    else nextErrors.push(`Partner Apps [${pRes.errorCode || pRes.status}]: ${pRes.message}`);
    if (rRes.ok) setRfqs(rRes.data);
    else nextErrors.push(`RFQ [${rRes.errorCode || rRes.status}]: ${rRes.message}`);
    if (bRes.ok) setBookings(bRes.data);
    else nextErrors.push(`Bookings [${bRes.errorCode || bRes.status}]: ${bRes.message}`);

    if (rdyRes instanceof Error) {
      setReadiness(null);
      setReadinessError(rdyRes.message);
    } else {
      setReadiness(rdyRes);
      setReadinessError(null);
    }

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
        errorLogsCount: errors.length + incidents.length + (readinessError ? 1 : 0),
      }),
    [courses, partnerApps, rfqs, bookings, errors.length, incidents.length, readinessError]
  );

  const dataAudit = useMemo(
    () => auditMasterDataRecords(courses, institutions),
    [courses, institutions]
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

  const handleExportJson = () => {
    const payload = {
      exportedAtIso: new Date().toISOString(),
      release: 'v17.0.0-rc2',
      livePaymentsEnabled: readiness?.livePaymentsEnabled ?? false,
      readiness,
      pilotPlanTargets: PILOT_PLAN_TARGETS,
      kpis,
      dataAudit,
      completeness,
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
    a.download = `hochanh-control-center-v17-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const rows = [
      ['metric', 'value', 'source'],
      ['release', 'v17.0.0-rc2', 'appVersion'],
      ['environmentMode', readiness?.environmentMode || 'UNVERIFIED', 'api/system/readiness'],
      ['overallStatus', readiness?.overallStatus || 'UNVERIFIED', 'api/system/readiness'],
      ['webhookAuditCount', String(readiness?.webhookAuditCount ?? 0), 'api/system/readiness'],
      ['verifiedPartners', String(kpis.verifiedPartners), 'partnerApplications'],
      ['pendingPartners', String(kpis.pendingPartners), 'partnerApplications'],
      ['verifiedCourses', String(kpis.verifiedCourses), 'courses'],
      ['referenceCourses', String(kpis.referenceCourses), 'courses'],
      ['overallCompletenessPct', String(completeness.overallCompletenessPct), 'masterData'],
      ['englishCoveragePct', String(completeness.englishCoveragePct), 'masterData'],
      ['duplicateGroups', String(completeness.duplicateGroups.length), 'masterData'],
      ['totalRfqs', String(kpis.totalRfqs), 'educationRequests'],
      ['respondedRfqs', String(kpis.respondedRfqs), 'educationRequests'],
      ['totalBookings', String(kpis.totalBookings), 'educationBookings'],
      ['confirmedBookings', String(kpis.confirmedBookings), 'educationBookings'],
      ['completedBookings', String(kpis.completedBookings), 'educationBookings'],
      ['errorLogsCount', String(kpis.errorLogsCount), 'runtime+incidents'],
    ];
    const csv = rows.map((r) => r.map(csvSafeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hochanh-control-center-v17-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addIncident = () => {
    const text = incidentNote.trim();
    if (!text) return;
    setIncidents((prev) => [
      { id: `INC-${Date.now().toString(36).toUpperCase()}`, atIso: new Date().toISOString(), note: text },
      ...prev,
    ]);
    setIncidentNote('');
  };

  const overallBadge = HONEST_STATUS_BADGE[readiness?.overallStatus || 'UNVERIFIED'];

  return (
    <div className="bg-white border border-[#E4E1DA] p-5 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E4E1DA]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl font-bold text-[#18181B]">
              {isEn
                ? 'Production Control Center (v17.0.0-rc2)'
                : 'Trung tâm Nghiệm thu Vận hành (v17.0.0-rc2)'}
            </h2>
            <span className={`text-[10px] font-bold px-2 py-0.5 border ${overallBadge.cls}`}>
              {isEn ? overallBadge.en : overallBadge.vi}
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            {isEn
              ? 'Live non-secret readiness checks directly from /api/system/readiness and catalog state. All 8 commercial flags remain locked to false.'
              : 'Kiểm tra trạng thái sẵn sàng thực tế (không lộ khóa bí mật) từ /api/system/readiness và trạng thái dữ liệu. Toàn bộ 8 cờ thương mại hóa đang khóa false.'}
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
          {new Date(lastSyncedAt).toLocaleString(isEn ? 'en-GB' : 'vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
          })}{' '}
          (GMT+7) · {isEn ? 'Environment:' : 'Môi trường:'}{' '}
          <strong>{readiness?.environmentMode || (isEn ? 'UNVERIFIED' : 'CHƯA XÁC MINH')}</strong>
        </p>
      )}

      {/* Live Service Readiness Matrix */}
      <div className="border border-[#E2E8F0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#0B3B8C]" />
            {isEn ? 'Live Service Readiness Matrix' : 'Ma trận Sẵn sàng Dịch vụ Thực tế'}
          </h3>
          {readinessError && (
            <span className="text-[11px] text-red-700 font-medium">
              {isEn ? `Readiness check failed: ${readinessError}` : `Không thể đọc readiness: ${readinessError}`}
            </span>
          )}
        </div>
        {readiness ? (
          <>
            {readiness.summaryCounts && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] tabular-nums">
                {(['READY', 'NOT_CONFIGURED', 'DEGRADED', 'FAILED', 'UNVERIFIED'] as HonestStatus[]).map((st) => {
                  const b = HONEST_STATUS_BADGE[st];
                  return (
                    <div key={st} className={`border px-2.5 py-1.5 flex items-center justify-between ${b.cls}`}>
                      <span className="font-semibold truncate">{isEn ? b.en : b.vi}</span>
                      <strong className="ml-1.5">{readiness.summaryCounts?.[st] ?? 0}</strong>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="text-[11px] text-[#475569] tabular-nums">
              {isEn
                ? `Acceptance checkpoints: ${readiness.services.length} · Non-PII webhook audit events: ${readiness.webhookAuditCount ?? 0}`
                : `Tổng hạng mục nghiệm thu: ${readiness.services.length} · Sự kiện audit webhook (không PII): ${readiness.webhookAuditCount ?? 0}`}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {readiness.services.map((svc) => {
                const badge = HONEST_STATUS_BADGE[svc.status] || HONEST_STATUS_BADGE.UNVERIFIED;
              return (
                <div key={svc.id} className="border border-[#E2E8F0] p-3 bg-[#FAF9F6] space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-semibold text-[#0F172A]">
                      {isEn ? svc.labelEn : svc.labelVi}
                    </div>
                    <span className={`shrink-0 text-[10px] font-bold px-1.5 py-0.5 border ${badge.cls}`}>
                      {isEn ? badge.en : badge.vi}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    {isEn ? svc.detailEn : svc.detailVi}
                  </p>
                  {svc.requiredEnvKeys.length > 0 && (
                    <div className="text-[10px] font-mono text-[#64748B] pt-0.5 truncate" title={svc.requiredEnvKeys.join(', ')}>
                      {svc.requiredEnvKeys.join(', ')}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          </>
        ) : (
          <p className="text-xs text-[#64748B]">
            {isEn
              ? 'Loading live service readiness from server...'
              : 'Đang kiểm tra trạng thái các dịch vụ từ máy chủ...'}
          </p>
        )}
      </div>

      {/* Real Pilot KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="border border-[#E2E8F0] p-3">
          <div className="text-[11px] text-[#64748B]">
            {isEn ? 'Verified / pending partners' : 'Đối tác xác minh / chờ duyệt'}
          </div>
          <div className="text-xl font-bold text-[#0F172A] mt-1">
            {kpis.verifiedPartners} / {kpis.pendingPartners}
          </div>
        </div>
        <div className="border border-[#E2E8F0] p-3">
          <div className="text-[11px] text-[#64748B]">
            {isEn ? 'Verified / reference courses' : 'Khóa học xác minh / tham khảo'}
          </div>
          <div className="text-xl font-bold text-[#0F172A] mt-1">
            {kpis.verifiedCourses} / {kpis.referenceCourses}
          </div>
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

      {/* Pilot Plan Targets */}
      <div className="border border-amber-200 bg-amber-50/70 p-4 space-y-2">
        <div className="text-xs font-semibold text-amber-950">
          {isEn
            ? 'Proposed pilot launch targets (not yet achieved — tracked honestly)'
            : PILOT_PLAN_TARGETS.label}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular-nums">
          <div>
            {isEn ? 'Verified providers:' : 'Đơn vị xác minh:'}{' '}
            <strong>{kpis.verifiedPartners}</strong> / {isEn ? 'target' : 'mục tiêu'}{' '}
            {PILOT_PLAN_TARGETS.verifiedProviders}
          </div>
          <div>
            {isEn ? 'Verified courses:' : 'Chương trình xác minh:'}{' '}
            <strong>{kpis.verifiedCourses}</strong> / {isEn ? 'target' : 'mục tiêu'}{' '}
            {PILOT_PLAN_TARGETS.verifiedCourses}
          </div>
          <div>
            {isEn ? 'Pilot learners:' : 'Người dùng thử nghiệm:'}{' '}
            <strong>{isEn ? 'unmeasured' : 'chưa đo live'}</strong> / {isEn ? 'target' : 'mục tiêu'}{' '}
            {PILOT_PLAN_TARGETS.pilotUsers}
          </div>
          <div>
            {isEn ? 'Real learner requests:' : 'Nhu cầu học thực tế:'}{' '}
            <strong>{kpis.totalRfqs}</strong> / {isEn ? 'target' : 'mục tiêu'}{' '}
            {PILOT_PLAN_TARGETS.realRfqs}
          </div>
        </div>
      </div>

      {/* Six Core Verticals */}
      <div className="border border-[#E2E8F0] p-4 space-y-2">
        <h3 className="text-sm font-semibold text-[#0F172A]">
          {isEn
            ? '6 Core Verticals (Unified Taxonomy HH01–HH16)'
            : '6 nhóm ngành trọng điểm (Hệ sinh thái HH01–HH16)'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {SIX_CORE_VERTICALS.map((v) => (
            <div key={v.id} className="border border-[#E2E8F0] p-2.5 bg-[#FAF9F6]">
              <div className="font-semibold text-[#0B3B8C]">{v.title}</div>
              <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                {v.mappedCategories.join(', ')} · {v.route}
              </div>
              <div className="text-[11px] text-[#334155] mt-1">{v.focusAreas}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Master Data Audit & Bilingual Completeness */}
      <div className="border border-[#E2E8F0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <ShieldCheck className="w-4 h-4 text-[#0B3B8C]" />
            {isEn
              ? `Master Data Completeness (${completeness.totalCourses} courses · ${completeness.totalInstitutions} institutions · ${completeness.totalCategories} categories)`
              : `Đối soát Master Data (${completeness.totalCourses} khóa học · ${completeness.totalInstitutions} đơn vị · ${completeness.totalCategories} nhóm ngành)`}
          </div>
          <span className="text-xs font-mono font-semibold text-[#0B3B8C] inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isEn
              ? `${completeness.overallCompletenessPct}% complete · ${completeness.englishCoveragePct}% EN`
              : `Hoàn thiện ${completeness.overallCompletenessPct}% · Dịch EN ${completeness.englishCoveragePct}%`}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
          <div className="border border-emerald-200 bg-emerald-50/50 p-2">
            VERIFIED: <strong>{completeness.courseTiers.VERIFIED}</strong> / {completeness.institutionTiers.VERIFIED}
          </div>
          <div className="border border-sky-200 bg-sky-50/50 p-2">
            REFERENCE: <strong>{completeness.courseTiers.REFERENCE}</strong> / {completeness.institutionTiers.REFERENCE}
          </div>
          <div className="border border-amber-200 bg-amber-50/50 p-2">
            DEMO: <strong>{completeness.courseTiers.DEMO}</strong> / {completeness.institutionTiers.DEMO}
          </div>
          <div className="border border-slate-200 bg-slate-50 p-2">
            ARCHIVED: <strong>{completeness.courseTiers.ARCHIVED}</strong> / {completeness.institutionTiers.ARCHIVED}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-[#334155] tabular-nums">
          <div>
            {isEn ? 'Missing source URL:' : 'Thiếu URL nguồn:'}{' '}
            <strong>{completeness.missingSourceUrlCourses}</strong>
          </div>
          <div>
            {isEn ? 'Missing EN title:' : 'Thiếu tiêu đề EN:'}{' '}
            <strong>{completeness.missingEnTitleCourses}</strong>
          </div>
          <div>
            {isEn ? 'Duplicate groups:' : 'Nhóm trùng lặp:'}{' '}
            <strong>{completeness.duplicateGroups.length}</strong>
          </div>
          <div>
            {isEn ? 'Missing tuition:' : 'Thiếu học phí có nguồn:'}{' '}
            <strong>{dataAudit.missingTuitionCourses}</strong>
          </div>
          <div>
            {isEn ? 'Missing certificate:' : 'Thiếu thông tin chứng chỉ:'}{' '}
            <strong>{dataAudit.missingCertificateCourses}</strong>
          </div>
          <div>
            {isEn ? 'Verified institutions:' : 'Đơn vị đã xác minh:'}{' '}
            <strong>{dataAudit.verifiedInstitutions}</strong>
          </div>
        </div>
      </div>

      {/* 8 Commercial Readiness Flags */}
      <div className="border border-[#E2E8F0] p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A]">
            {isEn ? 'Commercial readiness flags (v17.0.0-rc2)' : 'Cấu hình thương mại hóa (v17.0.0-rc2)'}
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

      {/* Runtime errors & Incident log */}
      <div className="border border-[#E2E8F0] p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          {isEn
            ? `Incidents & sync errors (${kpis.errorLogsCount})`
            : `Sự cố & lỗi đồng bộ (${kpis.errorLogsCount})`}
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
            placeholder={
              isEn
                ? 'Log pilot feedback or operational incident (stored for this admin session)...'
                : 'Ghi nhận phản hồi thử nghiệm / sự cố vận hành (lưu tạm trong phiên quản trị)...'
            }
            className="flex-1 h-9 px-3 text-xs border border-[#CBD5E1]"
          />
          <button
            type="button"
            onClick={addIncident}
            className="px-3 h-9 text-xs font-medium bg-[#0F172A] text-white hover:bg-slate-800 cursor-pointer"
          >
            {isEn ? 'Record' : 'Ghi nhận'}
          </button>
        </div>
        {incidents.length > 0 && (
          <ul className="divide-y divide-[#E2E8F0] text-xs">
            {incidents.map((inc) => (
              <li key={inc.id} className="py-1.5 flex justify-between gap-3">
                <span className="text-[#0F172A]">
                  <strong>{inc.id}:</strong> {inc.note}
                </span>
                <span className="text-[#64748B] shrink-0 tabular-nums">
                  {new Date(inc.atIso).toLocaleTimeString(isEn ? 'en-GB' : 'vi-VN')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Module inventory table */}
      <div className="overflow-x-auto">
        <h3 className="text-sm font-semibold text-[#0F172A] mb-2">
          {isEn
            ? 'Module readiness inventory (v17.0.0-rc2)'
            : 'Kiểm kê mức độ sẵn sàng phân hệ (v17.0.0-rc2)'}
        </h3>
        <table className="w-full text-left border-collapse text-xs min-w-[640px]">
          <thead>
            <tr className="border-b border-[#CBD5E1] text-[#475569]">
              <th className="py-2 pr-3">{isEn ? 'Module' : 'Phân hệ'}</th>
              <th className="py-2 pr-3">{isEn ? 'Location / Route' : 'Vị trí / Đường dẫn'}</th>
              <th className="py-2 pr-3">{isEn ? 'Status' : 'Trạng thái'}</th>
              <th className="py-2">{isEn ? 'Honest note' : 'Ghi chú trung thực'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {MODULE_INVENTORY.map((mod) => {
              const badge = MODULE_STATUS_BADGE[mod.status];
              return (
                <tr key={mod.id}>
                  <td className="py-2 pr-3 font-medium text-[#0F172A]">{mod.name}</td>
                  <td className="py-2 pr-3 font-mono text-[11px] text-[#475569]">
                    {mod.routeOrLocation}
                  </td>
                  <td className="py-2 pr-3">
                    <span className={`inline-block px-2 py-0.5 border text-[11px] font-medium ${badge.cls}`}>
                      {isEn ? badge.en : badge.vi}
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
