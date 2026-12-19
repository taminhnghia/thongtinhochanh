import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  FilePlus2,
  FileText,
  Link2,
  Search,
  Trash2,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { ChangeEvent, DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookCategoryId,
  BookNoteItem,
  BookReadingProgress,
  CustomPdfBook,
  LIBRARY_BOOKS,
  LIBRARY_CATEGORIES,
  LibraryBook,
} from '../data/libraryBooksData';
import { useLanguage } from '../i18n/LanguageContext';
import type { AudioBulletinTrack } from './AudioNewsPlayerBar';
import BookReaderModal, { ActiveReaderTarget } from './BookReaderModal';

type ShelfTab = 'all' | 'saved' | 'my-pdfs';
type SortKey = 'featured' | 'recent' | 'pages' | 'title';

const STORAGE_KEY = 'tthh_library_state_v1';

interface PersistedLibraryState {
  bookmarkedIds: string[];
  progress: Record<string, BookReadingProgress>;
  notes: Record<string, BookNoteItem[]>;
  urlPdfs: CustomPdfBook[];
}

function loadLibraryState(): PersistedLibraryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bookmarkedIds: [], progress: {}, notes: {}, urlPdfs: [] };
    const parsed = JSON.parse(raw) as Partial<PersistedLibraryState>;
    return {
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
      progress: parsed.progress || {},
      notes: parsed.notes || {},
      urlPdfs: Array.isArray(parsed.urlPdfs) ? parsed.urlPdfs : [],
    };
  } catch {
    return { bookmarkedIds: [], progress: {}, notes: {}, urlPdfs: [] };
  }
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

interface BookLibraryHubProps {
  onPlayAudio: (tracks: AudioBulletinTrack[], startIndex?: number) => void;
  onFilterCoursesByCategory: (categoryId: string) => void;
}

