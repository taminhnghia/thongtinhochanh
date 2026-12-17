import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import {
  CareerArticle,
  ClassifiedNotice,
  PollData,
} from '../types/education';

interface EditorialBottomSectionProps {
  classifiedNotices: ClassifiedNotice[];
  onSelectClassified: (notice: ClassifiedNotice) => void;
  careerArticles: CareerArticle[];
  onSelectArticle: (article: CareerArticle) => void;
  poll: PollData;
  votedOptionId: string | null;
  onVotePoll: (optionId: string) => void;
}

export default function EditorialBottomSection({
  classifiedNotices,
  onSelectClassified,
  careerArticles,
  onSelectArticle,
  poll,
  votedOptionId,
  onVotePoll,
}: EditorialBottomSectionProps) {
  const [selectedChoice, setSelectedChoice] = useState<string>(
    votedOptionId || poll.options[0]?.id || ''
  );
  const [imgFailed, setImgFailed] = useState(false);

  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
  const leadArticle = careerArticles[0];
  const secondaryArticles = careerArticles.slice(1);

  return (
    <section
      id="guide"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-[#E4E1DA] space-y-12"
    >
      {/* Tuoi Tre Broadsheet Display Classifieds Strip */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b-2 border-[#18181B]">
          <div>
            <p className="text-xs font-medium text-[#C8232C] mb-1">
              Chuyên trang Quảng cáo &amp; Thông báo Tuyển sinh
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#18181B]">
              Thông báo đặc biệt, Học bổng &amp; Khóa dã ngoại
            </h2>
          </div>
          <span className="text-xs text-[#57534E]">
            Nhấn vào từng thông báo để xem chi tiết &amp; lọc khóa học tương ứng
          </span>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {classifiedNotices.map((notice) => {
            const topRuleClass =
              notice.accentStyle === 'crimson'
                ? 'border-t-[#C8232C]'
                : notice.accentStyle === 'cobalt'
                ? 'border-t-[#0F4C81]'
                : notice.accentStyle === 'warm'
                ? 'border-t-[#8C3B00]'
                : 'border-t-[#18181B]';

            const kickerColor =
              notice.accentStyle === 'crimson'
                ? 'text-[#C8232C]'
                : notice.accentStyle === 'cobalt'
                ? 'text-[#0F4C81]'
                : notice.accentStyle === 'warm'
                ? 'text-[#8C3B00]'
                : 'text-[#18181B]';

            return (
              <button
                key={notice.id}
                type="button"
                onClick={() => onSelectClassified(notice)}
                className={`group text-left bg-white border border-[#E4E1DA] border-t-4 ${topRuleClass} p-5 flex flex-col justify-between hover:bg-[#FAF9F6] transition-colors cursor-pointer`}
              >
                <div>
                  <p className={`text-xs font-semibold ${kickerColor}`}>
                    {notice.kicker}
                  </p>
                  <h3 className="font-serif text-lg font-bold text-[#18181B] group-hover:text-[#C8232C] transition-colors mt-1.5 leading-snug">
                    {notice.headline}
                  </h3>
                  <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
                    {notice.subline}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#EAE6DD] space-y-1 text-xs">
                  <div className="font-medium text-[#18181B]">
                    {notice.organizer}
                  </div>
                  <div className="text-[#57534E] tabular-nums">
                    {notice.deadline} · {notice.highlightMetric}
                  </div>
                  <div className="pt-1.5 inline-flex items-center gap-1 font-semibold text-[#0F4C81] group-hover:text-[#C8232C]">
                    Xem thông báo <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Career Advice + Interactive Reader Poll (matching mockups #1 & #3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Tư vấn Ngành nghề (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-[#E4E1DA] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-[#18181B]">
              <h2 className="font-serif text-xl font-bold text-[#18181B]">
                Tư vấn ngành nghề
              </h2>
              <span className="text-xs text-[#57534E]">Cẩm nang chọn khóa học</span>
            </div>

            {leadArticle && (
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                <button
                  type="button"
                  onClick={() => onSelectArticle(leadArticle)}
                  className="sm:col-span-5 aspect-[4/3] bg-[#EAE6DD] overflow-hidden cursor-pointer block w-full"
                >
                  {leadArticle.image && !imgFailed ? (
                    <img
                      src={leadArticle.image}
                      alt={leadArticle.title}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed(true)}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4 text-xs text-[#57534E]">
                      Cẩm nang tư vấn ngành nghề
                    </div>
                  )}
                </button>

                <div className="sm:col-span-7">
                  <p className="text-xs text-[#57534E] tabular-nums">
                    {leadArticle.date} · {leadArticle.readTime}
                  </p>
                  <h3 className="font-serif text-lg font-bold text-[#18181B] mt-1 leading-snug">
                    <button
                      type="button"
                      onClick={() => onSelectArticle(leadArticle)}
                      className="text-left hover:text-[#C8232C] transition-colors cursor-pointer"
                    >
                      {leadArticle.title}
                    </button>
                  </h3>
                  <p className="text-sm text-[#44403C] mt-2 leading-relaxed">
                    {leadArticle.excerpt}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectArticle(leadArticle)}
                    className="mt-3 text-xs font-semibold text-[#C8232C] hover:underline cursor-pointer"
                  >
                    Đọc toàn bộ bài viết &rarr;
                  </button>
                </div>
              </div>
            )}
          </div>

          {secondaryArticles.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[#E4E1DA] grid grid-cols-1 sm:grid-cols-2 gap-4">
              {secondaryArticles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onSelectArticle(art)}
                  className="text-left group cursor-pointer"
                >
                  <p className="text-xs text-[#78716C] tabular-nums">
                    {art.date} · {art.readTime}
                  </p>
                  <h4 className="font-serif text-sm font-bold text-[#18181B] group-hover:text-[#C8232C] transition-colors mt-1 leading-snug">
                    {art.title}
                  </h4>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Khảo sát Bạn đọc (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E4E1DA] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-3 border-b-2 border-[#18181B]">
              <h2 className="font-serif text-xl font-bold text-[#18181B]">
                Khảo sát bạn đọc
              </h2>
              <span className="text-xs text-[#57534E] tabular-nums">
                {totalVotes.toLocaleString('vi-VN')} lượt bình chọn
              </span>
            </div>

            <p className="mt-4 text-sm font-semibold text-[#18181B] leading-snug">
              {poll.question}
            </p>

            {votedOptionId ? (
              <div className="mt-4 space-y-3.5">
                {poll.options.map((opt) => {
                  const pct =
                    totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                  const isMine = opt.id === votedOptionId;
                  return (
                    <div key={opt.id}>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span
                          className={
                            isMine
                              ? 'font-semibold text-[#C8232C]'
                              : 'text-[#44403C]'
                          }
                        >
                          {opt.label}
                        </span>
                        <span className="font-mono font-semibold text-[#18181B] tabular-nums shrink-0">
                          {pct}% ({opt.votes})
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 bg-[#F3F1EC] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isMine ? 'bg-[#C8232C]' : 'bg-[#0F4C81]/75'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                <p className="pt-2 text-xs text-[#57534E] inline-flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#14532D]" />
                  Cảm ơn bạn đã gửi ý kiến khảo sát.
                </p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (selectedChoice) onVotePoll(selectedChoice);
                }}
                className="mt-4 space-y-2.5"
              >
                {poll.options.map((opt) => (
                  <label
                    key={opt.id}
                    className="flex items-start gap-2.5 p-2.5 border border-[#E4E1DA] hover:bg-[#FAF9F6] cursor-pointer text-sm text-[#18181B]"
                  >
                    <input
                      type="radio"
                      name="reader-poll"
                      value={opt.id}
                      checked={selectedChoice === opt.id}
                      onChange={() => setSelectedChoice(opt.id)}
                      className="mt-1 accent-[#C8232C]"
                    />
                    <span className="leading-snug">{opt.label}</span>
                  </label>
                ))}

                <div className="pt-2">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0F4C81] hover:bg-[#18181B] rounded transition-colors cursor-pointer"
                  >
                    Gửi bình chọn &amp; Xem kết quả
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
