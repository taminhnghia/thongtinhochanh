import { Plus, ShieldCheck, Trash2, UserCheck, Users } from 'lucide-react';
import { useState } from 'react';
import type {
  ApplicationShareSnapshot,
  CourseProgram,
  EducationLevel,
  Institution,
  ManagedChildProfile,
  ShareableProfileField,
} from '../types/education';
import { EDUCATION_LEVEL_LABELS } from '../utils/catalogCounting';
import {
  createApplicationShare,
  filterProfilesOwnedByParent,
  revokeApplicationShare,
  SHAREABLE_FIELD_LABELS,
} from '../utils/familyProfiles';

interface FamilyProfilesPanelProps {
  parentUid: string;
  profiles: ManagedChildProfile[];
  shares: ApplicationShareSnapshot[];
  courses: CourseProgram[];
  institutions: Institution[];
  onSaveProfile: (profile: ManagedChildProfile) => void;
  onCreateShare: (share: ApplicationShareSnapshot) => void;
  onRevokeShare: (shareId: string) => void;
}

const ALL_SHARE_FIELDS: ShareableProfileField[] = [
  'displayName',
  'birthYear',
  'educationLevel',
  'preferredDistrict',
  'phone',
  'email',
  'transcriptSummary',
  'languageScore',
];

