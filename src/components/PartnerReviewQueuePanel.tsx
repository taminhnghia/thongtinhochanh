import { AlertTriangle, Building2, CheckCircle2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  loadPartnerApplicationsRepo,
  reviewPartnerApplicationRepo,
} from '../services/connectedMarketplaceService';
import type { ConnectedPartnerApplication, PartnerApplicationStatus } from '../types/v8Types';
import { EXTENDED_PARTNER_TYPE_LABELS } from './PartnerPortalHub';

interface PartnerReviewQueuePanelProps {
  reviewerUid: string | null;
  reviewerEmail: string;
}

export default function PartnerReviewQueuePanel({
  reviewerUid,
  reviewerEmail,
}: PartnerReviewQueuePanelProps) {
  const [apps, setApps] = useState<ConnectedPartnerApplication[]>([]);
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [linkInstIds, setLinkInstIds] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await loadPartnerApplicationsRepo(reviewerUid, true);
    setApps(res.data);
    setFeedback(res.ok ? null : res.message);
    setLoading(false);
  }, [reviewerUid]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleAction = async (appId: string, nextStatus: PartnerApplicationStatus) => {
    if (!reviewerUid) {
      setFeedback('Cần đăng nhập quản trị viên Firebase để xét duyệt.');
      return;
    }
    const res = await reviewPartnerApplicationRepo({
      appId,
      nextStatus,
      reviewerUid,
      reviewerEmail,
      reviewerNote: notes[appId] || `Cập nhật bởi ${reviewerEmail}`,
      linkedInstitutionId: linkInstIds[appId]?.trim() || undefined,
    });
    setFeedback(res.message);
    if (res.ok) {
      await refresh();
    }
  };

  return (
    <div className="bg-white border border-[#E4E1DA] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E1DA] pb-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-[#18181B] flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#0B3B8C]" />
            Hàng đợi xét duyệt Đối tác ({apps.length})
          </h2>
          <p className="text-xs text-[#57534E]">
            Admin/Editor kiểm tra pháp lý, yêu cầu bổ sung, phê duyệt hoặc từ chối. Không tự động cấp quyền đối tác từ phía client.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded border border-[#CBD5E1] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {feedback && (
        <div className="text-xs px-3 py-2 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {apps.length === 0 ? (
        <p className="text-xs text-[#64748B] py-6 text-center border border-dashed border-[#CBD5E1] rounded-lg">
          Chưa có hồ sơ đăng ký đối tác nào trên Firestore.
        </p>
      ) : (
        <div className="divide-y divide-[#E4E1DA]">
          {apps.map((app) => (
            <div key={app.id} className="py-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[#0B3B8C] font-semibold mr-2">{app.applicationCode}</span>
                  <strong className="text-sm text-[#18181B]">{app.organizationName}</strong>
                  <div className="text-[#57534E] mt-0.5">
                    {EXTENDED_PARTNER_TYPE_LABELS[app.partnerType]} · MST/GP: {app.taxCodeOrLicense || 'Chưa cung cấp'} · {app.city}
                  </div>
                  <div className="text-[#64748B]">
                    Liên hệ: {app.contactEmail} · {app.contactPhone} · Gói sandbox: {app.sandboxPlanTier}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                  {app.verificationStatus}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={notes[app.id] || ''}
                  onChange={(e) => setNotes((p) => ({ ...p, [app.id]: e.target.value }))}
                  placeholder="Ghi chú xét duyệt / yêu cầu bổ sung..."
                  className="h-8 px-2.5 border border-[#CBD5E1] rounded"
                />
                <input
                  value={linkInstIds[app.id] || ''}
                  onChange={(e) => setLinkInstIds((p) => ({ ...p, [app.id]: e.target.value }))}
                  placeholder="Mã institutionId gắn kết (nếu duyệt workspace)"
                  className="h-8 px-2.5 border border-[#CBD5E1] rounded font-mono"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void handleAction(app.id, 'docs_requested')} className="px-2.5 py-1 rounded border border-amber-300 text-amber-900 bg-amber-50 cursor-pointer">
                  Yêu cầu bổ sung
                </button>
                <button type="button" onClick={() => void handleAction(app.id, 'verified')} className="px-2.5 py-1 rounded bg-emerald-700 text-white inline-flex items-center gap-1 cursor-pointer">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Xác minh &amp; Phê duyệt
                </button>
                <button type="button" onClick={() => void handleAction(app.id, 'workspace_active')} className="px-2.5 py-1 rounded bg-[#0B3B8C] text-white cursor-pointer">
                  Kích hoạt Workspace
                </button>
                <button type="button" onClick={() => void handleAction(app.id, 'rejected')} className="px-2.5 py-1 rounded border border-red-200 text-[#DC2626] cursor-pointer">
                  Từ chối
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
