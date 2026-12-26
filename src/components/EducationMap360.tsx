import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Layers,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type { Institution, LearnerLocation } from '../types/education';
import { calculateDistanceKm, formatDistanceKm, formatVnd } from '../utils/distance';
import {
  buildExternalDirectionsUrl,
  hasValidCoordinates,
  resolveMapProviderStatus,
} from '../utils/mapProviderAdapter';
import type { CourseWithDistance } from './CourseBoard';

interface EducationMap360Props {
  institutions: Institution[];
  courses: CourseWithDistance[];
  learnerLocation: LearnerLocation;
  onSelectInstitution?: (institutionId: string) => void;
  onOpenSchoolSubpage?: (institutionId: string) => void;
  onSelectCourse?: (course: CourseWithDistance) => void;
  onClose?: () => void;
}

interface MappableInstitution extends Institution {
  distanceKm: number;
  courseCount: number;
  minTuitionVnd: number;
}

interface ClusterBucket {
  key: string;
  lat: number;
  lng: number;
  items: MappableInstitution[];
}

function buildGridClusters(items: MappableInstitution[], zoom: number): ClusterBucket[] {
  if (zoom >= 13) {
    return items.map((item) => ({
      key: `single-${item.id}`,
      lat: item.lat,
      lng: item.lng,
      items: [item],
    }));
  }
  const cellSize = zoom <= 6 ? 1.2 : zoom <= 8 ? 0.55 : zoom <= 10 ? 0.18 : 0.06;
  const buckets = new Map<string, MappableInstitution[]>();
  for (const item of items) {
    const row = Math.floor(item.lat / cellSize);
    const col = Math.floor(item.lng / cellSize);
    const key = `${row}:${col}`;
    const list = buckets.get(key) || [];
    list.push(item);
    buckets.set(key, list);
  }
  return Array.from(buckets.entries()).map(([key, list]) => {
    const avgLat = list.reduce((s, i) => s + i.lat, 0) / list.length;
    const avgLng = list.reduce((s, i) => s + i.lng, 0) / list.length;
    return { key, lat: avgLat, lng: avgLng, items: list };
  });
}

function createPinIcon(count: number, verified: boolean, active: boolean): L.DivIcon {
  if (count > 1) {
    return L.divIcon({
      className: 'hha-map-cluster',
      html: `<div style="width:36px;height:36px;border-radius:9999px;background:#0B3B8C;color:#fff;border:2px solid #fff;box-shadow:0 2px 8px rgba(15,23,42,.28);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;font-family:ui-monospace,monospace;">${count}</div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
    });
  }
  const bg = active ? '#DC2626' : verified ? '#059669' : '#0B3B8C';
  return L.divIcon({
    className: 'hha-map-pin',
    html: `<div style="width:26px;height:26px;border-radius:9999px 9999px 9999px 2px;transform:rotate(-45deg);background:${bg};border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.3);display:flex;align-items:center;justify-content:center;"><span style="width:8px;height:8px;border-radius:9999px;background:#fff;transform:rotate(45deg);"></span></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 24],
  });
}

