import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  MOCK_TEST_PACKS,
  MockTestPack,
  STUDY_DOCUMENTS,
  StudyDocumentItem,
} from '../data/learningSuiteData';

interface MockTestVaultHubProps {
  onFilterByCategory: (categoryId: string) => void;
}

export default function MockTestVaultHub({
  onFilterByCategory,
}: MockTestVaultHubProps) {
  const [subMode, setSubMode] = useState<'tests' | 'vault'>('tests');
  const [activePackId, setActivePackId] = useState<string>(MOCK_TEST_PACKS[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const [expandedDocId, setExpandedDocId] = useState<string | null>(
    STUDY_DOCUMENTS[0].id
  );
  const [downloadCounts, setDownloadCounts] = useState<Record<string, number>>(
    () =>
      Object.fromEntries(STUDY_DOCUMENTS.map((d) => [d.id, d.downloads]))
  );
  const [downloadedNoticeId, setDownloadedNoticeId] = useState<string | null>(
    null
  );

  const activePack: MockTestPack =
    MOCK_TEST_PACKS.find((p) => p.id === activePackId) || MOCK_TEST_PACKS[0];

  const answeredCount = activePack.questions.filter(
    (q) => answers[q.id] !== undefined
  ).length;
  const correctCount = activePack.questions.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  const handleSelectPack = (packId: string) => {
    setActivePackId(packId);
    setAnswers({});
    setSubmitted(false);
  };

  const handleResetTest = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const handleDownloadDocument = (doc: StudyDocumentItem) => {
    setDownloadCounts((prev) => ({
      ...prev,
      [doc.id]: (prev[doc.id] || doc.downloads) + 1,
    }));
    setDownloadedNoticeId(doc.id);
    setTimeout(() => setDownloadedNoticeId(null), 2600);

    try {
      const content = [
        `THÔNG TIN HỌC HÀNH — KHO TÀI LIỆU MIỄN PHÍ`,
        `====================================================`,
        `Tài liệu: ${doc.title}`,
        `Nhóm ngành: ${doc.track} | Định dạng: ${doc.format} (${doc.pages})`,
        ``,
        `TÓM TẮT NỘI DUNG:`,
        doc.summary,
        ``,
        `ĐIỂM NỔI BẬT TRONG TÀI LIỆU:`,
        ...doc.highlights.map((h, i) => `${i + 1}. ${h}`),
        ``,
        `Nguồn: Cổng ThôngTinHọcHành — Học thực tế, chọn đúng lớp.`,
      ].join('\n');
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${doc.id}-thongtinhochanh.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      // Fallback silently if browser blocks blob download
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-4">
      <div className="editorial-panel rounded-xl p-4 sm:p-5 space-y-4">
        {/* Header & Mode Switch */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3.5 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-[#DC2626]">
              Đánh Giá Năng Lực &amp; Thư Viện Tự Học
            </p>
            <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] mt-0.5 text-balance">
              Đề thi thử chấm điểm tức thì &amp; Kho tài liệu chuẩn thực chiến
            </h3>
          </div>

          <div className="inline-flex p-1 bg-[#F1F5F9] rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setSubMode('tests')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                subMode === 'tests'
                  ? 'bg-[#0B3B8C] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              Đề thi thử ({MOCK_TEST_PACKS.length})
            </button>
            <button
              type="button"
              onClick={() => setSubMode('vault')}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5 ${
                subMode === 'vault'
                  ? 'bg-[#0B3B8C] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Kho tài liệu miễn phí ({STUDY_DOCUMENTS.length})
            </button>
          </div>
        </div>

        {subMode === 'tests' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Pack Selector Column */}
            <div className="lg:col-span-4 space-y-2.5">
              {MOCK_TEST_PACKS.map((pack) => {
                const active = pack.id === activePack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleSelectPack(pack.id)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                        : 'bg-[#F8FAFC] text-[#0F172A] border-[#E2E8F0] hover:border-[#0B3B8C]/40'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-semibold uppercase tracking-wider ${
                        active ? 'text-white/80' : 'text-[#0B3B8C]'
                      }`}
                    >
                      {pack.track} · {pack.durationMinutes} phút · {pack.level}
                    </div>
                    <div className="font-serif font-bold text-sm mt-1 leading-snug">
                      {pack.title}
                    </div>
                    <p
                      className={`text-xs mt-1 line-clamp-2 ${
                        active ? 'text-white/85' : 'text-[#475569]'
                      }`}
                    >
                      {pack.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Interactive Quiz Runner */}
            <div className="lg:col-span-8 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#E2E8F0]">
                <div>
                  <h4 className="font-serif font-bold text-base text-[#0F172A]">
                    {activePack.title}
                  </h4>
                  <p className="text-xs text-[#64748B] tabular-nums">
                    Đã chọn {answeredCount}/{activePack.questions.length} câu hỏi
                  </p>
                </div>
                {submitted && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white bg-[#0B3B8C] px-3 py-1.5 rounded-md tabular-nums">
                      Kết quả: {correctCount}/{activePack.questions.length} câu đúng
                    </span>
                    <button
                      type="button"
                      onClick={handleResetTest}
                      className="min-h-[36px] px-2.5 py-1 text-xs font-semibold text-[#475569] bg-white border border-[#CBD5E1] rounded-md hover:text-[#0F172A] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Làm lại
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {activePack.questions.map((q, qIdx) => {
                  const chosen = answers[q.id];
                  const isCorrect = chosen === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className="bg-white border border-[#E2E8F0] rounded-lg p-3.5 space-y-2.5"
                    >
                      <p className="text-xs sm:text-[13px] font-semibold text-[#0F172A] leading-snug">
                        <span className="text-[#0B3B8C] mr-1.5 tabular-nums">
                          Câu {qIdx + 1}.
                        </span>
                        {q.prompt}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx;
                          let btnStyle =
                            'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155] hover:border-[#0B3B8C]/50';
                          if (submitted) {
                            if (optIdx === q.correctIndex) {
                              btnStyle =
                                'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                            } else if (isSelected && !isCorrect) {
                              btnStyle =
                                'bg-red-50 border-red-400 text-red-900';
                            }
                          } else if (isSelected) {
                            btnStyle =
                              'bg-[#0B3B8C] border-[#0B3B8C] text-white font-semibold';
                          }

                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={submitted}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className={`min-h-[40px] text-left px-3 py-2 text-xs rounded-md border transition-colors cursor-pointer disabled:cursor-default ${btnStyle}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>

                      {submitted && (
                        <div
                          className={`text-xs px-3 py-2 rounded-md flex items-start gap-2 ${
                            isCorrect
                              ? 'bg-emerald-50 text-emerald-900'
                              : 'bg-red-50 text-red-900'
                          }`}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          )}
                          <span>{q.explanation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {!submitted ? (
                  <button
                    type="button"
                    disabled={answeredCount < activePack.questions.length}
                    onClick={() => setSubmitted(true)}
                    className="min-h-[42px] px-4 py-2 rounded-md text-xs font-semibold bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:bg-[#CBD5E1] disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    Chấm điểm &amp; xem giải thích chi tiết
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center justify-between w-full gap-2">
                    <p className="text-xs font-medium text-[#334155]">
                      {correctCount >= activePack.questions.length - 1
                        ? 'Nền tảng tốt! Bạn sẵn sàng học chuyên đề nâng cao thực chiến.'
                        : 'Nên củng cố kiến thức nền qua khóa học có giảng viên hướng dẫn.'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onFilterByCategory(activePack.recommendedCategoryId)
                      }
                      className="min-h-[40px] px-3.5 py-2 rounded-md text-xs font-semibold bg-[#0B3B8C] text-white hover:bg-[#092E6E] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Xem khóa học bù kiến thức
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Study Vault Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {STUDY_DOCUMENTS.map((doc) => {
              const expanded = expandedDocId === doc.id;
              const totalDownloads = downloadCounts[doc.id] || doc.downloads;
              return (
                <article
                  key={doc.id}
                  className="editorial-card rounded-lg p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-[#0B3B8C] uppercase tracking-wider">
                        {doc.track} · {doc.format}
                      </span>
                      <span className="text-[#64748B] tabular-nums">
                        {doc.pages} · {totalDownloads.toLocaleString('vi-VN')} lượt tải
                      </span>
                    </div>

                    <h4 className="font-serif text-[15px] font-bold text-[#0F172A] leading-snug">
                      {doc.title}
                    </h4>

                    <p className="text-xs text-[#475569] leading-relaxed">
                      {doc.summary}
                    </p>

                    {expanded && (
                      <ul className="space-y-1.5 pt-2 border-t border-[#E2E8F0] text-xs text-[#334155]">
                        {doc.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDocId(expanded ? null : doc.id)
                      }
                      className="min-h-[40px] px-3 py-1.5 rounded-md text-xs font-semibold text-[#475569] hover:text-[#0B3B8C] cursor-pointer"
                    >
                      {expanded ? 'Thu gọn mục lục' : 'Xem nội dung nổi bật'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadDocument(doc)}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-md text-xs font-semibold bg-[#0B3B8C] text-white hover:bg-[#092E6E] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {downloadedNoticeId === doc.id
                        ? 'Đã tải bản tóm tắt!'
                        : 'Tải miễn phí'}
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
