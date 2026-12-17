import { Check, Download, Globe, Image as ImageIcon, Smartphone, X } from 'lucide-react';
import { useState } from 'react';

export const BRAND_ASSETS = {
  logo: '/brand-logo.jpg',
  avatar: '/brand-avatar.jpg',
  thumbnail: '/og-thumbnail.jpg',
  appIcon: '/apple-touch-icon.jpg',
  favicon: '/favicon.svg',
} as const;

interface BrandKitModalProps {
  open: boolean;
  onClose: () => void;
}

const ASSET_ITEMS = [
  {
    id: 'logo',
    name: 'Logo chính (Brand Mark)',
    specs: '1:1 · Nền trắng · Header & Ấn phẩm',
    src: BRAND_ASSETS.logo,
    downloadName: 'thongtinhochanh-logo.jpg',
    previewBg: 'bg-white',
    aspect: 'aspect-square',
  },
  {
    id: 'avatar',
    name: 'Avatar thương hiệu',
    specs: '1:1 · Tối ưu khung tròn · Fanpage, Zalo, YouTube',
    src: BRAND_ASSETS.avatar,
    downloadName: 'thongtinhochanh-avatar.jpg',
    previewBg: 'bg-[#F8FAFC]',
    aspect: 'aspect-square',
    isCircle: true,
  },
  {
    id: 'appIcon',
    name: 'App Icon / Home Screen Icon',
    specs: '1:1 · iOS Apple Touch & Android Manifest',
    src: BRAND_ASSETS.appIcon,
    downloadName: 'thongtinhochanh-app-icon.jpg',
    previewBg: 'bg-[#F8FAFC]',
    aspect: 'aspect-square',
    isRoundedApp: true,
  },
  {
    id: 'favicon',
    name: 'Favicon Vector (SVG)',
    specs: 'Vector sắc nét mọi kích thước (16px – 512px)',
    src: BRAND_ASSETS.favicon,
    downloadName: 'thongtinhochanh-favicon.svg',
    previewBg: 'bg-[#EEF2F7]',
    aspect: 'aspect-square',
    isFavicon: true,
  },
];

export default function BrandKitModal({ open, onClose }: BrandKitModalProps) {
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  if (!open) return null;

  const markDownloaded = (id: string) => {
    setDownloadedId(id);
    setTimeout(() => {
      setDownloadedId((cur) => (cur === id ? null : cur));
    }, 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Bộ nhận diện thương hiệu ThôngTinHọcHành"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-4 bg-[#F8FAFC]">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_ASSETS.logo}
              alt="Logo ThôngTinHọcHành"
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-lg border border-[#E2E8F0] bg-white object-contain p-0.5 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] truncate">
                Bộ nhận diện thương hiệu ThôngTinHọcHành
              </h2>
              <p className="text-xs text-[#64748B]">
                Logo · Avatar · Thumbnail 16:9 · App Icon · Favicon SVG (đã gắn trực tiếp vào website)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ bộ nhận diện"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-6">
          {/* 16:9 Social Share Thumbnail + Live OpenGraph Card Preview */}
          <div className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-[#F8FAFC]">
            <div className="px-4 py-3 border-b border-[#E2E8F0] bg-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#0B3B8C]" />
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    Thumbnail chia sẻ mạng xã hội (OpenGraph 16:9)
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Tự động hiển thị khi dán link website lên Facebook, Zalo, LinkedIn, X
                  </p>
                </div>
              </div>
              <a
                href={BRAND_ASSETS.thumbnail}
                download="thongtinhochanh-thumbnail-16x9.jpg"
                onClick={() => markDownloaded('thumbnail')}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B3B8C] hover:bg-[#DC2626] rounded-lg transition-colors"
              >
                {downloadedId === 'thumbnail' ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Đã tải về
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" /> Tải Thumbnail 16:9
                  </>
                )}
              </a>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-7 rounded-lg overflow-hidden border border-[#E2E8F0] bg-white">
                <img
                  src={BRAND_ASSETS.thumbnail}
                  alt="Thumbnail chia sẻ mạng xã hội ThôngTinHọcHành"
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[16/9] object-cover"
                />
              </div>
              <div className="md:col-span-5 space-y-3">
                {/* Browser Tab Favicon Preview */}
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B] mb-2">
                    <Globe className="w-3.5 h-3.5 text-[#0B3B8C]" />
                    Xem trước trên Tab trình duyệt
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-t-lg bg-[#F1F5F9] border border-[#CBD5E1] text-xs font-medium text-[#0F172A] max-w-full">
                    <img
                      src={BRAND_ASSETS.favicon}
                      alt="Favicon"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 shrink-0"
                    />
                    <span className="truncate">ThôngTinHọcHành — Khóa học &amp; Tuyển sinh</span>
                  </div>
                </div>

                {/* Mobile Home Icon Preview */}
                <div className="bg-white border border-[#E2E8F0] rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B] mb-2">
                    <Smartphone className="w-3.5 h-3.5 text-[#DC2626]" />
                    Xem trước trên màn hình điện thoại
                  </div>
                  <div className="flex items-center gap-3">
                    <img
                      src={BRAND_ASSETS.appIcon}
                      alt="App icon"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-[12px] border border-[#E2E8F0] object-cover shadow-xs"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-[#0F172A]">ThôngTinHọcHành</div>
                      <div className="text-[#64748B]">apple-touch-icon &amp; PWA icon</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Square Identity Assets Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ASSET_ITEMS.map((item) => (
              <div
                key={item.id}
                className="border border-[#E2E8F0] rounded-xl bg-white overflow-hidden flex flex-col justify-between"
              >
                <div
                  className={`${item.previewBg} p-5 flex items-center justify-center border-b border-[#E2E8F0] aspect-square`}
                >
                  <img
                    src={item.src}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className={
                      item.isCircle
                        ? 'w-32 h-32 rounded-full object-cover border-2 border-white shadow-sm'
                        : item.isRoundedApp
                        ? 'w-32 h-32 rounded-[26px] object-cover shadow-sm'
                        : item.isFavicon
                        ? 'w-24 h-24 object-contain'
                        : 'w-32 h-32 object-contain rounded-lg'
                    }
                  />
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-[#0F172A]">{item.name}</h4>
                    <p className="text-[11px] text-[#64748B] mt-0.5 leading-snug">
                      {item.specs}
                    </p>
                  </div>

                  <a
                    href={item.src}
                    download={item.downloadName}
                    onClick={() => markDownloaded(item.id)}
                    className="min-h-[36px] w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B3B8C] bg-[#EEF4FF] hover:bg-[#0B3B8C] hover:text-white rounded-lg transition-colors"
                  >
                    {downloadedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Đã tải
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" /> Tải xuống
                      </>
                    )}
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* 3-Color Brand Palette Reference */}
          <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#0F172A]">
              Hệ màu chuẩn đồng bộ nhận diện:
            </span>
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-[#0B3B8C] border border-[#0B3B8C]" />
                #0B3B8C Navy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-[#DC2626] border border-[#DC2626]" />
                #DC2626 Vermilion
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-4 rounded bg-[#FFFFFF] border border-[#CBD5E1]" />
                #FFFFFF White
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
