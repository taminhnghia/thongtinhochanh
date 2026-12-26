import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Flag,
  MessageSquarePlus,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ADMIN_DIVISIONS } from '../data/adminDivisions';
import { EDUCATION_ECOSYSTEM_CATEGORIES } from '../data/v6EcosystemData';
import {
  createEducationRequestRepo,
  flagEducationRequestRepo,
  loadEducationRequestsRepo,
  loadProposalsForUserRepo,
  respondToProposalRepo,
  submitPartnerProposalRepo,
} from '../services/connectedMarketplaceService';
import type { EducationCategoryId } from '../types/education';
import type { LearningDeliveryFormat } from '../types/v7Types';
import type {
  DataSyncStatus,
  EducationProposalV8,
  EducationPublicRequest,
  EducationRequestKind,
  StorageMode,
} from '../types/v8Types';
import { useLanguage } from '../i18n/LanguageContext';
import { formatVndByLocale } from '../i18n/formatters';
import { addDaysVnIsoDate } from '../utils/vnDateTime';

interface EducationRequestMarketplaceHubProps {
  userUid: string | null;
  managedInstitutionId?: string | null;
  onBackToPortal: () => void;
}

const COOLDOWN_MS = 15_000;

const REQUEST_KIND_LABELS: Record<EducationRequestKind, { vi: string; en: string }> = {
  individual: { vi: 'Học cá nhân', en: 'Individual learning' },
  group: { vi: 'Học nhóm', en: 'Group learning' },
  corporate: { vi: 'Đào tạo doanh nghiệp', en: 'Corporate training' },
  vocational: { vi: 'Học nghề thực hành', en: 'Vocational / hands-on' },
  driving: { vi: 'Học lái xe', en: 'Driving training' },
  tutor: { vi: 'Tìm gia sư 1-1', en: '1-on-1 tutor' },
  certification: { vi: 'Thi chứng chỉ', en: 'Certification exam' },
  career_switch: { vi: 'Học chuyển nghề', en: 'Career switch' },
  business_launch: { vi: 'Học để mở doanh nghiệp', en: 'Business launch' },
};

const EXAMPLE_TEMPLATES: Array<{
  label: { vi: string; en: string };
  title: { vi: string; en: string };
  kind: EducationRequestKind;
  categoryId: EducationCategoryId;
  schedule: { vi: string; en: string };
  budget: number;
  count: number;
}> = [
  {
    label: { vi: 'Học lái xe hạng B', en: 'Class B driving' },
    title: {
      vi: 'Tìm trung tâm học lái xe ô tô hạng B gần nhà',
      en: 'Find a nearby Class B car driving school',
    },
    kind: 'driving',
    categoryId: 'HH03',
    schedule: { vi: 'Cuối tuần hoặc buổi tối', en: 'Weekends or evenings' },
    budget: 18000000,
    count: 1,
  },
  {
    label: { vi: 'Khóa điện lạnh tối', en: 'Evening HVAC course' },
    title: {
      vi: 'Tìm khóa học sửa chữa điện lạnh thực hành buổi tối',
      en: 'Hands-on evening refrigeration & AC repair course',
    },
    kind: 'vocational',
    categoryId: 'HH04',
    schedule: { vi: 'Tối thứ 2–4–6', en: 'Mon–Wed–Fri evenings' },
    budget: 12000000,
    count: 1,
  },
  {
    label: { vi: 'Gia sư tiếng Anh', en: 'English tutor' },
    title: {
      vi: 'Tìm gia sư tiếng Anh giao tiếp 1-1 cho người đi làm',
      en: '1-on-1 spoken English tutor for working professionals',
    },
    kind: 'tutor',
    categoryId: 'HH08',
    schedule: { vi: '2 buổi/tuần linh hoạt', en: '2 flexible sessions/week' },
    budget: 5000000,
    count: 1,
  },
  {
    label: { vi: 'Đào tạo 50 nhân viên', en: 'Train 50 staff' },
    title: {
      vi: 'Doanh nghiệp cần đào tạo kỹ năng số & AI cho 50 nhân viên',
      en: 'Corporate digital skills & AI training for 50 staff',
    },
    kind: 'corporate',
    categoryId: 'HH15',
    schedule: { vi: '2 ngày tập trung tại công ty', en: '2-day on-site intensive' },
    budget: 80000000,
    count: 50,
  },
];