export default function FamilyProfilesPanel({
  parentUid,
  profiles,
  shares,
  courses,
  institutions,
  onSaveProfile,
  onCreateShare,
  onRevokeShare,
}: FamilyProfilesPanelProps) {
  const ownProfiles = filterProfilesOwnedByParent(profiles, parentUid);
  const ownShares = shares.filter((s) => s.parentUid === parentUid);

  const [displayName, setDisplayName] = useState('');
  const [birthYear, setBirthYear] = useState('2012');
  const [educationLevel, setEducationLevel] = useState<EducationLevel>('thcs');
  const [preferredDistrict, setPreferredDistrict] = useState('');
  const [transcriptSummary, setTranscriptSummary] = useState('');

  const [selectedChildId, setSelectedChildId] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedFields, setSelectedFields] = useState<ShareableProfileField[]>([
    'displayName',
    'birthYear',
    'educationLevel',
  ]);
  const [notice, setNotice] = useState('');

  const toggleField = (field: ShareableProfileField) => {
    setSelectedFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]
    );
  };

  const handleAddChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setNotice('Vui lòng nhập họ tên hồ sơ con.');
      return;
    }
    const nowIso = new Date().toISOString();
    const profile: ManagedChildProfile = {
      id: `child-${Date.now()}`,
      parentUid,
      displayName: displayName.trim().slice(0, 120),
      birthYear: Number(birthYear) || undefined,
      educationLevel,
      preferredDistrict: preferredDistrict.trim() || undefined,
      transcriptSummary: transcriptSummary.trim() || undefined,
      documents: [],
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    };
    onSaveProfile(profile);
    setDisplayName('');
    setPreferredDistrict('');
    setTranscriptSummary('');
    setSelectedChildId(profile.id);
    setNotice('Đã tạo hồ sơ học sinh thuộc riêng tài khoản của bạn.');
  };

  const handleShare = () => {
    const child = ownProfiles.find((p) => p.id === selectedChildId);
    const course = courses.find((c) => c.id === selectedCourseId);
    if (!child || !course) {
      setNotice('Hãy chọn cả hồ sơ học sinh và chương trình nhận hồ sơ.');
      return;
    }
    if (selectedFields.length === 0) {
      setNotice('Hãy chọn ít nhất 1 trường thông tin đồng ý chia sẻ.');
      return;
    }
    const share = createApplicationShare(parentUid, child, {
      id: `share-${Date.now()}`,
      institutionId: course.institutionId,
      courseId: course.id,
      cohortId: course.cohortId,
      sharedFields: selectedFields,
      sharedDocumentIds: [],
    });
    onCreateShare(share);
    setNotice(
      `Đã tạo bản chụp chia sẻ riêng cho trường ${course.institutionId} (chỉ gồm ${selectedFields.length} trường đã chọn).`
    );
  };

  const handleRevoke = (share: ApplicationShareSnapshot) => {
    const revoked = revokeApplicationShare(parentUid, share, 'Phụ huynh chủ động thu hồi');
    onRevokeShare(revoked.id);
    setNotice('Đã thu hồi quyền xem bản chụp hồ sơ này với trường.');
  };

  return (
    <section className="space-y-5 bg-white border border-[#E2E8F0] rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#0F172A] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#0B3B8C]" />
            Hồ sơ gia đình &amp; chia sẻ có chọn lọc
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            Mỗi hồ sơ con thuộc riêng tài khoản phụ huynh. Khi nộp cho trường, hệ thống tạo bản chụp bất biến chỉ chứa các trường bạn tick chọn và có thể thu hồi bất kỳ lúc nào.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#166534] bg-[#F0FDF4] border border-[#BBF7D0] px-2.5 py-1 rounded">
          <ShieldCheck className="w-3.5 h-3.5" />
          Không tự gửi AI với hồ sơ nhạy cảm
        </span>
      </div>

      {notice && (
        <div className="text-xs p-2.5 rounded bg-[#EFF6FF] border border-[#BFDBFE] text-[#1E3A8A]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleAddChild} className="space-y-3 bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            Thêm hồ sơ học sinh
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <label className="block sm:col-span-2">
              <span className="text-[#475569] font-medium">Họ tên học sinh</span>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Minh An"
                className="mt-1 w-full px-2.5 py-1.5 border border-[#CBD5E1] rounded bg-white"
              />
            </label>
            <label className="block">
              <span className="text-[#475569] font-medium">Năm sinh</span>
              <input
                type="number"
                min={1995}
                max={2026}
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#CBD5E1] rounded bg-white"
              />
            </label>
            <label className="block">
              <span className="text-[#475569] font-medium">Cấp học hiện tại</span>
              <select
                value={educationLevel}
                onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
                className="mt-1 w-full px-2.5 py-1.5 border border-[#CBD5E1] rounded bg-white"
              >
                {Object.entries(EDUCATION_LEVEL_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[#475569] font-medium">Khu vực ưu tiên</span>
              <input
                value={preferredDistrict}
                onChange={(e) => setPreferredDistrict(e.target.value)}
                placeholder="Ví dụ: Quận 3, TP.HCM"
                className="mt-1 w-full px-2.5 py-1.5 border border-[#CBD5E1] rounded bg-white"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-[#475569] font-medium">Tóm tắt học lực (tùy chọn)</span>
              <textarea
                rows={2}
                value={transcriptSummary}
                onChange={(e) => setTranscriptSummary(e.target.value)}
                placeholder="Không chia sẻ nếu bạn không tick chọn khi nộp."
                className="mt-1 w-full px-2.5 py-1.5 border border-[#CBD5E1] rounded bg-white"
              />
            </label>
          </div>
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-[#0B3B8C] text-white text-xs font-semibold rounded hover:bg-[#082D6B] cursor-pointer"
          >
            Lưu hồ sơ học sinh
          </button>
        </form>

        <div className="space-y-3 bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5" />
            Chia sẻ có chọn lọc cho 1 trường
          </h3>
          <div className="space-y-2.5 text-xs">
            <select
              value={selectedChildId}
              onChange={(e) => setSelectedChildId(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-[#CBD5E1] rounded bg-white"
            >
              <option value="">-- Chọn hồ sơ học sinh ({ownProfiles.length}) --</option>
              {ownProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.displayName} ({EDUCATION_LEVEL_LABELS[p.educationLevel] || p.educationLevel})
                </option>
              ))}
            </select>
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="w-full px-2.5 py-1.5 border border-[#CBD5E1] rounded bg-white"
            >
              <option value="">-- Chọn chương trình nhận hồ sơ --</option>
              {courses.slice(0, 80).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} · {institutions.find((i) => i.id === c.institutionId)?.shortName || c.institutionId}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {ALL_SHARE_FIELDS.map((field) => (
                <label key={field} className="flex items-center gap-1.5 text-[11px] text-[#334155]">
                  <input
                    type="checkbox"
                    checked={selectedFields.includes(field)}
                    onChange={() => toggleField(field)}
                  />
                  {SHAREABLE_FIELD_LABELS[field]}
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={handleShare}
              className="px-3.5 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded hover:bg-[#1E293B] cursor-pointer"
            >
              Tạo bản chụp chia sẻ riêng
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
          Lịch sử bản chụp đã chia sẻ ({ownShares.length})
        </h3>
        {ownShares.length === 0 ? (
          <p className="text-xs text-[#64748B]">Chưa có trường nào được cấp quyền xem hồ sơ con của bạn.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
            {ownShares.map((share) => {
              const child = ownProfiles.find((p) => p.id === share.childProfileId);
              const school = institutions.find((i) => i.id === share.institutionId);
              return (
                <div key={share.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-[#0F172A]">
                      {child?.displayName || share.childProfileId} → {school?.shortName || share.institutionId}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      Trường chia sẻ: {share.sharedFields.map((f) => SHAREABLE_FIELD_LABELS[f]).join(', ')} · Trạng thái:{' '}
                      <strong className={share.status === 'active' ? 'text-[#166534]' : 'text-[#B91C1C]'}>
                        {share.status === 'active' ? 'Đang chia sẻ' : 'Đã thu hồi'}
                      </strong>
                    </div>
                  </div>
                  {share.status === 'active' && (
                    <button
                      type="button"
                      onClick={() => handleRevoke(share)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#B91C1C] border border-[#FECACA] rounded hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Thu hồi
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
