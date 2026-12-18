import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  Star,
  UserCheck,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  INDUSTRY_MENTORS,
  IndustryMentor,
  MentorBookingRecord,
} from '../data/learningSuiteData';

interface MentorBookingHubProps {
  bookings: MentorBookingRecord[];
  defaultLearnerName: string;
  onBookMentor: (booking: MentorBookingRecord) => void;
}

type TrackFilter = 'Tất cả' | IndustryMentor['track'];

const TRACK_FILTERS: TrackFilter[] = [
  'Tất cả',
  'Dữ liệu & BI',
  'Tài chính – Kế toán',
  'CNTT & AI',
  'Marketing & Sales',
];

export default function MentorBookingHub({
  bookings,
  defaultLearnerName,
  onBookMentor,
}: MentorBookingHubProps) {
  const [selectedTrack, setSelectedTrack] = useState<TrackFilter>('Tất cả');
  const [activeMentorId, setActiveMentorId] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [learnerName, setLearnerName] = useState(defaultLearnerName || '');
  const [phone, setPhone] = useState('');
  const [goal, setGoal] = useState('');
  const [latestBooking, setLatestBooking] =
    useState<MentorBookingRecord | null>(null);

  const filteredMentors = useMemo(() => {
    if (selectedTrack === 'Tất cả') return INDUSTRY_MENTORS;
    return INDUSTRY_MENTORS.filter((m) => m.track === selectedTrack);
  }, [selectedTrack]);

  const handleOpenBooking = (mentor: IndustryMentor, slot?: string) => {
    setActiveMentorId(mentor.id);
    setSelectedSlot(slot || mentor.nextSlots[0] || '');
    setLatestBooking(null);
  };

  const handleConfirmBooking = (e: FormEvent, mentor: IndustryMentor) => {
    e.preventDefault();
    if (!learnerName.trim() || !phone.trim() || !selectedSlot) return;
    const now = new Date();
    const record: MentorBookingRecord = {
      id: `mb-${Date.now()}`,
      mentorId: mentor.id,
      mentorName: mentor.name,
      mentorRole: mentor.role,
      slot: selectedSlot,
      learnerName: learnerName.trim(),
      phone: phone.trim(),
      goal: goal.trim() || 'Tư vấn lộ trình chọn khóa học & chuyển nghề',
      bookingCode: `MT-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: `${String(now.getDate()).padStart(2, '0')}/${String(
        now.getMonth() + 1
      ).padStart(2, '0')}/${now.getFullYear()}`,
    };
    onBookMentor(record);
    setLatestBooking(record);
    setActiveMentorId(null);
    setGoal('');
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#DC2626]">
              Cố Vấn 1-1 Cùng Cựu Học Viên &amp; Chuyên Gia Ngành
            </p>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5 text-balance">
              Hỏi thẳng người trong nghề trước khi đầu tư thời gian &amp; học phí
            </h3>
          </div>
          <span className="text-xs text-[#0B3B8C] font-semibold tabular-nums">
            Miễn phí 20 phút đầu · Đã đặt: {bookings.length} lịch hẹn
          </span>
        </div>

        {/* Track Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {TRACK_FILTERS.map((track) => {
            const active = selectedTrack === track;
            return (
              <button
                key={track}
                type="button"
                onClick={() => setSelectedTrack(track)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B3B8C] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:border-[#0B3B8C]/40 hover:text-[#0F172A]'
                }`}
              >
                {track}
              </button>
            );
          })}
        </div>

        {latestBooking && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Đã giữ lịch cố vấn 1-1 cùng{' '}
                <strong>{latestBooking.mentorName}</strong> ({latestBooking.slot})
                · Mã hẹn:{' '}
                <strong className="tabular-nums">
                  {latestBooking.bookingCode}
                </strong>
              </span>
            </div>
            <span className="font-semibold">
              Link phòng gọi sẽ gửi qua SĐT {latestBooking.phone}
            </span>
          </div>
        )}

        {/* Mentor Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {filteredMentors.map((mentor) => {
            const isBookingOpen = activeMentorId === mentor.id;
            return (
              <article
                key={mentor.id}
                className="editorial-card rounded-lg p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0B3B8C]">
                        {mentor.track} · {mentor.experienceYears} năm kinh nghiệm
                      </div>
                      <h4 className="font-serif text-base font-bold text-[#0F172A] mt-0.5">
                        {mentor.name}
                      </h4>
                      <p className="text-xs font-medium text-[#334155]">
                        {mentor.role}
                      </p>
                      <p className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5">
                        <Briefcase className="w-3 h-3 shrink-0" />
                        {mentor.company}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-[#DC2626] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#DC2626] text-[#DC2626]" />
                        {mentor.rating.toFixed(1)}
                      </div>
                      <div className="text-[11px] text-[#64748B] tabular-nums">
                        {mentor.sessionsCompleted} buổi 1-1
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] font-medium text-[#0B3B8C] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md px-2.5 py-1.5 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{mentor.alumniOf}</span>
                  </div>

                  <p className="text-xs text-[#475569] leading-relaxed">
                    {mentor.bio}
                  </p>

                  <ul className="space-y-1 text-xs text-[#334155]">
                    {mentor.topics.map((topic) => (
                      <li key={topic} className="flex items-start gap-1.5">
                        <span className="text-[#DC2626] font-bold">·</span>
                        <span>{topic}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Quick Slot Selection */}
                  <div className="pt-1">
                    <div className="text-[11px] font-semibold text-[#64748B] mb-1.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Khung giờ trống gần nhất ({mentor.feeLabel}):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {mentor.nextSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => handleOpenBooking(mentor, slot)}
                          className={`min-h-[34px] px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors cursor-pointer ${
                            isBookingOpen && selectedSlot === slot
                              ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                              : 'bg-white text-[#334155] border-[#CBD5E1] hover:border-[#0B3B8C]'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {isBookingOpen ? (
                  <form
                    onSubmit={(e) => handleConfirmBooking(e, mentor)}
                    className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg p-3 space-y-2"
                  >
                    <div className="text-xs font-bold text-[#0B3B8C]">
                      Đặt lịch 1-1: {selectedSlot}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={learnerName}
                        onChange={(e) => setLearnerName(e.target.value)}
                        placeholder="Họ tên của bạn"
                        className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                      />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Số điện thoại / Zalo"
                        className="min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                      />
                    </div>
                    <input
                      type="text"
                      value={goal}
                      onChange={(e) => setGoal(e.target.value)}
                      placeholder="Câu hỏi bạn muốn hỏi chuyên gia..."
                      className="w-full min-h-[40px] px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-md"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="min-h-[40px] px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#DC2626] text-white hover:bg-[#B91C1C] cursor-pointer"
                      >
                        Xác nhận giữ lịch miễn phí
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveMentorId(null)}
                        className="min-h-[40px] px-3 py-1.5 rounded-md text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-emerald-700">
                      {mentor.feeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenBooking(mentor)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#0B3B8C] text-white hover:bg-[#092E6E] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      Đặt lịch cố vấn 1-1
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Booked Sessions Summary */}
        {bookings.length > 0 && (
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B3B8C]">
              Lịch hẹn cố vấn 1-1 của bạn ({bookings.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {bookings.slice(0, 4).map((b) => (
                <div
                  key={b.id}
                  className="bg-white border border-[#E2E8F0] rounded-md px-3 py-2 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-[#0F172A]">
                      {b.mentorName} · {b.slot}
                    </div>
                    <div className="text-[11px] text-[#64748B] line-clamp-1">
                      {b.goal}
                    </div>
                  </div>
                  <span className="font-bold text-[#0B3B8C] tabular-nums shrink-0">
                    {b.bookingCode}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
