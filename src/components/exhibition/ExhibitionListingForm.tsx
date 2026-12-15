'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Clock,
  Plus,
  Trash2,
  ShieldCheck,
  Sparkles,
  QrCode,
  Ticket,
  Calendar as CalendarIcon,
  Image as ImageIcon,
  Upload,
  X,
} from 'lucide-react';
import {
  useExhibitionFormStore,
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  WEEKDAYS,
  Weekday,
  ExhibitionType,
  ExhibitionTier,
  ExhibitionAddon,
} from '@/lib/exhibitionFormStore';
import { useVendorStore } from '@/lib/store';

const STEPS = [
  { num: 1, label: 'Exhibition Overview' },
  { num: 2, label: 'Ticket Tiers & Add-ons' },
  { num: 3, label: 'Entry Mode & Capacity' },
  { num: 4, label: 'Rules & Payment' },
];

const EXHIBITION_TYPES: ExhibitionType[] = [
  'Art Gallery',
  'Museum',
  'Trade Fair',
  'Science Expo',
  'Cultural Expo',
  'Flower Show',
  'Theme Park',
  'Water Park',
  'Custom',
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
  const initialDate = value ? new Date(value + 'T00:00:00') : new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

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
        <span className={value ? 'text-slate-900' : 'text-slate-400'}>
          {value || 'Select date'}
        </span>
        <CalendarIcon className="h-4 w-4 text-[#ff6325]" />
      </button>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

      {open && (
        <div className="absolute left-0 top-full z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-2 py-1.5">
            <button
              type="button"
              onClick={prevMonth}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm hover:text-[#ff6325]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-slate-800">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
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

const FACILITIES = [
  'Parking',
  'Wheelchair Ramp',
  'Cloakroom',
  'Cafe / Food Court',
  'Restrooms',
  'Wi-Fi',
  'Air Conditioned',
];

const TIER_PRESETS: Omit<ExhibitionTier, 'id'>[] = [
  { name: 'Student (ID Req)', price: 100, description: 'Valid student ID required at gate', idRequired: true, maxPerBooking: 5 },
  { name: 'Senior Citizen', price: 100, description: 'Ages 60+ with valid ID', idRequired: true, maxPerBooking: 5 },
  { name: 'VIP / Fast-Track', price: 400, description: 'Priority skip-the-line entry', idRequired: false, maxPerBooking: 6 },
  { name: 'Family Combo (2+2)', price: 400, description: '2 Adults + 2 Children bundle', idRequired: false, maxPerBooking: 3 },
  { name: 'Child (90–140cm)', price: 699, description: 'Height-based child park entry', idRequired: false, maxPerBooking: 6 },
  { name: 'Dry + Water Combo', price: 1299, description: 'Full access to all rides & water park', idRequired: false, maxPerBooking: 6 },
];

const RULE_PRESETS = [
  'Nylon swimwear mandatory for water rides.',
  'Outside food & drinks are not allowed.',
  'Valid ID required for Student/Senior tickets.',
  'Flash photography is prohibited.',
];

const ADDON_PRESETS: Omit<ExhibitionAddon, 'id'>[] = [
  { name: 'Audio Guide', price: 150, stockLimit: 50, stockMode: 'reusable', deliveryMode: 'counter' },
  { name: 'Guided Tour', price: 300, stockLimit: 20, stockMode: 'unlimited', deliveryMode: 'counter' },
  { name: 'Souvenir Catalog', price: 250, stockLimit: 100, stockMode: 'consumable', deliveryMode: 'counter' },
  { name: 'Locker Rental', price: 150, stockLimit: 80, stockMode: 'reusable', deliveryMode: 'counter' },
  { name: 'Swimwear / Costume', price: 200, stockLimit: 100, stockMode: 'reusable', deliveryMode: 'counter' },
  { name: 'Meal Combo', price: 350, stockLimit: 200, stockMode: 'consumable', deliveryMode: 'counter' },
];

export default function ExhibitionListingForm({
  serviceId = 'default',
  listingId: propListingId,
  onClose,
}: {
  serviceId?: string;
  listingId?: string;
  onClose?: () => void;
}) {
  const router = useRouter();
  const store = useExhibitionFormStore();
  const { services, updateService } = useVendorStore();
  const currentService = services.find((s) => s.id === serviceId);
  const savedListings = currentService?.listings || [];

  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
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
        exhibitionType: store.exhibitionType,
        isOngoing: store.isOngoing,
        startDate: store.startDate,
        endDate: store.endDate,
        description: store.description,
      });
    } else if (store.step === 2) {
      result = step2Schema.safeParse({ tiers: store.tiers });
    } else if (store.step === 3) {
      result = step3Schema.safeParse({
        entryMode: store.entryMode,
        openTime: store.openTime,
        closeTime: store.closeTime,
        slotDurationMins: store.slotDurationMins,
        maxCapacity: store.maxCapacity,
        cutoffMins: store.cutoffMins,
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
    const listingId = isNew ? `exh-${Date.now()}` : propListingId;

    const newListing: any = {
      id: listingId,
      name: store.title.trim(),
      description: store.description.trim(),
      basePrice: minPrice,
      priceUnit: 'per ticket',
      imageUrl: store.coverImage.trim() || undefined,
      galleryImages: store.galleryImages,
      isAvailable: true,
      category: 'Exhibition Entry',
      archetype: 'exhibition',
      exhibitionMeta: {
        exhibitionType: store.exhibitionType,
        customExhibitionType: store.customExhibitionType.trim(),
        venueName: store.venueName.trim(),
        address: store.address.trim(),
        city: store.city.trim(),
        mapLink: store.mapLink.trim(),
        isOngoing: store.isOngoing,
        startDate: store.startDate,
        endDate: store.endDate,
        highlights: store.highlights.filter((h) => h.trim().length > 0),
        facilities: store.facilities,
        tiers: store.tiers,
        weekendPricingEnabled: store.weekendPricingEnabled,
        addons: store.addons,
        entryMode: store.entryMode,
        openTime: store.openTime,
        closeTime: store.closeTime,
        slotDurationMins: store.slotDurationMins,
        maxCapacity: store.maxCapacity,
        weeklyOff: store.weeklyOff,
        cutoffMins: store.cutoffMins,
        reEntryAllowed: store.reEntryAllowed,
        ageLimit: store.ageLimit,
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

  const toggleFacility = (fac: string) => {
    const exists = store.facilities.includes(fac);
    store.setField(
      'facilities',
      exists ? store.facilities.filter((f) => f !== fac) : [...store.facilities, fac]
    );
  };

  const toggleWeekday = (day: Weekday) => {
    const exists = store.weeklyOff.includes(day);
    store.setField(
      'weeklyOff',
      exists ? store.weeklyOff.filter((d) => d !== day) : [...store.weeklyOff, day]
    );
  };

  const addTier = (preset?: Omit<ExhibitionTier, 'id'>) => {
    const newTier: ExhibitionTier = preset
      ? { ...preset, id: `tier-${Date.now()}` }
      : { id: `tier-${Date.now()}`, name: '', price: 100, description: '', idRequired: false, maxPerBooking: 10 };
    store.setField('tiers', [...store.tiers, newTier]);
  };

  const updateTier = (id: string, patch: Partial<ExhibitionTier>) => {
    store.setField(
      'tiers',
      store.tiers.map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
  };

  const removeTier = (id: string) => {
    if (store.tiers.length <= 1) return;
    store.setField(
      'tiers',
      store.tiers.filter((t) => t.id !== id)
    );
  };

  const addAddon = (preset?: Omit<ExhibitionAddon, 'id'>) => {
    const newAddon: ExhibitionAddon = preset
      ? { ...preset, id: `addon-${Date.now()}` }
      : { id: `addon-${Date.now()}`, name: '', price: 50, stockLimit: 50, stockMode: 'consumable', deliveryMode: 'counter' };
    store.setField('addons', [...store.addons, newAddon]);
  };

  const updateAddon = (id: string, patch: Partial<ExhibitionAddon>) => {
    store.setField(
      'addons',
      store.addons.map((a) => (a.id === id ? { ...a, ...patch } : a))
    );
  };

  const removeAddon = (id: string) => {
    store.setField(
      'addons',
      store.addons.filter((a) => a.id !== id)
    );
  };

  const displayType =
    store.exhibitionType === 'Custom'
      ? store.customExhibitionType.trim() || 'Custom Exhibition'
      : store.exhibitionType;

  const minPrice =
    store.tiers.length > 0 ? Math.min(...store.tiers.map((t) => t.price)) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {propListingId && propListingId !== 'new' ? 'Edit Exhibition Listing' : 'Create Exhibition Listing'}
          </h1>
          <p className="text-sm text-slate-500">
            Configure venue details, ticket tiers, entry slots, and QR pass rules.
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
          >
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
                  isActive
                    ? 'bg-[#ff6325] text-white'
                    : isDone
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" /> : s.num}
              </span>
              <span className="truncate text-xs font-semibold">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Layout: Form + Live Preview */}
      <div className="grid gap-6 lg:grid-cols-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
        {store.step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Exhibition Title *
                </label>
                <input
                  type="text"
                  value={store.title}
                  onChange={(e) => store.setField('title', e.target.value)}
                  placeholder="e.g., Modern Art & Light Expo 2026"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                />
                {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Exhibition Type *
                </label>
                <select
                  value={store.exhibitionType}
                  onChange={(e) => store.setField('exhibitionType', e.target.value as ExhibitionType)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                >
                  {EXHIBITION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                {store.exhibitionType === 'Custom' && (
                  <input
                    type="text"
                    value={store.customExhibitionType}
                    onChange={(e) => store.setField('customExhibitionType', e.target.value)}
                    placeholder="Enter custom exhibition type..."
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#ff6325] focus:outline-none"
                  />
                )}
              </div>
            </div>

            {/* Duration */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-[#ff6325]" />
                  <span className="text-sm font-semibold text-slate-800">Exhibition Duration</span>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={store.isOngoing}
                    onChange={(e) => store.setField('isOngoing', e.target.checked)}
                    className="h-4 w-4 accent-[#ff6325]"
                  />
                  Permanent / Ongoing (e.g., Museum)
                </label>
              </div>
              {!store.isOngoing && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <BokspotCalendarInput
                    label="Start Date *"
                    value={store.startDate}
                    onChange={(val) => store.setField('startDate', val)}
                    error={errors.startDate}
                  />
                  <BokspotCalendarInput
                    label="End Date *"
                    value={store.endDate}
                    onChange={(val) => store.setField('endDate', val)}
                    error={errors.endDate}
                  />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Description & Highlights *
              </label>
              <textarea
                rows={3}
                value={store.description}
                onChange={(e) => store.setField('description', e.target.value)}
                placeholder="Describe what visitors will experience..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
              />
              {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Cover Image URL or Upload (Optional)
              </label>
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
                  <Upload className="h-4 w-4" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          store.setField('coverImage', reader.result);
                        }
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
                      <button type="button" onClick={() => toggleFacility(fac)}>
                        {fac}
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() =>
                            store.setField(
                              'facilities',
                              store.facilities.filter((f) => f !== fac)
                            )
                          }
                          className="rounded-full p-0.5 hover:bg-orange-200/60"
                          title="Remove"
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
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const val = customFacility.trim();
                      if (val && !store.facilities.includes(val)) {
                        store.setField('facilities', [...store.facilities, val]);
                        setCustomFacility('');
                      }
                    }
                  }}
                  placeholder="Add custom facility (e.g., Changing Room, First Aid)..."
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
            {/* Ticket Tiers */}
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Ticket className="h-4 w-4 text-[#ff6325]" />
                    Ticket Tiers
                  </h2>
                  <p className="text-xs text-slate-500">Define entry pricing by visitor type.</p>
                </div>
                <button
                  type="button"
                  onClick={() => addTier()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff6325] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e5531a]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Tier
                </button>
              </div>

              <label className="mb-3 flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-slate-700 w-fit">
                <input
                  type="checkbox"
                  checked={store.weekendPricingEnabled}
                  onChange={(e) => store.setField('weekendPricingEnabled', e.target.checked)}
                  className="h-4 w-4 accent-[#ff6325]"
                />
                Enable Weekend Pricing (Sat–Sun)
              </label>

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
                      <div className="sm:col-span-4">
                        <label className="mb-1 block text-xs font-medium text-slate-600">Tier Name</label>
                        <input
                          type="text"
                          value={tier.name}
                          onChange={(e) => updateTier(tier.id, { name: e.target.value })}
                          placeholder="e.g., Adult Entry"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                        {errors[`tiers.${idx}.name`] && (
                          <p className="mt-1 text-xs text-red-600">{errors[`tiers.${idx}.name`]}</p>
                        )}
                      </div>
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-600">
                          {store.weekendPricingEnabled ? 'Weekday (₹)' : 'Price (₹)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={tier.price}
                          onChange={(e) => updateTier(tier.id, { price: Number(e.target.value) || 0 })}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                      {store.weekendPricingEnabled && (
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-xs font-medium text-slate-600">Weekend (₹)</label>
                          <input
                            type="number"
                            min={0}
                            value={tier.weekendPrice ?? tier.price}
                            onChange={(e) => updateTier(tier.id, { weekendPrice: Number(e.target.value) || 0 })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                          />
                        </div>
                      )}
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-medium text-slate-600">Max / Order</label>
                        <input
                          type="number"
                          min={1}
                          value={tier.maxPerBooking}
                          onChange={(e) =>
                            updateTier(tier.id, { maxPerBooking: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                        />
                      </div>
                      <div className="flex items-end justify-between sm:col-span-3">
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={tier.idRequired}
                            onChange={(e) => updateTier(tier.id, { idRequired: e.target.checked })}
                            className="h-4 w-4 accent-[#ff6325]"
                          />
                          ID Required
                        </label>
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
                    <div className="mt-2.5">
                      <input
                        type="text"
                        value={tier.description}
                        onChange={(e) => updateTier(tier.id, { description: e.target.value })}
                        placeholder="Short note (e.g., 90cm–140cm height or Includes all 35 rides)..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-1.5 text-xs text-slate-700 focus:border-[#ff6325] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Add-ons */}
            <div className="border-t border-slate-200 pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Sparkles className="h-4 w-4 text-[#ff6325]" />
                    Optional Add-ons
                  </h2>
                  <p className="text-xs text-slate-500">Camera pass, audio guide, guided tours, etc.</p>
                </div>
                <button
                  type="button"
                  onClick={() => addAddon()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
                        placeholder="Add-on name"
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
                        <option value="reusable">Reusable (Return)</option>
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
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:bg-slate-50 disabled:text-slate-400"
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
              <label className="mb-2 block text-sm font-semibold text-slate-800">Entry Mode</label>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => store.setField('entryMode', 'time_slot')}
                  className={`rounded-xl border p-4 text-left transition ${
                    store.entryMode === 'time_slot'
                      ? 'border-[#ff6325] bg-orange-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900">Time-Slot Entry</div>
                  <div className="mt-1 text-xs text-slate-500">
                    Fixed entry windows (e.g., 10 AM–12 PM) to control crowd capacity.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => store.setField('entryMode', 'all_day')}
                  className={`rounded-xl border p-4 text-left transition ${
                    store.entryMode === 'all_day'
                      ? 'border-[#ff6325] bg-orange-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-bold text-slate-900">All-Day Pass</div>
                  <div className="mt-1 text-xs text-slate-500">
                    Visitors can enter anytime during open hours on their selected date.
                  </div>
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Open Time</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="time"
                    value={store.openTime}
                    onChange={(e) => store.setField('openTime', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Close Time</label>
                <div className="relative">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="time"
                    value={store.closeTime}
                    onChange={(e) => store.setField('closeTime', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm"
                  />
                </div>
                {errors.closeTime && <p className="mt-1 text-xs text-red-600">{errors.closeTime}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Max Capacity ({store.entryMode === 'time_slot' ? 'per slot' : 'per day'})
                </label>
                <input
                  type="number"
                  min={1}
                  value={store.maxCapacity}
                  onChange={(e) => store.setField('maxCapacity', Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {store.entryMode === 'time_slot' && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Slot Duration (minutes)
                </label>
                <select
                  value={store.slotDurationMins}
                  onChange={(e) => store.setField('slotDurationMins', Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm sm:max-w-xs"
                >
                  <option value={60}>60 mins (1 hour)</option>
                  <option value={90}>90 mins (1.5 hours)</option>
                  <option value={120}>120 mins (2 hours)</option>
                  <option value={180}>180 mins (3 hours)</option>
                </select>
              </div>
            )}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Weekly Closed Days</label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const closed = store.weeklyOff.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleWeekday(day)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        closed
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {day} {closed ? '(Closed)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {store.step === 4 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Cancellation Policy
                </label>
                <select
                  value={store.cancellationPolicy}
                  onChange={(e) =>
                    store.setField(
                      'cancellationPolicy',
                      e.target.value as 'flexible' | 'moderate' | 'non_refundable'
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                >
                  <option value="flexible">Flexible (Full refund up to 24h before)</option>
                  <option value="moderate">Moderate (50% refund up to 12h before)</option>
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
                    <div className="text-sm font-semibold text-slate-800">Instant QR Gate Pass</div>
                    <div className="text-xs text-slate-500">One-time scan validation at entry</div>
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
                    <div className="text-sm font-semibold text-slate-800">Re-entry Allowed</div>
                    <div className="text-xs text-slate-500">Allow visitors to exit & re-enter</div>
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
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Visitor Rules & Instructions
              </label>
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

        {/* Footer Actions */}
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
              <Check className="h-4 w-4" /> {isSaving ? 'Saving...' : 'Publish Exhibition'}
            </button>
          )}
        </div>
      </div>

      {/* Right Side: Live User Preview */}
      <div className="lg:col-span-5">
        <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live User Preview
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              BOKSPOT App
            </span>
          </div>

          {/* Card Preview */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="relative h-40 w-full bg-gradient-to-br from-orange-500 to-amber-500">
              {store.coverImage ? (
                <img
                  src={store.coverImage}
                  alt={store.title || 'Exhibition'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-white/80">
                  <Ticket className="h-10 w-10" />
                </div>
              )}
              <span className="absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                {displayType}
              </span>
              {store.instantQrEnabled && (
                <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                  <QrCode className="h-3 w-3" /> Instant QR
                </span>
              )}
            </div>

            <div className="p-4">
              <h3 className="text-base font-bold text-slate-900">
                {store.title.trim() || 'Untitled Exhibition'}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                {store.description.trim() || 'Exhibition description will appear here...'}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
                  <CalendarIcon className="h-3.5 w-3.5 text-[#ff6325]" />
                  {store.isOngoing
                    ? 'Open Daily'
                    : store.startDate && store.endDate
                    ? `${store.startDate} → ${store.endDate}`
                    : 'Dates not set'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
                  <Clock className="h-3.5 w-3.5 text-[#ff6325]" />
                  {store.openTime} – {store.closeTime}
                </span>
              </div>

              {/* Tiers Summary */}
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Ticket Tiers ({store.tiers.length})
                </div>
                <div className="space-y-1">
                  {store.tiers.slice(0, 3).map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700">{t.name || 'Tier'}</span>
                      <span className="font-semibold text-slate-900">₹{t.price}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div>
                  <div className="text-[11px] text-slate-400">
                    Starting from {store.gstPercent > 0 ? `(${store.gstInclusive ? 'Incl.' : `+${store.gstPercent}%`} GST)` : ''}
                  </div>
                  <div className="text-lg font-extrabold text-slate-900">₹{minPrice}</div>
                </div>
                <div className="rounded-xl bg-[#ff6325] px-4 py-2 text-xs font-bold text-white">
                  GET TICKET →
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

