import {
  Bookmark,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  MapPin,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useState } from 'react';
import {
  CATEGORY_GROUPS,
  INSTITUTIONS,
  LEARNER_LOCATIONS,
  PROGRAM_TYPE_LABELS,
} from '../data/educationData';
import {
  AdmissionNews,
  CareerArticle,
  ClassifiedNotice,
  CourseProgram,
  CourseRegistration,
  ProgramType,
  TimeSlot,
  TrainingSystem,
} from '../types/education';
import {
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

/* ============================================================================
   1. Course Prospectus & Registration Modal
============================================================================ */
interface CourseDetailModalProps {
  course: CourseWithDistance | null;
  isSaved: boolean;
  onToggleSave: (courseId: string) => void;
  onRegister: (reg: Omit<CourseRegistration, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}

export function CourseDetailModal({
  course,
  isSaved,
  onToggleSave,
  onRegister,
  onClose,
}: CourseDetailModalProps) {
  const [learnerName, setLearnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!course) return null;

  const { fullDisplay } = parseDateParts(course.startDate);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!learnerName.trim() || !phone.trim()) return;
    onRegister({
      courseId: course.id,
      courseTitle: course.title,
      institutionName: course.institution?.name || course.campusName,
      learnerName: learnerName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      preferredSlot: course.scheduleText,
      note: note.trim(),
    });
    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={course.title}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E1DA] w-full max-w-3xl max-h-[90vh] overflow-y-auto my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs text-[#57534E] truncate">
            <span className="font-semibold text-[#0F4C81]">{course.trainingSystem}</span>
            <span aria-hidden="true"> · </span>
            <span>Mã lớp {course.code}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono text-[#C8232C] font-semibold tabular-nums">
              {formatDistanceKm(course.distanceKm, course.isOnline)}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(course.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E4E1DA] rounded hover:bg-[#FAF9F6] cursor-pointer"
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 text-[#C8232C]" /> Đã lưu
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5" /> Lưu khóa học
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa sổ chi tiết"
              className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#18181B] leading-snug">
              {course.title}
            </h2>
            <p className="text-sm font-medium text-[#44403C] mt-1.5">
              {course.institution?.name || course.campusName}
            </p>
            <p className="text-sm text-[#57534E] mt-2 leading-relaxed">
              {course.summary}
            </p>
          </div>

          {/* Core Key-Value Prospectus Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#FAF9F6] border border-[#E4E1DA] text-xs">
            <div>
              <dt className="text-[#78716C]">Ngày khai giảng &amp; Lịch học</dt>
              <dd className="text-sm font-semibold text-[#18181B] mt-0.5 flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#0F4C81] shrink-0" />
                {fullDisplay} — {course.scheduleText}
              </dd>
              <dd className="text-[#57534E] mt-0.5">Thời lượng: {course.duration}</dd>
            </div>
            <div>
              <dt className="text-[#78716C]">Địa điểm học &amp; Khoảng cách</dt>
              <dd className="text-sm font-semibold text-[#18181B] mt-0.5 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C8232C] shrink-0 mt-0.5" />
                <span>
                  {course.address}, {course.city}
                </span>
              </dd>
              <dd className="text-[#C8232C] font-medium mt-0.5 tabular-nums">
                Cách bạn {formatDistanceKm(course.distanceKm, course.isOnline)} (
                {estimateCommuteText(course.distanceKm, course.isOnline)})
              </dd>
            </div>
            <div>
              <dt className="text-[#78716C]">Chứng chỉ / Văn bằng cấp sau khóa</dt>
              <dd className="text-sm font-semibold text-[#18181B] mt-0.5">
                {course.certificateName}
              </dd>
              <dd className="text-[#57534E] mt-0.5">
                Đối tượng: {course.targetAudience}
              </dd>
            </div>
            <div>
              <dt className="text-[#78716C]">Học phí &amp; Ghi chú ưu đãi</dt>
              <dd className="font-mono text-base font-bold text-[#C8232C] mt-0.5 tabular-nums">
                {formatVnd(course.tuitionVnd)}
              </dd>
              {course.tuitionNote && (
                <dd className="text-[#57534E] mt-0.5">{course.tuitionNote}</dd>
              )}
            </div>
          </dl>

          {/* Curriculum Modules */}
          <div>
            <h3 className="font-serif text-lg font-bold text-[#18181B] pb-2 border-b border-[#E4E1DA]">
              Nội dung chương trình đào tạo
            </h3>
            <ol className="mt-3 space-y-2 text-sm text-[#44403C]">
              {course.modules.map((mod, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#0F4C81] pt-0.5 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span>{mod}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Registration Form */}
          <div className="pt-5 border-t border-[#E4E1DA]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h3 className="font-serif text-lg font-bold text-[#18181B]">
                Đăng ký giữ chỗ &amp; Nhận lịch tư vấn trực tiếp
              </h3>
              {course.institution?.hotline && (
                <span className="inline-flex items-center gap-1 text-xs text-[#57534E] tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-[#0F4C81]" />
                  Hotline cơ sở: {course.institution.hotline}
                </span>
              )}
            </div>

            {submitted ? (
              <div className="p-4 bg-[#FAF9F6] border border-[#14532D]/30 text-sm text-[#14532D] flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Đã ghi nhận đăng ký tư vấn thành công!
                  </p>
                  <p className="text-xs text-[#44403C] mt-1">
                    Hồ sơ giữ chỗ của <strong>{learnerName}</strong> cho lớp{' '}
                    <strong>{course.title}</strong> đã được lưu vào mục Hồ sơ học tập. Bộ phận tuyển sinh của cơ sở sẽ liên hệ qua số {phone}.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Họ và tên học viên *
                  </label>
                  <input
                    required
                    type="text"
                    value={learnerName}
                    onChange={(e) => setLearnerName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Số điện thoại liên hệ *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0909 xxx xxx"
                    className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Email nhận đề cương chi tiết
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hocvien@email.com"
                    className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#44403C] mb-1">
                    Ghi chú (ca học ưu tiên / câu hỏi)
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Cần tư vấn học phí sinh viên..."
                    className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
                  />
                </div>
                <div className="sm:col-span-2 pt-1 flex items-center justify-between gap-4">
                  <span className="text-xs text-[#78716C] tabular-nums">
                    Còn {course.seatsLeft} suất ưu tiên trong đợt khai giảng {fullDisplay}.
                  </span>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded transition-colors cursor-pointer"
                  >
                    Gửi đăng ký giữ chỗ
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. Post Admission Notice Modal ("Đăng tin tuyển sinh cho Trung tâm / Trường")
============================================================================ */
interface PostCourseModalProps {
  open: boolean;
  onClose: () => void;
  onPublish: (course: CourseProgram) => void;
}

export function PostCourseModal({ open, onClose, onPublish }: PostCourseModalProps) {
  const [title, setTitle] = useState('');
  const [institutionId, setInstitutionId] = useState(INSTITUTIONS[0].id);
  const [categoryId, setCategoryId] = useState(CATEGORY_GROUPS[0].id);
  const [programType, setProgramType] = useState<ProgramType>('chung-chi');
  const [trainingSystem, setTrainingSystem] = useState<TrainingSystem>('Chứng chỉ nghề');
  const [certificateName, setCertificateName] = useState('');
  const [startDate, setStartDate] = useState('2027-01-08');
  const [scheduleText, setScheduleText] = useState('Tối Thứ 2 - 4 - 6 (18:30 – 21:00)');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('Tối');
  const [duration, setDuration] = useState('08 tuần (24 buổi)');
  const [tuitionVnd, setTuitionVnd] = useState('4500000');
  const [locationId, setLocationId] = useState(LEARNER_LOCATIONS[0].id);
  const [address, setAddress] = useState('');
  const [summary, setSummary] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;

    const loc =
      LEARNER_LOCATIONS.find((l) => l.id === locationId) || LEARNER_LOCATIONS[0];
    const inst =
      INSTITUTIONS.find((i) => i.id === institutionId) || INSTITUTIONS[0];
    const cat =
      CATEGORY_GROUPS.find((c) => c.id === categoryId) || CATEGORY_GROUPS[0];

    const newCourse: CourseProgram = {
      id: `user-course-${Date.now()}`,
      title: title.trim(),
      code: `TS-${String(Math.floor(1000 + Math.random() * 9000))}`,
      institutionId: inst.id,
      categoryId: cat.id,
      subcategory: cat.subcategories[0] || cat.name,
      programType,
      trainingSystem,
      certificateName:
        certificateName.trim() || `Chứng nhận hoàn thành khóa học — ${inst.shortName}`,
      startDate,
      scheduleText: scheduleText.trim(),
      timeSlot,
      duration: duration.trim(),
      tuitionVnd: Number(tuitionVnd) || 0,
      targetAudience: 'Học viên, sinh viên và người đi làm có nhu cầu nâng cao chuyên môn.',
      summary: summary.trim(),
      modules: [
        'Học phần nền tảng lý thuyết & chuẩn mực nghề nghiệp',
        'Thực hành chuyên sâu trên dự án và tình huống thực tế',
        'Đánh giá cuối khóa và cấp chứng chỉ / giấy chứng nhận',
      ],
      campusName: inst.shortName,
      address: address.trim() || inst.address,
      district: loc.district,
      city: loc.city,
      lat: loc.lat + (Math.random() - 0.5) * 0.008,
      lng: loc.lng + (Math.random() - 0.5) * 0.008,
      views: 1,
      rating: 4.8,
      seatsLeft: 15,
      postedDate: '16/12/2026',
    };

    onPublish(newCourse);
    setTitle('');
    setCertificateName('');
    setAddress('');
    setSummary('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Đăng tin tuyển sinh khóa học mới"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E1DA] w-full max-w-2xl max-h-[90vh] overflow-y-auto my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#18181B]">
              Đăng tin tuyển sinh khóa học
            </h2>
            <p className="text-xs text-[#57534E]">
              Dành cho trường đại học, cao đẳng và trung tâm đào tạo cập nhật lịch khai giảng mới.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu đăng tin"
            className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Tên khóa học / Chương trình tuyển sinh *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Chuyên đề Quản trị Tài chính Doanh nghiệp nhỏ & vừa"
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Đơn vị đào tạo
            </label>
            <select
              value={institutionId}
              onChange={(e) => setInstitutionId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {INSTITUTIONS.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Nhóm ngành đào tạo
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {CATEGORY_GROUPS.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Loại hình chương trình
            </label>
            <select
              value={programType}
              onChange={(e) => setProgramType(e.target.value as ProgramType)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {Object.entries(PROGRAM_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Hệ đào tạo
            </label>
            <select
              value={trainingSystem}
              onChange={(e) => setTrainingSystem(e.target.value as TrainingSystem)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {[
                'Sau Đại học',
                'Đại học - Cao đẳng',
                'Trung cấp',
                'Chứng chỉ quốc tế',
                'Chứng chỉ nghề',
                'Khóa chuyên đề',
                'Bồi dưỡng kỹ năng',
              ].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Khu vực giảng dạy (để tính khoảng cách)
            </label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {LEARNER_LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Địa chỉ cơ sở chi tiết
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Số nhà, tên đường, phường..."
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Ngày khai giảng
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Ca học chính
            </label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value as TimeSlot)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            >
              {['Sáng', 'Chiều', 'Tối', 'Cuối tuần', 'Linh hoạt'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Thời khóa biểu chi tiết
            </label>
            <input
              type="text"
              value={scheduleText}
              onChange={(e) => setScheduleText(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Học phí (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={tuitionVnd}
              onChange={(e) => setTuitionVnd(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded font-mono tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Thời lượng khóa học
            </label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Văn bằng / Chứng chỉ cấp sau khóa
            </label>
            <input
              type="text"
              value={certificateName}
              onChange={(e) => setCertificateName(e.target.value)}
              placeholder="VD: Chứng chỉ nghề quốc gia..."
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#44403C] mb-1">
              Tóm tắt nội dung đào tạo *
            </label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Mô tả mục tiêu đầu ra, điểm nổi bật của chương trình và đối tượng phù hợp..."
              className="w-full p-3 text-sm bg-[#FAF9F6] border border-[#D6D2C9] rounded focus:outline-none focus:border-[#18181B] focus:bg-white"
            />
          </div>

          <div className="sm:col-span-2 pt-2 flex justify-end gap-3 border-t border-[#E4E1DA]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#44403C] hover:bg-[#F3F1EC] rounded cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded cursor-pointer"
            >
              Đăng lên chuyên trang ngay
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
   3. Saved & Registered Learner Folder Drawer
============================================================================ */
interface SavedDrawerProps {
  open: boolean;
  onClose: () => void;
  savedCourses: CourseWithDistance[];
  registrations: CourseRegistration[];
  onSelectCourse: (course: CourseWithDistance) => void;
  onRemoveSaved: (courseId: string) => void;
  onRemoveRegistration: (regId: string) => void;
}

export function SavedDrawer({
  open,
  onClose,
  savedCourses,
  registrations,
  onSelectCourse,
  onRemoveSaved,
  onRemoveRegistration,
}: SavedDrawerProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hồ sơ học tập của bạn"
      className="fixed inset-0 z-50 bg-black/45 flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md h-full overflow-y-auto border-l border-[#E4E1DA] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-bold text-[#18181B]">
              Hồ sơ học tập của bạn
            </h2>
            <p className="text-xs text-[#57534E]">
              Khóa học đã đánh dấu và danh sách phiếu đăng ký giữ chỗ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hồ sơ học tập"
            className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 flex-1">
          <div>
            <h3 className="text-xs font-semibold text-[#0F4C81] pb-2 border-b border-[#E4E1DA] tabular-nums">
              Khóa học đã lưu ({savedCourses.length})
            </h3>
            {savedCourses.length === 0 ? (
              <p className="text-xs text-[#78716C] mt-3">
                Bạn chưa đánh dấu khóa học nào. Nhấn biểu tượng lưu trên mỗi khóa học để so sánh khoảng cách và học phí.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#E4E1DA]">
                {savedCourses.map((c) => (
                  <li key={c.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCourse(c);
                          onClose();
                        }}
                        className="text-left text-sm font-semibold text-[#18181B] hover:text-[#C8232C] leading-snug cursor-pointer"
                      >
                        {c.title}
                      </button>
                      <p className="text-xs text-[#57534E] mt-1 tabular-nums">
                        {formatDistanceKm(c.distanceKm, c.isOnline)} ·{' '}
                        {formatVnd(c.tuitionVnd)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveSaved(c.id)}
                      aria-label="Bỏ lưu"
                      className="p-1.5 text-[#78716C] hover:text-[#C8232C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#14532D] pb-2 border-b border-[#E4E1DA] tabular-nums">
              Phiếu đăng ký giữ chỗ ({registrations.length})
            </h3>
            {registrations.length === 0 ? (
              <p className="text-xs text-[#78716C] mt-3">
                Chưa có phiếu đăng ký nào. Chọn một khóa học bất kỳ để gửi thông tin tư vấn.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {registrations.map((reg) => (
                  <li
                    key={reg.id}
                    className="p-3.5 bg-[#FAF9F6] border border-[#E4E1DA] text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-[#18181B]">
                        {reg.courseTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveRegistration(reg.id)}
                        aria-label="Xóa phiếu đăng ký"
                        className="text-[#78716C] hover:text-[#C8232C] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-[#57534E] mt-1">{reg.institutionName}</p>
                    <p className="text-[#44403C] mt-1.5 tabular-nums">
                      Học viên: <strong>{reg.learnerName}</strong> · ĐT: {reg.phone}
                    </p>
                    <p className="text-[#78716C] mt-0.5 tabular-nums">
                      Gửi lúc: {reg.createdAt}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   4. Editorial Reader Modal (News, Career Articles & Classified Notices)
============================================================================ */
export type EditorialReaderItem =
  | { kind: 'news'; data: AdmissionNews }
  | { kind: 'article'; data: CareerArticle }
  | { kind: 'classified'; data: ClassifiedNotice };

interface EditorialReaderModalProps {
  item: EditorialReaderItem | null;
  onClose: () => void;
  onApplyFilter: (filter: { categoryId?: string; programType?: ProgramType }) => void;
}

export function EditorialReaderModal({
  item,
  onClose,
  onApplyFilter,
}: EditorialReaderModalProps) {
  if (!item) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#E4E1DA] w-full max-w-2xl max-h-[88vh] overflow-y-auto my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-6 py-4 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#C8232C]">
            {item.kind === 'news'
              ? `Tin tức Tuyển sinh · ${item.data.category}`
              : item.kind === 'article'
              ? 'Tư vấn ngành nghề'
              : item.data.kicker}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bài đọc"
            className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <article className="p-6 sm:p-8 max-w-prose">
          {item.kind === 'news' && (
            <>
              <p className="text-xs text-[#78716C] tabular-nums">
                Cập nhật ngày {item.data.date}
              </p>
              <h2 className="font-serif text-2xl font-bold text-[#18181B] mt-2 leading-snug">
                {item.data.title}
              </h2>
              <p className="text-sm font-medium text-[#44403C] mt-3 pb-4 border-b border-[#E4E1DA] leading-relaxed">
                {item.data.summary}
              </p>
              <div className="mt-4 space-y-4 text-sm text-[#292524] leading-relaxed">
                {item.data.body.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              {item.data.relatedCategoryId && (
                <div className="mt-6 pt-4 border-t border-[#E4E1DA]">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyFilter({ categoryId: item.data.relatedCategoryId });
                      onClose();
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded cursor-pointer"
                  >
                    Xem các khóa học liên quan &rarr;
                  </button>
                </div>
              )}
            </>
          )}

          {item.kind === 'article' && (
            <>
              <p className="text-xs text-[#78716C] tabular-nums">
                {item.data.author} · {item.data.date} · {item.data.readTime}
              </p>
              <h2 className="font-serif text-2xl font-bold text-[#18181B] mt-2 leading-snug">
                {item.data.title}
              </h2>
              <div className="mt-5 space-y-4 text-[15px] text-[#292524] leading-relaxed">
                {item.data.paragraphs.map((p, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-4xl first-letter:font-serif first-letter:font-bold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none first-letter:text-[#C8232C]'
                        : undefined
                    }
                  >
                    {p}
                  </p>
                ))}
              </div>
              <div className="mt-6 p-4 bg-[#FAF9F6] border border-[#E4E1DA]">
                <h3 className="font-serif text-sm font-bold text-[#18181B] mb-2">
                  Ghi chú nhanh cho học viên
                </h3>
                <ul className="space-y-1.5 text-xs text-[#44403C]">
                  {item.data.takeaways.map((t, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#C8232C]">▪</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {item.kind === 'classified' && (
            <>
              <h2 className="font-serif text-2xl font-bold text-[#18181B] leading-snug">
                {item.data.headline}
              </h2>
              <p className="text-sm text-[#44403C] mt-2 leading-relaxed">
                {item.data.subline}
              </p>

              <dl className="mt-4 p-4 bg-[#FAF9F6] border border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-[#78716C]">Đơn vị tổ chức</dt>
                  <dd className="font-semibold text-[#18181B] mt-0.5">
                    {item.data.organizer}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#78716C]">Địa điểm tiếp nhận</dt>
                  <dd className="font-semibold text-[#18181B] mt-0.5">
                    {item.data.venue}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#78716C]">Thời hạn / Khai giảng</dt>
                  <dd className="font-semibold text-[#C8232C] mt-0.5 tabular-nums">
                    {item.data.deadline}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#78716C]">Chỉ tiêu / Quy mô</dt>
                  <dd className="font-semibold text-[#0F4C81] mt-0.5">
                    {item.data.highlightMetric}
                  </dd>
                </div>
              </dl>

              <ul className="mt-5 space-y-2.5 text-sm text-[#292524] leading-relaxed">
                {item.data.details.map((d, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="text-[#C8232C] font-bold">▪</span>
                    <span>{d}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 pt-4 border-t border-[#E4E1DA]">
                <button
                  type="button"
                  onClick={() => {
                    onApplyFilter({
                      categoryId: item.data.filterCategoryId,
                      programType: item.data.filterProgramType,
                    });
                    onClose();
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded cursor-pointer"
                >
                  Lọc các khóa học thuộc thông báo này &rarr;
                </button>
              </div>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
