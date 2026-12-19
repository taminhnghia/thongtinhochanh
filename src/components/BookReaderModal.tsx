import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  List,
  Maximize2,
  Minimize2,
  Printer,
  StickyNote,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import {
  BookNoteItem,
  BookReadingProgress,
  CustomPdfBook,
  downloadBookAsMarkdown,
  LibraryBook,
} from '../data/libraryBooksData';
import { useLanguage } from '../i18n/LanguageContext';
import type { AudioBulletinTrack } from './AudioNewsPlayerBar';

export type ActiveReaderTarget =
  | { kind: 'ebook'; book: LibraryBook }
  | { kind: 'pdf'; pdf: CustomPdfBook };

type ReaderTheme = 'paper' | 'light' | 'sepia' | 'night';
type FontScale = 'sm' | 'md' | 'lg' | 'xl';

interface BookReaderModalProps {
  target: ActiveReaderTarget | null;
  isBookmarked: boolean;
  progress?: BookReadingProgress;
  notes: BookNoteItem[];
  onClose: () => void;
  onToggleBookmark: (id: string) => void;
  onUpdateProgress: (id: string, next: BookReadingProgress) => void;
  onAddNote: (id: string, chapterTitle: string, text: string) => void;
  onDeleteNote: (id: string, noteId: string) => void;
  onListenAudio: (tracks: AudioBulletinTrack[], startIndex?: number) => void;
  onFilterCoursesByCategory?: (categoryId: string) => void;
}

const THEME_STYLES: Record<
  ReaderTheme,
  { surface: string; header: string; text: string; muted: string; border: string; label: string }
> = {
  paper: {
    surface: 'bg-[#FBF9F5]',
    header: 'bg-[#FBF9F5]/95',
    text: 'text-[#1C1917]',
    muted: 'text-[#57534E]',
    border: 'border-[#E5E0D6]',
    label: 'Giấy kem',
  },
  light: {
    surface: 'bg-white',
    header: 'bg-white/95',
    text: 'text-[#0F172A]',
    muted: 'text-[#475569]',
    border: 'border-[#E2E8F0]',
    label: 'Sáng',
  },
  sepia: {
    surface: 'bg-[#F3E9D2]',
    header: 'bg-[#F3E9D2]/95',
    text: 'text-[#3B2F23]',
    muted: 'text-[#6B5A45]',
    border: 'border-[#DCCCA8]',
    label: 'Sepia',
  },
  night: {
    surface: 'bg-[#121620]',
    header: 'bg-[#121620]/95',
    text: 'text-[#E5E7EB]',
    muted: 'text-[#94A3B8]',
    border: 'border-[#273042]',
    label: 'Ban đêm',
  },
};

const FONT_CLASS: Record<FontScale, string> = {
  sm: 'text-[14.5px] leading-[1.75]',
  md: 'text-[16px] leading-[1.82]',
  lg: 'text-[18px] leading-[1.88]',
  xl: 'text-[20px] leading-[1.9]',
};

