'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
  PartyPopper,
  Sparkles,
  QrCode,
  Calendar as CalendarIcon,
  Image as ImageIcon,
  Upload,
  X,
  Users,
  ShieldCheck,
} from 'lucide-react';
import {
  useEventFestivalFormStore,
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  EventFestivalType,
  EventPassTier,
  EventAddon,
} from '@/lib/eventFestivalFormStore';
import { useVendorStore } from '@/lib/store';

const STEPS = [
  { num: 1, label: 'Event Overview' },
  { num: 2, label: 'Pass Tiers & Add-ons' },
  { num: 3, label: 'Dates & Gate Timings' },
  { num: 4, label: 'Rules & GST' },
];

const EVENT_TYPES: EventFestivalType[] = [
  'Music Festival',
  'Cultural Fest',
  'Carnival / Mela',
  'Food & Flea Market',
  'Stand-up Comedy',
  'DJ / Club Night',
  'Festive Party',
  'Custom',
];

const LINEUP_PRESETS = ['Live Band', 'DJ Night', '25+ Food Stalls', 'Flea Market', 'Stand-up Act', 'Cultural Dance', 'Fireworks'];

const FACILITIES = ['Parking', 'Food Court', 'Restrooms', 'First Aid', 'VIP Lounge', 'Bar / Beverages', 'Wheelchair Ramp'];

const TIER_PRESETS: Omit<EventPassTier, 'id'>[] = [
  { name: 'Early Bird Pass', price: 399, description: 'Limited early-bird entry pass', maxPerBooking: 6 },
  { name: 'Fan Pit / Front Row', price: 1999, description: 'Closest stage standing zone', maxPerBooking: 6 },
  { name: 'Couple Pass (2 Guests)', price: 899, description: 'Entry for 2 participants together', maxPerBooking: 4 },
  { name: 'Group of 4 Squad', price: 1699, description: '4-person discounted group pass', maxPerBooking: 3 },
  { name: 'All-Days Season Pass', price: 2499, description: 'Valid for all festival days', maxPerBooking: 4 },
];

const ADDON_PRESETS: Omit<EventAddon, 'id'>[] = [
  { name: 'F&B Coupon (₹500)', price: 450, stockLimit: 200, stockMode: 'consumable', deliveryMode: 'counter' },
  { name: 'VIP Parking Pass', price: 200, stockLimit: 100, stockMode: 'consumable', deliveryMode: 'counter' },
  { name: 'After-Party Access', price: 699, stockLimit: 100, stockMode: 'consumable', deliveryMode: 'counter' },
];

