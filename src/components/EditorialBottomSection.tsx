import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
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
  const { tn, formatNumber } = useLanguage();
  const [selectedChoice, setSelectedChoice] = useState<string>(
    votedOptionId || poll.options[0]?.id || ''
  );

  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);

  return (
    <section
      id="guide"
      className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5"
    >
      {/* Compact Special Notices Strip */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b-2 border-[#0B3B8C]">
          <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A]">
            {tn('home.specialNoticesTitle')}
          </h2>
          <span className="text-xs text-[#64748B]">
            {tn('home.specialNoticesHint')}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {classifiedNotices.slice(0, 4).map((notice) => {
            const isCrimson = notice.accentStyle === 'crimson';
            return (
              <button
                key={notice.id}
                type="button"
                onClick={() => onSelectClassified(notice)}
                className={`group text-left editorial-card border-t-2 ${
                  isCrimson ? 'border-t-[#DC2626]' : 'border-t-[#0B3B8C]'
                } rounded-xl p-3.5 flex flex-col justify-between cursor-pointer`}
              >
                <div>
                  <p
                    className={`text-[11px] font-semibold ${
                      isCrimson ? 'text-[#DC2626]' : 'text-[#0B3B8C]'
                    }`}
                  >
                    {notice.kicker}
                  </p>
                  <h3 className="font-serif text-sm font-bold text-[#0F172A] group-hover:text-[#0B3B8C] transition-colors mt-1 leading-snug line-clamp-2">
                    {notice.headline}
                  </h3>
                </div>

                <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                  <span className="truncate">{notice.organizer}</span>
                  <span className="inline-flex items-center gap-0.5 font-semibold text-[#0B3B8C] group-hover:text-[#DC2626] shrink-0">
                    {tn('home.noticeView')} <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact 2-Column Guide + Poll */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 editorial-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-2 border-b border-[#E2E8F0]">
              <h2 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                {tn('home.guideTitle')}
              </h2>
              <span className="text-xs text-[#64748B]">{tn('home.guideTag')}</span>
            </div>

            <div className="divide-y divide-[#E2E8F0] mt-1">
              {careerArticles.slice(0, 3).map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onSelectArticle(art)}
                  className="w-full text-left py-2.5 first:pt-2 last:pb-0 group cursor-pointer flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h3 className="font-serif text-sm sm:text-[15px] font-bold text-[#0F172A] group-hover:text-[#0B3B8C] transition-colors leading-snug">
                      {art.title}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5 line-clamp-1">
                      {art.excerpt}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#64748B] tabular-nums whitespace-nowrap shrink-0 pt-0.5">
                    {art.readTime}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 editorial-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between pb-2 border-b border-[#E2E8F0]">
              <h2 className="font-serif text-base sm:text-lg font-bold text-[#0F172A]">
                {tn('home.pollTitle')}
              </h2>
              <span className="text-xs text-[#64748B] tabular-nums">
                {formatNumber(totalVotes)} {tn('home.pollVotesUnit')}
              </span>
            </div>

            <p className="mt-2.5 text-xs sm:text-sm font-semibold text-[#0F172A] leading-snug">
              {poll.question}
            </p>

            {votedOptionId ? (
              <div className="mt-3 space-y-2.5">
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
                              ? 'font-semibold text-[#DC2626]'
                              : 'text-[#475569]'
                          }
                        >
                          {opt.label}
                        </span>
                        <span className="font-mono font-semibold text-[#0F172A] tabular-nums shrink-0">
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isMine ? 'bg-[#DC2626]' : 'bg-[#0B3B8C]/75'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                <p className="pt-1 text-xs text-[#0B3B8C] inline-flex items-center gap-1 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  {tn('home.pollThanks')}
                </p>
              </div>
            ) : (
              <div className="mt-2.5 space-y-1.5">
                {poll.options.map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedChoice === opt.id
                        ? 'border-[#0B3B8C] bg-[#EEF4FF] text-[#0B3B8C] font-semibold'
                        : 'border-[#E2E8F0] hover:bg-[#F8FAFC] text-[#334155]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="reader-poll"
                      checked={selectedChoice === opt.id}
                      onChange={() => setSelectedChoice(opt.id)}
                      className="accent-[#0B3B8C]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => selectedChoice && onVotePoll(selectedChoice)}
                  className="mt-2 w-full min-h-[36px] px-3 py-1.5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#092C6B] rounded-lg transition-colors cursor-pointer"
                >
                  {tn('home.pollSubmit')}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