export default function EducationMap360({
  institutions,
  courses,
  learnerLocation,
  onSelectInstitution,
  onOpenSchoolSubpage,
  onSelectCourse,
  onClose,
}: EducationMap360Props) {
  const { lang, tn } = useLanguage();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const [zoom, setZoom] = useState(11);
  const [keyword, setKeyword] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [radiusKm, setRadiusKm] = useState<'all' | '2' | '5' | '10' | '20'>('all');
  const [selectedInstId, setSelectedInstId] = useState<string | null>(null);
  const providerStatus = useMemo(() => resolveMapProviderStatus(), []);

  // Only include institutions with strictly valid real coordinates (never fabricate coords)
  const { mappableInstitutions, skippedNoCoordCount } = useMemo(() => {
    const valid: MappableInstitution[] = [];
    let skipped = 0;
    for (const inst of institutions) {
      if (!hasValidCoordinates(inst)) {
        skipped += 1;
        continue;
      }
      const instCourses = courses.filter((c) => c.institutionId === inst.id);
      const validTuitions = instCourses.map((c) => c.tuitionVnd).filter((v) => v > 0);
      valid.push({
        ...inst,
        distanceKm: calculateDistanceKm(
          learnerLocation.lat,
          learnerLocation.lng,
          inst.lat,
          inst.lng
        ),
        courseCount: instCourses.length,
        minTuitionVnd: validTuitions.length > 0 ? Math.min(...validTuitions) : 0,
      });
    }
    valid.sort((a, b) => a.distanceKm - b.distanceKm);
    return { mappableInstitutions: valid, skippedNoCoordCount: skipped };
  }, [institutions, courses, learnerLocation.lat, learnerLocation.lng]);

  const cityOptions = useMemo(() => {
    const set = new Set<string>();
    mappableInstitutions.forEach((i) => {
      if (i.city?.trim()) set.add(i.city.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'));
  }, [mappableInstitutions]);

  const filteredInstitutions = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const maxR = radiusKm === 'all' ? Infinity : Number(radiusKm);
    return mappableInstitutions.filter((inst) => {
      if (selectedCity !== 'all' && inst.city !== selectedCity) return false;
      if (inst.distanceKm > maxR) return false;
      if (!q) return true;
      const hay = `${inst.name} ${inst.shortName} ${inst.district} ${inst.city} ${inst.address}`.toLowerCase();
      return hay.includes(q);
    });
  }, [mappableInstitutions, keyword, selectedCity, radiusKm]);

  const selectedInstitution = useMemo(
    () => filteredInstitutions.find((i) => i.id === selectedInstId) || null,
    [filteredInstitutions, selectedInstId]
  );

  const selectedInstCourses = useMemo(
    () =>
      selectedInstitution
        ? courses.filter((c) => c.institutionId === selectedInstitution.id).slice(0, 4)
        : [],
    [courses, selectedInstitution]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const initialLat = hasValidCoordinates(learnerLocation) ? learnerLocation.lat : 10.7769;
    const initialLng = hasValidCoordinates(learnerLocation) ? learnerLocation.lng : 106.7009;
    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 11,
      scrollWheelZoom: false,
      attributionControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(map);
    const layerGroup = L.layerGroup().addTo(map);
    map.on('zoomend', () => setZoom(map.getZoom()));
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, [learnerLocation.lat, learnerLocation.lng]);

  // Render clustered/single markers & learner origin
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    if (hasValidCoordinates(learnerLocation)) {
      L.circleMarker([learnerLocation.lat, learnerLocation.lng], {
        radius: 7,
        color: '#fff',
        weight: 2,
        fillColor: '#DC2626',
        fillOpacity: 1,
      })
        .bindTooltip(`Vị trí tham chiếu: ${learnerLocation.label}`, { direction: 'top' })
        .addTo(layer);

      if (radiusKm !== 'all') {
        L.circle([learnerLocation.lat, learnerLocation.lng], {
          radius: Number(radiusKm) * 1000,
          color: '#0B3B8C',
          weight: 1.5,
          fillColor: '#0B3B8C',
          fillOpacity: 0.06,
          dashArray: '4 4',
        }).addTo(layer);
      }
    }

    const clusters = buildGridClusters(filteredInstitutions, zoom);
    for (const bucket of clusters) {
      if (bucket.items.length > 1) {
        const marker = L.marker([bucket.lat, bucket.lng], {
          icon: createPinIcon(bucket.items.length, false, false),
        });
        marker.bindTooltip(
          lang === 'en'
            ? `${bucket.items.length} institutions — click to zoom in`
            : `${bucket.items.length} cơ sở đào tạo — bấm để phóng to`,
          { direction: 'top' }
        );
        marker.on('click', () => {
          map.setView([bucket.lat, bucket.lng], Math.min(16, map.getZoom() + 2));
        });
        marker.addTo(layer);
      } else {
        const inst = bucket.items[0];
        const isActive = inst.id === selectedInstId;
        const marker = L.marker([inst.lat, inst.lng], {
          icon: createPinIcon(1, Boolean(inst.verified), isActive),
        });
        marker.bindTooltip(
          `${inst.shortName || inst.name} (${formatDistanceKm(inst.distanceKm, false, lang)})`,
          { direction: 'top' }
        );
        marker.on('click', () => {
          setSelectedInstId(inst.id);
          onSelectInstitution?.(inst.id);
        });
        marker.addTo(layer);
      }
    }
  }, [filteredInstitutions, zoom, selectedInstId, learnerLocation, radiusKm, onSelectInstitution, lang]);

  const handleFocusInstitution = (inst: MappableInstitution) => {
    setSelectedInstId(inst.id);
    onSelectInstitution?.(inst.id);
    mapRef.current?.setView([inst.lat, inst.lng], Math.max(14, zoom));
  };

  return (
    <div
      data-testid="education-map-360"
      className="bg-white border border-[#CBD5E1] rounded-xl overflow-hidden shadow-sm"
    >
      <div className="px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-base sm:text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#0B3B8C]" />
            {tn('map.title')}
          </h3>
          <p className="text-[11px] text-[#64748B]">
            <strong className="text-[#0F172A] tabular-nums">{filteredInstitutions.length}</strong>{' '}
            {tn('map.subtitle')}
            {skippedNoCoordCount > 0 ? ` · ${tn('map.skippedCoordsNote', { count: skippedNoCoordCount })}` : ''} ·{' '}
            {providerStatus.provider === 'google_maps_configured' ? tn('map.providerGoogle') : tn('map.providerOsm')}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={tn('courses.closeMap360')}
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#DC2626] hover:bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Filters synced with list */}
      <div className="px-4 py-2.5 border-b border-[#E2E8F0] flex flex-wrap items-center gap-2 text-xs">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder={tn('map.searchPlaceholder')}
            aria-label={tn('map.searchPlaceholder')}
            className="w-full h-9 pl-8 pr-3 border border-[#CBD5E1] rounded-lg bg-white text-xs"
          />
        </div>
        <select
          aria-label={tn('map.allCities')}
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          className="h-9 px-2.5 border border-[#CBD5E1] rounded-lg bg-white text-xs"
        >
          <option value="all">{tn('map.allCities')}</option>
          {cityOptions.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          aria-label={tn('map.allRadii')}
          value={radiusKm}
          onChange={(e) => setRadiusKm(e.target.value as 'all' | '2' | '5' | '10' | '20')}
          className="h-9 px-2.5 border border-[#CBD5E1] rounded-lg bg-white text-xs"
        >
          <option value="all">{tn('map.allRadii')}</option>
          <option value="2">{tn('map.radiusOption', { km: 2 })}</option>
          <option value="5">{tn('map.radiusOption', { km: 5 })}</option>
          <option value="10">{tn('map.radiusOption', { km: 10 })}</option>
          <option value="20">{tn('map.radiusOption', { km: 20 })}</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Real Interactive Leaflet Map */}
        <div className="lg:col-span-8 relative">
          <div ref={mapContainerRef} className="w-full h-[380px] sm:h-[460px] z-0" />
          {selectedInstitution && (
            <div className="sm:absolute sm:left-3 sm:right-3 sm:bottom-3 z-[400] bg-white border border-[#CBD5E1] rounded-lg p-3.5 shadow-md space-y-2 m-2 sm:m-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {selectedInstitution.verified ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {tn('map.verifiedPin')}
                      </span>
                    ) : (
                      <span className="text-amber-800 font-semibold">{tn('map.referencePin')}</span>
                    )}
                    <span className="text-[#94A3B8]">·</span>
                    <span className="font-mono text-[#0B3B8C] tabular-nums">
                      {formatDistanceKm(selectedInstitution.distanceKm, false, lang)}
                    </span>
                    <span className="text-[#94A3B8]">·</span>
                    <span className="text-[#475569] tabular-nums">
                      {tn('map.coursesAtCampus', { count: selectedInstitution.courseCount })}
                    </span>
                  </div>
                  <h4 className="font-serif text-sm sm:text-base font-bold text-[#0F172A] mt-0.5">
                    {selectedInstitution.name}
                  </h4>
                  <p className="text-[11px] text-[#475569]">
                    {selectedInstitution.address} ({selectedInstitution.district}, {selectedInstitution.city})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedInstId(null)}
                  aria-label={tn('common.close')}
                  className="p-1 text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {selectedInstCourses.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedInstCourses.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelectCourse?.(c)}
                      className="text-[11px] px-2 py-1 rounded bg-[#F1F5F9] hover:bg-[#EEF4FF] text-[#0B3B8C] truncate max-w-[240px] cursor-pointer"
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#F1F5F9]">
                {onOpenSchoolSubpage && (
                  <button
                    type="button"
                    onClick={() => onOpenSchoolSubpage(selectedInstitution.id)}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#0B3B8C] hover:bg-[#092C6B] text-white rounded-md cursor-pointer"
                  >
                    {tn('map.openSchoolCta')}
                  </button>
                )}
                {buildExternalDirectionsUrl(selectedInstitution, providerStatus.provider) && (
                  <a
                    href={buildExternalDirectionsUrl(selectedInstitution, providerStatus.provider)!}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-[#CBD5E1] text-[#334155] hover:bg-[#F8FAFC] rounded-md"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {tn('map.directionsCta')}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Synchronized Institution List */}
        <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#E2E8F0] max-h-[380px] sm:max-h-[460px] overflow-y-auto divide-y divide-[#F1F5F9]">
          <div className="px-3.5 py-2 bg-[#F8FAFC] text-[11px] font-semibold text-[#475569] border-b border-[#E2E8F0]">
            {tn('map.listTitle', { count: filteredInstitutions.length })}
          </div>
          {filteredInstitutions.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">
              {tn('map.noResults')}
            </div>
          ) : (
            filteredInstitutions.slice(0, 60).map((inst) => {
              const active = inst.id === selectedInstId;
              return (
                <button
                  key={inst.id}
                  type="button"
                  onClick={() => handleFocusInstitution(inst)}
                  className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                    active ? 'bg-[#EEF4FF]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F172A] leading-snug">
                      {inst.shortName || inst.name}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#0B3B8C] tabular-nums shrink-0">
                      {formatDistanceKm(inst.distanceKm, false, lang)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#64748B] flex items-center gap-1 mt-0.5 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>
                      {inst.district}, {inst.city}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] mt-1 tabular-nums">
                    <span className={inst.verified ? 'text-emerald-700 font-semibold' : 'text-[#64748B]'}>
                      {inst.verified ? tn('map.verifiedPin') : tn('map.referencePin')} ·{' '}
                      {tn('map.coursesAtCampus', { count: inst.courseCount })}
                    </span>
                    {inst.minTuitionVnd > 0 && (
                      <span className="font-mono text-[#DC2626] font-semibold">
                        {tn('map.tuitionFrom', { amount: formatVnd(inst.minTuitionVnd, lang) })}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </aside>
      </div>
    </div>
  );
}
