import { useEffect, useState } from 'react';
import { GENERATED_IMAGES } from '../data/educationData';
import { CourseProgram, Institution } from '../types/education';

export const OFFICIAL_SCHOOL_DOMAINS: Record<string, string> = {
  ueh: 'ueh.edu.vn',
  'csc-hcmus': 'csc.hcmus.edu.vn',
  hcmut: 'hcmut.edu.vn',
  'vus-q1': 'vus.edu.vn',
  hnau: 'huongnghiepaau.com',
  dongdu: 'dongdu.edu.vn',
  'cd-mttt': 'hcmufa.edu.vn',
  iabm: 'iabm.edu.vn',
  'neu-hn': 'neu.edu.vn',
  'hust-hn': 'hust.edu.vn',
  'udn-dn': 'udn.vn',
  'ussh-flc': 'hcmussh.edu.vn',
  'ftu-cs2': 'ftu.edu.vn',
  'hub-hcm': 'hub.edu.vn',
  'ulaw-hcm': 'hcmulaw.edu.vn',
  hcmute: 'hcmute.edu.vn',
  'hsu-hcm': 'hoasen.edu.vn',
  'uit-vnu': 'uit.edu.vn',
  'fpt-skillking': 'fpt.edu.vn',
  'aof-hn': 'hvtc.edu.vn',
  // 20 new real institutions (v3.2.0)
  'rmit-vn': 'rmit.edu.vn',
  'tdtu-hcm': 'tdtu.edu.vn',
  'hutech-hcm': 'hutech.edu.vn',
  'vlu-hcm': 'vlu.edu.vn',
  'uef-hcm': 'uef.edu.vn',
  'ou-hcm': 'ou.edu.vn',
  'hcmue-hcm': 'hcmue.edu.vn',
  'ump-hcm': 'ump.edu.vn',
  'ptit-hn': 'ptit.edu.vn',
  'bav-hn': 'hvnh.edu.vn',
  'ulis-hn': 'ulis.vnu.edu.vn',
  'tmu-hn': 'tmu.edu.vn',
  'hanu-hn': 'hanu.edu.vn',
  'pace-hcm': 'pace.edu.vn',
  'arena-hcm': 'arena-multimedia.vn',
  'fpt-aptech': 'aptech.fpt.edu.vn',
  'mindx-hcm': 'mindx.edu.vn',
  'bc-vn': 'britishcouncil.vn',
  'ila-vn': 'ila.edu.vn',
  'ctu-ct': 'ctu.edu.vn',
};

// Verified official Wikimedia Commons / Institutional high-resolution crest URLs
// Automatically falls back to high-res Google FaviconV2 & official domain icons on error
const OFFICIAL_HIGHRES_LOGOS: Record<string, string> = {
  ueh: 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_UEH_xanh.png?width=160',
  hcmut: 'https://commons.wikimedia.org/wiki/Special:FilePath/HCMUT_official_logo.png?width=160',
  'rmit-vn': 'https://commons.wikimedia.org/wiki/Special:FilePath/RMIT_University_Logo.svg?width=160',
  'hust-hn': 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_Hust.png?width=160',
  'neu-hn': 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_NEU.png?width=160',
  'ftu-cs2': 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_FTU.png?width=160',
  'uit-vnu': 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_UIT_updated.jpg?width=160',
  'ctu-ct': 'https://commons.wikimedia.org/wiki/Special:FilePath/Can_Tho_University_Logo.png?width=160',
  'tdtu-hcm': 'https://commons.wikimedia.org/wiki/Special:FilePath/Ton_Duc_Thang_University_logo.png?width=160',
  'ptit-hn': 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_PTIT_University.png?width=160',
  'bc-vn': 'https://commons.wikimedia.org/wiki/Special:FilePath/British_Council_logo.svg?width=160',
  'fpt-skillking': 'https://commons.wikimedia.org/wiki/Special:FilePath/FPT_Education_logo.svg?width=160',
  'fpt-aptech': 'https://commons.wikimedia.org/wiki/Special:FilePath/FPT_Education_logo.svg?width=160',
};

