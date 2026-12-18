import { Bell, BellRing, Calendar, MapPin, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ExamScheduleItem,
  INITIAL_EXAM_SCHEDULES,
} from '../data/learningSuiteData';
import { formatVnd } from '../utils/distance';

interface ExamCalendarHubProps {
  savedExamIds: string[];
  onToggleSaveExam: (examId: string) => void;
  onFilterByCategory: (categoryId: string) => void;
}

type ExamCategoryFilter =
  | 'Tất cả'
  | ExamScheduleItem['category']
  | 'Đã đặt nhắc';

const EXAM_CATEGORIES: ExamCategoryFilter[] = [
  'Tất cả',
  'Ngoại ngữ',
  'Tin học & Dữ liệu',
  'Tài chính – Kế toán',
  'Đánh giá năng lực',
  'Đã đặt nhắc',
];

export default function ExamCalendarHub({
  savedExamIds,
  onToggleSaveExam,
  onFilterByCategory,
}: ExamCalendarHubProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ExamCategoryFilter>('Tất cả');
  const [keyword, setKeyword] = useState('');

  const filteredExams = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return INITIAL_EXAM_SCHEDULES.filter((item) => {
      if (selectedCategory === 'Đã đặt nhắc') {
        if (!savedExamIds.includes(item.id)) return false;
      } else if (
        selectedCategory !== 'Tất cả' &&
        item.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.examName.toLowerCase().includes(q) ||
        item.organizer.toLowerCase().includes(q) ||
        item.locations.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, keyword, savedExamIds]);

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl p-4 sm:p-5 space-y-4">
        {/* Compact Header & Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#DC2626]">
              Lịch Thi &amp; Chứng Chỉ Quốc Gia – Quốc Tế 2027
            </p>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5 text-balance">
              Theo dõi ngày thi, hạn nộp hồ sơ &amp; lệ phí thi mới nhất
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm IELTS, VSTEP, MOS, UEH..."
                className="w-full min-h-[40px] pl-8 pr-3 py-1.5 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
              />
            </div>
            <div className="text-xs font-semibold text-[#0B3B8C] bg-[#F1F5F9] px-3 py-2 rounded-lg tabular-nums whitespace-nowrap">
              Nhắc lịch: {savedExamIds.length} kỳ thi
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {EXAM_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            const count =
              cat === 'Đã đặt nhắc'
                ? savedExamIds.length
                : cat === 'Tất cả'
                ? INITIAL_EXAM_SCHEDULES.length
                : INITIAL_EXAM_SCHEDULES.filter((e) => e.category === cat).length;

            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0B3B8C] text-white'
                    : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:border-[#0B3B8C]/40 hover:text-[#0F172A]'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        {/* Compact 2-Column Exam Grid */}
        {filteredExams.length === 0 ? (
          <div className="text-center py-8 bg-[#F8FAFC] rounded-lg border border-dashed border-[#CBD5E1]">
            <p className="text-sm font-medium text-[#475569]">
              {selectedCategory === 'Đã đặt nhắc'
                ? 'Bạn chưa đặt nhắc lịch kỳ thi nào. Nhấn "Đặt nhắc lịch thi" trên kỳ thi bạn quan tâm.'
                : 'Không tìm thấy kỳ thi phù hợp từ khóa hiện tại.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {filteredExams.map((exam) => {
              const isSaved = savedExamIds.includes(exam.id);
              return (
                <article
                  key={exam.id}
                  className="editorial-card rounded-lg p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-[#0B3B8C] uppercase tracking-wider">
                        {exam.category} · {exam.format}
                      </span>
                      <span className="text-[#DC2626] tabular-nums">
                        Hạn ĐK: {exam.registrationDeadline}
                      </span>
                    </div>

                    <h4 className="font-serif text-[15px] font-bold text-[#0F172A] leading-snug">
                      {exam.examName}
                    </h4>

                    <p className="text-xs text-[#475569]">
                      Đơn vị tổ chức:{' '}
                      <span className="font-medium text-[#0F172A]">
                        {exam.organizer}
                      </span>
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-2.5">
                      <div className="flex items-center gap-1.5 text-[#0F172A]">
                        <Calendar className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0" />
                        <span className="tabular-nums font-semibold">
                          Thi: {exam.examDate}
                        </span>
                      </div>
                      <div className="text-right font-semibold text-[#DC2626] tabular-nums">
                        Lệ phí: {formatVnd(exam.feeVnd)}
                      </div>
                      <div className="col-span-2 flex items-start gap-1.5 text-[#475569] border-t border-[#E2E8F0] pt-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0 mt-0.5" />
                        <span>{exam.locations}</span>
                      </div>
                    </div>

                    <p className="text-xs text-[#475569] leading-relaxed">
                      <Sparkles className="w-3.5 h-3.5 inline text-[#0B3B8C] mr-1 -mt-0.5" />
                      {exam.tips}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => onToggleSaveExam(exam.id)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isSaved
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#F1F5F9] text-[#0F172A] hover:bg-[#E2E8F0]'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BellRing className="w-3.5 h-3.5" />
                          Đã đặt nhắc lịch thi
                        </>
                      ) : (
                        <>
                          <Bell className="w-3.5 h-3.5" />
                          Đặt nhắc lịch thi
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onFilterByCategory(exam.relatedCategoryId)}
                      className="min-h-[40px] px-3 py-1.5 rounded-md text-xs font-semibold text-[#0B3B8C] border border-[#0B3B8C]/30 hover:bg-[#0B3B8C] hover:text-white transition-colors cursor-pointer"
                    >
                      Tìm khóa luyện thi →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