export default function BookReaderModal({
  target,
  isBookmarked,
  progress,
  notes,
  onClose,
  onToggleBookmark,
  onUpdateProgress,
  onAddNote,
  onDeleteNote,
  onListenAudio,
  onFilterCoursesByCategory,
}: BookReaderModalProps) {
  const { lang } = useLanguage();
  const [chapterIndex, setChapterIndex] = useState(0);
  const [theme, setTheme] = useState<ReaderTheme>('paper');
  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [showToc, setShowToc] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [pdfPageDraft, setPdfPageDraft] = useState(1);
  const [pdfTotalDraft, setPdfTotalDraft] = useState(1);

  const itemId = target ? (target.kind === 'ebook' ? target.book.id : target.pdf.id) : '';

  useEffect(() => {
    if (!target) return;
    if (target.kind === 'ebook') {
      const savedIdx = progress?.chapterIndex ?? 0;
      const clamped = Math.max(0, Math.min(target.book.chapters.length - 1, savedIdx));
      setChapterIndex(clamped);
    } else {
      setPdfPageDraft(progress?.currentPage ?? 1);
      setPdfTotalDraft(progress?.totalPages ?? Math.max(1, target.pdf.totalPages || 1));
    }
    setShowNotes(false);
    setNoteDraft('');
  }, [itemId]);

  useEffect(() => {
    if (!target) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [target, onClose]);

  if (!target) return null;

  const tStyle = THEME_STYLES[theme];

  const handleChangeChapter = (nextIdx: number) => {
    if (target.kind !== 'ebook') return;
    const safeIdx = Math.max(0, Math.min(target.book.chapters.length - 1, nextIdx));
    setChapterIndex(safeIdx);
    const pct = Math.round(((safeIdx + 1) / target.book.chapters.length) * 100);
    onUpdateProgress(target.book.id, {
      chapterIndex: safeIdx,
      percent: pct,
      lastReadAt: new Date().toLocaleDateString('vi-VN'),
    });
  };

  const handleSavePdfPage = (e: FormEvent) => {
    e.preventDefault();
    if (target.kind !== 'pdf') return;
    const total = Math.max(1, pdfTotalDraft);
    const cur = Math.max(1, Math.min(total, pdfPageDraft));
    const pct = Math.round((cur / total) * 100);
    onUpdateProgress(target.pdf.id, {
      chapterIndex: 0,
      currentPage: cur,
      totalPages: total,
      percent: pct,
      lastReadAt: new Date().toLocaleDateString('vi-VN'),
    });
  };

  const handleNoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = noteDraft.trim();
    if (!cleaned) return;
    const chapterTitle =
      target.kind === 'ebook'
        ? `Chương ${target.book.chapters[chapterIndex].number}: ${target.book.chapters[chapterIndex].title}`
        : `Trang ${pdfPageDraft}/${pdfTotalDraft}`;
    onAddNote(itemId, chapterTitle, cleaned);
    setNoteDraft('');
  };

  const handleListenBook = () => {
    if (target.kind !== 'ebook') return;
    const tracks: AudioBulletinTrack[] = target.book.chapters.map((ch) => ({
      id: `book-${target.book.id}-ch-${ch.number}`,
      title: `${target.book.title} — Ch. ${ch.number}: ${ch.title}`,
      category: lang === 'en' ? 'Audiobook' : 'Sách nói',
      text: `${ch.paragraphs.join(' ')} Ý chính: ${ch.keyTakeaways.join('. ')}`,
    }));
    onListenAudio(tracks, chapterIndex);
  };

  const activeChapter =
    target.kind === 'ebook' ? target.book.chapters[chapterIndex] : null;
  const readingPercent =
    target.kind === 'ebook'
      ? Math.round(((chapterIndex + 1) / target.book.chapters.length) * 100)
      : progress?.percent ?? 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={target.kind === 'ebook' ? target.book.title : target.pdf.title}
      className={`fixed inset-0 z-50 bg-black/60 flex items-center justify-center ${
        fullscreen ? 'p-0' : 'p-0 sm:p-4'
      } print:static print:bg-white print:p-0`}
      onClick={onClose}
    >
      <div
        className={`flex flex-col overflow-hidden ${tStyle.surface} ${tStyle.text} border ${
          tStyle.border
        } ${
          fullscreen
            ? 'w-screen h-screen rounded-none'
            : 'w-full max-w-[1220px] h-full sm:h-[90vh] sm:rounded-xl shadow-2xl'
        } print:w-full print:h-auto print:border-0 print:shadow-none`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Progress Hairline */}
        <div className="h-[3px] w-full bg-black/10 shrink-0 print:hidden">
          <div
            className="h-full bg-[#DC2626] transition-all duration-200"
            style={{ width: `${readingPercent}%` }}
          />
        </div>

        {/* Sticky Reader Toolbar */}
        <header
          className={`px-3 sm:px-5 py-2.5 border-b ${tStyle.border} ${tStyle.header} flex items-center justify-between gap-2 shrink-0 print:hidden`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {target.kind === 'ebook' && (
              <button
                type="button"
                onClick={() => setShowToc((prev) => !prev)}
                title={showToc ? 'Ẩn mục lục' : 'Hiện mục lục'}
                className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border ${tStyle.border} hover:bg-black/5 cursor-pointer shrink-0`}
              >
                <List className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <div className={`text-[11px] font-medium ${tStyle.muted} truncate tabular-nums`}>
                {target.kind === 'ebook'
                  ? `${target.book.code} · Chương ${chapterIndex + 1}/${target.book.chapters.length} (${readingPercent}%)`
                  : `PDF · ${target.pdf.fileName} (${target.pdf.sizeLabel})`}
              </div>
              <h2 className="font-serif text-sm sm:text-base font-bold truncate">
                {target.kind === 'ebook' ? target.book.title : target.pdf.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {target.kind === 'ebook' && (
              <>
                {/* Theme Selector (desktop) */}
                <div
                  className={`hidden md:inline-flex items-center p-0.5 rounded-lg border ${tStyle.border} text-[11px]`}
                >
                  {(['paper', 'light', 'sepia', 'night'] as ReaderTheme[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setTheme(mode)}
                      className={`px-2 py-1 rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                        theme === mode
                          ? mode === 'night'
                            ? 'bg-white text-[#0F172A] font-semibold'
                            : 'bg-[#0B3B8C] text-white font-semibold'
                          : `${tStyle.muted} hover:bg-black/5`
                      }`}
                    >
                      {THEME_STYLES[mode].label}
                    </button>
                  ))}
                </div>

                {/* Font Size Cycle */}
                <div
                  className={`hidden sm:inline-flex items-center border ${tStyle.border} rounded-lg overflow-hidden text-xs`}
                >
                  {(['sm', 'md', 'lg', 'xl'] as FontScale[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setFontScale(sz)}
                      title={`Cỡ chữ ${sz.toUpperCase()}`}
                      className={`px-2 py-1.5 font-semibold cursor-pointer ${
                        fontScale === sz
                          ? 'bg-[#0B3B8C] text-white'
                          : `${tStyle.muted} hover:bg-black/5`
                      }`}
                    >
                      {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : sz === 'lg' ? 'A+' : 'A++'}
                    </button>
                  ))}
                </div>

                {/* Listen Audiobook */}
                <button
                  type="button"
                  onClick={handleListenBook}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 sm:px-3 rounded-lg bg-[#0F172A] hover:bg-[#0B3B8C] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#93C5FD]" />
                  <span className="hidden sm:inline">
                    {lang === 'en' ? 'Listen' : 'Nghe sách'}
                  </span>
                </button>

                {/* Download Markdown */}
                <button
                  type="button"
                  onClick={() => downloadBookAsMarkdown(target.book)}
                  title="Tải bản đọc ngoại tuyến (.md)"
                  className={`hidden sm:inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border ${tStyle.border} hover:bg-black/5 cursor-pointer`}
                >
                  <Download className="w-4 h-4" />
                </button>

                {/* Print / Save as PDF */}
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="In hoặc Lưu thành file PDF chuẩn tiếng Việt"
                  className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border ${tStyle.border} hover:bg-black/5 text-xs font-semibold whitespace-nowrap cursor-pointer`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">PDF</span>
                </button>
              </>
            )}

            {target.kind === 'pdf' && (
              <a
                href={target.pdf.pdfUrl}
                download={target.pdf.fileName}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F1F5F9] text-xs font-semibold whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tải PDF</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => setShowNotes((prev) => !prev)}
              title="Ghi chú đọc sách"
              className={`inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg border text-xs font-semibold whitespace-nowrap cursor-pointer ${
                showNotes
                  ? 'bg-[#DC2626] text-white border-[#DC2626]'
                  : `${tStyle.border} hover:bg-black/5`
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
              <span className="tabular-nums">{notes.length}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(itemId)}
              title={isBookmarked ? 'Bỏ khỏi kệ sách' : 'Lưu vào kệ sách'}
              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border ${tStyle.border} hover:bg-black/5 cursor-pointer`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="w-4 h-4 text-[#DC2626]" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setFullscreen((prev) => !prev)}
              title={fullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
              className={`hidden sm:flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border ${tStyle.border} hover:bg-black/5 cursor-pointer`}
            >
              {fullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trình đọc"
              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-black/10 cursor-pointer`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Reader Body */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {/* Left TOC Sidebar (E-book only) */}
          {target.kind === 'ebook' && showToc && (
            <aside
              className={`hidden md:flex flex-col w-72 shrink-0 border-r ${tStyle.border} overflow-y-auto p-4 print:hidden`}
            >
              <div className={`text-[11px] font-bold uppercase tracking-widest ${tStyle.muted}`}>
                {lang === 'en' ? 'Table of Contents' : 'Mục lục sách'}
              </div>
              <p className={`text-xs mt-1 ${tStyle.muted}`}>{target.book.author}</p>

              <nav className="mt-4 divide-y divide-black/10">
                {target.book.chapters.map((ch, idx) => {
                  const active = idx === chapterIndex;
                  return (
                    <button
                      key={ch.number}
                      type="button"
                      onClick={() => handleChangeChapter(idx)}
                      className={`w-full text-left py-2.5 px-2.5 rounded-md transition-colors cursor-pointer ${
                        active
                          ? theme === 'night'
                            ? 'bg-white/10 text-white font-semibold'
                            : 'bg-[#0B3B8C]/10 text-[#0B3B8C] font-semibold'
                          : `${tStyle.muted} hover:bg-black/5`
                      }`}
                    >
                      <div className="text-[11px] font-mono tabular-nums opacity-80">
                        Chương {ch.number} · {ch.readMinutes} phút
                      </div>
                      <div className="text-xs leading-snug mt-0.5">{ch.title}</div>
                    </button>
                  );
                })}
              </nav>

              <div className={`mt-auto pt-4 border-t ${tStyle.border} space-y-2 text-xs`}>
                <div className={`${tStyle.muted} tabular-nums`}>
                  {target.book.publisher} · {target.book.year} · {target.book.pages} trang
                </div>
                {onFilterCoursesByCategory && (
                  <button
                    type="button"
                    onClick={() => {
                      onFilterCoursesByCategory(target.book.recommendedCourseCategoryId);
                      onClose();
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white font-semibold text-xs cursor-pointer transition-colors"
                  >
                    Xem khóa học cùng chuyên đề &rarr;
                  </button>
                )}
              </div>
            </aside>
          )}

          {/* Center Reading Pane */}
          <div className="flex-1 min-w-0 overflow-y-auto">
            {target.kind === 'ebook' && activeChapter && (
              <article className="max-w-[70ch] mx-auto px-5 sm:px-10 py-8 sm:py-12">
                {/* Chapter Header */}
                <div className={`pb-6 border-b ${tStyle.border}`}>
                  <div className={`text-xs font-mono uppercase tracking-[0.14em] ${tStyle.muted} tabular-nums`}>
                    {target.book.code} · Chương {activeChapter.number} / {target.book.chapters.length} ·{' '}
                    {activeChapter.readMinutes} phút đọc
                  </div>
                  <h1 className="font-serif text-2xl sm:text-4xl font-bold mt-2.5 leading-tight text-balance">
                    {activeChapter.title}
                  </h1>
                  <p className={`text-xs sm:text-sm mt-3 ${tStyle.muted}`}>
                    {target.book.title} — {target.book.author}
                  </p>

                  {/* Mobile Theme & Font Quick Row */}
                  <div className="mt-4 flex sm:hidden flex-wrap items-center gap-1.5 print:hidden">
                    {(['paper', 'light', 'sepia', 'night'] as ReaderTheme[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setTheme(mode)}
                        className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                          theme === mode
                            ? 'bg-[#0B3B8C] text-white border-[#0B3B8C]'
                            : `${tStyle.border} ${tStyle.muted}`
                        }`}
                      >
                        {THEME_STYLES[mode].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chapter Prose */}
                <div className={`mt-7 space-y-5 font-serif ${FONT_CLASS[fontScale]}`}>
                  {activeChapter.paragraphs.map((p, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0
                          ? 'first-letter:text-5xl first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.85] first-letter:text-[#DC2626]'
                          : ''
                      }
                    >
                      {p}
                    </p>
                  ))}
                </div>

                {/* Pull Quote (Museum hairline style, zero thick left bar) */}
                {activeChapter.pullQuote && (
                  <blockquote
                    className={`my-9 py-6 border-y ${tStyle.border} text-center font-serif italic text-xl sm:text-2xl leading-relaxed`}
                  >
                    “{activeChapter.pullQuote}”
                  </blockquote>
                )}

                {/* Key Takeaways */}
                <div
                  className={`mt-8 p-5 rounded-xl border ${tStyle.border} ${
                    theme === 'night' ? 'bg-white/5' : 'bg-black/[0.025]'
                  }`}
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-[#DC2626]">
                    Điểm cốt lõi chương {activeChapter.number}
                  </div>
                  <ul className="mt-3 space-y-2 text-sm leading-relaxed">
                    {activeChapter.keyTakeaways.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#0B3B8C] mt-0.5 tabular-nums">
                          {idx + 1}.
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {activeChapter.footnote && (
                  <p className={`mt-6 text-xs italic ${tStyle.muted}`}>
                    Ghi chú nguồn: {activeChapter.footnote}
                  </p>
                )}

                {/* Chapter Pagination */}
                <div
                  className={`mt-10 pt-6 border-t ${tStyle.border} flex items-center justify-between gap-4 print:hidden`}
                >
                  <button
                    type="button"
                    disabled={chapterIndex === 0}
                    onClick={() => handleChangeChapter(chapterIndex - 1)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border ${tStyle.border} text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-black/5`}
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Chương trước
                  </button>
                  <span className={`text-xs font-mono ${tStyle.muted} tabular-nums`}>
                    {chapterIndex + 1} / {target.book.chapters.length}
                  </span>
                  <button
                    type="button"
                    disabled={chapterIndex >= target.book.chapters.length - 1}
                    onClick={() => handleChangeChapter(chapterIndex + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Chương tiếp
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            )}

            {target.kind === 'pdf' && (
              <div className="h-full flex flex-col bg-[#E5E7EB]">
                {/* PDF Page Progress Strip */}
                <form
                  onSubmit={handleSavePdfPage}
                  className="px-4 py-2 bg-white border-b border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#334155]"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#DC2626] shrink-0" />
                    <span className="font-medium truncate max-w-[260px]">
                      {target.pdf.sourceType === 'local-file'
                        ? 'Tài liệu PDF từ máy tính của bạn'
                        : 'Tài liệu PDF liên kết trực tuyến'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[#64748B]">Đánh dấu trang:</span>
                    <input
                      type="number"
                      min={1}
                      value={pdfPageDraft}
                      onChange={(e) =>
                        setPdfPageDraft(Math.max(1, parseInt(e.target.value || '1', 10)))
                      }
                      aria-label="Trang hiện tại"
                      className="w-16 h-7 px-2 text-center font-mono border border-[#CBD5E1] rounded tabular-nums"
                    />
                    <span className="text-[#64748B]">/</span>
                    <input
                      type="number"
                      min={1}
                      value={pdfTotalDraft}
                      onChange={(e) =>
                        setPdfTotalDraft(Math.max(1, parseInt(e.target.value || '1', 10)))
                      }
                      aria-label="Tổng số trang"
                      className="w-16 h-7 px-2 text-center font-mono border border-[#CBD5E1] rounded tabular-nums"
                    />
                    <button
                      type="submit"
                      className="h-7 px-3 rounded bg-[#0B3B8C] hover:bg-[#082D6B] text-white font-semibold cursor-pointer"
                    >
                      Lưu tiến độ
                    </button>
                  </div>
                </form>

                <iframe
                  title={target.pdf.title}
                  src={target.pdf.pdfUrl}
                  className="w-full flex-1 bg-white border-0"
                />
              </div>
            )}
          </div>

          {/* Right Personal Notes Drawer */}
          {showNotes && (
            <aside
              className={`w-72 sm:w-80 shrink-0 border-l ${tStyle.border} p-4 flex flex-col gap-3 overflow-y-auto print:hidden`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#DC2626]" />
                  Ghi chú đọc sách ({notes.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNotes(false)}
                  className="text-xs underline cursor-pointer opacity-70 hover:opacity-100"
                >
                  Đóng
                </button>
              </div>

              <form onSubmit={handleNoteSubmit} className="space-y-2">
                <textarea
                  rows={3}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Ghi lại ý hay, trích dẫn hoặc câu hỏi của chương này..."
                  className={`w-full p-2.5 text-xs rounded-lg border ${tStyle.border} bg-white text-[#0F172A] focus:outline-none focus:border-[#0B3B8C]`}
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  Lưu ghi chú
                </button>
              </form>

              <div className="divide-y divide-black/10 space-y-2 pt-1">
                {notes.length === 0 ? (
                  <p className={`text-xs ${tStyle.muted} italic`}>
                    Chưa có ghi chú nào cho cuốn sách này.
                  </p>
                ) : (
                  notes.map((n) => (
                    <div key={n.id} className="pt-2.5 first:pt-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10.5px]">
                        <span className={`font-semibold ${tStyle.muted} truncate`}>
                          {n.chapterTitle}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(itemId, n.id)}
                          aria-label="Xóa ghi chú"
                          className="opacity-60 hover:opacity-100 hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed whitespace-pre-wrap">{n.text}</p>
                      <div className={`text-[10px] ${tStyle.muted} tabular-nums`}>
                        {n.createdAt}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
