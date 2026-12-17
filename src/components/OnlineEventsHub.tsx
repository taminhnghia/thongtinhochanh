import {
  Calendar,
  CheckCircle2,
  Clock,
  Laptop,
  QrCode,
  Radio,
  Ticket,
  Users,
  Video,
  X,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  EventRegistrationRecord,
  OnlineEventCategory,
  OnlineEventItem,
} from '../types/education';
import { formatVnd, parseDateParts } from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface OnlineEventsHubProps {
  events: OnlineEventItem[];
  onlineCourses: CourseWithDistance[];
  eventRegistrations: EventRegistrationRecord[];
  onRegisterEvent: (reg: Omit<EventRegistrationRecord, 'id' | 'ticketCode' | 'registeredAt'>) => EventRegistrationRecord;
  onOpenLiveStudio: (event: OnlineEventItem, role?: 'instructor' | 'learner') => void;
  onSelectCourse: (course: CourseWithDistance) => void;
}

const CATEGORY_LABELS: Record<OnlineEventCategory | 'all', string> = {
  all: 'Tất cả sự kiện & Live',
  workshop: 'Workshop thực chiến',
  'trial-class': 'Lớp học thử Online',
  'online-course': 'Khóa học Online trực tiếp',
  webinar: 'Hội thảo Tuyển sinh',
};