export function extractDomainFromUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const normalized = url.startsWith('http') ? url : `https://${url}`;
    return new URL(normalized).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function getInstitutionLogoCandidates(inst?: Institution): string[] {
  if (!inst) return [];
  const candidates: string[] = [];

  // 1. Verified official Wikimedia Commons / Institutional crest (highest crispness)
  if (OFFICIAL_HIGHRES_LOGOS[inst.id]) {
    candidates.push(OFFICIAL_HIGHRES_LOGOS[inst.id]);
  }

  // 2. Explicit custom logoUrl provided in Institution profile (skip legacy s2/favicons if we can try FaviconV2 first)
  const isLegacyFavicon = inst.logoUrl?.includes('google.com/s2/favicons');
  if (inst.logoUrl && !isLegacyFavicon && !candidates.includes(inst.logoUrl)) {
    candidates.unshift(inst.logoUrl);
  }

  const domain =
    OFFICIAL_SCHOOL_DOMAINS[inst.id] || extractDomainFromUrl(inst.website);

  if (domain) {
    // 3. Google High-Res FaviconV2 (extracts high-res apple-touch-icon / SVG / PNG directly from school site)
    candidates.push(
      `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
        `https://${domain}`
      )}&size=128`
    );
    // 4. Google s2 high-res favicon
    candidates.push(
      `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`
    );
    // 5. DuckDuckGo official domain icon fallback
    candidates.push(`https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`);
  }

  return Array.from(new Set(candidates));
}

export function getInstitutionLogoUrl(inst?: Institution): string | null {
  return getInstitutionLogoCandidates(inst)[0] || null;
}

// Deterministic hash so every course & institution picks a stable, distinct photo from its subject pool
function stableHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

const ALL_CAMPUS_POOL = [
  GENERATED_IMAGES.universityCourtyard,
  GENERATED_IMAGES.executiveBoardroom,
  GENERATED_IMAGES.financeHall,
  GENERATED_IMAGES.dataAnalyticsStudio,
  GENERATED_IMAGES.codingLab,
  GENERATED_IMAGES.aiRoboticsLab,
  GENERATED_IMAGES.architectureStudio,
  GENERATED_IMAGES.designStudio,
  GENERATED_IMAGES.englishClass,
  GENERATED_IMAGES.languageSeminar,
  GENERATED_IMAGES.logisticsPort,
  GENERATED_IMAGES.lawMootCourt,
  GENERATED_IMAGES.medicalLab,
  GENERATED_IMAGES.hospitalityHotel,
  GENERATED_IMAGES.culinary,
  GENERATED_IMAGES.careerLibrary,
  GENERATED_IMAGES.heroCampus,
];

const INSTITUTION_SPECIFIC_BANNERS: Record<string, string> = {
  ueh: GENERATED_IMAGES.executiveBoardroom,
  'csc-hcmus': GENERATED_IMAGES.dataAnalyticsStudio,
  hcmut: GENERATED_IMAGES.aiRoboticsLab,
  'vus-q1': GENERATED_IMAGES.englishClass,
  hnau: GENERATED_IMAGES.culinary,
  dongdu: GENERATED_IMAGES.languageSeminar,
  'cd-mttt': GENERATED_IMAGES.designStudio,
  iabm: GENERATED_IMAGES.financeHall,
  'neu-hn': GENERATED_IMAGES.universityCourtyard,
  'hust-hn': GENERATED_IMAGES.aiRoboticsLab,
  'udn-dn': GENERATED_IMAGES.heroCampus,
  'ussh-flc': GENERATED_IMAGES.careerLibrary,
  'ftu-cs2': GENERATED_IMAGES.logisticsPort,
  'hub-hcm': GENERATED_IMAGES.financeHall,
  'ulaw-hcm': GENERATED_IMAGES.lawMootCourt,
  hcmute: GENERATED_IMAGES.architectureStudio,
  'hsu-hcm': GENERATED_IMAGES.hospitalityHotel,
  'uit-vnu': GENERATED_IMAGES.codingLab,
  'fpt-skillking': GENERATED_IMAGES.dataAnalyticsStudio,
  'aof-hn': GENERATED_IMAGES.financeHall,
  'rmit-vn': GENERATED_IMAGES.executiveBoardroom,
  'tdtu-hcm': GENERATED_IMAGES.universityCourtyard,
  'hutech-hcm': GENERATED_IMAGES.codingLab,
  'vlu-hcm': GENERATED_IMAGES.architectureStudio,
  'uef-hcm': GENERATED_IMAGES.executiveBoardroom,
  'ou-hcm': GENERATED_IMAGES.careerLibrary,
  'hcmue-hcm': GENERATED_IMAGES.heroCampus,
  'ump-hcm': GENERATED_IMAGES.medicalLab,
  'ptit-hn': GENERATED_IMAGES.aiRoboticsLab,
  'bav-hn': GENERATED_IMAGES.dataAnalyticsStudio,
  'ulis-hn': GENERATED_IMAGES.languageSeminar,
  'tmu-hn': GENERATED_IMAGES.logisticsPort,
  'hanu-hn': GENERATED_IMAGES.englishClass,
  'pace-hcm': GENERATED_IMAGES.executiveBoardroom,
  'arena-hcm': GENERATED_IMAGES.designStudio,
  'fpt-aptech': GENERATED_IMAGES.codingLab,
  'mindx-hcm': GENERATED_IMAGES.dataAnalyticsStudio,
  'bc-vn': GENERATED_IMAGES.englishClass,
  'ila-vn': GENERATED_IMAGES.languageSeminar,
  'ctu-ct': GENERATED_IMAGES.universityCourtyard,
};

export function resolveInstitutionBanner(inst?: Institution): string {
  if (!inst) return GENERATED_IMAGES.universityCourtyard;
  if (INSTITUTION_SPECIFIC_BANNERS[inst.id]) {
    return INSTITUTION_SPECIFIC_BANNERS[inst.id];
  }
  if (inst.campusImage) return inst.campusImage;
  return ALL_CAMPUS_POOL[stableHash(inst.id) % ALL_CAMPUS_POOL.length];
}

// Subject-tailored pools of multiple distinct local photographs so courses in the same category do NOT repeat identical thumbnails
function getSubjectImagePool(course: CourseProgram): string[] {
  const text = `${course.title} ${course.subcategory} ${course.certificateName}`.toLowerCase();

  if (text.includes('luật') || text.includes('pháp chế') || text.includes('hợp đồng')) {
    return [GENERATED_IMAGES.lawMootCourt, GENERATED_IMAGES.executiveBoardroom, GENERATED_IMAGES.careerLibrary];
  }
  if (text.includes('xuất nhập khẩu') || text.includes('logistics') || text.includes('chuỗi cung ứng') || text.includes('hải quan')) {
    return [GENERATED_IMAGES.logisticsPort, GENERATED_IMAGES.executiveBoardroom, GENERATED_IMAGES.financeHall];
  }
  if (text.includes('y dược') || text.includes('bệnh viện') || text.includes('y học') || text.includes('dinh dưỡng') || course.categoryId === 'the-thao-y-hoc') {
    return [GENERATED_IMAGES.medicalLab, GENERATED_IMAGES.universityCourtyard, GENERATED_IMAGES.careerLibrary];
  }
  if (text.includes('khách sạn') || text.includes('du lịch') || text.includes('nhà hàng') || text.includes('pha chế') || text.includes('bếp') || course.categoryId === 'du-lich-nhks') {
    return [GENERATED_IMAGES.hospitalityHotel, GENERATED_IMAGES.culinary, GENERATED_IMAGES.executiveBoardroom];
  }
  if (text.includes('ai') || text.includes('robot') || text.includes('tự động hóa') || text.includes('an toàn') || text.includes('bảo mật')) {
    return [GENERATED_IMAGES.aiRoboticsLab, GENERATED_IMAGES.dataAnalyticsStudio, GENERATED_IMAGES.codingLab];
  }
  if (text.includes('data') || text.includes('power bi') || text.includes('python') || text.includes('fintech') || text.includes('phân tích dữ liệu')) {
    return [GENERATED_IMAGES.dataAnalyticsStudio, GENERATED_IMAGES.codingLab, GENERATED_IMAGES.aiRoboticsLab];
  }
  if (text.includes('đồ họa') || text.includes('ui/ux') || text.includes('figma') || text.includes('kiến trúc') || text.includes('3d') || text.includes('multimedia') || course.categoryId === 'van-hoa-nghe-thuat') {
    return [GENERATED_IMAGES.designStudio, GENERATED_IMAGES.architectureStudio, GENERATED_IMAGES.codingLab];
  }
  if (course.categoryId === 'cntt-do-hoa') {
    return [GENERATED_IMAGES.codingLab, GENERATED_IMAGES.aiRoboticsLab, GENERATED_IMAGES.dataAnalyticsStudio, GENERATED_IMAGES.architectureStudio];
  }
  if (text.includes('mba') || text.includes('ceo') || text.includes('lãnh đạo') || text.includes('quản trị')) {
    return [GENERATED_IMAGES.executiveBoardroom, GENERATED_IMAGES.universityCourtyard, GENERATED_IMAGES.financeHall];
  }
  if (course.categoryId === 'tai-chinh') {
    return [GENERATED_IMAGES.financeHall, GENERATED_IMAGES.dataAnalyticsStudio, GENERATED_IMAGES.executiveBoardroom];
  }
  if (course.categoryId === 'kinh-doanh') {
    return [GENERATED_IMAGES.executiveBoardroom, GENERATED_IMAGES.logisticsPort, GENERATED_IMAGES.financeHall, GENERATED_IMAGES.careerLibrary];
  }
  if (course.categoryId === 'tieng-anh') {
    return [GENERATED_IMAGES.englishClass, GENERATED_IMAGES.languageSeminar, GENERATED_IMAGES.heroCampus, GENERATED_IMAGES.universityCourtyard];
  }
  if (course.categoryId === 'ngon-ngu') {
    return [GENERATED_IMAGES.languageSeminar, GENERATED_IMAGES.englishClass, GENERATED_IMAGES.careerLibrary];
  }
  if (course.categoryId === 'ky-nang') {
    return [GENERATED_IMAGES.careerLibrary, GENERATED_IMAGES.executiveBoardroom, GENERATED_IMAGES.heroCampus];
  }
  if (course.categoryId === 'dai-han') {
    return [GENERATED_IMAGES.universityCourtyard, GENERATED_IMAGES.heroCampus, GENERATED_IMAGES.executiveBoardroom, GENERATED_IMAGES.lawMootCourt];
  }
  return ALL_CAMPUS_POOL;
}

export function resolveCourseImage(
  course: CourseProgram,
  inst?: Institution
): string {
  // Preserve custom user-uploaded external/data URLs when schools publish custom photos
  if (
    course.image &&
    !course.image.startsWith('/src/assets/images/')
  ) {
    return course.image;
  }

  const pool = getSubjectImagePool(course);
  const hash = stableHash(`${course.id}-${course.code}-${course.institutionId}`);
  const picked = pool[hash % pool.length];
  return picked || resolveInstitutionBanner(inst);
}

interface InstitutionLogoProps {
  institution?: Institution;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<InstitutionLogoProps['size']>, string> = {
  xs: 'w-5 h-5 text-[8px] rounded',
  sm: 'w-8 h-8 text-[10px] rounded-md',
  md: 'w-10 h-10 text-xs rounded-lg',
  lg: 'w-14 h-14 text-sm rounded-xl',
};

export function InstitutionLogo({
  institution,
  size = 'sm',
  selected = false,
  className = '',
}: InstitutionLogoProps) {
  const candidates = getInstitutionLogoCandidates(institution);
  const candidateKey = `${institution?.id || ''}|${institution?.logoUrl || ''}|${institution?.website || ''}`;
  const [attemptIndex, setAttemptIndex] = useState(0);

  useEffect(() => {
    setAttemptIndex(0);
  }, [candidateKey]);

  const accent = institution?.emblemAccent || '#0B3B8C';
  const monogram = institution?.monogram || 'EDU';
  const activeSrc = candidates[attemptIndex];

  if (activeSrc) {
    return (
      <span
        className={`inline-flex items-center justify-center bg-white border overflow-hidden shrink-0 p-1 ${SIZE_CLASSES[size]} ${className}`}
        style={{
          borderColor: selected ? accent : '#E2E8F0',
        }}
      >
        <img
          src={activeSrc}
          alt={`Logo ${institution?.shortName || monogram}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setAttemptIndex((prev) => prev + 1)}
          className="w-full h-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center border font-serif font-bold tracking-tight shrink-0 ${SIZE_CLASSES[size]} ${className}`}
      style={{
        borderColor: accent,
        color: selected ? '#FFFFFF' : accent,
        backgroundColor: selected ? accent : '#F8FAFC',
      }}
    >
      {monogram}
    </span>
  );
}

export default InstitutionLogo;
