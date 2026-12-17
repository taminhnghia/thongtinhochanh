import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Eraser,
  Hand,
  MessageSquare,
  PenTool,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Send,
  ThumbsUp,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { FormEvent, PointerEvent, useEffect, useRef, useState } from 'react';
import { OnlineEventItem } from '../types/education';

interface LiveTeachingStudioModalProps {
  event: OnlineEventItem | null;
  defaultRole?: 'instructor' | 'learner';
  userName?: string;
  onClose: () => void;
}

interface LivePoll {
  id: string;
  question: string;
  options: { id: string; label: string; votes: number }[];
  votedOptionId?: string;
}

interface LiveQaItem {
  id: string;
  author: string;
  text: string;
  upvotes: number;
  answered: boolean;
  time: string;
}

interface RaisedHandItem {
  id: string;
  name: string;
  topic: string;
  time: string;
}

const SLIDE_DECK = [
  {
    number: '01',
    title: 'Tổng quan lộ trình & Bài toán thực tế doanh nghiệp 2027',
    bullets: [
      'Phân tích cấu trúc thu nhập & nhu cầu tuyển dụng tại TP.HCM, Hà Nội, Đà Nẵng.',
      'Chẩn đoán khoảng trống kỹ năng cốt lõi giữa vị trí hiện tại và vị trí mục tiêu.',
      'Bộ khung hành động 90 ngày áp dụng ngay vào công việc tuần tới.',
    ],
  },
  {
    number: '02',
    title: 'Thực hành giải Case Study trực tiếp trên Bảng tương tác',
    bullets: [
      'Xác định 3 chỉ số KPI quyết định hiệu suất trong quý đầu tiên.',
      'Phân nhóm thảo luận nhanh 5 phút và trình bày giải pháp trên bảng trắng.',
      'Giảng viên chấm điểm trực tiếp & chia sẻ bộ mẫu template chuẩn.',
    ],
  },
  {
    number: '03',
    title: 'Hỏi đáp 1-1 & Kế hoạch hoàn thiện hồ sơ chứng chỉ',
    bullets: [
      'Giải đáp câu hỏi có lượt bình chọn cao nhất từ học viên trong phòng Live.',
      'Hướng dẫn bài tập thực hành cuối buổi để nhận giấy xác nhận tham dự.',
      'Thông báo lịch học chính thức và suất học bổng dành riêng cho người tham dự Live.',
    ],
  },
];

const PEN_COLORS = [
  { label: 'Xanh Navy', value: '#0B3B8C' },
  { label: 'Đỏ Son', value: '#DC2626' },
  { label: 'Đen', value: '#0F172A' },
  { label: 'Xanh Lá', value: '#15803D' },
];