export default function OnlineEventsHub({
  events,
  onlineCourses,
  eventRegistrations,
  onRegisterEvent,
  onOpenLiveStudio,
  onSelectCourse,
}: OnlineEventsHubProps) {
  const [filterCat, setFilterCat] = useState<OnlineEventCategory | 'all'>('all');
  const [registerTarget, setRegisterTarget] = useState<OnlineEventItem | null>(null);
  const [attendeeName, setAttendeeName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [issuedTicket, setIssuedTicket] = useState<EventRegistrationRecord | null>(null);

  const visibleEvents = useMemo(() => {
    if (filterCat === 'all') return events;
    return events.filter((ev) => ev.category === filterCat);
  }, [events, filterCat]);

  const handleSubmitEventReg = (e: FormEvent) => {
    e.preventDefault();
    if (!registerTarget || !attendeeName.trim() || !phone.trim()) return;
    const created = onRegisterEvent({
      eventId: registerTarget.id,
      eventTitle: registerTarget.title,
      eventDate: registerTarget.date,
      timeRange: registerTarget.timeRange,
      attendeeName: attendeeName.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
    setIssuedTicket(created);
  };

  return (
    <section
      id="events"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 border-t border-[#E2E8F0]"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b-2 border-[#0B3B8C]">
        <div>
          <p className="text-xs font-semibold text-[#DC2626] tracking-wide mb-1">
            Sự kiện Tuyển sinh · Lớp học thử Online · Phòng dạy tương tác trực tuyến
          </p>
          <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A]">
            Đăng ký Sự kiện, Khóa học Online &amp; Phòng Dạy Tương tác Live
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {events[0] && (
            <button
              type="button"
              onClick={() => onOpenLiveStudio(events[0], 'instructor')}
              className="min-h-[38px] px-3.5 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Video className="w-3.5 h-3.5" />
              Mở công cụ dạy trực tuyến (Giảng viên)
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-4 flex flex-nowrap sm:flex-wrap items-center gap-1.5 p-1 bg-[#EEF2F7] rounded-md overflow-x-auto">
        {(Object.keys(CATEGORY_LABELS) as (OnlineEventCategory | 'all')[]).map((cat) => {
          const active = filterCat === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCat(cat)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-white text-[#0B3B8C] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>

      {/* Events & Online Live Cards Grid */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleEvents.map((ev) => {
          const { day, monthYear } = parseDateParts(ev.date);
          const alreadyTicket = eventRegistrations.find((r) => r.eventId === ev.id);

          return (
            <article
              key={ev.id}
              className="bg-white border border-[#E2E8F0] p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-[#0B3B8C] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-14 shrink-0 text-center border border-[#CBD5E1] bg-[#F8FAFC] py-1 tabular-nums">
                      <div className="font-mono text-base font-bold text-[#0B3B8C] leading-none">
                        {day}
                      </div>
                      <div className="text-[10px] font-semibold text-[#DC2626] mt-0.5">
                        {monthYear}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                        <span className="text-[#0B3B8C]">{CATEGORY_LABELS[ev.category]}</span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="text-[#475569]">{ev.platform}</span>
                        {ev.isLiveNow && (
                          <span className="inline-flex items-center gap-1 text-[#DC2626]">
                            <Radio className="w-3 h-3" />
                            Đang mở phòng
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] truncate mt-0.5">
                        {ev.institutionName}
                      </p>
                    </div>
                  </div>

                  <span className="font-mono text-xs font-bold text-[#DC2626] shrink-0 tabular-nums">
                    {ev.feeVnd === 0 ? 'Miễn phí' : formatVnd(ev.feeVnd)}
                  </span>
                </div>

                <div>
                  <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                    {ev.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] mt-1.5 leading-relaxed">
                    {ev.summary}
                  </p>
                </div>

                <div className="p-3 bg-[#F7F9FC] border border-[#E2E8F0] text-xs space-y-1">
                  <div className="font-semibold text-[#0F172A]">
                    Diễn giả / Giảng viên: {ev.speakerName}
                  </div>
                  <div className="text-[#64748B]">{ev.speakerRole}</div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[#475569] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0B3B8C]" />
                      {ev.timeRange}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#DC2626]" />
                      {ev.registeredCount} đã đăng ký · Còn {ev.seatsLeft} chỗ
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                {alreadyTicket ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4" />
                    Đã giữ vé: <span className="font-mono">{alreadyTicket.ticketCode}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRegisterTarget(ev);
                      setIssuedTicket(null);
                    }}
                    className="min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    Đăng ký giữ chỗ ngay
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onOpenLiveStudio(ev, 'learner')}
                  className="min-h-[38px] px-3.5 py-2 text-xs font-semibold text-[#0B3B8C] bg-[#EEF4FF] hover:bg-[#DCE8FF] border border-[#BFDBFE] rounded inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Laptop className="w-3.5 h-3.5" />
                  Vào phòng tương tác Live
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Live Online Courses Strip from Catalog */}
      {onlineCourses.length > 0 && (
        <div className="mt-6 bg-white border border-[#E2E8F0] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
            <h3 className="font-serif text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0B3B8C]" />
              Khóa học Online trực tuyến đang tuyển sinh ({onlineCourses.length} lớp)
            </h3>
            <span className="text-xs text-[#64748B]">
              Học từ xa toàn quốc · Tương tác trực tiếp cùng giảng viên
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {onlineCourses.slice(0, 3).map((course) => (
              <div
                key={course.id}
                className="p-3 bg-[#F7F9FC] border border-[#E2E8F0] flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="text-[11px] font-semibold text-[#0B3B8C]">
                    Trực tuyến · {course.institution?.shortName}
                  </div>
                  <h4 className="font-serif text-sm font-bold text-[#0F172A] mt-0.5 leading-snug">
                    {course.title}
                  </h4>
                  <p className="text-xs text-[#475569] mt-1">{course.scheduleText}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                  <span className="font-mono text-xs font-bold text-[#DC2626] tabular-nums">
                    {formatVnd(course.tuitionVnd)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectCourse(course)}
                    className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] cursor-pointer"
                  >
                    Chi tiết &amp; Đăng ký &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Event Registration + E-Ticket QR Modal */}
      {registerTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đăng ký sự kiện trực tuyến"
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4"
          onClick={() => setRegisterTarget(null)}
        >
          <div
            className="bg-white border border-[#E2E8F0] w-full sm:max-w-lg rounded-t-2xl sm:rounded-none p-5 space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
              <div>
                <p className="text-xs font-semibold text-[#DC2626]">
                  Đăng ký Sự kiện / Lớp học Online
                </p>
                <h3 className="font-serif text-lg font-bold text-[#0F172A] mt-0.5">
                  {registerTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRegisterTarget(null)}
                aria-label="Đóng"
                className="p-2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {issuedTicket ? (
              <div className="space-y-4">
                <div className="p-4 bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-[#15803D] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Đăng ký thành công! Vé điện tử đã sẵn sàng
                    </div>
                    <p className="font-mono text-base font-bold text-[#0B3B8C]">
                      {issuedTicket.ticketCode}
                    </p>
                    <p className="text-[#334155]">
                      {issuedTicket.attendeeName} · {issuedTicket.phone}
                    </p>
                    <p className="text-[#475569]">
                      Thời gian: {issuedTicket.eventDate} ({issuedTicket.timeRange})
                    </p>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] p-2 text-center shrink-0">
                    <QrCode className="w-14 h-14 text-[#0F172A]" />
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRegisterTarget(null)}
                    className="px-4 py-2 text-xs font-semibold border border-[#CBD5E1] rounded cursor-pointer"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = registerTarget;
                      setRegisterTarget(null);
                      onOpenLiveStudio(target, 'learner');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#0F172A] rounded cursor-pointer"
                  >
                    Vào phòng tương tác ngay
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitEventReg} className="space-y-3 text-xs">
                <div className="p-3 bg-[#F7F9FC] border border-[#E2E8F0] space-y-1">
                  <p className="font-semibold text-[#0B3B8C]">Nội dung chính của buổi học:</p>
                  {registerTarget.agenda.map((item) => (
                    <p key={item} className="text-[#475569]">
                      • {item}
                    </p>
                  ))}
                </div>

                <div>
                  <label className="block font-medium text-[#334155] mb-1">
                    Họ và tên *
                  </label>
                  <input
                    required
                    type="text"
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    placeholder="Nguyễn Văn An"
                    className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#334155] mb-1">
                      Số điện thoại / Zalo *
                    </label>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0909 xxx xxx"
                      className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#334155] mb-1">
                      Email nhận link phòng học
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@domain.com"
                      className="w-full h-11 px-3 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setRegisterTarget(null)}
                    className="px-4 py-2 font-semibold border border-[#CBD5E1] rounded cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="min-h-[42px] px-5 py-2 font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded cursor-pointer"
                  >
                    Xác nhận &amp; Nhận vé QR
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
