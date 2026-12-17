import { MapPin, Phone, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CourseProgram, Institution, LearnerLocation } from '../types/education';
import {
  calculateDistanceKm,
  estimateCommuteText,
  formatDistanceKm,
} from '../utils/distance';

interface ProximityRadarProps {
  learnerLocation: LearnerLocation;
  institutions: Institution[];
  courses: CourseProgram[];
  selectedInstitutionId: string;
  onSelectInstitution: (id: string) => void;
  onClose: () => void;
}

const MAX_PLOT_KM = 12;

export default function ProximityRadar({
  learnerLocation,
  institutions,
  courses,
  selectedInstitutionId,
  onSelectInstitution,
  onClose,
}: ProximityRadarProps) {
  const plottedInstitutions = useMemo(() => {
    return institutions
      .map((inst) => {
        const distanceKm = calculateDistanceKm(
          learnerLocation.lat,
          learnerLocation.lng,
          inst.lat,
          inst.lng
        );
        const courseCount = courses.filter((c) => c.institutionId === inst.id).length;

        // Calculate planar relative vector in km
        const dLatKm = (inst.lat - learnerLocation.lat) * 111;
        const dLngKm =
          (inst.lng - learnerLocation.lng) *
          111 *
          Math.cos((learnerLocation.lat * Math.PI) / 180);

        const clampedRadius = Math.min(distanceKm, MAX_PLOT_KM);
        const angle = Math.atan2(dLatKm, dLngKm);
        const scale = 122 / MAX_PLOT_KM;
        const x = 160 + Math.cos(angle) * clampedRadius * scale;
        const y = 160 - Math.sin(angle) * clampedRadius * scale;

        return {
          ...inst,
          distanceKm,
          courseCount,
          inCity: distanceKm <= 35,
          x,
          y,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [institutions, courses, learnerLocation]);

  const localInstitutions = plottedInstitutions.filter((i) => i.inCity);
  const [focusedId, setFocusedId] = useState<string>(
    selectedInstitutionId !== 'all'
      ? selectedInstitutionId
      : localInstitutions[0]?.id || plottedInstitutions[0]?.id
  );

  const focused =
    plottedInstitutions.find((i) => i.id === focusedId) ||
    localInstitutions[0] ||
    plottedInstitutions[0];

  return (
    <section
      aria-label="Bản đồ khoảng cách đến các cơ sở đào tạo"
      className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 mb-8"
    >
      <div className="bg-white border border-[#E4E1DA] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E1DA]">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#18181B]">
              Bản đồ Bán kính Cơ sở Đào tạo quanh {learnerLocation.label}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Chọn một điểm trường trên vòng tròn khoảng cách (2 km · 5 km · 10 km) để lọc nhanh các lớp gần bạn nhất.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bản đồ khoảng cách"
            className="p-1.5 text-[#57534E] hover:text-[#18181B] hover:bg-[#F3F1EC] rounded transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left: Clean Editorial Coordinate Radar SVG */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center bg-[#FAF9F6] border border-[#E4E1DA] p-4">
            <svg
              viewBox="0 0 320 320"
              className="w-full max-w-[300px] h-auto"
              role="img"
              aria-label="Sơ đồ khoảng cách các cơ sở đào tạo"
            >
              {/* Concentric distance rings */}
              {[
                { km: 10, r: (10 / MAX_PLOT_KM) * 122 },
                { km: 5, r: (5 / MAX_PLOT_KM) * 122 },
                { km: 2, r: (2 / MAX_PLOT_KM) * 122 },
              ].map((ring) => (
                <g key={ring.km}>
                  <circle
                    cx="160"
                    cy="160"
                    r={ring.r}
                    fill="none"
                    stroke="#D6D2C9"
                    strokeDasharray={ring.km === 10 ? '3 3' : undefined}
                    strokeWidth="1"
                  />
                  <text
                    x="160"
                    y={160 - ring.r + 11}
                    textAnchor="middle"
                    className="fill-[#78716C] text-[9px] font-mono"
                  >
                    {ring.km} km
                  </text>
                </g>
              ))}

              {/* Crosshair axes */}
              <line x1="25" y1="160" x2="295" y2="160" stroke="#EAE6DD" strokeWidth="1" />
              <line x1="160" y1="25" x2="160" y2="295" stroke="#EAE6DD" strokeWidth="1" />
              <text x="160" y="18" textAnchor="middle" className="fill-[#78716C] text-[9px]">Bắc</text>
              <text x="160" y="312" textAnchor="middle" className="fill-[#78716C] text-[9px]">Nam</text>
              <text x="305" y="163" textAnchor="middle" className="fill-[#78716C] text-[9px]">Đông</text>
              <text x="14" y="163" textAnchor="middle" className="fill-[#78716C] text-[9px]">Tây</text>

              {/* Center: Learner Position */}
              <circle cx="160" cy="160" r="7" fill="#C8232C" />
              <circle cx="160" cy="160" r="12" fill="none" stroke="#C8232C" strokeWidth="1.2" opacity="0.45" />

              {/* Plotted Local Institutions */}
              {localInstitutions.map((inst) => {
                const isSelected = focused?.id === inst.id;
                return (
                  <g
                    key={inst.id}
                    onClick={() => setFocusedId(inst.id)}
                    className="cursor-pointer"
                  >
                    <line
                      x1="160"
                      y1="160"
                      x2={inst.x}
                      y2={inst.y}
                      stroke={isSelected ? '#0F4C81' : '#C9C4BA'}
                      strokeWidth={isSelected ? '1.5' : '0.75'}
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={inst.x}
                      cy={inst.y}
                      r={isSelected ? 15 : 12}
                      fill={isSelected ? '#0F4C81' : '#FFFFFF'}
                      stroke="#0F4C81"
                      strokeWidth="1.5"
                    />
                    <text
                      x={inst.x}
                      y={inst.y + 3}
                      textAnchor="middle"
                      className={`text-[8px] font-bold font-mono select-none ${
                        isSelected ? 'fill-white' : 'fill-[#0F4C81]'
                      }`}
                    >
                      {inst.monogram}
                    </text>
                  </g>
                );
              })}
            </svg>
            <p className="text-[11px] text-[#57534E] mt-2 text-center">
              Tâm đỏ: Vị trí của bạn ({learnerLocation.district}) · Vòng xanh: Cơ sở trong khu vực
            </p>
          </div>

          {/* Right: Sorted Distance Table + Focused Campus Card */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {focused && (
              <div className="bg-[#FAF9F6] border border-[#E4E1DA] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#0F4C81] font-semibold">
                      {focused.type} · {focused.accreditation}
                    </p>
                    <h4 className="font-serif text-lg font-bold text-[#18181B] mt-1">
                      {focused.name}
                    </h4>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-mono text-base font-semibold text-[#C8232C]">
                      {formatDistanceKm(focused.distanceKm)}
                    </div>
                    <div className="text-xs text-[#57534E]">
                      {estimateCommuteText(focused.distanceKm)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#C8232C]" />
                    {focused.address}, {focused.city}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="w-3.5 h-3.5 text-[#0F4C81]" />
                    {focused.hotline}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E4E1DA]">
                  <span className="text-xs text-[#57534E]">
                    Hệ đào tạo: {focused.systemsOffered.join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectInstitution(focused.id)}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-[#C8232C] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Xem {focused.courseCount} khóa học tại cơ sở này
                  </button>
                </div>
              </div>
            )}

            <div className="divide-y divide-[#E4E1DA] border border-[#E4E1DA] max-h-56 overflow-y-auto">
              {plottedInstitutions.map((inst) => {
                const isFocused = focused?.id === inst.id;
                return (
                  <button
                    key={inst.id}
                    type="button"
                    onClick={() => setFocusedId(inst.id)}
                    className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-4 transition-colors cursor-pointer ${
                      isFocused ? 'bg-[#F3F1EC]' : 'bg-white hover:bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#18181B] truncate">
                        {inst.shortName}
                      </div>
                      <div className="text-xs text-[#57534E] truncate">
                        {inst.district}, {inst.city} · {inst.courseCount} khóa đang mở
                      </div>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-mono text-xs font-semibold text-[#0F4C81]">
                        {formatDistanceKm(inst.distanceKm)}
                      </div>
                      <div className="text-[11px] text-[#57534E]">
                        {estimateCommuteText(inst.distanceKm)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