export default function BookLibraryHub({
  onPlayAudio,
  onFilterCoursesByCategory,
}: BookLibraryHubProps) {
  const { lang } = useLanguage();
  const [persisted, setPersisted] = useState<PersistedLibraryState>(() => loadLibraryState());
  const [localPdfBooks, setLocalPdfBooks] = useState<CustomPdfBook[]>([]);
  const [shelfTab, setShelfTab] = useState<ShelfTab>('all');
  const [categoryFilter, setCategoryFilter] = useState<BookCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('featured');
  const [readerTarget, setReaderTarget] = useState<ActiveReaderTarget | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [urlTitleDraft, setUrlTitleDraft] = useState('');
  const [urlAuthorDraft, setUrlAuthorDraft] = useState('');
  const [uploadFeedback, setUploadFeedback] = useState<string>('');
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const localUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore quota errors
    }
  }, [persisted]);

  useEffect(() => {
    return () => {
      localUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const allCustomPdfs = useMemo(
    () => [...localPdfBooks, ...persisted.urlPdfs],
    [localPdfBooks, persisted.urlPdfs]
  );

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: CustomPdfBook[] = [];
    Array.from(files).forEach((file) => {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        return;
      }
      const blobUrl = URL.createObjectURL(file);
      localUrlsRef.current.push(blobUrl);
      const cleanTitle = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim();
      added.push({
        id: `pdf-local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle || file.name,
        author: 'Tài liệu PDF cá nhân',
        fileName: file.name,
        sizeLabel: formatFileSize(file.size),
        addedAt: new Date().toLocaleDateString('vi-VN'),
        totalPages: 1,
        sourceType: 'local-file',
        pdfUrl: blobUrl,
        categoryId: 'admissions-skills',
      });
    });

    if (added.length === 0) {
      setUploadFeedback('Vui lòng chọn tệp có định dạng .PDF hợp lệ.');
      return;
    }

    setLocalPdfBooks((prev) => [...added, ...prev]);
    setShelfTab('my-pdfs');
    setUploadFeedback(`Đã thêm ${added.length} tệp PDF và mở sẵn trong trình đọc.`);
    setReaderTarget({ kind: 'pdf', pdf: added[0] });
    window.setTimeout(() => setUploadFeedback(''), 4000);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFilesSelected(e.dataTransfer.files);
  };

  const handleAddPdfUrl = (e: FormEvent) => {
    e.preventDefault();
    const rawUrl = urlDraft.trim();
    if (!/^https:\/\//i.test(rawUrl)) {
      setUploadFeedback('Vui lòng nhập đường dẫn PDF hợp lệ bắt đầu bằng https://');
      return;
    }
    const cleanTitle =
      urlTitleDraft.trim() || rawUrl.split('/').pop()?.replace(/\.pdf(\?.*)?$/i, '') || 'Tài liệu PDF trực tuyến';
    const nextPdf: CustomPdfBook = {
      id: `pdf-url-${Date.now()}`,
      title: cleanTitle,
      author: urlAuthorDraft.trim() || 'Liên kết PDF ngoài',
      fileName: cleanTitle.endsWith('.pdf') ? cleanTitle : `${cleanTitle}.pdf`,
      sizeLabel: 'Trực tuyến',
      addedAt: new Date().toLocaleDateString('vi-VN'),
      totalPages: 1,
      sourceType: 'external-url',
      pdfUrl: rawUrl,
      categoryId: 'admissions-skills',
    };
    setPersisted((prev) => ({
      ...prev,
      urlPdfs: [nextPdf, ...prev.urlPdfs],
    }));
    setUrlDraft('');
    setUrlTitleDraft('');
    setUrlAuthorDraft('');
    setShowUrlForm(false);
    setShelfTab('my-pdfs');
    setReaderTarget({ kind: 'pdf', pdf: nextPdf });
  };

  const handleRemovePdf = (pdf: CustomPdfBook) => {
    if (pdf.sourceType === 'local-file') {
      URL.revokeObjectURL(pdf.pdfUrl);
      setLocalPdfBooks((prev) => prev.filter((item) => item.id !== pdf.id));
    } else {
      setPersisted((prev) => ({
        ...prev,
        urlPdfs: prev.urlPdfs.filter((item) => item.id !== pdf.id),
      }));
    }
    if (readerTarget?.kind === 'pdf' && readerTarget.pdf.id === pdf.id) {
      setReaderTarget(null);
    }
  };

  const handleToggleBookmark = (id: string) => {
    setPersisted((prev) => {
      const exists = prev.bookmarkedIds.includes(id);
      return {
        ...prev,
        bookmarkedIds: exists
          ? prev.bookmarkedIds.filter((item) => item !== id)
          : [id, ...prev.bookmarkedIds],
      };
    });
  };

  const handleUpdateProgress = (id: string, next: BookReadingProgress) => {
    setPersisted((prev) => ({
      ...prev,
      progress: { ...prev.progress, [id]: next },
    }));
  };

  const handleAddNote = (id: string, chapterTitle: string, text: string) => {
    const newNote: BookNoteItem = {
      id: `note-${Date.now()}`,
      chapterTitle,
      text,
      createdAt: new Date().toLocaleDateString('vi-VN'),
    };
    setPersisted((prev) => ({
      ...prev,
      notes: { ...prev.notes, [id]: [newNote, ...(prev.notes[id] || [])] },
    }));
  };

  const handleDeleteNote = (id: string, noteId: string) => {
    setPersisted((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        [id]: (prev.notes[id] || []).filter((n) => n.id !== noteId),
      },
    }));
  };

  const handleListenBook = (book: LibraryBook) => {
    const tracks: AudioBulletinTrack[] = book.chapters.map((ch) => ({
      id: `lib-${book.id}-ch-${ch.number}`,
      title: `${book.title} — Ch. ${ch.number}: ${ch.title}`,
      category: lang === 'en' ? 'Audiobook' : 'Sách nói',
      text: `${ch.paragraphs.join(' ')} Ý chính: ${ch.keyTakeaways.join('. ')}`,
    }));
    onPlayAudio(tracks, persisted.progress[book.id]?.chapterIndex ?? 0);
  };

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LIBRARY_BOOKS.filter((book) => {
      if (shelfTab === 'saved') {
        const isSaved = persisted.bookmarkedIds.includes(book.id);
        const hasProg = Boolean(persisted.progress[book.id]);
        if (!isSaved && !hasProg) return false;
      }
      if (categoryFilter !== 'all' && book.categoryId !== categoryFilter) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.subtitle.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.keywords.some((kw) => kw.includes(q))
      );
    }).sort((a, b) => {
      if (sortKey === 'recent') {
        const pa = persisted.progress[a.id] ? 1 : 0;
        const pb = persisted.progress[b.id] ? 1 : 0;
        return pb - pa || b.pages - a.pages;
      }
      if (sortKey === 'pages') return b.pages - a.pages;
      if (sortKey === 'title') return a.title.localeCompare(b.title, 'vi');
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
  }, [shelfTab, categoryFilter, searchQuery, sortKey, persisted.bookmarkedIds, persisted.progress]);

  const totalChapters = useMemo(
    () => LIBRARY_BOOKS.reduce((sum, b) => sum + b.chapters.length, 0),
    []
  );

  const featuredSpotlightBooks =
    shelfTab === 'all' && categoryFilter === 'all' && !searchQuery.trim()
      ? filteredBooks.filter((b) => b.featured && b.coverImage).slice(0, 4)
      : [];
  const featuredIds = new Set(featuredSpotlightBooks.map((b) => b.id));
  const catalogBooks =
    featuredSpotlightBooks.length > 0
      ? filteredBooks.filter((b) => !featuredIds.has(b.id))
      : filteredBooks;

  const getCategoryLabel = (id: BookCategoryId) => {
    const found = LIBRARY_CATEGORIES.find((c) => c.id === id);
    return found ? (lang === 'en' ? found.labelEn : found.labelVi) : id;
  };

  const activeId = readerTarget
    ? readerTarget.kind === 'ebook'
      ? readerTarget.book.id
      : readerTarget.pdf.id
    : '';

  return (
    <section
      id="book-library-hub"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`bg-[#FBF9F5] border rounded-2xl overflow-hidden transition-colors ${
        isDragging ? 'border-[#0B3B8C] ring-2 ring-[#0B3B8C]/20' : 'border-[#E5E0D6]'
      }`}
    >
      {/* Hidden native PDF input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          handleFilesSelected(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Archival Masthead */}
      <div className="px-5 py-5 border-b border-[#E5E0D6] bg-white flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#DC2626] tabular-nums">
            {lang === 'en'
              ? `Reading Room & PDF Archive · ${LIBRARY_BOOKS.length} Books · ${totalChapters} Chapters`
              : `Kho Thư viện Số & Đọc PDF · ${LIBRARY_BOOKS.length} Đầu sách · ${totalChapters} Chương đọc đầy đủ`}
          </div>
          <h2 className="font-serif text-2xl sm:text-[28px] font-bold text-[#1C1917] mt-1 leading-tight text-balance">
            {lang === 'en'
              ? 'Editorial Book Library & Personal PDF Reader'
              : 'Thư viện Sách Giáo dục & Trình đọc PDF Cá nhân'}
          </h2>
          <p className="text-xs sm:text-sm text-[#57534E] mt-1.5 leading-relaxed">
            {lang === 'en'
              ? 'Read curated Vietnamese textbooks with adjustable paper themes, audio narration, margin notes, and PDF print export — or drop your own PDF files right into your personal shelf.'
              : 'Đọc trực tiếp kho sách & giáo trình chọn lọc với 4 chế độ giấy đọc, nghe sách nói Audio, ghi chú lề và xuất PDF — hoặc tải tệp PDF từ máy tính lên để đọc ngay.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            {lang === 'en' ? 'Open Local PDF' : 'Tải PDF từ máy'}
          </button>
          <button
            type="button"
            onClick={() => setShowUrlForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[#D6D2C9] bg-white hover:bg-[#F7F4EE] text-[#1C1917] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-[#0B3B8C]" />
            {lang === 'en' ? 'Add PDF Link' : 'Gắn link PDF'}
          </button>
        </div>
      </div>

      {/* Inline PDF URL Drawer */}
      {showUrlForm && (
        <form
          onSubmit={handleAddPdfUrl}
          className="px-5 py-4 border-b border-[#E5E0D6] bg-[#F7F4EE] grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
        >
          <label className="md:col-span-5 text-xs">
            <span className="font-semibold text-[#1C1917] block mb-1">
              Đường dẫn PDF (https://...)
            </span>
            <input
              type="url"
              required
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://example.edu.vn/giao-trinh.pdf"
              className="w-full h-9 px-3 bg-white border border-[#D6D2C9] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
            />
          </label>
          <label className="md:col-span-3 text-xs">
            <span className="font-semibold text-[#1C1917] block mb-1">Tên sách</span>
            <input
              type="text"
              value={urlTitleDraft}
              onChange={(e) => setUrlTitleDraft(e.target.value)}
              placeholder="Giáo trình Kinh tế vĩ mô"
              className="w-full h-9 px-3 bg-white border border-[#D6D2C9] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
            />
          </label>
          <label className="md:col-span-2 text-xs">
            <span className="font-semibold text-[#1C1917] block mb-1">Tác giả</span>
            <input
              type="text"
              value={urlAuthorDraft}
              onChange={(e) => setUrlAuthorDraft(e.target.value)}
              placeholder="Tùy chọn"
              className="w-full h-9 px-3 bg-white border border-[#D6D2C9] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
            />
          </label>
          <div className="md:col-span-2 flex items-center gap-1.5">
            <button
              type="submit"
              className="flex-1 h-9 px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
            >
              Mở PDF
            </button>
            <button
              type="button"
              onClick={() => setShowUrlForm(false)}
              aria-label="Đóng"
              className="h-9 w-9 flex items-center justify-center rounded-lg border border-[#D6D2C9] bg-white hover:bg-[#E5E0D6]/50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {uploadFeedback && (
        <div className="px-5 py-2.5 border-b border-[#E5E0D6] bg-[#EFF6FF] text-xs font-medium text-[#0B3B8C]">
          {uploadFeedback}
        </div>
      )}

      {/* Control Bar: Shelves + Search + Category Filter */}
      <div className="px-5 py-3.5 border-b border-[#E5E0D6] bg-[#FBF9F5] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Shelf Tabs */}
          <div
            role="tablist"
            aria-label="Kệ sách thư viện"
            className="inline-flex items-center gap-1 p-1 bg-[#EFECE4] rounded-lg w-fit"
          >
            {[
              {
                id: 'all' as const,
                label: `${lang === 'en' ? 'All Books' : 'Tất cả kho sách'} (${LIBRARY_BOOKS.length})`,
              },
              {
                id: 'saved' as const,
                label: `${lang === 'en' ? 'My Shelf' : 'Đang đọc & Đã lưu'} (${
                  new Set([...persisted.bookmarkedIds, ...Object.keys(persisted.progress)]).size
                })`,
              },
              {
                id: 'my-pdfs' as const,
                label: `${lang === 'en' ? 'My PDFs' : 'Tủ PDF của tôi'} (${allCustomPdfs.length})`,
              },
            ].map((tab) => {
              const active = shelfTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setShelfTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1917] shadow-2xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search & Sort */}
          {shelfTab !== 'my-pdfs' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'en' ? 'Search title, author, topic...' : 'Tìm tên sách, tác giả, chủ đề...'
                  }
                  className="w-full h-9 pl-8 pr-7 text-xs bg-white border border-[#D6D2C9] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa tìm kiếm"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                aria-label="Sắp xếp sách"
                className="h-9 px-2.5 text-xs font-medium bg-white border border-[#D6D2C9] rounded-lg focus:outline-none focus:border-[#0B3B8C]"
              >
                <option value="featured">{lang === 'en' ? 'Featured' : 'Nổi bật'}</option>
                <option value="recent">{lang === 'en' ? 'In Progress' : 'Đang đọc gần đây'}</option>
                <option value="pages">{lang === 'en' ? 'Most Pages' : 'Nhiều trang nhất'}</option>
                <option value="title">{lang === 'en' ? 'Title A–Z' : 'Tên sách A–Z'}</option>
              </select>
            </div>
          )}
        </div>

        {/* Category Filter Strip */}
        {shelfTab !== 'my-pdfs' && (
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pt-1 text-xs">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'all'
                  ? 'border-[#DC2626] text-[#1C1917] font-semibold'
                  : 'border-transparent text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {lang === 'en' ? 'All Subjects' : 'Mọi chuyên đề'}
            </button>
            {LIBRARY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`pb-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'border-[#DC2626] text-[#1C1917] font-semibold'
                    : 'border-transparent text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {lang === 'en' ? cat.labelEn : cat.labelVi}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="p-5 sm:p-6 space-y-8">
        {/* MY PERSONAL PDF SHELF */}
        {shelfTab === 'my-pdfs' ? (
          <div className="space-y-5">
            {/* Drag-and-Drop Zone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border border-dashed border-[#B8B0A0] bg-white hover:bg-[#F7F4EE] rounded-xl p-8 text-center cursor-pointer transition-colors"
            >
              <FilePlus2 className="w-8 h-8 text-[#0B3B8C] mx-auto" />
              <h3 className="font-serif text-lg font-bold text-[#1C1917] mt-3">
                {lang === 'en'
                  ? 'Drop PDF files here or click to browse'
                  : 'Kéo thả tệp PDF vào đây hoặc bấm để chọn từ máy'}
              </h3>
              <p className="text-xs text-[#57534E] mt-1 max-w-md mx-auto">
                {lang === 'en'
                  ? 'PDF files stay private inside your browser and open immediately in the built-in viewer with page bookmarking and margin notes.'
                  : 'Tệp PDF được đọc trực tiếp ngay trên trình duyệt, không tải lên máy chủ ngoài, hỗ trợ đánh dấu trang và ghi chú đọc sách.'}
              </p>
            </div>

            {allCustomPdfs.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allCustomPdfs.map((pdf) => {
                  const prog = persisted.progress[pdf.id];
                  const notesCount = (persisted.notes[pdf.id] || []).length;
                  return (
                    <article
                      key={pdf.id}
                      className="bg-white border border-[#E5E0D6] rounded-xl p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-16 rounded-md bg-[#F7F4EE] border border-[#E5E0D6] flex flex-col items-center justify-center shrink-0">
                          <FileText className="w-5 h-5 text-[#DC2626]" />
                          <span className="text-[9px] font-mono font-bold text-[#57534E] mt-0.5">
                            PDF
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] text-[#78716C] tabular-nums">
                            {pdf.sourceType === 'local-file' ? 'Tệp máy' : 'Liên kết web'} ·{' '}
                            {pdf.sizeLabel} · {pdf.addedAt}
                          </div>
                          <h4 className="font-serif text-sm font-bold text-[#1C1917] leading-snug mt-0.5 line-clamp-2">
                            {pdf.title}
                          </h4>
                          <p className="text-xs text-[#57534E] truncate mt-0.5">{pdf.author}</p>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#F1EFE9]">
                        <div className="flex items-center justify-between text-[11px] text-[#57534E] tabular-nums">
                          <span>
                            {prog?.currentPage
                              ? `Trang ${prog.currentPage}/${prog.totalPages || 1} (${prog.percent}%)`
                              : 'Chưa đánh dấu trang'}
                          </span>
                          <span>{notesCount} ghi chú</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReaderTarget({ kind: 'pdf', pdf })}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#0B3B8C] hover:bg-[#082D6B] text-white text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Mở đọc PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePdf(pdf)}
                            aria-label="Xóa tài liệu PDF"
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-[#E5E0D6] text-[#78716C] hover:text-[#DC2626] hover:border-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="py-12 text-center bg-white border border-[#E5E0D6] rounded-xl px-6">
            <BookOpen className="w-8 h-8 text-[#78716C] mx-auto" />
            <h3 className="font-serif text-lg font-bold text-[#1C1917] mt-3">
              {shelfTab === 'saved'
                ? 'Kệ sách cá nhân đang trống'
                : 'Không tìm thấy đầu sách phù hợp'}
            </h3>
            <p className="text-xs text-[#57534E] mt-1 max-w-md mx-auto">
              {shelfTab === 'saved'
                ? 'Bấm biểu tượng đánh dấu hoặc mở đọc bất kỳ cuốn sách nào để hệ thống tự động lưu tiến độ và ghi chú vào đây.'
                : 'Thử đổi từ khóa tìm kiếm hoặc chọn lại chuyên đề khác.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setShelfTab('all');
                setCategoryFilter('all');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 rounded-lg bg-[#0B3B8C] text-white text-xs font-semibold cursor-pointer"
            >
              Xem toàn bộ 12 đầu sách
            </button>
          </div>
        ) : (
          <>
            {/* TIER 1: 4 BESPOKE ILLUSTRATED SPOTLIGHT EDITIONS */}
            {featuredSpotlightBooks.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#E5E0D6]">
                  <h3 className="font-serif text-lg font-bold text-[#1C1917]">
                    {lang === 'en' ? 'Featured Reading Editions' : 'Ấn phẩm Tiêu điểm Tuyển chọn'}
                  </h3>
                  <span className="text-xs text-[#78716C]">
                    {lang === 'en' ? '4 Illustrated Volumes' : '4 đầu sách chuyên khảo · Đọc & Nghe'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {featuredSpotlightBooks.map((book) => {
                    const saved = persisted.bookmarkedIds.includes(book.id);
                    const prog = persisted.progress[book.id];
                    const imgFailed = failedCovers[book.id];
                    return (
                      <article
                        key={book.id}
                        className="group flex flex-col justify-between bg-white border border-[#E5E0D6] rounded-xl overflow-hidden hover:border-[#B8B0A0] transition-colors"
                      >
                        <div>
                          {/* 3:4 Illustrated Cover */}
                          <button
                            type="button"
                            onClick={() => setReaderTarget({ kind: 'ebook', book })}
                            className="relative block w-full aspect-[3/4] overflow-hidden cursor-pointer text-left"
                            style={{ backgroundColor: book.spineColor }}
                          >
                            {!imgFailed && book.coverImage ? (
                              <img
                                src={book.coverImage}
                                alt={book.title}
                                referrerPolicy="no-referrer"
                                onError={() =>
                                  setFailedCovers((prev) => ({ ...prev, [book.id]: true }))
                                }
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                            ) : (
                              <div className="w-full h-full p-5 flex flex-col justify-between text-white">
                                <span className="font-mono text-[10.5px] opacity-80">
                                  {book.code}
                                </span>
                                <span className="font-serif text-lg font-bold leading-snug">
                                  {book.title}
                                </span>
                              </div>
                            )}

                            {/* Measured bottom contrast scrim for readable editorial title */}
                            <div
                              className={`absolute inset-x-0 bottom-0 px-4 pt-12 pb-3.5 bg-gradient-to-t ${
                                book.coverTextTone === 'dark'
                                  ? 'from-[#F3EDE0]/95 via-[#F3EDE0]/80 to-transparent text-[#1C1917]'
                                  : 'from-[#0A0F1C]/90 via-[#0A0F1C]/55 to-transparent text-white'
                              }`}
                            >
                              <div className="text-[10px] font-mono uppercase tracking-[0.14em] opacity-80 tabular-nums">
                                {book.code} · {book.pages} tr
                              </div>
                              <h4 className="font-serif text-[15px] font-bold leading-snug mt-0.5 line-clamp-2">
                                {book.title}
                              </h4>
                            </div>
                          </button>

                          {prog && (
                            <div className="h-[3px] w-full bg-[#E5E0D6]">
                              <div
                                className="h-full bg-[#DC2626]"
                                style={{ width: `${prog.percent}%` }}
                              />
                            </div>
                          )}

                          <div className="p-3.5 space-y-1.5">
                            <div className="text-[11px] text-[#78716C] tabular-nums">
                              {getCategoryLabel(book.categoryId)} · {book.format}
                            </div>
                            <p className="text-xs text-[#44403C] line-clamp-2 leading-relaxed">
                              {book.summary}
                            </p>
                          </div>
                        </div>

                        <div className="px-3.5 pb-3.5 pt-2 border-t border-[#F1EFE9] flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setReaderTarget({ kind: 'ebook', book })}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            {prog ? `Đọc tiếp (${prog.percent}%)` : 'Đọc sách'}
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleListenBook(book)}
                              title="Nghe sách nói"
                              className="w-8 h-8 rounded-md flex items-center justify-center text-[#57534E] hover:bg-[#F1EFE9] hover:text-[#0B3B8C] cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleBookmark(book.id)}
                              title={saved ? 'Bỏ lưu' : 'Lưu vào kệ'}
                              className="w-8 h-8 rounded-md flex items-center justify-center text-[#57534E] hover:bg-[#F1EFE9] cursor-pointer"
                            >
                              {saved ? (
                                <BookmarkCheck className="w-3.5 h-3.5 text-[#DC2626]" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TIER 2: CLOTHBOUND TYPOGRAPHIC CATALOG */}
            {catalogBooks.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-[#E5E0D6]">
                  <h3 className="font-serif text-lg font-bold text-[#1C1917]">
                    {featuredSpotlightBooks.length > 0
                      ? lang === 'en'
                        ? 'Complete Archive Catalogue'
                        : 'Danh mục Tủ sách Tham khảo & Giáo trình PDF'
                      : `${lang === 'en' ? 'Books Matching Filter' : 'Kết quả kệ sách'} (${catalogBooks.length})`}
                  </h3>
                  <span className="text-xs text-[#78716C] tabular-nums">
                    {catalogBooks.length} đầu sách
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catalogBooks.map((book) => {
                    const saved = persisted.bookmarkedIds.includes(book.id);
                    const prog = persisted.progress[book.id];
                    const noteCount = (persisted.notes[book.id] || []).length;
                    return (
                      <article
                        key={book.id}
                        className="bg-white border border-[#E5E0D6] hover:border-[#B8B0A0] rounded-xl p-4 flex gap-4 transition-colors"
                      >
                        {/* Clothbound Typographic Book Spine / Miniature Cover */}
                        <button
                          type="button"
                          onClick={() => setReaderTarget({ kind: 'ebook', book })}
                          className="w-[82px] h-[112px] shrink-0 rounded-md overflow-hidden p-2.5 flex flex-col justify-between text-left text-white shadow-xs cursor-pointer transition-transform hover:-translate-y-0.5"
                          style={{ backgroundColor: book.spineColor }}
                        >
                          <div className="font-mono text-[9px] tracking-wider opacity-80 tabular-nums">
                            {book.year}
                          </div>
                          <div
                            className="h-px w-full opacity-50"
                            style={{ backgroundColor: book.accentColor }}
                          />
                          <div className="font-serif text-[10.5px] font-bold leading-tight line-clamp-4">
                            {book.title}
                          </div>
                          <div
                            className="h-[2px] w-6"
                            style={{ backgroundColor: book.accentColor }}
                          />
                        </button>

                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                          <div>
                            <div className="text-[11px] text-[#78716C] truncate tabular-nums">
                              {book.code} · {getCategoryLabel(book.categoryId)}
                            </div>
                            <button
                              type="button"
                              onClick={() => setReaderTarget({ kind: 'ebook', book })}
                              className="font-serif text-sm font-bold text-[#1C1917] hover:text-[#0B3B8C] text-left leading-snug mt-0.5 line-clamp-2 cursor-pointer"
                            >
                              {book.title}
                            </button>
                            <div className="text-[11.5px] text-[#57534E] mt-0.5 truncate">
                              {book.author} · {book.pages} tr · {book.chapters.length} chương
                            </div>
                            {prog && (
                              <div className="mt-1.5 flex items-center gap-2">
                                <div className="h-1 flex-1 bg-[#E5E0D6] rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#DC2626]"
                                    style={{ width: `${prog.percent}%` }}
                                  />
                                </div>
                                <span className="text-[10.5px] font-mono text-[#DC2626] tabular-nums">
                                  {prog.percent}%
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#F1EFE9]">
                            <button
                              type="button"
                              onClick={() => setReaderTarget({ kind: 'ebook', book })}
                              className="text-xs font-semibold text-[#0B3B8C] hover:text-[#DC2626] whitespace-nowrap cursor-pointer"
                            >
                              {prog ? 'Đọc tiếp →' : 'Mở đọc →'}
                            </button>
                            <div className="flex items-center gap-1 text-[#57534E]">
                              {noteCount > 0 && (
                                <span className="text-[10.5px] font-mono tabular-nums mr-1">
                                  {noteCount} note
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleListenBook(book)}
                                title="Nghe sách nói"
                                className="w-7 h-7 rounded hover:bg-[#F1EFE9] hover:text-[#0B3B8C] flex items-center justify-center cursor-pointer"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleBookmark(book.id)}
                                title={saved ? 'Bỏ lưu' : 'Lưu vào kệ'}
                                className="w-7 h-7 rounded hover:bg-[#F1EFE9] flex items-center justify-center cursor-pointer"
                              >
                                {saved ? (
                                  <BookmarkCheck className="w-3.5 h-3.5 text-[#DC2626]" />
                                ) : (
                                  <Bookmark className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Active Book / Native PDF Reader Modal */}
      <BookReaderModal
        target={readerTarget}
        isBookmarked={activeId ? persisted.bookmarkedIds.includes(activeId) : false}
        progress={activeId ? persisted.progress[activeId] : undefined}
        notes={activeId ? persisted.notes[activeId] || [] : []}
        onClose={() => setReaderTarget(null)}
        onToggleBookmark={handleToggleBookmark}
        onUpdateProgress={handleUpdateProgress}
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
        onListenAudio={onPlayAudio}
        onFilterCoursesByCategory={onFilterCoursesByCategory}
      />
    </section>
  );
}