export default function LiveTeachingStudioModal({
  event,
  defaultRole = 'learner',
  userName = 'Học viên trực tuyến',
  onClose,
}: LiveTeachingStudioModalProps) {
  const [studioRole, setStudioRole] = useState<'instructor' | 'learner'>(defaultRole);
  const [stageMode, setStageMode] = useState<'whiteboard' | 'slides'>('whiteboard');
  const [rightTab, setRightTab] = useState<'qa' | 'polls' | 'hands'>('qa');

  // Whiteboard Canvas state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [penColor, setPenColor] = useState('#0B3B8C');
  const [penSize, setPenSize] = useState(3);
  const [isEraser, setIsEraser] = useState(false);

  // Slides & Class Timer state
  const [slideIdx, setSlideIdx] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  // Attendance & Quick Reactions
  const [checkedInAt, setCheckedInAt] = useState<string>('');
  const [reactions, setReactions] = useState<{ understand: number; slower: number; example: number }>({
    understand: 24,
    slower: 3,
    example: 11,
  });

  // Live Q&A
  const [qaList, setQaList] = useState<LiveQaItem[]>([
    {
      id: 'qa-1',
      author: 'Nguyễn Hoàng Minh',
      text: 'Chuyển từ Hành chính sang Sales Công nghệ chưa có kinh nghiệm B2B thì nên học khóa nào trước ạ?',
      upvotes: 14,
      answered: false,
      time: '19:42',
    },
    {
      id: 'qa-2',
      author: 'Trần Thu Thảo',
      text: 'Chứng chỉ hoàn thành lớp online có mã QR xác thực giống lớp học tại trường không thầy?',
      upvotes: 9,
      answered: true,
      time: '19:38',
    },
  ]);
  const [qaInput, setQaInput] = useState('');

  // Live Polls
  const [polls, setPolls] = useState<LivePoll[]>([
    {
      id: 'poll-live-1',
      question: 'Bạn muốn giảng viên phân tích sâu nội dung nào nhất trong 30 phút tới?',
      options: [
        { id: 'o1', label: 'Case study thực chiến tăng tỷ lệ chốt deal', votes: 34 },
        { id: 'o2', label: 'Cách xây Dashboard theo dõi KPI bằng Power BI', votes: 27 },
        { id: 'o3', label: 'Chiến thuật đàm phán lương khi chuyển ngành', votes: 19 },
      ],
    },
  ]);
  const [newPollQ, setNewPollQ] = useState('');
  const [newPollOpt1, setNewPollOpt1] = useState('');
  const [newPollOpt2, setNewPollOpt2] = useState('');

  // Raise Hand Queue
  const [raisedHands, setRaisedHands] = useState<RaisedHandItem[]>([
    {
      id: 'h-1',
      name: 'Lê Thanh Tùng',
      topic: 'Xin hỏi về lộ trình học buổi tối cho người ở Quận Bình Thạnh',
      time: '19:45',
    },
  ]);
  const [handTopic, setHandTopic] = useState('');

  useEffect(() => {
    setStudioRole(defaultRole);
  }, [defaultRole, event]);

  // Countdown Timer loop
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Initialize crisp white canvas background
  useEffect(() => {
    if (!event || stageMode !== 'whiteboard') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Subtle teaching grid
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    for (let x = 28; x < canvas.width; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 28; y < canvas.height; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#94A3B8';
    ctx.font = '13px sans-serif';
    ctx.fillText('Bảng trắng tương tác trực tuyến — Vẽ sơ đồ, ghi chú bài giảng trực tiếp tại đây', 16, 26);
  }, [event, stageMode]);

  if (!event) return null;

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.strokeStyle = isEraser ? '#FFFFFF' : penColor;
    ctx.lineWidth = isEraser ? 22 : penSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const clearWhiteboard = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const downloadWhiteboardPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `bang-giang-${event.id}.png`;
    a.click();
  };

  const handleSubmitQa = (e: FormEvent) => {
    e.preventDefault();
    if (!qaInput.trim()) return;
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setQaList((prev) => [
      {
        id: `qa-${Date.now()}`,
        author: userName,
        text: qaInput.trim(),
        upvotes: 1,
        answered: false,
        time,
      },
      ...prev,
    ]);
    setQaInput('');
  };

  const handleCreatePoll = (e: FormEvent) => {
    e.preventDefault();
    if (!newPollQ.trim() || !newPollOpt1.trim() || !newPollOpt2.trim()) return;
    setPolls((prev) => [
      {
        id: `poll-${Date.now()}`,
        question: newPollQ.trim(),
        options: [
          { id: 'a', label: newPollOpt1.trim(), votes: 0 },
          { id: 'b', label: newPollOpt2.trim(), votes: 0 },
        ],
      },
      ...prev,
    ]);
    setNewPollQ('');
    setNewPollOpt1('');
    setNewPollOpt2('');
  };

  const handleVoteLivePoll = (pollId: string, optionId: string) => {
    setPolls((prev) =>
      prev.map((p) => {
        if (p.id !== pollId || p.votedOptionId) return p;
        return {
          ...p,
          votedOptionId: optionId,
          options: p.options.map((o) =>
            o.id === optionId ? { ...o, votes: o.votes + 1 } : o
          ),
        };
      })
    );
  };

  const handleRaiseHand = (e: FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setRaisedHands((prev) => [
      ...prev,
      {
        id: `h-${Date.now()}`,
        name: userName,
        topic: handTopic.trim() || 'Xin phát biểu đặt câu hỏi trực tiếp',
        time,
      },
    ]);
    setHandTopic('');
  };

  const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
  const secs = String(timerSeconds % 60).padStart(2, '0');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Phòng học trực tuyến: ${event.title}`}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#F7F9FC] border border-[#E2E8F0] w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Studio Bar */}
        <div className="bg-[#0B3B8C] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-white/85">
              <span className="inline-flex items-center gap-1 font-semibold text-[#FCA5A5]">
                <Radio className="w-3.5 h-3.5" />
                PHÒNG HỌC TƯƠNG TÁC TRỰC TUYẾN
              </span>
              <span>·</span>
              <span className="tabular-nums">{event.registeredCount + 1} người trong phòng</span>
            </div>
            <h2 className="font-serif text-base sm:text-lg font-bold truncate mt-0.5">
              {event.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Switch Role: Instructor vs Learner */}
            <div className="flex bg-white/15 p-0.5 rounded text-xs">
              <button
                type="button"
                onClick={() => setStudioRole('learner')}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  studioRole === 'learner' ? 'bg-white text-[#0B3B8C]' : 'text-white/90'
                }`}
              >
                Góc Học viên
              </button>
              <button
                type="button"
                onClick={() => setStudioRole('instructor')}
                className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                  studioRole === 'instructor' ? 'bg-[#DC2626] text-white' : 'text-white/90'
                }`}
              >
                Công cụ Giảng viên
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setCheckedInAt(
                  `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
                );
              }}
              className="min-h-[34px] px-3 py-1 text-xs font-semibold rounded bg-white/15 hover:bg-white/25 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              {checkedInAt ? `Đã điểm danh (${checkedInAt})` : 'Điểm danh lớp'}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Rời phòng học trực tuyến"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded bg-white/15 hover:bg-[#DC2626] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Studio Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Interactive Teaching Stage (8 cols) */}
          <div className="lg:col-span-8 p-3 sm:p-4 flex flex-col gap-3 border-b lg:border-b-0 lg:border-r border-[#E2E8F0]">
            {/* Stage Toolbar: Whiteboard vs Slide Deck + Countdown Timer */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#E2E8F0] p-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStageMode('whiteboard')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 cursor-pointer ${
                    stageMode === 'whiteboard'
                      ? 'bg-[#0B3B8C] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  Bảng trắng vẽ trực tiếp
                </button>
                <button
                  type="button"
                  onClick={() => setStageMode('slides')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded inline-flex items-center gap-1.5 cursor-pointer ${
                    stageMode === 'slides'
                      ? 'bg-[#0B3B8C] text-white'
                      : 'bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Slide bài giảng ({slideIdx + 1}/{SLIDE_DECK.length})
                </button>
              </div>

              {/* Live Exercise Countdown Timer */}
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 font-mono font-bold text-[#DC2626] tabular-nums bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1 rounded">
                  <Clock className="w-3.5 h-3.5" />
                  {mins}:{secs}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((v) => !v)}
                  className="px-2.5 py-1 text-xs font-semibold rounded bg-[#0F172A] text-white hover:bg-[#0B3B8C] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  {timerRunning ? 'Tạm dừng' : 'Đếm giờ'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(300);
                  }}
                  title="Đặt lại 5 phút"
                  className="p-1.5 text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Stage Canvas or Slides */}
            {stageMode === 'whiteboard' ? (
              <div className="bg-white border border-[#E2E8F0] overflow-hidden">
                <div className="px-3 py-2 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#475569]">Màu bút:</span>
                    {PEN_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => {
                          setPenColor(c.value);
                          setIsEraser(false);
                        }}
                        aria-label={c.label}
                        className={`w-6 h-6 rounded border-2 cursor-pointer ${
                          !isEraser && penColor === c.value
                            ? 'border-[#0F172A] scale-110'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                    <select
                      aria-label="Độ dày nét bút"
                      value={penSize}
                      onChange={(e) => {
                        setPenSize(Number(e.target.value));
                        setIsEraser(false);
                      }}
                      className="h-7 px-1.5 text-xs bg-white border border-[#CBD5E1] rounded"
                    >
                      <option value={2}>Nét mảnh</option>
                      <option value={4}>Nét vừa</option>
                      <option value={8}>Bút dạ quang</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setIsEraser((v) => !v)}
                      className={`px-2 py-1 rounded border inline-flex items-center gap-1 cursor-pointer ${
                        isEraser
                          ? 'bg-[#0F172A] text-white border-[#0F172A]'
                          : 'bg-white text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      Tẩy
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={clearWhiteboard}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[#DC2626] hover:bg-[#FEF2F2] rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa bảng
                    </button>
                    <button
                      type="button"
                      onClick={downloadWhiteboardPng}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#0B3B8C] text-white rounded hover:bg-[#0F172A] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Lưu ảnh bảng
                    </button>
                  </div>
                </div>

                <canvas
                  ref={canvasRef}
                  width={820}
                  height={380}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={handlePointerUp}
                  className="w-full h-[260px] sm:h-[360px] touch-none cursor-crosshair block bg-white"
                />
              </div>
            ) : (
              <div className="bg-white border border-[#E2E8F0] p-6 sm:p-8 min-h-[300px] sm:min-h-[380px] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#64748B] pb-3 border-b border-[#E2E8F0]">
                    <span className="font-mono font-bold text-[#DC2626]">
                      SLIDE {SLIDE_DECK[slideIdx].number} / 0{SLIDE_DECK.length}
                    </span>
                    <span>Giảng viên: {event.speakerName}</span>
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0B3B8C] mt-4">
                    {SLIDE_DECK[slideIdx].title}
                  </h3>
                  <ul className="mt-4 space-y-3 text-sm text-[#334155]">
                    {SLIDE_DECK[slideIdx].bullets.map((b, i) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#DC2626] pt-0.5">
                          0{i + 1}.
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between">
                  <button
                    type="button"
                    disabled={slideIdx === 0}
                    onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                    className="px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] rounded disabled:opacity-40 cursor-pointer"
                  >
                    &larr; Slide trước
                  </button>
                  <button
                    type="button"
                    disabled={slideIdx === SLIDE_DECK.length - 1}
                    onClick={() => setSlideIdx((i) => Math.min(SLIDE_DECK.length - 1, i + 1))}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#0B3B8C] text-white rounded disabled:opacity-40 cursor-pointer"
                  >
                    Slide tiếp theo &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* Quick Learner Pulse Feedback Strip */}
            <div className="bg-white border border-[#E2E8F0] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#475569]">
                <Video className="w-4 h-4 text-[#0B3B8C]" />
                <span>
                  Giảng viên: <strong className="text-[#0F172A]">{event.speakerName}</strong> ({event.platform})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReactions((r) => ({ ...r, understand: r.understand + 1 }))}
                  className="px-2.5 py-1 bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] font-semibold rounded cursor-pointer tabular-nums"
                >
                  Hiểu rõ ({reactions.understand})
                </button>
                <button
                  type="button"
                  onClick={() => setReactions((r) => ({ ...r, example: r.example + 1 }))}
                  className="px-2.5 py-1 bg-[#EEF4FF] border border-[#BFDBFE] text-[#0B3B8C] font-semibold rounded cursor-pointer tabular-nums"
                >
                  Cần ví dụ ({reactions.example})
                </button>
                <button
                  type="button"
                  onClick={() => setReactions((r) => ({ ...r, slower: r.slower + 1 }))}
                  className="px-2.5 py-1 bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] font-semibold rounded cursor-pointer tabular-nums"
                >
                  Giảng chậm lại ({reactions.slower})
                </button>
              </div>
            </div>
          </div>

          {/* Right Interactive Interaction Panel (4 cols): Q&A / Live Polls / Raise Hand */}
          <div className="lg:col-span-4 bg-white flex flex-col">
            <div className="grid grid-cols-3 border-b border-[#E2E8F0] text-xs font-semibold">
              <button
                type="button"
                onClick={() => setRightTab('qa')}
                className={`py-3 flex items-center justify-center gap-1 cursor-pointer ${
                  rightTab === 'qa'
                    ? 'text-[#0B3B8C] border-b-2 border-[#DC2626] bg-[#F8FAFC]'
                    : 'text-[#64748B]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Hỏi đáp ({qaList.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('polls')}
                className={`py-3 flex items-center justify-center gap-1 cursor-pointer ${
                  rightTab === 'polls'
                    ? 'text-[#0B3B8C] border-b-2 border-[#DC2626] bg-[#F8FAFC]'
                    : 'text-[#64748B]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Bình chọn ({polls.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('hands')}
                className={`py-3 flex items-center justify-center gap-1 cursor-pointer ${
                  rightTab === 'hands'
                    ? 'text-[#0B3B8C] border-b-2 border-[#DC2626] bg-[#F8FAFC]'
                    : 'text-[#64748B]'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
                Giơ tay ({raisedHands.length})
              </button>
            </div>

            <div className="p-3.5 flex-1 flex flex-col gap-3 overflow-y-auto max-h-[440px]">
              {/* Q&A Panel */}
              {rightTab === 'qa' && (
                <>
                  <form onSubmit={handleSubmitQa} className="flex gap-1.5">
                    <input
                      type="text"
                      value={qaInput}
                      onChange={(e) => setQaInput(e.target.value)}
                      placeholder="Đặt câu hỏi cho giảng viên..."
                      className="flex-1 h-10 px-3 text-xs bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    />
                    <button
                      type="submit"
                      aria-label="Gửi câu hỏi"
                      className="px-3 h-10 bg-[#0B3B8C] text-white rounded hover:bg-[#0F172A] cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {qaList
                      .slice()
                      .sort((a, b) => b.upvotes - a.upvotes)
                      .map((item) => (
                        <div
                          key={item.id}
                          className={`p-3 border rounded text-xs space-y-1.5 ${
                            item.answered
                              ? 'bg-[#F0FDF4] border-[#BBF7D0]'
                              : 'bg-[#F8FAFC] border-[#E2E8F0]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                            <span className="font-semibold text-[#0F172A]">{item.author}</span>
                            <span>{item.time}</span>
                          </div>
                          <p className="text-[#1E293B] leading-relaxed">{item.text}</p>
                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setQaList((prev) =>
                                  prev.map((q) =>
                                    q.id === item.id ? { ...q, upvotes: q.upvotes + 1 } : q
                                  )
                                )
                              }
                              className="inline-flex items-center gap-1 text-[#0B3B8C] font-semibold cursor-pointer tabular-nums"
                            >
                              <ThumbsUp className="w-3 h-3" />
                              Quan tâm ({item.upvotes})
                            </button>
                            {item.answered ? (
                              <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Đã giải đáp
                              </span>
                            ) : studioRole === 'instructor' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setQaList((prev) =>
                                    prev.map((q) =>
                                      q.id === item.id ? { ...q, answered: true } : q
                                    )
                                  )
                                }
                                className="text-[#15803D] font-semibold hover:underline cursor-pointer"
                              >
                                Đánh dấu đã trả lời
                              </button>
                            ) : null}
                          </div>
                        </div>
                      ))}
                  </div>
                </>
              )}

              {/* Live Polls Panel */}
              {rightTab === 'polls' && (
                <div className="space-y-3">
                  {studioRole === 'instructor' && (
                    <form
                      onSubmit={handleCreatePoll}
                      className="p-3 bg-[#EEF4FF] border border-[#BFDBFE] space-y-2 text-xs"
                    >
                      <div className="font-bold text-[#0B3B8C] flex items-center gap-1">
                        <Plus className="w-3.5 h-3.5" />
                        Tạo bình chọn nhanh cho lớp học
                      </div>
                      <input
                        type="text"
                        value={newPollQ}
                        onChange={(e) => setNewPollQ(e.target.value)}
                        placeholder="Câu hỏi khảo sát nhanh..."
                        className="w-full h-9 px-2.5 bg-white border border-[#CBD5E1] rounded"
                      />
                      <div className="grid grid-cols-2 gap-1.5">
                        <input
                          type="text"
                          value={newPollOpt1}
                          onChange={(e) => setNewPollOpt1(e.target.value)}
                          placeholder="Phương án 1"
                          className="h-9 px-2.5 bg-white border border-[#CBD5E1] rounded"
                        />
                        <input
                          type="text"
                          value={newPollOpt2}
                          onChange={(e) => setNewPollOpt2(e.target.value)}
                          placeholder="Phương án 2"
                          className="h-9 px-2.5 bg-white border border-[#CBD5E1] rounded"
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2 font-semibold text-white bg-[#DC2626] rounded hover:bg-[#B91C1C] cursor-pointer"
                      >
                        Phát bình chọn lên màn hình lớp
                      </button>
                    </form>
                  )}

                  {polls.map((poll) => {
                    const totalVotes = poll.options.reduce((s, o) => s + o.votes, 0);
                    return (
                      <div
                        key={poll.id}
                        className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] space-y-2 text-xs"
                      >
                        <p className="font-semibold text-[#0F172A]">{poll.question}</p>
                        <div className="space-y-1.5">
                          {poll.options.map((opt) => {
                            const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                            const isVoted = poll.votedOptionId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={Boolean(poll.votedOptionId)}
                                onClick={() => handleVoteLivePoll(poll.id, opt.id)}
                                className={`w-full text-left p-2 rounded border relative overflow-hidden cursor-pointer ${
                                  isVoted
                                    ? 'border-[#0B3B8C] font-semibold'
                                    : 'border-[#CBD5E1] bg-white hover:border-[#0B3B8C]'
                                }`}
                              >
                                {poll.votedOptionId && (
                                  <div
                                    className="absolute inset-y-0 left-0 bg-[#DCE8FF]"
                                    style={{ width: `${pct}%` }}
                                  />
                                )}
                                <div className="relative flex items-center justify-between gap-2">
                                  <span>{opt.label}</span>
                                  <span className="font-mono text-[11px] font-bold text-[#0B3B8C] tabular-nums">
                                    {poll.votedOptionId ? `${pct}%` : 'Chọn'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-[#64748B] tabular-nums">
                          {totalVotes} lượt bình chọn trực tiếp
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Raise Hand Queue */}
              {rightTab === 'hands' && (
                <div className="space-y-3 text-xs">
                  <form onSubmit={handleRaiseHand} className="space-y-2">
                    <input
                      type="text"
                      value={handTopic}
                      onChange={(e) => setHandTopic(e.target.value)}
                      placeholder="Nội dung bạn muốn phát biểu mic..."
                      className="w-full h-10 px-3 bg-[#F8FAFC] border border-[#CBD5E1] rounded"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 font-semibold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Hand className="w-4 h-4" />
                      Giơ tay đăng ký phát biểu
                    </button>
                  </form>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-[#475569] flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#0B3B8C]" />
                      Hàng chờ phát biểu ({raisedHands.length})
                    </p>
                    {raisedHands.map((h, i) => (
                      <div
                        key={h.id}
                        className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-[#0F172A]">
                            #{i + 1} {h.name}{' '}
                            <span className="font-normal text-[#64748B]">· {h.time}</span>
                          </div>
                          <p className="text-[#475569] mt-0.5">{h.topic}</p>
                        </div>
                        {studioRole === 'instructor' && (
                          <button
                            type="button"
                            onClick={() =>
                              setRaisedHands((prev) => prev.filter((item) => item.id !== h.id))
                            }
                            className="text-[#0B3B8C] font-semibold hover:underline shrink-0 cursor-pointer"
                          >
                            Mời xong
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
