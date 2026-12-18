'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Check,
  Music,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { api } from '@/lib/api';
import {
  useConcertFormStore,
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  ConcertGenre,
  ArenaLayoutPreset,
  ZoneAccessType,
  ZonePhase,
} from '@/lib/concertFormStore';

const GENRES: ConcertGenre[] = [
  'Rock / Indie',
  'Pop / Live Band',
  'EDM / DJ Night',
  'Hip-Hop / Rap',
  'Classical / Fusion',
  'Sufi / Acoustic',
  'Custom',
];

const FACILITY_PRESETS = [
  'Medical Aid',
  'Food & Bar Zones',
  'Parking',
  'Wheelchair Platform',
  'Lockers / Cloakroom',
  'Merchandise Booth',
  'Shuttle Service',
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

export default function ConcertListingForm({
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
  const state = useConcertFormStore();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [actInput, setActInput] = useState('');
  const [customFacility, setCustomFacility] = useState('');

  useEffect(() => {
    if (!currentService) return;
    const existing = (currentService.listings || []).find((l: any) => l.id === listingId) as any;
    if (existing && existing.concertMeta) {
      const m = existing.concertMeta;
      state.hydrate({
        step: 1,
        title: existing.name || '',
        genre: m.genre || 'Rock / Indie',
        customGenre: m.customGenre || '',
        headliner: m.headliner || '',
        supportingActs: m.supportingActs || [],
        ageLimit: m.ageLimit || '16+',
        description: existing.description || '',
        coverImage: existing.imageUrl || '',
        arenaName: m.arenaName || 'YMCA Open Air Arena',
        layoutPreset: m.layoutPreset || 'stadium',
        zones: m.zones?.length ? m.zones : state.zones,
        addons: m.addons || [],
        concertDate: m.concertDate || state.concertDate,
        gatesOpenTime: m.gatesOpenTime || '17:00',
        openingActTime: m.openingActTime || '18:30',
        headlinerTime: m.headlinerTime || '20:00',
        curfewTime: m.curfewTime || '22:30',
        facilities: m.facilities || [],
        entryMode: m.entryMode || 'qr_mticket',
        reEntryAllowed: m.reEntryAllowed ?? false,
        cancellationPolicy: m.cancellationPolicy || 'non_refundable',
        gstPercent: m.gstPercent ?? 18,
        gstInclusive: m.gstInclusive ?? false,
      });
    } else {
      state.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, listingId]);

  const totalCapacity = useMemo(
    () => state.zones.reduce((acc, z) => acc + (Number(z.capacity) || 0), 0),
    [state.zones]
  );

  const minPrice = useMemo(() => {
    const prices = state.zones.map((z) => z.price).filter((p) => p >= 0);
    return prices.length > 0 ? Math.min(...prices) : 0;
  }, [state.zones]);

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
        concertMeta: {
          genre: state.genre,
          customGenre: state.customGenre,
          headliner: state.headliner,
          supportingActs: state.supportingActs,
          ageLimit: state.ageLimit,
          arenaName: state.arenaName,
          layoutPreset: state.layoutPreset,
          zones: state.zones,
          addons: state.addons,
          concertDate: state.concertDate,
          gatesOpenTime: state.gatesOpenTime,
          openingActTime: state.openingActTime,
          headlinerTime: state.headlinerTime,
          curfewTime: state.curfewTime,
          totalCapacity,
          facilities: state.facilities,
          entryMode: state.entryMode,
          reEntryAllowed: state.reEntryAllowed,
          cancellationPolicy: state.cancellationPolicy,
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-[#ff6325]">
            <Music className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {listingId === 'new' ? 'Create Concert Show' : 'Edit Concert Show'}
            </h2>
            <p className="text-xs text-slate-500">Live band tours, arena zones, fan pit &amp; merch passes</p>
          </div>
        </div>
        <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50">
          Close
        </button>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {['1. Band & Lineup', '2. Arena Zones', '3. Set Timings', '4. Entry & Tax'].map((label, idx) => {
          const s = idx + 1;
          const active = state.step === s;
          const done = state.step > s;
          return (
            <button
              key={label}
              type="button"
              onClick={() => (s < state.step ? state.setStep(s) : validateStep(s))}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                active ? 'bg-[#ff6325] text-white' : done ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* STEP 1: BAND & LINEUP */}
      {state.step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Concert / Tour Title *</label>
              <input
                value={state.title}
                onChange={(e) => state.setField('title', e.target.value)}
                placeholder="e.g. Anirudh Hukum World Tour — Chennai"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Music Genre *</label>
              <select
                value={state.genre}
                onChange={(e) => state.setField('genre', e.target.value as ConcertGenre)}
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
                placeholder="e.g. Synthwave / Folk Rock"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Headliner Artist / Band *</label>
              <input
                value={state.headliner}
                onChange={(e) => state.setField('headliner', e.target.value)}
                placeholder="e.g. Anirudh Ravichander"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.headliner && <p className="mt-1 text-xs text-rose-600">{errors.headliner}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Age Limit</label>
              <select
                value={state.ageLimit}
                onChange={(e) => state.setField('ageLimit', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              >
                {['All Ages', '12+', '16+', '18+', '21+'].map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Supporting / Opening Acts</label>
              <div className="flex gap-2">
                <input
                  value={actInput}
                  onChange={(e) => setActInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && actInput.trim()) {
                      e.preventDefault();
                      if (!state.supportingActs.includes(actInput.trim())) state.setField('supportingActs', [...state.supportingActs, actInput.trim()]);
                      setActInput('');
                    }
                  }}
                  placeholder="Opening band / DJ"
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (actInput.trim() && !state.supportingActs.includes(actInput.trim())) {
                      state.setField('supportingActs', [...state.supportingActs, actInput.trim()]);
                      setActInput('');
                    }
                  }}
                  className="rounded-xl bg-slate-900 px-3 text-xs font-bold text-white"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {state.supportingActs.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {state.supportingActs.map((a) => (
                <span key={a} className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                  {a}
                  <button type="button" onClick={() => state.setField('supportingActs', state.supportingActs.filter((x) => x !== a))}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Concert Description *</label>
            <textarea
              rows={3}
              value={state.description}
              onChange={(e) => state.setField('description', e.target.value)}
              placeholder="Describe the live tour production, sound, stage visuals, and fan experience..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
            />
            {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Tour Poster (URL or Upload)</label>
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

      {/* STEP 2: ARENA ZONES & LIVE ZONE MAP PREVIEW */}
      {state.step === 2 && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Arena / Stadium / Ground *</label>
              <input
                value={state.arenaName}
                onChange={(e) => state.setField('arenaName', e.target.value)}
                placeholder="e.g. YMCA Open Air Arena"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.arenaName && <p className="mt-1 text-xs text-rose-600">{errors.arenaName}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Venue Layout Preset</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'stadium', label: 'Stadium Arena' },
                  { id: 'amphitheatre', label: 'Open Ground' },
                  { id: 'indoor_club', label: 'Indoor Club' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => state.setField('layoutPreset', p.id as ArenaLayoutPreset)}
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
              <h3 className="text-sm font-extrabold text-slate-800">
                Arena Zones ({totalCapacity.toLocaleString()} Total Capacity)
              </h3>
              <button
                type="button"
                onClick={() =>
                  state.setField('zones', [
                    ...state.zones,
                    {
                      id: `zone-${Date.now()}`,
                      name: 'Silver Seated Stand',
                      accessType: 'seated',
                      phase: 'Phase 1',
                      price: 999,
                      capacity: 500,
                      proximityNote: 'Upper Tier Stand',
                      wheelchairAccessible: false,
                      maxPerBooking: 8,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Zone
              </button>
            </div>

            {state.zones.map((z, idx) => (
              <div key={z.id} className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="grid gap-3 sm:grid-cols-5">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Zone Name</label>
                    <input
                      value={z.name}
                      onChange={(e) => {
                        const copy = [...state.zones];
                        copy[idx] = { ...z, name: e.target.value };
                        state.setField('zones', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Access</label>
                    <select
                      value={z.accessType}
                      onChange={(e) => {
                        const copy = [...state.zones];
                        copy[idx] = { ...z, accessType: e.target.value as ZoneAccessType };
                        state.setField('zones', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="standing">Standing</option>
                      <option value="seated">Seated</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Phase</label>
                    <select
                      value={z.phase}
                      onChange={(e) => {
                        const copy = [...state.zones];
                        copy[idx] = { ...z, phase: e.target.value as ZonePhase };
                        state.setField('zones', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {['Early Bird', 'Phase 1', 'Phase 2', 'Final Release'].map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={z.price}
                      onChange={(e) => {
                        const copy = [...state.zones];
                        copy[idx] = { ...z, price: Number(e.target.value) || 0 };
                        state.setField('zones', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-5 items-center">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Capacity</label>
                    <input
                      type="number"
                      min={1}
                      value={z.capacity}
                      onChange={(e) => {
                        const copy = [...state.zones];
                        copy[idx] = { ...z, capacity: Math.max(1, Number(e.target.value) || 1) };
                        state.setField('zones', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Max / Order</label>
                    <input
                      type="number"
                      min={1}
                      value={z.maxPerBooking}
                      onChange={(e) => {
                        const copy = [...state.zones];
                        copy[idx] = { ...z, maxPerBooking: Math.max(1, Number(e.target.value) || 1) };
                        state.setField('zones', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-[11px] font-bold text-slate-500">Stage Proximity Note</label>
                    <input
                      value={z.proximityNote}
                      onChange={(e) => {
                        const copy = [...state.zones];
                        copy[idx] = { ...z, proximityNote: e.target.value };
                        state.setField('zones', copy);
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-4">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={z.wheelchairAccessible}
                        onChange={(e) => {
                          const copy = [...state.zones];
                          copy[idx] = { ...z, wheelchairAccessible: e.target.checked };
                          state.setField('zones', copy);
                        }}
                      />
                      ♿
                    </label>
                    {state.zones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => state.setField('zones', state.zones.filter((x) => x.id !== z.id))}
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

          {/* Live Arena Zone Map Preview (BOKSPOT Light Theme) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-slate-900">
            <div className="mb-3 text-center">
              <div className="mx-auto w-2/3 rounded-b-2xl bg-gradient-to-r from-orange-200 via-[#ff6325] to-orange-200 py-1.5 text-[11px] font-black uppercase tracking-widest text-white shadow-xs">
                🎸 MAIN STAGE ({state.layoutPreset.replace('_', ' ')})
              </div>
              <div className="mx-auto h-4 w-6 bg-[#ff6325]/30 rounded-b-lg" />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              {state.zones.map((z) => (
                <div
                  key={z.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs shadow-2xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">{z.name} <span className="text-[10px] text-[#ff6325]">({z.phase})</span></div>
                    <div className="text-[10px] text-slate-500">{z.accessType.toUpperCase()} • {z.proximityNote}</div>
                  </div>
                  <div className="font-extrabold text-[#ff6325]">₹{z.price}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Merch & F&B Add-ons */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1 text-xs font-bold text-slate-700">
                <Sparkles className="h-3.5 w-3.5 text-[#ff6325]" /> Merch &amp; F&amp;B Add-ons
              </label>
              <button
                type="button"
                onClick={() =>
                  state.setField('addons', [
                    ...state.addons,
                    { id: `addon-${Date.now()}`, name: 'Parking Pass', price: 250, stockLimit: 100 },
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

      {/* STEP 3: SET TIMINGS */}
      {state.step === 3 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Concert Date *</label>
              <BokspotCalendarInput value={state.concertDate} onChange={(v) => state.setField('concertDate', v)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Gates Open Time *</label>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2">
                <Clock className="h-4 w-4 text-[#ff6325]" />
                <input
                  value={state.gatesOpenTime}
                  onChange={(e) => state.setField('gatesOpenTime', e.target.value)}
                  className="w-full text-sm outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Opening Act Time</label>
              <input
                value={state.openingActTime}
                onChange={(e) => state.setField('openingActTime', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Headliner Start *</label>
              <input
                value={state.headlinerTime}
                onChange={(e) => state.setField('headlinerTime', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Curfew / End Time *</label>
              <input
                value={state.curfewTime}
                onChange={(e) => state.setField('curfewTime', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 4: ENTRY, FACILITIES & TAX */}
      {state.step === 4 && (
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">Arena Facilities</label>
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
              <label className="mb-1 block text-xs font-bold text-slate-700">Entry Pass Mode</label>
              <select
                value={state.entryMode}
                onChange={(e) => state.setField('entryMode', e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="qr_mticket">Instant QR M-Ticket</option>
                <option value="rfid_wristband">RFID Wristband (Box Office / Courier)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Cancellation Policy</label>
              <select
                value={state.cancellationPolicy}
                onChange={(e) => state.setField('cancellationPolicy', e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="non_refundable">Non-Refundable</option>
                <option value="moderate">Moderate (48h prior)</option>
                <option value="flexible">Flexible (24h prior)</option>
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
                checked={state.reEntryAllowed}
                onChange={(e) => state.setField('reEntryAllowed', e.target.checked)}
              />
              Re-entry Allowed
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

          {/* Live Preview */}
          <div className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4">
            <div className="mb-2 text-[10px] font-black uppercase tracking-wider text-[#ff6325]">
              Live User App Preview
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                    {state.genre === 'Custom' ? state.customGenre || 'Concert' : state.genre}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {state.headliner || 'Headliner'} • {state.ageLimit}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-slate-900">{state.title || 'Untitled Concert'}</div>
                <div className="text-xs text-slate-500">
                  🎸 {state.arenaName} • Gates {state.gatesOpenTime} • Headliner {state.headlinerTime}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-slate-400">Starting from</div>
                <div className="text-lg font-extrabold text-[#ff6325]">₹{minPrice} <span className="text-xs font-normal text-slate-500">/ pass</span></div>
                <div className="text-[10px] font-semibold text-emerald-700">{state.zones.length} zones configured</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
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
            <Check className="h-4 w-4" /> {saving ? 'Publishing...' : 'Publish Concert'}
          </button>
        )}
      </div>
    </div>
  );
}

