import { GitCompare, X } from 'lucide-react';
import { useState } from 'react';
import {
  estimateCommuteText,
  formatDistanceKm,
  formatVnd,
  parseDateParts,
} from '../utils/distance';
import { CourseWithDistance } from './CourseBoard';

interface CompareBarProps {
  courses: CourseWithDistance[];
  onRemove: (courseId: string) => void;
  onClearAll: () => void;
  onSelectCourse: (course: CourseWithDistance) => void;
}

export default function CompareBar({
  courses,
  onRemove,
  onClearAll,
  onSelectCourse,
}: CompareBarProps) {
  const [modalOpen, setModalOpen] = useState(false);

  if (courses.length === 0) return null;

  return (
    <>
      {/* Compact Bottom Compare Tray (clears MobileBottomNav on mobile) */}
      <div className="fixed bottom-16 lg:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-3xl bg-[#18181B] text-white border border-[#27272A] px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-lg flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded sm:rounded-none">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <GitCompare className="w-4 h-4 text-[#FCA5A5] shrink-0" />
          <div className="text-xs truncate">
            <span className="font-semibold tabular-nums">
              So sánh ({courses.length}/3):
            </span>{' '}
            <span className="text-white/80">
              {courses.map((c) => c.code).join(' · ')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[36px] px-2.5 py-1.5 text-xs text-white/75 hover:text-white cursor-pointer"
          >
            Bỏ chọn
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold bg-[#C8232C] hover:bg-[#9E1B22] text-white rounded transition-colors whitespace-nowrap cursor-pointer"
          >
            So sánh ngay
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Modal (Bottom-sheet on mobile) */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="So sánh các khóa học"
          className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white border border-[#E4E1DA] w-full sm:max-w-5xl max-h-[92vh] rounded-t-2xl sm:rounded-none overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sm:hidden pt-2.5 flex justify-center">
              <div className="w-10 h-1 bg-[#D6D2C9] rounded-full" />
            </div>
            <div className="sticky top-0 bg-white border-b border-[#E4E1DA] px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[#18181B]">
                  Bảng so sánh khóa học trực tiếp
                </h2>
                <p className="text-xs text-[#57534E]">
                  Đối chiếu khoảng cách di chuyển, học phí, lịch học và văn bằng cấp sau khóa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng bảng so sánh"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b-2 border-[#18181B]">
                    <th className="py-3 pr-4 text-xs font-semibold text-[#57534E] w-40">
                      Tiêu chí đối chiếu
                    </th>
                    {courses.map((c) => (
                      <th key={c.id} className="py-3 px-4 align-top">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-serif text-base font-bold text-[#18181B] leading-snug">
                            {c.title}
                          </span>
                          <button
                            type="button"
                            onClick={() => onRemove(c.id)}
                            aria-label={`Bỏ ${c.title}`}
                            className="p-1 text-[#78716C] hover:text-[#C8232C] shrink-0 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-xs font-normal text-[#57534E] mt-1">
                          {c.institution?.shortName || c.campusName}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E1DA] text-xs sm:text-sm">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#57534E]">
                      Khoảng cách &amp; Di chuyển
                    </td>
                    {courses.map((c) => (
                      <td key={c.id} className="py-3 px-4 tabular-nums">
                        <div className="font-mono font-semibold text-[#C8232C]">
                          {formatDistanceKm(c.distanceKm, c.isOnline)}
                        </div>
                        <div className="text-xs text-[#57534E]">
                          {estimateCommuteText(c.distanceKm, c.isOnline)} · {c.district}
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-[#FAF9F6]">
                    <td className="py-3 pr-4 font-semibold text-[#57534E]">
                      Học phí niêm yết
                    </td>
                    {courses.map((c) => (
                      <td key={c.id} className="py-3 px-4 font-mono font-bold text-[#18181B] tabular-nums">
                        {formatVnd(c.tuitionVnd)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#57534E]">
                      Hệ đào tạo
                    </td>
                    {courses.map((c) => (
                      <td key={c.id} className="py-3 px-4 text-[#18181B]">
                        {c.trainingSystem}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-[#FAF9F6]">
                    <td className="py-3 pr-4 font-semibold text-[#57534E]">
                      Chứng chỉ / Văn bằng
                    </td>
                    {courses.map((c) => (
                      <td key={c.id} className="py-3 px-4 text-[#44403C]">
                        {c.certificateName}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-[#57534E]">
                      Khai giảng &amp; Lịch học
                    </td>
                    {courses.map((c) => (
                      <td key={c.id} className="py-3 px-4 tabular-nums">
                        <div className="font-semibold text-[#0F4C81]">
                          {parseDateParts(c.startDate).fullDisplay}
                        </div>
                        <div className="text-xs text-[#44403C] mt-0.5">
                          {c.scheduleText} ({c.duration})
                        </div>
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-[#FAF9F6]">
                    <td className="py-3 pr-4 font-semibold text-[#57534E]">
                      Chỉ tiêu còn lại
                    </td>
                    {courses.map((c) => (
                      <td key={c.id} className="py-3 px-4 tabular-nums">
                        Còn <strong>{c.seatsLeft}</strong> suất
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-4 pr-4 font-semibold text-[#57534E]">
                      Hành động
                    </td>
                    {courses.map((c) => (
                      <td key={c.id} className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setModalOpen(false);
                            onSelectCourse(c);
                          }}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#C8232C] hover:bg-[#9E1B22] rounded transition-colors cursor-pointer"
                        >
                          Xem chi tiết &amp; Đăng ký
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