export default function EducationRequestMarketplaceHub({
  userUid,
  managedInstitutionId,
  onBackToPortal,
}: EducationRequestMarketplaceHubProps) {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [tab, setTab] = useState<'learner' | 'partner'>(managedInstitutionId ? 'partner' : 'learner');
  const [requests, setRequests] = useState<EducationPublicRequest[]>([]);
  const [openMarketplace, setOpenMarketplace] = useState<EducationPublicRequest[]>([]);
  const [proposals, setProposals] = useState<EducationProposalV8[]>([]);
  const [mode, setMode] = useState<StorageMode>('sandbox');
  const [syncStatus, setSyncStatus] = useState<DataSyncStatus>('idle');

  // Learner form state
  const [requestKind, setRequestKind] = useState<EducationRequestKind>('individual');
  const [title, setTitle] = useState('');
  const [goal, setGoal] = useState('');
  const [categoryId, setCategoryId] = useState<EducationCategoryId>('HH04');
  const [locationCity, setLocationCity] = useState('TP.HCM');
  const [wardOrArea, setWardOrArea] = useState('');
  const [deliveryFormat, setDeliveryFormat] = useState<LearningDeliveryFormat>('offline');
  const [budgetMaxVnd, setBudgetMaxVnd] = useState(10000000);
  const [preferredSchedule, setPreferredSchedule] = useState('Buổi tối hoặc cuối tuần');
  const [learnerCount, setLearnerCount] = useState(1);
  const [certificateRequirement, setCertificateRequirement] = useState('');
  const [description, setDescription] = useState('');
  const [contactConsentShared, setContactConsentShared] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [lastPostTs, setLastPostTs] = useState(0);

  // Partner proposal form
  const [selectedRfq, setSelectedRfq] = useState<EducationPublicRequest | null>(null);
  const [propCourseTitle, setPropCourseTitle] = useState('');
  const [propTuition, setPropTuition] = useState(5000000);
  const [propDuration, setPropDuration] = useState('8 tuần');
  const [propSchedule, setPropSchedule] = useState('Tối 2-4-6');
  const [propExtraFees, setPropExtraFees] = useState('Không phát sinh bắt buộc (nêu rõ nếu có phí thi)');
  const [propTerms, setPropTerms] = useState('Hoàn học phí theo chính sách công khai trước khai giảng');
  const [propMessage, setPropMessage] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const refresh = useCallback(async () => {
    setSyncStatus('loading');
    const [ownRes, propRes] = await Promise.all([
      loadEducationRequestsRepo(userUid, false),
      loadProposalsForUserRepo(userUid, managedInstitutionId),
    ]);
    setRequests(ownRes.data);
    setProposals(propRes.data);
    setMode(ownRes.mode);
    setSyncStatus(ownRes.status);

    if (managedInstitutionId) {
      const mktRes = await loadEducationRequestsRepo(userUid, true);
      setOpenMarketplace(mktRes.data);
    }
  }, [userUid, managedInstitutionId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const applyTemplate = (tpl: (typeof EXAMPLE_TEMPLATES)[number]) => {
    setTitle(isEn ? tpl.title.en : tpl.title.vi);
    setRequestKind(tpl.kind);
    setCategoryId(tpl.categoryId);
    setPreferredSchedule(isEn ? tpl.schedule.en : tpl.schedule.vi);
    setBudgetMaxVnd(tpl.budget);
    setLearnerCount(tpl.count);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    if (now - lastPostTs < COOLDOWN_MS) {
      const wait = Math.ceil((COOLDOWN_MS - (now - lastPostTs)) / 1000);
      setFeedback({
        type: 'err',
        text: isEn ? `Anti-spam: please wait ${wait}s.` : `Chống spam: vui lòng đợi ${wait} giây.`,
      });
      return;
    }
    if (title.trim().length < 8) {
      setFeedback({
        type: 'err',
        text: isEn
          ? 'Request title must be at least 8 characters.'
          : 'Tiêu đề nhu cầu tối thiểu 8 ký tự.',
      });
      return;
    }
    setSyncStatus('pending');
    const res = await createEducationRequestRepo(
      userUid,
      {
        requestKind,
        title: title.trim().slice(0, 160),
        goal: goal.trim().slice(0, 200) || title.trim().slice(0, 160),
        categoryId,
        locationCity,
        wardOrArea: wardOrArea.trim().slice(0, 80) || undefined,
        deliveryFormat,
        budgetMaxVnd: Math.max(0, Number(budgetMaxVnd) || 0),
        preferredSchedule: preferredSchedule.trim().slice(0, 120),
        learnerCount: Math.max(1, Math.min(500, Number(learnerCount) || 1)),
        certificateRequirement: certificateRequirement.trim().slice(0, 140) || undefined,
        description: description.trim().slice(0, 600),
        contactConsentShared,
      },
      contactConsentShared
        ? { contactName, contactPhone, contactEmail }
        : null
    );
    setMode(res.mode);
    setSyncStatus(res.status);
    if (res.ok && res.data) {
      setRequests((prev) => [res.data!, ...prev]);
      setLastPostTs(now);
      setTitle('');
      setGoal('');
      setDescription('');
      setFeedback({ type: res.mode === 'connected' ? 'ok' : 'warn', text: res.message });
    } else {
      setFeedback({ type: 'err', text: res.message });
    }
  };

  const handleSubmitProposal = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRfq || !managedInstitutionId || !userUid) return;
    setSyncStatus('pending');
    const res = await submitPartnerProposalRepo({
      requestId: selectedRfq.id,
      requestOwnerUid: selectedRfq.ownerUid,
      partnerId: managedInstitutionId,
      partnerName: `Đơn vị ${managedInstitutionId}`,
      partnerUid: userUid,
      partnerVerified: true,
      courseTitle: propCourseTitle.trim().slice(0, 160),
      tuitionVnd: Math.max(0, Number(propTuition) || 0),
      extraFeesNote: propExtraFees.trim().slice(0, 200),
      scheduleText: propSchedule.trim().slice(0, 120),
      durationText: propDuration.trim().slice(0, 80),
      termsNote: propTerms.trim().slice(0, 240),
      validUntilIso: addDaysVnIsoDate(14),
      certificateNote: selectedRfq.certificateRequirement || 'Theo chương trình đào tạo',
      message: propMessage.trim().slice(0, 400),
    });
    setSyncStatus(res.status);
    if (res.ok && res.data) {
      setProposals((prev) => [res.data!, ...prev]);
      setSelectedRfq(null);
      setPropCourseTitle('');
      setPropMessage('');
      setFeedback({ type: 'ok', text: res.message });
    } else {
      setFeedback({ type: 'err', text: res.message });
    }
  };

  const handleRespond = async (propId: string, status: 'shortlisted' | 'revision_requested' | 'accepted' | 'declined') => {
    setSyncStatus('pending');
    const res = await respondToProposalRepo(propId, status);
    setSyncStatus(res.status);
    if (res.ok) {
      setProposals((prev) => prev.map((p) => (p.id === propId ? { ...p, status } : p)));
      setFeedback({ type: 'ok', text: res.message });
    } else {
      setFeedback({ type: 'err', text: res.message });
    }
  };

  const handleFlag = async (id: string) => {
    const res = await flagEducationRequestRepo(id);
    if (res.ok) {
      setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'flagged' } : r)));
      setFeedback({ type: 'ok', text: res.message });
    } else {
      setFeedback({ type: 'warn', text: res.message });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToPortal}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#334155] hover:text-[#0B3B8C] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {isEn ? 'Back to homepage' : 'Về Cổng tuyển sinh'}
        </button>
        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] font-semibold px-2.5 py-1 rounded border ${
              mode === 'connected'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-900 border-amber-200'
            }`}
          >
            {mode === 'connected'
              ? isEn
                ? 'Connected · Firestore'
                : 'Đã kết nối · Firestore'
              : isEn
              ? 'Local demo (not sent to partners)'
              : 'Chế độ thử cục bộ (chưa gửi tới đối tác)'}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded border border-[#CBD5E1] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'loading' ? 'animate-spin' : ''}`} />
            {isEn ? 'Reload' : 'Tải lại'}
          </button>
        </div>
      </div>

      <header className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0B3B8C]">
          <MessageSquarePlus className="w-4 h-4" />
          <span>
            {isEn
              ? 'Education Request Marketplace · Two-way learning quotes'
              : 'Sàn nhu cầu đào tạo hai chiều'}
          </span>
        </div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F172A]">
          {isEn
            ? 'Publish Learning Goals & Compare Real Proposals'
            : 'Đăng nhu cầu học & So sánh báo giá thật'}
        </h1>
        <p className="text-sm text-[#475569] max-w-3xl leading-relaxed">
          {isEn ? (
            <>
              Public learning requirements and private contact details (<code>requestPrivateContacts</code>) are strictly separated. Zero synthetic proposals are fabricated when no partner has replied.
            </>
          ) : (
            <>
              Dữ liệu công khai (nhu cầu học) và dữ liệu liên hệ riêng tư (<code>requestPrivateContacts</code>) được tách biệt hoàn toàn. Không tạo báo giá giả khi chưa có đối tác gửi thật.
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() => setTab('learner')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              tab === 'learner' ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]' : 'border-[#CBD5E1] text-[#334155]'
            }`}
          >
            {isEn
              ? `Publish request & Compare (${proposals.length} proposals)`
              : `Người học đăng nhu cầu & So sánh (${proposals.length} báo giá)`}
          </button>
          <button
            type="button"
            onClick={() => setTab('partner')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
              tab === 'partner' ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]' : 'border-[#CBD5E1] text-[#334155]'
            }`}
          >
            {isEn ? 'Partner proposal inbox' : 'Hộp thư đối tác gửi đề xuất'}
          </button>
        </div>
      </header>

      {feedback && (
        <div
          className={`flex items-start gap-2 text-xs px-4 py-3 rounded-xl border ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.type === 'warn'
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-red-50 border-red-200 text-[#DC2626]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {tab === 'partner' ? (
        <div className="space-y-4">
          {!managedInstitutionId ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-xs text-amber-950 space-y-1">
              <strong>
                {isEn
                  ? 'Only verified partners can view open requests and submit proposals.'
                  : 'Chỉ đối tác đã được xác minh mới xem được nhu cầu mở và gửi báo giá.'}
              </strong>
              <p>
                {isEn ? (
                  <>
                    This account does not have a <code>managedInstitutionId</code> assigned. Apply at <strong>/doi-tac</strong> for administrator review.
                  </>
                ) : (
                  <>
                    Tài khoản hiện tại chưa được gắn <code>managedInstitutionId</code>. Hãy đăng ký tại <strong>/doi-tac</strong> để quản trị viên xét duyệt.
                  </>
                )}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                  {isEn ? 'Open requests' : 'Nhu cầu đang mở'} ({openMarketplace.length})
                </h2>
                {openMarketplace.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-4">
                    {isEn
                      ? 'No open learning requests on Firestore yet.'
                      : 'Chưa có nhu cầu mở nào trên Firestore.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[#F1F5F9]">
                    {openMarketplace.map((r) => (
                      <div key={r.id} className="py-3 text-xs space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-[#0B3B8C] font-semibold mr-1.5">{r.requestCode}</span>
                            <strong className="text-sm text-[#0F172A]">{r.title}</strong>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedRfq(r)}
                            className="shrink-0 px-2.5 py-1 rounded bg-[#0B3B8C] text-white font-semibold cursor-pointer"
                          >
                            {isEn ? 'Send proposal' : 'Gửi báo giá'}
                          </button>
                        </div>
                        <div className="text-[#475569]">
                          {isEn ? REQUEST_KIND_LABELS[r.requestKind].en : REQUEST_KIND_LABELS[r.requestKind].vi} · {r.locationCity} · {r.learnerCount} {isEn ? 'learner(s)' : 'học viên'} · {isEn ? 'Budget:' : 'Ngân sách:'}{' '}
                          <span className="font-mono">{formatVndByLocale(r.budgetMaxVnd, lang)}</span>
                        </div>
                        <div className="text-[#64748B]">
                          {r.contactConsentShared
                            ? isEn
                              ? 'Learner opted to share contact details (separate approval required).'
                              : 'Học viên có bật đồng ý chia sẻ liên hệ (cần cấp quyền riêng).'
                            : isEn
                            ? 'Contact details hidden.'
                            : 'Ẩn thông tin liên hệ.'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <form onSubmit={handleSubmitProposal} className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3 text-xs">
                <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-1.5">
                  <Send className="w-4 h-4 text-[#0B3B8C]" />
                  {isEn ? 'Draft partner proposal' : 'Soạn báo giá đối tác'}
                </h3>
                {!selectedRfq ? (
                  <p className="text-[#64748B]">
                    {isEn
                      ? 'Select an open request on the left to prepare a proposal.'
                      : 'Chọn một nhu cầu bên trái để lập đề xuất báo giá.'}
                  </p>
                ) : (
                  <>
                    <div className="p-2.5 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                      {isEn ? 'Replying to:' : 'Trả lời cho:'} <strong>{selectedRfq.requestCode}</strong> — {selectedRfq.title}
                    </div>
                    <input required value={propCourseTitle} onChange={(e) => setPropCourseTitle(e.target.value)} placeholder={isEn ? 'Proposed course title' : 'Tên khóa học đề xuất'} className="w-full h-9 px-2.5 border border-[#CBD5E1] rounded" />
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" min={0} value={propTuition} onChange={(e) => setPropTuition(Number(e.target.value) || 0)} placeholder={isEn ? 'Tuition (VND)' : 'Học phí VNĐ'} className="h-9 px-2.5 border border-[#CBD5E1] rounded font-mono" />
                      <input value={propDuration} onChange={(e) => setPropDuration(e.target.value)} placeholder={isEn ? 'Duration' : 'Thời lượng'} className="h-9 px-2.5 border border-[#CBD5E1] rounded" />
                    </div>
                    <input value={propSchedule} onChange={(e) => setPropSchedule(e.target.value)} placeholder={isEn ? 'Expected schedule' : 'Lịch học dự kiến'} className="w-full h-9 px-2.5 border border-[#CBD5E1] rounded" />
                    <input value={propExtraFees} onChange={(e) => setPropExtraFees(e.target.value)} placeholder={isEn ? 'Additional fees' : 'Chi phí phát sinh'} className="w-full h-9 px-2.5 border border-[#CBD5E1] rounded" />
                    <input value={propTerms} onChange={(e) => setPropTerms(e.target.value)} placeholder={isEn ? 'Terms & refund policy' : 'Điều kiện & ưu đãi'} className="w-full h-9 px-2.5 border border-[#CBD5E1] rounded" />
                    <textarea rows={2} value={propMessage} onChange={(e) => setPropMessage(e.target.value)} placeholder={isEn ? 'Message to learner...' : 'Lời nhắn tới học viên...'} className="w-full p-2.5 border border-[#CBD5E1] rounded" />
                    <button type="submit" className="w-full py-2 rounded-lg bg-[#0B3B8C] text-white font-semibold cursor-pointer">
                      {isEn ? 'Submit official proposal (Firestore)' : 'Gửi báo giá chính thức (Firestore)'}
                    </button>
                  </>
                )}
              </form>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreate} className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {EXAMPLE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label.vi}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-[11px] px-2 py-1 rounded border border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0B3B8C] cursor-pointer"
                >
                  + {isEn ? tpl.label.en : tpl.label.vi}
                </button>
              ))}
            </div>
            <label className="block text-xs font-medium text-[#334155]">
              {isEn ? 'Request type (9 groups)' : 'Loại nhu cầu (9 nhóm)'}
              <select
                value={requestKind}
                onChange={(e) => setRequestKind(e.target.value as EducationRequestKind)}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm bg-white"
              >
                {(Object.entries(REQUEST_KIND_LABELS) as Array<[EducationRequestKind, { vi: string; en: string }]>).map(([k, label]) => (
                  <option key={k} value={k}>
                    {isEn ? label.en : label.vi}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              {isEn ? 'Request title *' : 'Tiêu đề nhu cầu *'}
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isEn ? 'e.g., Hands-on barista course in Ho Chi Minh City' : 'Ví dụ: Tìm khóa học pha chế mở quán tại TP.HCM'}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-[#334155]">
              {isEn ? 'Target outcome' : 'Mục tiêu đầu ra'}
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder={isEn ? 'e.g., Job-ready in 2 months / exam prep...' : 'Ví dụ: Đi làm sau 2 tháng / thi chứng chỉ...'}
                className="mt-1 w-full h-10 px-3 border border-[#CBD5E1] rounded-lg text-sm"
              />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="block font-medium text-[#334155]">
                {isEn ? 'Category (HH01–HH16)' : 'Nhóm ngành (HH01–HH16)'}
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value as EducationCategoryId)} className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white">
                  {EDUCATION_ECOSYSTEM_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.id} · {c.name}</option>
                  ))}
                </select>
              </label>
              <label className="block font-medium text-[#334155]">
                {isEn ? 'Delivery format' : 'Hình thức học'}
                <select value={deliveryFormat} onChange={(e) => setDeliveryFormat(e.target.value as LearningDeliveryFormat)} className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white">
                  <option value="offline">{isEn ? 'In-person' : 'Trực tiếp'}</option>
                  <option value="online">Online</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="one_on_one">{isEn ? '1-on-1 / Tutor' : '1-1 / Gia sư'}</option>
                  <option value="group">{isEn ? 'Group' : 'Học nhóm'}</option>
                  <option value="corporate">{isEn ? 'Corporate' : 'Doanh nghiệp'}</option>
                </select>
              </label>
              <label className="block font-medium text-[#334155]">
                {isEn ? 'Province / City' : 'Tỉnh / Thành'}
                <select value={locationCity} onChange={(e) => setLocationCity(e.target.value)} className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded bg-white">
                  {ADMIN_DIVISIONS.map((d) => <option key={d.code} value={d.name}>{d.name}</option>)}
                </select>
              </label>
              <label className="block font-medium text-[#334155]">
                {isEn ? 'Max budget (VND)' : 'Ngân sách tối đa (VNĐ)'}
                <input type="number" min={0} step={500000} value={budgetMaxVnd} onChange={(e) => setBudgetMaxVnd(Number(e.target.value) || 0)} className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded font-mono" />
              </label>
              <label className="block font-medium text-[#334155]">
                {isEn ? 'Learners' : 'Số người học'}
                <input type="number" min={1} max={500} value={learnerCount} onChange={(e) => setLearnerCount(Number(e.target.value) || 1)} className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded font-mono" />
              </label>
              <label className="block font-medium text-[#334155]">
                {isEn ? 'Certificate need' : 'Yêu cầu chứng chỉ'}
                <input type="text" value={certificateRequirement} onChange={(e) => setCertificateRequirement(e.target.value)} placeholder={isEn ? 'Optional' : 'Tùy chọn'} className="mt-1 w-full h-9 px-2.5 border border-[#CBD5E1] rounded" />
              </label>
            </div>
            <label className="block text-xs font-medium text-[#334155]">
              {isEn ? 'Preferred area / schedule' : 'Khu vực / Khung giờ mong muốn'}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                <input value={wardOrArea} onChange={(e) => setWardOrArea(e.target.value)} placeholder={isEn ? 'Ward / District (optional)' : 'Phường / Quận (tùy chọn)'} className="h-9 px-2.5 border border-[#CBD5E1] rounded text-xs" />
                <input value={preferredSchedule} onChange={(e) => setPreferredSchedule(e.target.value)} placeholder={isEn ? 'Time slot' : 'Khung giờ'} className="h-9 px-2.5 border border-[#CBD5E1] rounded text-xs" />
              </div>
            </label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={isEn ? 'Additional notes...' : 'Điều kiện bổ sung...'} className="w-full p-2.5 border border-[#CBD5E1] rounded-lg text-xs" />

            <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-2 text-xs">
              <label className="flex items-start gap-2 text-[#334155] cursor-pointer">
                <input type="checkbox" checked={contactConsentShared} onChange={(e) => setContactConsentShared(e.target.checked)} className="mt-0.5" />
                <span>
                  {isEn ? (
                    <>I agree to store my contact details separately in <code>requestPrivateContacts</code> and share them only with partners I approve.</>
                  ) : (
                    <>Tôi đồng ý tách lưu thông tin liên hệ riêng trong <code>requestPrivateContacts</code> và chỉ chia sẻ cho đối tác tôi chấp thuận.</>
                  )}
                </span>
              </label>
              {contactConsentShared && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder={isEn ? 'Full name' : 'Họ tên'} className="h-8 px-2 border border-[#CBD5E1] rounded bg-white" />
                  <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder={isEn ? 'Phone' : 'SĐT'} className="h-8 px-2 border border-[#CBD5E1] rounded bg-white" />
                  <input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Email" className="h-8 px-2 border border-[#CBD5E1] rounded bg-white" />
                </div>
              )}
            </div>

            <button type="submit" disabled={syncStatus === 'pending'} className="w-full py-2.5 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer">
              {syncStatus === 'pending'
                ? isEn
                  ? 'Submitting…'
                  : 'Đang gửi…'
                : userUid
                ? isEn
                  ? 'Publish request to Firestore'
                  : 'Công bố nhu cầu lên Firestore'
                : isEn
                ? 'Save local draft (sign in to send to partners)'
                : 'Lưu bản nháp cục bộ (cần đăng nhập để gửi tới đối tác)'}
            </button>
          </form>

          <section className="lg:col-span-6 space-y-4">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                {isEn ? 'Published requests' : 'Yêu cầu đã đăng'} ({requests.length})
              </h2>
              {requests.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4 text-center border border-dashed border-[#CBD5E1] rounded-lg">
                  {isEn ? 'No requests published yet.' : 'Chưa có yêu cầu nào.'}
                </p>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {requests.map((r) => (
                    <article key={r.id} className="py-3 space-y-1 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[#0B3B8C] font-semibold mr-1.5">{r.requestCode}</span>
                          <strong className="text-[#0F172A]">{r.title}</strong>
                        </div>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#CBD5E1]">
                          {r.status === 'flagged'
                            ? isEn
                              ? 'Flagged'
                              : 'Đã khiếu nại'
                            : r.storageMode === 'connected'
                            ? 'Firestore'
                            : isEn
                            ? 'Local'
                            : 'Cục bộ'}
                        </span>
                      </div>
                      <div className="text-[#475569]">
                        {isEn ? REQUEST_KIND_LABELS[r.requestKind].en : REQUEST_KIND_LABELS[r.requestKind].vi} · {r.locationCity} · {formatVndByLocale(r.budgetMaxVnd, lang)} · {r.learnerCount} {isEn ? 'learner(s)' : 'HV'}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#475569]">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#0B3B8C]" />
                          {r.contactConsentShared
                            ? isEn
                              ? 'Contact stored privately (consent given)'
                              : 'Liên hệ lưu tách riêng (có đồng ý)'
                            : isEn
                            ? 'Contact hidden'
                            : 'Ẩn liên hệ'}
                        </span>
                        <button type="button" onClick={() => void handleFlag(r.id)} className="inline-flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#DC2626] cursor-pointer">
                          <Flag className="w-3 h-3" /> {isEn ? 'Report' : 'Khiếu nại'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
              <h2 className="font-serif text-lg font-bold text-[#0F172A]">
                {isEn ? 'Partner proposals' : 'Báo giá từ đối tác'} ({proposals.length})
              </h2>
              {proposals.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  {isEn
                    ? 'No partner proposals yet (zero synthetic quotes are fabricated).'
                    : 'Chưa có báo giá thật từ đối tác (không tạo đề xuất giả lập).'}
                </p>
              ) : (
                <div className="divide-y divide-[#F1F5F9]">
                  {proposals.map((p) => (
                    <div key={p.id} className="py-3 text-xs space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <strong className="text-[#0F172A]">{p.courseTitle} — {p.partnerName}</strong>
                        <span className="font-mono font-bold text-[#0B3B8C]">{formatVndByLocale(p.tuitionVnd, lang)}</span>
                      </div>
                      <div className="text-[#475569]">
                        {p.durationText} · {p.scheduleText} · {isEn ? 'Valid until' : 'Hiệu lực đến'} {p.validUntilIso}
                      </div>
                      <div className="text-[#64748B]">{isEn ? 'Status:' : 'Trạng thái:'} <strong>{p.status}</strong></div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button type="button" onClick={() => void handleRespond(p.id, 'revision_requested')} className="px-2 py-1 rounded border border-[#CBD5E1] cursor-pointer">
                          {isEn ? 'Request revision' : 'Yêu cầu điều chỉnh'}
                        </button>
                        <button type="button" onClick={() => void handleRespond(p.id, 'accepted')} className="px-2 py-1 rounded bg-emerald-700 text-white cursor-pointer">
                          {isEn ? 'Accept' : 'Chấp nhận'}
                        </button>
                        <button type="button" onClick={() => void handleRespond(p.id, 'declined')} className="px-2 py-1 rounded border border-red-200 text-[#DC2626] cursor-pointer">
                          {isEn ? 'Decline' : 'Từ chối'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
