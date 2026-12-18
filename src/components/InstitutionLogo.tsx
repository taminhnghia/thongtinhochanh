import { useState } from 'react';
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

export function extractDomainFromUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const normalized = url.startsWith('http') ? url : `https://${url}`;
    return new URL(normalized).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function getInstitutionLogoUrl(inst?: Institution): string | null {
  if (!inst) return null;
  if (inst.logoUrl) return inst.logoUrl;
  const domain =
    OFFICIAL_SCHOOL_DOMAINS[inst.id] || extractDomainFromUrl(inst.website);
  if (!domain) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
}

export function resolveInstitutionBanner(inst?: Institution): string {
  if (inst?.campusImage) return inst.campusImage;
  if (!inst) return GENERATED_IMAGES.universityCourtyard;
  const id = inst.id;
  if (id === 'ump-hcm') return GENERATED_IMAGES.medicalLab;
  if (['csc-hcmus', 'uit-vnu', 'hust-hn', 'ptit-hn', 'fpt-aptech', 'mindx-hcm'].includes(id)) {
    return GENERATED_IMAGES.codingLab;
  }
  if (['arena-hcm', 'cd-mttt', 'vlu-hcm', 'hsu-hcm'].includes(id)) {
    return GENERATED_IMAGES.architectureStudio;
  }
  if (['vus-q1', 'ussh-flc', 'bc-vn', 'ila-vn', 'ulis-hn', 'hanu-hn', 'dongdu'].includes(id)) {
    return GENERATED_IMAGES.englishClass;
  }
  if (['hnau'].includes(id)) return GENERATED_IMAGES.culinary;
  if (['ueh', 'hub-hcm', 'aof-hn', 'bav-hn', 'neu-hn', 'pace-hcm', 'ftu-cs2', 'tmu-hn', 'uef-hcm', 'iabm'].includes(id)) {
    return GENERATED_IMAGES.financeHall;
  }
  return GENERATED_IMAGES.universityCourtyard;
}

export function resolveCourseImage(
  course: CourseProgram,
  inst?: Institution
): string {
  if (course.image) return course.image;
  const cat = course.categoryId;
  if (cat === 'the-thao-y-hoc') return GENERATED_IMAGES.medicalLab;
  if (cat === 'cntt-do-hoa') {
    return course.subcategory.toLowerCase().includes('đồ họa')
      ? GENERATED_IMAGES.architectureStudio
      : GENERATED_IMAGES.codingLab;
  }
  if (cat === 'tieng-anh') return GENERATED_IMAGES.englishClass;
  if (cat === 'ngon-ngu') return GENERATED_IMAGES.languageSeminar;
  if (cat === 'du-lich-nhks') return GENERATED_IMAGES.culinary;
  if (cat === 'tai-chinh' || cat === 'kinh-doanh') return GENERATED_IMAGES.financeHall;
  if (cat === 'van-hoa-nghe-thuat') return GENERATED_IMAGES.designStudio;
  if (cat === 'ky-nang') return GENERATED_IMAGES.careerLibrary;
  if (cat === 'nghe-pho-thong') return GENERATED_IMAGES.architectureStudio;
  return resolveInstitutionBanner(inst);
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
  const [failed, setFailed] = useState(false);
  const logoSrc = getInstitutionLogoUrl(institution);
  const accent = institution?.emblemAccent || '#0B3B8C';
  const monogram = institution?.monogram || 'EDU';

  if (logoSrc && !failed) {
    return (
      <span
        className={`inline-flex items-center justify-center bg-white border overflow-hidden shrink-0 p-1 ${SIZE_CLASSES[size]} ${className}`}
        style={{
          borderColor: selected ? accent : '#E2E8F0',
        }}
      >
        <img
          src={logoSrc}
          alt={`Logo ${institution?.shortName || monogram}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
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