const RULE_PRESETS = [
  'Carry a valid Govt ID for entry.',
  'Outside food, drinks & cameras are prohibited.',
  'Gates close 1 hour before event end.',
  'Alcohol served only to 21+ guests.',
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function BokspotCalendarInput({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const initialDate = value ? new Date(value + 'T00:00:00') : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const selectDay = (day: number) => {
    const mm = String(viewMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    onChange(`${viewYear}-${mm}-${dd}`);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 hover:border-[#ff6325]"
      >
        <span className={value ? 'text-slate-900' : 'text-slate-400'}>{value || 'Select date'}</span>
        <CalendarIcon className="h-4 w-4 text-[#ff6325]" />
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-2 py-1.5">
            <button
              type="button"
              onClick={() =>
                viewMonth === 0 ? (setViewMonth(11), setViewYear((y) => y - 1)) : setViewMonth((m) => m - 1)
              }
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm hover:text-[#ff6325]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-slate-800">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() =>
                viewMonth === 11 ? (setViewMonth(0), setViewYear((y) => y + 1)) : setViewMonth((m) => m + 1)
              }
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm hover:text-[#ff6325]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const mm = String(viewMonth + 1).padStart(2, '0');
              const dd = String(day).padStart(2, '0');
              const dateStr = `${viewYear}-${mm}-${dd}`;
              const isSelected = value === dateStr;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDay(day)}
                  className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full font-medium transition ${
                    isSelected
                      ? 'bg-[#ff6325] font-bold text-white shadow-sm'
                      : 'text-slate-700 hover:bg-orange-50 hover:text-[#ff6325]'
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

export default function EventFestivalListingForm({
  serviceId = 'default',
  listingId: propListingId,
  onClose,
}: {
  serviceId?: string;
  listingId?: string;
  onClose?: () => void;
}) {
  const router = useRouter();
  const store = useEventFestivalFormStore();
  const { services, updateService } = useVendorStore();
  const currentService = services.find((s) => s.id === serviceId);
  const savedListings = currentService?.listings || [];

  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [customLineup, setCustomLineup] = useState('');
  const [customFacility, setCustomFacility] = useState('');

  useEffect(() => {
    if (!propListingId || propListingId === 'new') {
      if (editingListingId !== 'new') {
        setEditingListingId('new');
        store.resetForm();
        setErrors({});
      }
      return;
    }
    if (editingListingId === propListingId) return;
    const existing: any = savedListings.find((l: any) => l.id === propListingId);
    if (existing) {
      setEditingListingId(propListingId);
      store.loadFromListing(existing);
      setErrors({});
    }
  }, [propListingId, savedListings, editingListingId]);

  const validateCurrentStep = (): boolean => {
    const newErrors: Record<string, string> = {};
    let result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } };

    if (store.step === 1) {
      result = step1Schema.safeParse({
        title: store.title,
        eventType: store.eventType,
        ageLimit: store.ageLimit,
        description: store.description,
      });
    } else if (store.step === 2) {
      result = step2Schema.safeParse({ tiers: store.tiers });
    } else if (store.step === 3) {
      result = step3Schema.safeParse({
        scheduleMode: store.scheduleMode,
        eventDate: store.eventDate,
        endDate: store.endDate,
        gatesOpenTime: store.gatesOpenTime,
        startTime: store.startTime,
        endTime: store.endTime,
        totalCapacity: store.totalCapacity,
      });
    } else {
      result = step4Schema.safeParse({
        cancellationPolicy: store.cancellationPolicy,
        gstPercent: store.gstPercent,
      });
    }

    if (!result.success && result.error) {
      for (const issue of result.error.issues) {
        const key = issue.path.join('.') || 'form';
        if (!newErrors[key]) newErrors[key] = issue.message;
      }
      setErrors(newErrors);
      return false;
    }

    setErrors({});
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (store.step < 4) store.setStep(store.step + 1);
  };

  const handleBack = () => {
    setErrors({});
    if (store.step > 1) store.setStep(store.step - 1);
  };

  const handleSave = () => {
    if (!validateCurrentStep()) return;
    if (!currentService) return;

    setIsSaving(true);
    const minPrice = store.tiers.length > 0 ? Math.min(...store.tiers.map((t) => t.price)) : 0;
    const isNew = !propListingId || propListingId === 'new';
    const listingId = isNew ? `evt-${Date.now()}` : propListingId;

    const newListing: any = {
      id: listingId,
      name: store.title.trim(),
      description: store.description.trim(),
      basePrice: minPrice,
      priceUnit: 'per pass',
      imageUrl: store.coverImage.trim() || undefined,
      isAvailable: true,
      category: 'Events & Festivals',
      archetype: 'event',
      eventMeta: {
        eventType: store.eventType,
        customEventType: store.customEventType.trim(),
        lineup: store.lineup,
        ageLimit: store.ageLimit,
        dressCode: store.dressCode.trim(),
        facilities: store.facilities,
        tiers: store.tiers,
        addons: store.addons,
        scheduleMode: store.scheduleMode,
        eventDate: store.eventDate,
        endDate: store.endDate,
        gatesOpenTime: store.gatesOpenTime,
        startTime: store.startTime,
        endTime: store.endTime,
        totalCapacity: store.totalCapacity,
        reEntryAllowed: store.reEntryAllowed,
        cancellationPolicy: store.cancellationPolicy,
        instantQrEnabled: store.instantQrEnabled,
        gstPercent: store.gstPercent,
        gstInclusive: store.gstInclusive,
        rulesText: store.rulesText,
      },
    };

    const updatedListings = isNew
      ? [...savedListings, newListing]
      : savedListings.map((l: any) => (l.id === listingId ? { ...l, ...newListing } : l));

    updateService({ ...currentService, listings: updatedListings });
    setIsSaving(false);
    if (onClose) onClose();
    else router.push(`/workspace/my-services/${serviceId}`);
  };

  const toggleLineup = (item: string) => {
    const exists = store.lineup.includes(item);
    store.setField('lineup', exists ? store.lineup.filter((x) => x !== item) : [...store.lineup, item]);
  };

  const toggleFacility = (fac: string) => {
    const exists = store.facilities.includes(fac);
    store.setField('facilities', exists ? store.facilities.filter((f) => f !== fac) : [...store.facilities, fac]);
  };

  const addTier = (preset?: Omit<EventPassTier, 'id'>) => {
    const newTier: EventPassTier = preset
      ? { ...preset, id: `tier-${Date.now()}` }
      : { id: `tier-${Date.now()}`, name: '', price: 499, description: '', maxPerBooking: 6 };
    store.setField('tiers', [...store.tiers, newTier]);
  };

  const updateTier = (id: string, patch: Partial<EventPassTier>) => {
    store.setField('tiers', store.tiers.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTier = (id: string) => {
    if (store.tiers.length <= 1) return;
    store.setField('tiers', store.tiers.filter((t) => t.id !== id));
  };

  const addAddon = (preset?: Omit<EventAddon, 'id'>) => {
    const newAddon: EventAddon = preset
      ? { ...preset, id: `addon-${Date.now()}` }
      : { id: `addon-${Date.now()}`, name: '', price: 200, stockLimit: 50, stockMode: 'consumable', deliveryMode: 'counter' };
    store.setField('addons', [...store.addons, newAddon]);
  };

  const updateAddon = (id: string, patch: Partial<EventAddon>) => {
    store.setField('addons', store.addons.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeAddon = (id: string) => {
    store.setField('addons', store.addons.filter((a) => a.id !== id));
  };

  const displayType =
    store.eventType === 'Custom'
      ? store.customEventType.trim() || 'Custom Event'
      : store.eventType;

  const minPrice = store.tiers.length > 0 ? Math.min(...store.tiers.map((t) => t.price)) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {propListingId && propListingId !== 'new' ? 'Edit Event / Festival' : 'Create Event / Festival'}
          </h1>
          <p className="text-sm text-slate-500">
            Configure lineup, pass zones, gate timings, and QR wristband rules.
          </p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Stepper */}
      <div className="mb-8 grid grid-cols-4 gap-2">
        {STEPS.map((s) => {
          const isActive = store.step === s.num;
          const isDone = store.step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => s.num < store.step && store.setStep(s.num)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                isActive
                  ? 'border-[#ff6325] bg-orange-50/70 text-[#ff6325]'
                  : isDone
                  ? 'border-emerald-200 bg-emerald-50/60 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-400'
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isActive ? 'bg-[#ff6325] text-white' : isDone ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
              </span>
              <span className="truncate text-xs font-semibold">{s.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          {store.step === 1 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Event / Festival Title *</label>
                  <input
                    type="text"
                    value={store.title}
                    onChange={(e) => store.setField('title', e.target.value)}
                    placeholder="e.g., Sunset Music & Food Carnival 2026"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Event Type *</label>
                  <select
                    value={store.eventType}
                    onChange={(e) => store.setField('eventType', e.target.value as EventFestivalType)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                  >
                    {EVENT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  {store.eventType === 'Custom' && (
                    <input
                      type="text"
                      value={store.customEventType}
                      onChange={(e) => store.setField('customEventType', e.target.value)}
                      placeholder="Enter custom event type..."
                      className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#ff6325] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Age Limit *</label>
                  <select
                    value={store.ageLimit}
                    onChange={(e) => store.setField('ageLimit', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    <option value="All Ages">All Ages (Family Friendly)</option>
                    <option value="16+">16+ Years</option>
                    <option value="18+">18+ (ID Required)</option>
                    <option value="21+">21+ (ID Mandatory)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Dress Code (Optional)</label>
                  <input
                    type="text"
                    value={store.dressCode}
                    onChange={(e) => store.setField('dressCode', e.target.value)}
                    placeholder="e.g., Smart Casual / Festive"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Lineup / Artists &amp; Attractions</label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...LINEUP_PRESETS, ...store.lineup])).map((item) => {
                    const selected = store.lineup.includes(item);
                    const isCustom = !LINEUP_PRESETS.includes(item);
                    return (
                      <span
                        key={item}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                          selected
                            ? 'border-[#ff6325] bg-orange-50 text-[#ff6325]'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <button type="button" onClick={() => toggleLineup(item)}>{item}</button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => store.setField('lineup', store.lineup.filter((x) => x !== item))}
                            className="rounded-full p-0.5 hover:bg-orange-200/60"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={customLineup}
                    onChange={(e) => setCustomLineup(e.target.value)}
                    placeholder="Add artist or attraction (e.g., DJ Chetas)..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#ff6325] focus:outline-none sm:max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customLineup.trim();
                      if (val && !store.lineup.includes(val)) {
                        store.setField('lineup', [...store.lineup, val]);
                        setCustomLineup('');
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#ff6325] hover:text-[#ff6325]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Event Highlights &amp; Description *</label>
                <textarea
                  rows={3}
                  value={store.description}
                  onChange={(e) => store.setField('description', e.target.value)}
                  placeholder="Describe the festival vibe, stage setup, food stalls, and experiences..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                />
                {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Cover Image URL or Upload (Optional)</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <ImageIcon className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="url"
                      value={store.coverImage}
                      onChange={(e) => store.setField('coverImage', e.target.value)}
                      placeholder="https://..."
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm focus:border-[#ff6325] focus:outline-none"
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-[#ff6325] hover:text-[#ff6325]">
                    <Upload className="h-4 w-4" /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') store.setField('coverImage', reader.result);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Venue Facilities</label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...FACILITIES, ...store.facilities])).map((fac) => {
                    const selected = store.facilities.includes(fac);
                    const isCustom = !FACILITIES.includes(fac);
                    return (
                      <span
                        key={fac}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                          selected
                            ? 'border-[#ff6325] bg-orange-50 text-[#ff6325]'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <button type="button" onClick={() => toggleFacility(fac)}>{fac}</button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => store.setField('facilities', store.facilities.filter((f) => f !== fac))}
                            className="rounded-full p-0.5 hover:bg-orange-200/60"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    );
                  })}
                </div>
                <div className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={customFacility}
                    onChange={(e) => setCustomFacility(e.target.value)}
                    placeholder="Add custom facility..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#ff6325] focus:outline-none sm:max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customFacility.trim();
                      if (val && !store.facilities.includes(val)) {
                        store.setField('facilities', [...store.facilities, val]);
                        setCustomFacility('');
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#ff6325] hover:text-[#ff6325]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {store.step === 2 && (
            <div className="space-y-6">
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Pass &amp; Zone Tiers</h2>
                    <p className="text-xs text-slate-500">Define General, Fan Pit, VIP, Couple, or Season passes.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addTier()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff6325] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e5531a]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Pass
                  </button>
                </div>

                <div className="mb-3 flex flex-wrap gap-1.5">
                  {TIER_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => addTier(p)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#ff6325] hover:text-[#ff6325]"
                    >
                      + {p.name}
                    </button>
                  ))}
                </div>

                {errors.tiers && <p className="mb-2 text-xs text-red-600">{errors.tiers}</p>}

                <div className="space-y-3">
                  {store.tiers.map((tier, idx) => (
                    <div key={tier.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="grid gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="mb-1 block text-xs font-medium text-slate-600">Pass Name</label>
                          <input
                            type="text"
                            value={tier.name}
                            onChange={(e) => updateTier(tier.id, { name: e.target.value })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                          {errors[`tiers.${idx}.name`] && (
                            <p className="mt-1 text-xs text-red-600">{errors[`tiers.${idx}.name`]}</p>
                          )}
                        </div>
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-xs font-medium text-slate-600">Price (₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={tier.price}
                            onChange={(e) => updateTier(tier.id, { price: Number(e.target.value) || 0 })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="mb-1 block text-xs font-medium text-slate-600">Max / Order</label>
                          <input
                            type="number"
                            min={1}
                            value={tier.maxPerBooking}
                            onChange={(e) => updateTier(tier.id, { maxPerBooking: Math.max(1, Number(e.target.value) || 1) })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                        <div className="flex items-end justify-end sm:col-span-1">
                          {store.tiers.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeTier(tier.id)}
                              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={tier.description}
                        onChange={(e) => updateTier(tier.id, { description: e.target.value })}
                        placeholder="Perks & inclusions (e.g., Front-row stage access + 2 drinks)..."
                        className="mt-2.5 w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <Sparkles className="h-4 w-4 text-[#ff6325]" /> Optional Add-ons
                    </h2>
                    <p className="text-xs text-slate-500">F&amp;B coupons, VIP parking, after-party access.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addAddon()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Add-on
                  </button>
                </div>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {ADDON_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => addAddon(p)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#ff6325] hover:text-[#ff6325]"
                    >
                      + {p.name}
                    </button>
                  ))}
                </div>
                <div className="space-y-3">
                  {store.addons.map((addon) => (
                    <div key={addon.id} className="grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">Name</label>
                        <input
                          type="text"
                          value={addon.name}
                          onChange={(e) => updateAddon(addon.id, { name: e.target.value })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">Price (₹)</label>
                        <input
                          type="number"
                          min={0}
                          value={addon.price}
                          onChange={(e) => updateAddon(addon.id, { price: Number(e.target.value) || 0 })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">Stock Mode</label>
                        <select
                          value={addon.stockMode || 'consumable'}
                          onChange={(e) =>
                            updateAddon(addon.id, {
                              stockMode: e.target.value as 'reusable' | 'consumable' | 'unlimited',
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm"
                        >
                          <option value="unlimited">Unlimited</option>
                          <option value="reusable">Reusable</option>
                          <option value="consumable">Consumable</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">Stock Limit</label>
                        <input
                          type="number"
                          min={0}
                          disabled={addon.stockMode === 'unlimited'}
                          value={addon.stockLimit}
                          onChange={(e) => updateAddon(addon.id, { stockLimit: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50"
                        />
                      </div>
                      <div className="flex items-end justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() => removeAddon(addon.id)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {store.step === 3 && (
            <div className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-800">Event Schedule</label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => store.setField('scheduleMode', 'single_day')}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      store.scheduleMode === 'single_day'
                        ? 'border-[#ff6325] bg-orange-50/70'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">Single-Day Event</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">One-day concert, party, or show</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => store.setField('scheduleMode', 'multi_day')}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      store.scheduleMode === 'multi_day'
                        ? 'border-[#ff6325] bg-orange-50/70'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">Multi-Day Festival</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">2–5 day carnival or cultural fest</div>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <BokspotCalendarInput
                  label={store.scheduleMode === 'multi_day' ? 'Festival Start Date *' : 'Event Date *'}
                  value={store.eventDate}
                  onChange={(val) => store.setField('eventDate', val)}
                  error={errors.eventDate}
                />
                {store.scheduleMode === 'multi_day' && (
                  <BokspotCalendarInput
                    label="Festival End Date *"
                    value={store.endDate}
                    onChange={(val) => store.setField('endDate', val)}
                    error={errors.endDate}
                  />
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Gates Open</label>
                  <input
                    type="time"
                    value={store.gatesOpenTime}
                    onChange={(e) => store.setField('gatesOpenTime', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Event Start</label>
                  <input
                    type="time"
                    value={store.startTime}
                    onChange={(e) => store.setField('startTime', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Event End</label>
                  <input
                    type="time"
                    value={store.endTime}
                    onChange={(e) => store.setField('endTime', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-700">Total Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={store.totalCapacity}
                    onChange={(e) => store.setField('totalCapacity', Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {store.step === 4 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Cancellation Policy</label>
                  <select
                    value={store.cancellationPolicy}
                    onChange={(e) =>
                      store.setField('cancellationPolicy', e.target.value as 'flexible' | 'moderate' | 'non_refundable')
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    <option value="flexible">Flexible (Full refund up to 48h before)</option>
                    <option value="moderate">Moderate (50% refund up to 24h before)</option>
                    <option value="non_refundable">Non-Refundable</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">GST / Tax Slab</label>
                  <div className="flex gap-2">
                    <select
                      value={store.gstPercent}
                      onChange={(e) => store.setField('gstPercent', Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    >
                      <option value={0}>0% (Exempt)</option>
                      <option value={5}>5% GST</option>
                      <option value={12}>12% GST</option>
                      <option value={18}>18% GST</option>
                      <option value={28}>28% GST</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => store.setField('gstInclusive', !store.gstInclusive)}
                      className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        store.gstInclusive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {store.gstInclusive ? 'Inclusive' : 'Exclusive'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-3">
                    <QrCode className="h-5 w-5 text-[#ff6325]" />
                    <div>
                      <div className="text-sm font-semibold text-slate-800">Instant QR Entry Pass</div>
                      <div className="text-xs text-slate-500">Gate scan for wristband / entry</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={store.instantQrEnabled}
                    onChange={(e) => store.setField('instantQrEnabled', e.target.checked)}
                    className="h-4 w-4 accent-[#ff6325]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-[#ff6325]" />
                    <div>
                      <div className="text-sm font-semibold text-slate-800">Re-entry / Wristband</div>
                      <div className="text-xs text-slate-500">Allow exit &amp; re-entry with band</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={store.reEntryAllowed}
                    onChange={(e) => store.setField('reEntryAllowed', e.target.checked)}
                    className="h-4 w-4 accent-[#ff6325]"
                  />
                </label>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Event Rules &amp; Instructions</label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {RULE_PRESETS.map((rule) => (
                    <button
                      key={rule}
                      type="button"
                      onClick={() => {
                        if (!store.rulesText.includes(rule)) {
                          store.setField(
                            'rulesText',
                            store.rulesText.trim() ? `${store.rulesText.trim()} ${rule}` : rule
                          );
                        }
                      }}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#ff6325] hover:text-[#ff6325]"
                    >
                      + {rule}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={store.rulesText}
                  onChange={(e) => store.setField('rulesText', e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={handleBack}
              disabled={store.step === 1}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </button>

            {store.step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6325] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e5531a]"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Check className="h-4 w-4" /> {isSaving ? 'Saving...' : 'Publish Event'}
              </button>
            )}
          </div>
        </div>

        {/* Right Side: Live User Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Live User Preview</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                BOKSPOT App
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="relative h-40 w-full bg-gradient-to-br from-purple-700 via-pink-600 to-orange-500">
                {store.coverImage ? (
                  <img src={store.coverImage} alt={store.title || 'Event'} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-white/80">
                    <PartyPopper className="h-10 w-10" />
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white">
                  {displayType}
                </span>
                {store.instantQrEnabled && (
                  <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <QrCode className="h-3 w-3" /> Instant QR
                  </span>
                )}
              </div>

              <div className="p-4">
                <h3 className="text-base font-bold text-slate-900">{store.title.trim() || 'Untitled Event / Festival'}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {store.description.trim() || 'Event description & lineup will appear here...'}
                </p>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
                    <CalendarIcon className="h-3.5 w-3.5 text-[#ff6325]" />
                    {store.eventDate
                      ? store.scheduleMode === 'multi_day' && store.endDate
                        ? `${store.eventDate} → ${store.endDate}`
                        : store.eventDate
                      : 'Date not set'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
                    <Clock className="h-3.5 w-3.5 text-[#ff6325]" />
                    Gates {store.gatesOpenTime}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
                    <Users className="h-3.5 w-3.5 text-[#ff6325]" />
                    {store.ageLimit}
                  </span>
                </div>

                {store.lineup.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {store.lineup.slice(0, 4).map((l) => (
                      <span key={l} className="rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                        {l}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <div className="text-[11px] text-slate-400">
                      Starting from {store.gstPercent > 0 ? `(${store.gstInclusive ? 'Incl.' : `+${store.gstPercent}%`} GST)` : ''}
                    </div>
                    <div className="text-lg font-extrabold text-slate-900">
                      ₹{minPrice}<span className="text-xs font-medium text-slate-500"> / pass</span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#ff6325] px-4 py-2 text-xs font-bold text-white">GET PASS →</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

