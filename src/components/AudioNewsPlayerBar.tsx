import { Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';

export interface AudioBulletinTrack {
  id: string;
  title: string;
  category: string;
  text: string;
}

interface AudioNewsPlayerBarProps {
  playlist: AudioBulletinTrack[];
  activeIndex: number;
  isOpen: boolean;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}

const SPEED_OPTIONS = [1, 1.25, 1.5];

export default function AudioNewsPlayerBar({
  playlist,
  activeIndex,
  isOpen,
  onSelectIndex,
  onClose,
}: AudioNewsPlayerBarProps) {
  const { lang } = useLanguage();
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState<number>(1);
  const [progress, setProgress] = useState<number>(0);
  const timerRef = useRef<number | null>(null);

  const track = playlist[activeIndex] || playlist[0];

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startSpeaking = (item: AudioBulletinTrack, speed: number) => {
    stopSpeech();
    setProgress(0);
    setIsPlaying(true);

    const estimatedDurationSec = Math.max(
      12,
      Math.round((item.text.split(/\s+/).length / 2.6) / speed)
    );
    const startTs = Date.now();

    timerRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startTs) / 1000;
      const pct = Math.min(99, Math.round((elapsed / estimatedDurationSec) * 100));
      setProgress(pct);
    }, 350);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(
          `${item.title}. ${item.text}`
        );
        utterance.rate = speed;
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => v.lang.toLowerCase().startsWith('vi')) ||
          voices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (preferred) {
          utterance.voice = preferred;
          utterance.lang = preferred.lang;
        } else {
          utterance.lang = 'vi-VN';
        }
        utterance.onend = () => {
          setProgress(100);
          setIsPlaying(false);
          if (timerRef.current) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
        };
        utterance.onerror = () => {
          setIsPlaying(false);
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        // Fallback timed progress continues silently if TTS unavailable
      }
    }
  };

  useEffect(() => {
    if (!isOpen || !track) {
      stopSpeech();
      setIsPlaying(false);
      return;
    }
    startSpeaking(track, rate);
    return () => {
      stopSpeech();
    };
  }, [isOpen, activeIndex, track?.id, rate]);

  if (!isOpen || !track) return null;

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopSpeech();
      setIsPlaying(false);
    } else {
      startSpeaking(track, rate);
    }
  };

  const handlePrev = () => {
    const nextIdx = activeIndex > 0 ? activeIndex - 1 : playlist.length - 1;
    onSelectIndex(nextIdx);
  };

  const handleNext = () => {
    const nextIdx = activeIndex < playlist.length - 1 ? activeIndex + 1 : 0;
    onSelectIndex(nextIdx);
  };

  const handleCycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(rate);
    setRate(SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length]);
  };

  return (
    <div
      role="region"
      aria-label={lang === 'en' ? 'Audio news player' : 'Trình phát điểm tin Audio'}
      className="fixed bottom-16 lg:bottom-4 left-3 right-3 sm:left-auto sm:right-5 sm:w-[460px] z-40 bg-[#0F172A] text-white border border-[#334155] rounded-xl shadow-xl overflow-hidden"
    >
      {/* Slim progress hairline */}
      <div className="h-0.5 w-full bg-white/15">
        <div
          className="h-full bg-[#DC2626] transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="px-3.5 py-2.5 flex items-center gap-3">
        <div className="flex items-center gap-1 shrink-0">
          {playlist.length > 1 && (
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Bản tin trước"
              className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Tạm dừng' : 'Phát bản tin'}
            className="w-9 h-9 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>
          {playlist.length > 1 && (
            <button
              type="button"
              onClick={handleNext}
              aria-label="Bản tin tiếp theo"
              className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10.5px] text-[#93C5FD] font-semibold">
            <Volume2 className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Audio Bulletin' : 'Điểm tin Audio'} · {track.category}
              {playlist.length > 1 ? ` (${activeIndex + 1}/${playlist.length})` : ''}
            </span>
          </div>
          <p className="text-xs font-semibold text-white truncate mt-0.5">
            {track.title}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleCycleSpeed}
            title="Đổi tốc độ đọc"
            className="px-2 py-1 text-[11px] font-mono font-semibold text-white/90 hover:bg-white/10 border border-white/20 rounded cursor-pointer tabular-nums"
          >
            {rate}x
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              onClose();
            }}
            aria-label="Đóng trình phát Audio"
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
