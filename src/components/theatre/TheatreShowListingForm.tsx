'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Check,
  Plus,
  Trash2,
  X,
  Upload,
  Sparkles,
  Drama,
  Armchair,
} from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { api } from '@/lib/api';
import {
  useTheatreFormStore,
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  TheatreGenre,
  AuditoriumLayoutPreset,
  AisleStyle,
} from '@/lib/theatreFormStore';

const GENRES: TheatreGenre[] = [
  'Drama',
  'Musical',
  'Comedy Play',
  'Classical / Dance Drama',
  'Experimental',
  'Kids Theatre',
  'Custom',
];

const FACILITY_PRESETS = [
  'AC Auditorium',
  'Acoustic Sound',
  'Wheelchair Access',
  'Valet Parking',
  'Cloakroom',
  'Cafeteria',
  'Metro Nearby',
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function BokspotCalendarInput({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const initialDate = value ? new Date(value + 'T00:00:00') : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 hover:border-[#ff6325]"
      >
        <span>{value || 'Select Date'}</span>
        <CalendarIcon className="h-4 w-4 text-[#ff6325]" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 0) {
                  setViewMonth(11);
                  setViewYear((y) => y - 1);
                } else setViewMonth((m) => m - 1);
              }}
              className="rounded-lg p-1 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-slate-800">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 11) {
                  setViewMonth(0);
                  setViewYear((y) => y + 1);
                } else setViewMonth((m) => m + 1);
              }}
              className="rounded-lg p-1 hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`e-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full font-medium ${
                    value === iso ? 'bg-[#ff6325] font-bold text-white' : 'text-slate-700 hover:bg-orange-50'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TheatreShowListingForm({
  serviceId,
  listingId,
  onClose,
}: {
  serviceId: string;
  listingId: string;
  onClose: () => void;
}) {
  const { services, updateService } = useVendorStore();
  const currentService = services.find((s) => s.id === serviceId);
  const state = useTheatreFormStore();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [castInput, setCastInput] = useState('');
  const [customFacility, setCustomFacility] = useState('');
  const [newShowTime, setNewShowTime] = useState('08:30 PM');
  const [newShowLabel, setNewShowLabel] = useState('Night');

  useEffect(() => {
    if (!currentService) return;
    const existing = (currentService.listings || []).find((l: any) => l.id === listingId) as any;
    if (existing && existing.theatreMeta) {
      const m = existing.theatreMeta;
      state.hydrate({
        step: 1,
        title: existing.name || '',
        genre: m.genre || 'Drama',
        customGenre: m.customGenre || '',
        language: m.language || 'Tamil',
        ageRating: m.ageRating || 'All Ages',
        duration: m.duration || '2h 15m',
        intermission: m.intermission || '15 min Intermission',
        director: m.director || '',
        cast: m.cast || [],
        description: existing.description || '',
        coverImage: existing.imageUrl || '',
        auditoriumName: m.auditoriumName || 'Main Auditorium',
        layoutPreset: m.layoutPreset || 'proscenium',
        sections: m.sections?.length ? m.sections : state.sections,
        blockedSeats: Array.isArray(m.blockedSeats) ? m.blockedSeats : [],
        addons: m.addons || [],
        scheduleMode: m.scheduleMode || 'single_day',
        showDate: m.showDate || state.showDate,
        endDate: m.endDate || state.endDate,
        doorsOpenMinutes: m.doorsOpenMinutes ?? 30,
        showtimes: m.showtimes?.length ? m.showtimes : state.showtimes,
        facilities: m.facilities || [],
        lateEntryPolicy: m.lateEntryPolicy || 'intermission_only',
        cancellationPolicy: m.cancellationPolicy || 'moderate',
        instantQrEnabled: m.instantQrEnabled ?? true,
        gstPercent: m.gstPercent ?? 18,
        gstInclusive: m.gstInclusive ?? false,
      });
    } else {
      state.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, listingId]);

  const totalSeatsCount = useMemo(
    () => state.sections.reduce((acc, s) => acc + s.rowCount * s.seatsPerRow, 0),
    [state.sections]
  );

  const minPrice = useMemo(() => {
    const prices = state.sections.map((s) => s.price).filter((p) => p >= 0);
    return prices.length > 0 ? Math.min(...prices) : 0;
  }, [state.sections]);

  const validateStep = (targetStep: number) => {
    setErrors({});
    const schema =
      state.step === 1
        ? step1Schema
        : state.step === 2
        ? step2Schema
        : state.step === 3
        ? step3Schema
        : step4Schema;
    const res = schema.safeParse(state);
    if (!res.success) {
      const errMap: Record<string, string> = {};
      res.error.issues.forEach((iss) => {
        const key = String(iss.path[0] || 'form');
        if (!errMap[key]) errMap[key] = iss.message;
      });
      setErrors(errMap);
      return false;
    }
    state.setStep(targetStep);
    return true;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') state.setField('coverImage', reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!validateStep(4) || !currentService) return;
    setSaving(true);
    try {
      const newListingId = listingId === 'new' ? `list_${Date.now()}` : listingId;
      const listingObj: any = {
        id: newListingId,
        name: state.title.trim(),
        description: state.description.trim(),
        basePrice: minPrice,
        price: minPrice,
        imageUrl: state.coverImage.trim(),
        isAvailable: true,
        theatreMeta: {
          genre: state.genre,
          customGenre: state.customGenre,
          language: state.language,
          ageRating: state.ageRating,
          duration: state.duration,
          intermission: state.intermission,
          director: state.director,
          cast: state.cast,
          auditoriumName: state.auditoriumName,
          layoutPreset: state.layoutPreset,
          sections: state.sections,
          blockedSeats: state.blockedSeats,
          addons: state.addons,
          scheduleMode: state.scheduleMode,
          showDate: state.showDate,
          endDate: state.endDate,
          doorsOpenMinutes: state.doorsOpenMinutes,
          showtimes: state.showtimes,
          totalCapacity: totalSeatsCount,
          facilities: state.facilities,
          lateEntryPolicy: state.lateEntryPolicy,
          cancellationPolicy: state.cancellationPolicy,
          instantQrEnabled: state.instantQrEnabled,
          gstPercent: state.gstPercent,
          gstInclusive: state.gstInclusive,
        },
      };

      const existingListings = currentService.listings || [];
      const exists = existingListings.some((l: any) => l.id === newListingId);
      const updatedListings = exists
        ? existingListings.map((l: any) => (l.id === newListingId ? listingObj : l))
        : [...existingListings, listingObj];

      updateService({ ...currentService, basePrice: minPrice, listings: updatedListings });
      try {
        await api.services.update(serviceId, { basePrice: minPrice, listings: updatedListings });
      } catch {
        // Local store already synced
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-[#ff6325]">
            <Drama className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {listingId === 'new' ? 'Create Theatre Show' : 'Edit Theatre Show'}
            </h2>
            <p className="text-xs text-slate-500">Live drama, stage plays &amp; auditorium seat mapping</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
          Close
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {['1. Play Info', '2. Auditorium & Seats', '3. Schedule', '4. Rules & Tax'].map((label, idx) => {
          const s = idx + 1;
          const active = state.step === s;
          const done = state.step > s;
          return (
            <button
              key={label}
              type="button"
              onClick={() => (s < state.step ? state.setStep(s) : validateStep(s))}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-[#ff6325] text-white'
                  : done
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* STEP 1: PLAY INFO */}
      {state.step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Play / Show Title *</label>
              <input
                value={state.title}
                onChange={(e) => state.setField('title', e.target.value)}
                placeholder="e.g. Ponniyin Selvan: Stage Epic"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Genre *</label>
              <select
                value={state.genre}
                onChange={(e) => state.setField('genre', e.target.value as TheatreGenre)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          {state.genre === 'Custom' && (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Custom Genre</label>
              <input
                value={state.customGenre}
                onChange={(e) => state.setField('customGenre', e.target.value)}
                placeholder="e.g. Puppet Theatre / Opera"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Language *</label>
              <input
                value={state.language}
                onChange={(e) => state.setField('language', e.target.value)}
                placeholder="Tamil / English"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Age Rating</label>
              <select
                value={state.ageRating}
                onChange={(e) => state.setField('ageRating', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              >
                {['All Ages', '8+', '12+', '16+', '18+'].map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Duration *</label>
              <input
                value={state.duration}
                onChange={(e) => state.setField('duration', e.target.value)}
                placeholder="2h 15m"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Intermission</label>
              <input
                value={state.intermission}
                onChange={(e) => state.setField('intermission', e.target.value)}
                placeholder="15 min Intermission"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Director / Playwright</label>
              <input
                value={state.director}
                onChange={(e) => state.setField('director', e.target.value)}
                placeholder="e.g. Directed by Karthikeya"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Featured Cast / Performers</label>
              <div className="flex gap-2">
                <input
                  value={castInput}
                  onChange={(e) => setCastInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && castInput.trim()) {
                      e.preventDefault();
                      if (!state.cast.includes(castInput.trim())) state.setField('cast', [...state.cast, castInput.trim()]);
                      setCastInput('');
                    }
                  }}
                  placeholder="Add actor / troupe & press Enter"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (castInput.trim() && !state.cast.includes(castInput.trim())) {
                      state.setField('cast', [...state.cast, castInput.trim()]);
                      setCastInput('');
                    }
                  }}
                  className="rounded-xl bg-slate-900 px-3 text-xs font-bold text-white"
                >
                  Add
                </button>
              </div>
              {state.cast.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {state.cast.map((c) => (
                    <span key={c} className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                      {c}
                      <button type="button" onClick={() => state.setField('cast', state.cast.filter((x) => x !== c))}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Synopsis *</label>
            <textarea
              rows={3}
              value={state.description}
              onChange={(e) => state.setField('description', e.target.value)}
              placeholder="Describe the story, stage production, live music, and highlights..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
            />
            {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Show Poster (URL or Upload)</label>
            <div className="flex flex-wrap gap-2">
              <input
                value={state.coverImage}
                onChange={(e) => state.setField('coverImage', e.target.value)}
                placeholder="https://... or upload image"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
                <Upload className="h-3.5 w-3.5" /> Upload
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: AUDITORIUM LAYOUT, SECTIONS & SEAT MAP PREVIEW */}
      {state.step === 2 && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Auditorium / Hall Name *</label>
              <input
                value={state.auditoriumName}
                onChange={(e) => state.setField('auditoriumName', e.target.value)}
                placeholder="e.g. Main Auditorium / Mini Theatre"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.auditoriumName && <p className="mt-1 text-xs text-rose-600">{errors.auditoriumName}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Auditorium Architecture Preset</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'proscenium', label: 'Proscenium' },
                  { id: 'thrust', label: 'Curved / Thrust' },
                  { id: 'black_box', label: 'Black Box' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => state.setField('layoutPreset', p.id as AuditoriumLayoutPreset)}
                    className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                      state.layoutPreset === p.id
                        ? 'border-[#ff6325] bg-orange-50 text-[#ff6325]'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-800">
                <Armchair className="h-4 w-4 text-[#ff6325]" /> Auditorium Sections ({totalSeatsCount} Total Seats)
              </h3>
              <button
                type="button"
                onClick={() =>
                  state.setField('sections', [
                    ...state.sections,
                    {
                      id: `sec-${Date.now()}`,
                      name: 'Box / Side Wing',
                      price: 600,
                      rowCount: 2,
                      seatsPerRow: 8,
                      aisleStyle: 'center',
                      sightlineNote: 'Side Angle View',
                      wheelchairAccessible: false,
                      maxPerBooking: 6,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Section
              </button>
            </div>

            {state.sections.map((sec, idx) => (
              <div key={sec.id} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="grid gap-3 sm:grid-cols-5">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Section Name</label>
                    <input
                      value={sec.name}
                      onChange={(e) => {
                        const copy = [...state.sections];
                        copy[idx] = { ...sec, name: e.target.value };
                        state.setField('sections', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={sec.price}
                      onChange={(e) => {
                        const copy = [...state.sections];
                        copy[idx] = { ...sec, price: Number(e.target.value) || 0 };
                        state.setField('sections', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Rows</label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={sec.rowCount}
                      onChange={(e) => {
                        const copy = [...state.sections];
                        copy[idx] = { ...sec, rowCount: Math.max(1, Math.min(12, Number(e.target.value) || 1)) };
                        state.setField('sections', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Seats / Row</label>
                    <input
                      type="number"
                      min={4}
                      max={24}
                      value={sec.seatsPerRow}
                      onChange={(e) => {
                        const copy = [...state.sections];
                        copy[idx] = { ...sec, seatsPerRow: Math.max(4, Math.min(24, Number(e.target.value) || 4)) };
                        state.setField('sections', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4 items-center">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Aisle / Walkway</label>
                    <select
                      value={sec.aisleStyle}
                      onChange={(e) => {
                        const copy = [...state.sections];
                        copy[idx] = { ...sec, aisleStyle: e.target.value as AisleStyle };
                        state.setField('sections', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="center">Center Aisle</option>
                      <option value="two_aisles">Two Side Aisles</option>
                      <option value="continuous">Continuous Row</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Sightline / Acoustic Note</label>
                    <input
                      value={sec.sightlineNote}
                      onChange={(e) => {
                        const copy = [...state.sections];
                        copy[idx] = { ...sec, sightlineNote: e.target.value };
                        state.setField('sections', copy);
                      }}
                      placeholder="e.g. Direct Stage View / Elevated Balcony"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-4">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={sec.wheelchairAccessible}
                        onChange={(e) => {
                          const copy = [...state.sections];
                          copy[idx] = { ...sec, wheelchairAccessible: e.target.checked };
                          state.setField('sections', copy);
                        }}
                      />
                      Wheelchair
                    </label>
                    {state.sections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => state.setField('sections', state.sections.filter((s) => s.id !== sec.id))}
                        className="text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Auditorium Seat Map Preview (Row Labels, Seat Numbers, Click to Block/Unblock) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 text-white">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <span className="font-bold text-slate-400">Click any seat to mark Blocked / Reserved</span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] border border-white/30 bg-white/10" /> Available</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-slate-700" /> Blocked ({state.blockedSeats.length})</span>
              </div>
            </div>
            <div className="mb-4 text-center">
              <div
                className={`mx-auto h-2 w-2/3 bg-gradient-to-r from-orange-500/40 via-[#ff6325] to-orange-500/40 ${
                  state.layoutPreset === 'thrust' ? 'rounded-b-full h-3' : 'rounded-full'
                }`}
              />
              <span className="mt-1 inline-block text-[10px] font-bold uppercase tracking-widest text-orange-300">
                🎭 STAGE ({state.layoutPreset.replace('_', ' ')})
              </span>
            </div>
            <div className="space-y-3">
              {(() => {
                let rowCursor = 0;
                return state.sections.map((sec) => {
                  const startRow = rowCursor;
                  rowCursor += sec.rowCount;
                  return (
                    <div key={sec.id} className="text-center">
                      <div className="mb-1.5 text-[10px] font-bold text-slate-300">
                        {sec.name} — ₹{sec.price} {sec.wheelchairAccessible ? '• ♿ Wheelchair' : ''}
                      </div>
                      <div className="space-y-1 overflow-x-auto pb-1">
                        {Array.from({ length: sec.rowCount }).map((_, rIdx) => {
                          const rowLabel = String.fromCharCode(65 + ((startRow + rIdx) % 26));
                          return (
                            <div key={rowLabel} className="flex items-center justify-center gap-1">
                              <span className="w-4 text-center text-[9px] font-bold text-slate-500">{rowLabel}</span>
                              {Array.from({ length: sec.seatsPerRow }).map((__, cIdx) => {
                                const seatNum = cIdx + 1;
                                const seatId = `${rowLabel}${seatNum}`;
                                const isBlocked = state.blockedSeats.includes(seatId);
                                const gapAfter =
                                  (sec.aisleStyle === 'center' && cIdx === Math.floor(sec.seatsPerRow / 2) - 1) ||
                                  (sec.aisleStyle === 'two_aisles' &&
                                    (cIdx === Math.floor(sec.seatsPerRow / 3) - 1 ||
                                      cIdx === Math.floor((sec.seatsPerRow * 2) / 3) - 1));
                                return (
                                  <React.Fragment key={seatId}>
                                    <button
                                      type="button"
                                      title={`${seatId} (${isBlocked ? 'Blocked' : 'Available'})`}
                                      onClick={() =>
                                        state.setField(
                                          'blockedSeats',
                                          isBlocked
                                            ? state.blockedSeats.filter((x) => x !== seatId)
                                            : [...state.blockedSeats, seatId]
                                        )
                                      }
                                      className={`flex h-4 w-4 items-center justify-center rounded-[3px] text-[8px] font-bold transition ${
                                        isBlocked
                                          ? 'bg-slate-700 text-slate-400 line-through'
                                          : 'border border-white/30 bg-white/10 text-slate-200 hover:border-[#ff6325]'
                                      }`}
                                    >
                                      {seatNum}
                                    </button>
                                    {gapAfter && <span className="w-2.5" />}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Optional Add-ons */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1 text-xs font-bold text-slate-700">
                <Sparkles className="h-3.5 w-3.5 text-[#ff6325]" /> Optional Theatre Add-ons
              </label>
              <button
                type="button"
                onClick={() =>
                  state.setField('addons', [
                    ...state.addons,
                    { id: `addon-${Date.now()}`, name: 'Valet Parking Pass', price: 150, stockLimit: 50 },
                  ])
                }
                className="text-xs font-bold text-[#ff6325]"
              >
                + Add Add-on
              </button>
            </div>
            {state.addons.map((a, idx) => (
              <div key={a.id} className="flex items-center gap-2">
                <input
                  value={a.name}
                  onChange={(e) => {
                    const copy = [...state.addons];
                    copy[idx] = { ...a, name: e.target.value };
                    state.setField('addons', copy);
                  }}
                  className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={a.price}
                  onChange={(e) => {
                    const copy = [...state.addons];
                    copy[idx] = { ...a, price: Number(e.target.value) || 0 };
                    state.setField('addons', copy);
                  }}
                  className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => state.setField('addons', state.addons.filter((x) => x.id !== a.id))}
                  className="text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STEP 3: SCHEDULE & SHOWTIMES */}
      {state.step === 3 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Schedule Mode</label>
              <select
                value={state.scheduleMode}
                onChange={(e) => state.setField('scheduleMode', e.target.value as 'single_day' | 'multi_day')}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="single_day">Single Performance Date</option>
                <option value="multi_day">Multi-Day Run</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Start Date *</label>
              <BokspotCalendarInput value={state.showDate} onChange={(v) => state.setField('showDate', v)} />
            </div>
            {state.scheduleMode === 'multi_day' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">End Date *</label>
                <BokspotCalendarInput value={state.endDate} onChange={(v) => state.setField('endDate', v)} />
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Doors Open Before Show (mins)</label>
              <input
                type="number"
                value={state.doorsOpenMinutes}
                onChange={(e) => state.setField('doorsOpenMinutes', Number(e.target.value) || 30)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <Clock className="h-3.5 w-3.5 text-[#ff6325]" /> Showtimes
            </label>
            <div className="flex flex-wrap gap-2">
              {state.showtimes.map((st) => (
                <span key={st.id} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold">
                  {st.time} ({st.label})
                  {state.showtimes.length > 1 && (
                    <button type="button" onClick={() => state.setField('showtimes', state.showtimes.filter((x) => x.id !== st.id))}>
                      <X className="h-3.5 w-3.5 text-rose-500" />
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <input
                value={newShowTime}
                onChange={(e) => setNewShowTime(e.target.value)}
                placeholder="e.g. 08:30 PM"
                className="w-32 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <input
                value={newShowLabel}
                onChange={(e) => setNewShowLabel(e.target.value)}
                placeholder="e.g. Night Show"
                className="w-36 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newShowTime.trim()) return;
                  state.setField('showtimes', [
                    ...state.showtimes,
                    { id: `st-${Date.now()}`, time: newShowTime.trim(), label: newShowLabel.trim() || 'Show' },
                  ]);
                }}
                className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
              >
                + Add Showtime
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: RULES, FACILITIES & TAX */}
      {state.step === 4 && (
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Auditorium Facilities</label>
            <div className="flex flex-wrap gap-2">
              {FACILITY_PRESETS.map((f) => {
                const active = state.facilities.includes(f);
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() =>
                      state.setField(
                        'facilities',
                        active ? state.facilities.filter((x) => x !== f) : [...state.facilities, f]
                      )
                    }
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      active ? 'bg-slate-900 text-white' : 'border border-slate-200 text-slate-600'
                    }`}
                  >
                    {f}
                  </button>
                );
              })}
              {state.facilities
                .filter((f) => !FACILITY_PRESETS.includes(f))
                .map((f) => (
                  <span key={f} className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">
                    {f}
                    <button type="button" onClick={() => state.setField('facilities', state.facilities.filter((x) => x !== f))}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                value={customFacility}
                onChange={(e) => setCustomFacility(e.target.value)}
                placeholder="Add custom facility..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (customFacility.trim() && !state.facilities.includes(customFacility.trim())) {
                    state.setField('facilities', [...state.facilities, customFacility.trim()]);
                    setCustomFacility('');
                  }
                }}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold"
              >
                + Add
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Late Entry Policy</label>
              <select
                value={state.lateEntryPolicy}
                onChange={(e) => state.setField('lateEntryPolicy', e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="intermission_only">Seated at Intermission Only</option>
                <option value="usher_guided">Usher Guided Quiet Entry</option>
                <option value="not_allowed">Strict — No Late Entry</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Cancellation Policy</label>
              <select
                value={state.cancellationPolicy}
                onChange={(e) => state.setField('cancellationPolicy', e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="flexible">Flexible (24h prior)</option>
                <option value="moderate">Moderate (48h prior)</option>
                <option value="non_refundable">Non-Refundable</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">GST Slab</label>
              <select
                value={state.gstPercent}
                onChange={(e) => state.setField('gstPercent', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {[0, 5, 12, 18].map((g) => (
                  <option key={g} value={g}>{g}% GST</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-xs font-semibold text-slate-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={state.instantQrEnabled}
                onChange={(e) => state.setField('instantQrEnabled', e.target.checked)}
              />
              Instant M-Ticket QR Enabled
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={state.gstInclusive}
                onChange={(e) => state.setField('gstInclusive', e.target.checked)}
              />
              Prices Inclusive of GST
            </label>
          </div>

          {/* Live User Card Preview */}
          <div className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4">
            <div className="mb-2 text-[10px] font-black uppercase tracking-wider text-[#ff6325]">
              Live User App Preview
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {state.genre === 'Custom' ? state.customGenre || 'Play' : state.genre}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {state.language} • {state.duration} • {state.ageRating}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-slate-900">{state.title || 'Untitled Theatre Show'}</div>
                <div className="text-xs text-slate-500">
                  🎭 {state.auditoriumName} • {state.showtimes.map((s) => s.time).join(', ')}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-slate-400">Starting from</div>
                <div className="text-lg font-extrabold text-[#ff6325]">₹{minPrice} <span className="text-xs font-normal text-slate-500">/ seat</span></div>
                <div className="text-[10px] font-semibold text-emerald-700">{totalSeatsCount} seats configured</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => (state.step > 1 ? state.setStep(state.step - 1) : onClose())}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
        >
          {state.step > 1 ? '← Back' : 'Cancel'}
        </button>
        {state.step < 4 ? (
          <button
            type="button"
            onClick={() => validateStep(state.step + 1)}
            className="rounded-xl bg-[#ff6325] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#e5531a]"
          >
            Continue →
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Check className="h-4 w-4" /> {saving ? 'Publishing...' : 'Publish Theatre Show'}
          </button>
        )}
      </div>
    </div>
  );
}
