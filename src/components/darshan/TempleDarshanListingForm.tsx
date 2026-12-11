'use client';

import React, { useState, useEffect } from 'react';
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
  Upload,
  CheckCircle2,
  Calendar as CalendarIcon,
  LocateFixed,
  X,
} from 'lucide-react';
import {
  useDarshanFormStore,
  step1Schema,
  step2Schema,
  step4Schema,
  DarshanAddon,
} from '@/lib/darshanFormStore';
import { useVendorStore } from '@/lib/store';
import {
  WEEKDAYS,
  Weekday,
  DarshanSession,
  DarshanTier,
  SpecialDateEntry,
  toMins,
  minsToTime,
  toDateStr,
  getNextAvailableSlot,
  autoGenerateSlots,
  generateAllDaySlots,
  validateStep3,
} from '@/lib/darshanSchedule';

const STEPS = [
  { num: 1, label: 'Temple Overview' },
  { num: 2, label: 'Darshan Tiers' },
  { num: 3, label: 'Timings & Capacity' },
  { num: 4, label: 'Rules & Payment' },
];

const FACILITIES = ['Parking', 'Drinking Water', 'Medical', 'Wheelchair Ramp', 'Cloakroom'];
const TIER_PRESETS = ['Special Darshan', 'VIP Darshan', 'Senior Citizen'];

function createNextSession(existing: DarshanSession[]): DarshanSession {
  if (existing.length === 0) {
    return { id: `ses-${Date.now()}`, name: 'Morning Darshan', start: '06:00', end: '12:00' };
  }
  const last = existing[existing.length - 1];
  const startM = Math.max(toMins(last.end), 16 * 60);
  const endM = Math.min(23 * 60 + 59, startM + 240);
  return {
    id: `ses-${Date.now()}`,
    name: 'Evening Darshan',
    start: minsToTime(startM),
    end: minsToTime(endM),
  };
}

export default function TempleDarshanListingForm({
  serviceId = 'default',
  listingId: propListingId,
  mode = 'darshan',
  onClose,
}: {
  serviceId?: string;
  listingId?: string;
  mode?: 'darshan' | 'pooja';
  onClose?: () => void;
}) {
  const isPooja = mode === 'pooja';
  const router = useRouter();
  const store = useDarshanFormStore();
  const { services, updateService } = useVendorStore();
  const currentService = services.find((s) => s.id === serviceId);
  const savedListings = currentService?.listings || [];

  const [editingListingId, setEditingListingId] = useState<string | null>(null);

  useEffect(() => {
    if (!propListingId || propListingId === 'new') {
      if (editingListingId !== 'new') {
        setEditingListingId('new');
        store.resetForm(serviceId);
        setErrors({});
      }
      return;
    }
    if (editingListingId === propListingId) return;
    const existing: any = savedListings.find((l: any) => l.id === propListingId);
    if (existing) {
      setEditingListingId(propListingId);
      if (existing.darshanData && typeof existing.darshanData === 'object') {
        store.updateData(serviceId, existing.darshanData);
      } else {
        store.updateData(serviceId, {
          templeName: existing.name || '',
          mainDeity: existing.description || '',
          coverPhoto: existing.images?.[0] || '',
        });
      }
      store.setStep(serviceId, 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propListingId, savedListings, serviceId]);

  const entry = store.getEntry(serviceId);
  const { step, data } = entry;

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [locating, setLocating] = useState(false);
  const [customTierForId, setCustomTierForId] = useState<string | null>(null);
  const [customTierDraft, setCustomTierDraft] = useState('');
  const [customPoojaDraft, setCustomPoojaDraft] = useState('');
  const [addingFacility, setAddingFacility] = useState(false);
  const [facilityDraft, setFacilityDraft] = useState('');

  const todayStr = toDateStr(new Date());
  const updateData = (patch: Partial<typeof data>) => store.updateData(serviceId, patch);
  const setStep = (next: number) => store.setStep(serviceId, next);

  // Auto-regenerate sharedSlots whenever sessions, tiers, slotLengthMins, peoplePerSlot, useTimeSlots, or maxPeoplePerDay change
  useEffect(() => {
    if (data.ticketMode === 'info_only' || data.bookingMode === 'walkin') return;
    const generated = data.useTimeSlots
      ? autoGenerateSlots({
          sessions: data.sessions,
          durationMins: data.slotLengthMins || 60,
          gapMins: 0,
          defaultQuota: Math.max(1, data.peoplePerSlot || 50),
          tiers: data.tiers,
        })
      : generateAllDaySlots({
          sessions: data.sessions,
          maxTicketsPerDay: data.maxPeoplePerDay,
          tiers: data.tiers,
        });
    const curStr = JSON.stringify(data.sharedSlots.map((s) => `${s.start}-${s.end}-${JSON.stringify(s.quotaByTier)}`));
    const nextStr = JSON.stringify(generated.map((s) => `${s.start}-${s.end}-${JSON.stringify(s.quotaByTier)}`));
    if (curStr !== nextStr) {
      updateData({ sharedSlots: generated, slotMode: 'all' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.sessions, data.tiers, data.slotLengthMins, data.peoplePerSlot, data.bookingMode, data.ticketMode, data.useTimeSlots, data.maxPeoplePerDay]);

  const scheduleState = {
    sessions: data.sessions,
    openPastMidnight: false,
    weeklySchedule: data.weeklySchedule,
    tiers: data.tiers,
    slotMode: 'all' as const,
    sharedSlots: data.sharedSlots,
    weeklySlots: {},
    reportingBufferMins: data.reportingBufferMins,
    entryGate: data.entryGate || 'Main Entrance',
    bookingWindowDays: data.bookingWindowDays,
    cutoffHours: data.cutoffHours,
    specialDates: data.specialDates,
  };

  const validateCurrentStep = (): boolean => {
    if (step === 3) {
      if (data.bookingMode === 'walkin') {
        setErrors({});
        return true;
      }
      const s3Errors = validateStep3(scheduleState);
      if (!data.showTicketAt || data.showTicketAt.trim().length < 2) {
        s3Errors.showTicketAt = '"Show ticket at" is required';
      }
      const maxDev = data.tiers.reduce((m, t) => Math.max(m, t.maxDevotees), 1);
      if (data.useTimeSlots && (data.peoplePerSlot || 0) < maxDev) {
        s3Errors.peoplePerSlot = `People per slot must be >= ${maxDev} (max persons per ticket)`;
      }
      if (
        data.useTimeSlots &&
        data.maxPeoplePerDay !== undefined &&
        data.peoplePerSlot > data.maxPeoplePerDay
      ) {
        s3Errors.peoplePerSlot = `People per slot (${data.peoplePerSlot}) must be <= Max people per day (${data.maxPeoplePerDay})`;
      }
      setErrors(s3Errors);
      return Object.keys(s3Errors).length === 0;
    }

    const result =
      step === 1
        ? step1Schema.safeParse(data)
        : step === 2
        ? step2Schema.safeParse(data)
        : step4Schema.safeParse(data);

    if (result.success) {
      setErrors({});
      return true;
    }
    const nextErrors: Record<string, string> = {};
    result.error.issues.forEach((issue) => {
      const key = issue.path.join('.') || 'form';
      if (!nextErrors[key]) nextErrors[key] = issue.message;
    });
    setErrors(nextErrors);
    return false;
  };

  useEffect(() => {
    if (step === 3) setStep(4);
  }, [step]);

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (step === 2) {
      setStep(4);
      return;
    }
    if (step < 4) setStep(step + 1);
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep < step) {
      setErrors({});
      setStep(targetStep);
    } else if (targetStep === step + 1 || (step === 2 && targetStep === 4)) {
      if (validateCurrentStep()) setStep(targetStep);
    }
  };

  const handleSubmit = () => {
    if (!validateCurrentStep()) return;
    const minP = data.tiers.length ? Math.min(...data.tiers.map((t) => Number(t.price) || 0)) : 0;
    const listingId = editingListingId || `lst-${Date.now()}`;
    const newListing: any = {
      id: listingId,
      name: data.templeName || 'Temple Darshan',
      description: data.description || data.mainDeity || 'Temple Darshan',
      price: minP,
      unit: 'ticket',
      images: data.coverPhoto ? [data.coverPhoto, ...data.galleryPhotos] : data.galleryPhotos,
      status: 'PENDING_APPROVAL',
      darshanData: data,
    };
    const nextListings = editingListingId
      ? savedListings.map((l: any) => (l.id === editingListingId ? newListing : l))
      : [newListing, ...savedListings];
    if (currentService) {
      updateService({ ...currentService, listings: nextListings });
    }
    store.submitForm(serviceId);
    setEditingListingId(null);
    onClose?.();
  };

  const handleClearDraft = () => {
    if (window.confirm('Clear all draft data for this service?')) {
      store.resetForm(serviceId);
      setErrors({});
    }
  };

  const handleUseCurrentLocation = () => {
    if (typeof window === 'undefined' || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateData({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) });
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  const toggleArrayItem = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const chipClass = (selected: boolean) =>
    `px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
      selected
        ? 'bg-[#0A3161] text-white border-[#0A3161]'
        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-[#0A3161]'
    }`;

  const openDays = WEEKDAYS.filter((d) => data.weeklySchedule[d]?.status !== 'Closed');
  const closedDays = WEEKDAYS.filter((d) => data.weeklySchedule[d]?.status === 'Closed');
  const hasTiers = data.tiers.length > 0;
  const minPrice = hasTiers ? Math.min(...data.tiers.map((t) => Number(t.price) || 0)) : null;
  const nextSlotInfo = getNextAvailableSlot(scheduleState);
  const hasTrustNumber = Boolean(data.trustRegNumber && data.trustRegNumber.trim().length >= 3);

  const firstSlot = data.sharedSlots[0];
  const lastSlot = data.sharedSlots[data.sharedSlots.length - 1];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF5201]">
            Religious Services • PASS_ENTRY
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A3161] dark:text-white">
            {isPooja
              ? ((data.faith || 'hindu') === 'christian' ? 'Church Prayer / Mass Booking Setup' : (data.faith || 'hindu') === 'muslim' ? 'Offering / Dua Booking Setup' : 'Pooja Slot Booking Setup')
              : ((data.faith || 'hindu') === 'christian' ? 'Church Visit Booking Setup' : (data.faith || 'hindu') === 'muslim' ? 'Dargah Ziyarat Booking Setup' : 'Temple Darshan Booking Setup')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClearDraft}
            className="px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800/40 text-rose-600 text-xs font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30"
          >
            Clear draft
          </button>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {STEPS.filter((s) => s.num !== 3).map((s, idx) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              const canClick = s.num < step || s.num === step + 1 || (step === 2 && s.num === 4);
              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!canClick && !isActive}
                  onClick={() => handleStepClick(s.num)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#FF5201] text-white'
                      : isDone
                      ? 'bg-[#0A3161] text-white cursor-pointer'
                      : canClick
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                    {isDone ? <Check size={10} /> : idx + 1}
                  </span>
                  <span>
                    {s.num === 1
                      ? ((data.faith || 'hindu') === 'christian' ? 'Church Overview' : (data.faith || 'hindu') === 'muslim' ? 'Shrine Overview' : 'Temple Overview')
                      : s.num === 2
                      ? isPooja
                        ? ((data.faith || 'hindu') === 'christian' ? 'Prayer Packages' : (data.faith || 'hindu') === 'muslim' ? 'Offering Packages' : 'Pooja Packages')
                        : ((data.faith || 'hindu') === 'christian' ? 'Visit Tiers' : (data.faith || 'hindu') === 'muslim' ? 'Ziyarat Tiers' : 'Darshan Tiers')
                      : s.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-5 shadow-2xs">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0A3161] dark:text-white">
                  {isPooja
                    ? ((data.faith || 'hindu') === 'christian' ? 'Step 1 — Prayer & Church Overview' : (data.faith || 'hindu') === 'muslim' ? 'Step 1 — Offering & Shrine Overview' : 'Step 1 — Pooja & Temple Overview')
                    : ((data.faith || 'hindu') === 'christian' ? 'Step 1 — Church Overview & Media' : (data.faith || 'hindu') === 'muslim' ? 'Step 1 — Dargah / Mosque Overview & Media' : 'Step 1 — Temple Overview & Media')}
                </h2>
                {!isPooja && (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">Booking type:</span>
                  {(
                    [
                      { id: 'special_tickets', label: (data.faith || 'hindu') === 'hindu' ? 'Special tickets' : 'Bookable slots' },
                      { id: 'info_only', label: 'Info only (no booking)' },
                    ] as const
                  ).map((tm) => (
                    <button
                      key={tm.id}
                      type="button"
                      onClick={() =>
                        updateData({
                          ticketMode: tm.id,
                          bookingMode: tm.id === 'info_only' ? 'walkin' : 'slots',
                        })
                      }
                      className={chipClass(data.ticketMode === tm.id)}
                    >
                      {tm.label}
                    </button>
                  ))}
                </div>
                )}
              </div>

              {/* Faith Selector (Locked when editing an existing listing) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0A3161] dark:text-white">
                    Faith / Tradition {(propListingId && propListingId !== 'new') ? '(Locked)' : ''}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'hindu', label: 'Hindu' },
                        { id: 'christian', label: 'Christian' },
                        { id: 'muslim', label: 'Muslim' },
                      ] as const
                    ).map((f) => {
                      const active = (data.faith || 'hindu') === f.id;
                      const locked = Boolean(propListingId && propListingId !== 'new');
                      return (
                        <button
                          key={f.id}
                          type="button"
                          disabled={locked && !active}
                          onClick={() => !locked && updateData({ faith: f.id })}
                          className={`${chipClass(active)} ${locked && !active ? 'opacity-40 cursor-not-allowed' : ''}`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {(data.faith || 'hindu') === 'muslim' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Place Type:</span>
                    <div className="flex gap-1.5">
                      {(
                        [
                          { id: 'dargah', label: 'Dargah (Ziyarat + Offering)' },
                          { id: 'mosque', label: 'Mosque (Offering / Dua only)' },
                        ] as const
                      ).map((pt) => (
                        <button
                          key={pt.id}
                          type="button"
                          onClick={() => updateData({ muslimPlaceType: pt.id })}
                          className={chipClass((data.muslimPlaceType || 'dargah') === pt.id)}
                        >
                          {pt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {(data.faith || 'hindu') === 'christian'
                      ? 'Church Name *'
                      : (data.faith || 'hindu') === 'muslim'
                      ? 'Dargah / Mosque Name *'
                      : 'Temple Name *'}
                  </label>
                  <input
                    type="text"
                    value={data.templeName}
                    onChange={(e) => updateData({ templeName: e.target.value })}
                    placeholder={
                      (data.faith || 'hindu') === 'christian'
                        ? 'e.g. Santhome Cathedral Basilica'
                        : (data.faith || 'hindu') === 'muslim'
                        ? 'e.g. Nagore Dargah'
                        : 'e.g. Sri Kapaleeshwarar Temple'
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.templeName && <p className="text-xs text-rose-500 mt-1">{errors.templeName}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {(data.faith || 'hindu') === 'christian'
                      ? 'Patron Saint / Denomination *'
                      : (data.faith || 'hindu') === 'muslim'
                      ? 'Saint / Shrine *'
                      : 'Main Deity *'}
                  </label>
                  <input
                    type="text"
                    value={data.mainDeity}
                    onChange={(e) => updateData({ mainDeity: e.target.value })}
                    placeholder={
                      (data.faith || 'hindu') === 'christian'
                        ? 'e.g. St. Thomas / Roman Catholic'
                        : (data.faith || 'hindu') === 'muslim'
                        ? 'e.g. Hazrat Shahul Hameed'
                        : 'e.g. Lord Shiva'
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.mainDeity && <p className="text-xs text-rose-500 mt-1">{errors.mainDeity}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">City *</label>
                  <input
                    type="text"
                    value={data.city}
                    onChange={(e) => updateData({ city: e.target.value })}
                    placeholder="e.g. Chennai"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.city && <p className="text-xs text-rose-500 mt-1">{errors.city}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Pincode (6 digits) *</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={data.pincode}
                    onChange={(e) => updateData({ pincode: e.target.value.replace(/\D/g, '') })}
                    placeholder="600004"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.pincode && <p className="text-xs text-rose-500 mt-1">{errors.pincode}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Helpline (10-digit Indian) *</label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={data.helplineNumber}
                    onChange={(e) => updateData({ helplineNumber: e.target.value.replace(/\D/g, '') })}
                    placeholder="9876543210"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.helplineNumber && <p className="text-xs text-rose-500 mt-1">{errors.helplineNumber}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {(data.faith || 'hindu') === 'christian'
                      ? 'Parish / Diocese Letter (optional)'
                      : (data.faith || 'hindu') === 'muslim'
                      ? 'Wakf Board / Dargah Committee Letter (optional)'
                      : 'Trust Registration Number (optional)'}
                  </label>
                  <input
                    type="text"
                    value={data.trustRegNumber}
                    onChange={(e) => updateData({ trustRegNumber: e.target.value })}
                    placeholder={
                      (data.faith || 'hindu') === 'christian'
                        ? 'e.g. DIOCESE-2024-104'
                        : (data.faith || 'hindu') === 'muslim'
                        ? 'e.g. WAKF-2024-218'
                        : 'e.g. TN-TRUST-2024-8812'
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.trustRegNumber && <p className="text-xs text-rose-500 mt-1">{errors.trustRegNumber}</p>}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Full Address *</label>
                <input
                  type="text"
                  value={data.fullAddress}
                  onChange={(e) => updateData({ fullAddress: e.target.value })}
                  placeholder="Street, Locality"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                />
                {errors.fullAddress && <p className="text-xs text-rose-500 mt-1">{errors.fullAddress}</p>}
              </div>

              {/* Darshan Sessions (unlimited) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">
                    {isPooja
                      ? ((data.faith || 'hindu') === 'christian' ? 'Prayer / Mass Sessions *' : (data.faith || 'hindu') === 'muslim' ? 'Offering / Dua Sessions *' : 'Pooja Sessions *')
                      : ((data.faith || 'hindu') === 'christian' ? 'Visit Sessions *' : (data.faith || 'hindu') === 'muslim' ? 'Ziyarat Sessions *' : 'Darshan Sessions *')}
                  </label>
                  <button
                    type="button"
                    onClick={() => updateData({ sessions: [...data.sessions, createNextSession(data.sessions)] })}
                    className="text-xs font-semibold text-[#FF5201] hover:underline"
                  >
                    + Add Session
                  </button>
                </div>
                {errors.sessions && <p className="text-xs text-rose-500">{errors.sessions}</p>}
                {data.sessions.map((ses, idx) => (
                  <div key={ses.id} className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={ses.name}
                      onChange={(e) =>
                        updateData({
                          sessions: data.sessions.map((s) => (s.id === ses.id ? { ...s, name: e.target.value } : s)),
                        })
                      }
                      placeholder={`Session ${idx + 1}`}
                      className="flex-1 min-w-[140px] h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    <input
                      type="text"
                      value={ses.start}
                      onChange={(e) =>
                        updateData({
                          sessions: data.sessions.map((s) => (s.id === ses.id ? { ...s, start: e.target.value } : s)),
                        })
                      }
                      className="w-20 h-9 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    <span className="text-xs text-slate-400">to</span>
                    <input
                      type="text"
                      value={ses.end}
                      onChange={(e) =>
                        updateData({
                          sessions: data.sessions.map((s) => (s.id === ses.id ? { ...s, end: e.target.value } : s)),
                        })
                      }
                      className="w-20 h-9 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    {data.sessions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => updateData({ sessions: data.sessions.filter((s) => s.id !== ses.id) })}
                        className="text-rose-500 p-1"
                        aria-label="Remove session"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Per-day Schedule (Regular | Modified hours | Closed) */}
              <div className="space-y-2 pt-1">
                <label className="block text-xs font-semibold">Weekly Schedule (per day)</label>
                <div className="space-y-1.5">
                  {WEEKDAYS.map((day) => {
                    const cfg = data.weeklySchedule[day] || { status: 'Regular', sessions: [] };
                    return (
                      <div key={day} className="p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold w-10">{day}</span>
                          <div className="flex gap-1.5">
                            {(['Regular', 'Modified', 'Closed'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  const nextSessions =
                                    st === 'Modified' && cfg.sessions.length === 0
                                      ? data.sessions.map((s) => ({ ...s, id: `${day}-${s.id}` }))
                                      : cfg.sessions;
                                  updateData({
                                    weeklySchedule: {
                                      ...data.weeklySchedule,
                                      [day]: { status: st, sessions: nextSessions },
                                    },
                                  });
                                }}
                                className={chipClass(cfg.status === st)}
                              >
                                {st === 'Modified' ? 'Modified hours' : st}
                              </button>
                            ))}
                          </div>
                        </div>
                        {cfg.status === 'Modified' && (
                          <div className="pl-4 space-y-1">
                            {cfg.sessions.map((ms) => (
                              <div key={ms.id} className="flex flex-wrap items-center gap-1.5 text-xs">
                                <input
                                  type="text"
                                  value={ms.name}
                                  onChange={(e) =>
                                    updateData({
                                      weeklySchedule: {
                                        ...data.weeklySchedule,
                                        [day]: {
                                          ...cfg,
                                          sessions: cfg.sessions.map((x) =>
                                            x.id === ms.id ? { ...x, name: e.target.value } : x
                                          ),
                                        },
                                      },
                                    })
                                  }
                                  className="flex-1 h-7 px-2 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                                />
                                <input
                                  type="text"
                                  value={ms.start}
                                  onChange={(e) =>
                                    updateData({
                                      weeklySchedule: {
                                        ...data.weeklySchedule,
                                        [day]: {
                                          ...cfg,
                                          sessions: cfg.sessions.map((x) =>
                                            x.id === ms.id ? { ...x, start: e.target.value } : x
                                          ),
                                        },
                                      },
                                    })
                                  }
                                  className="w-16 h-7 px-1.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                                />
                                <input
                                  type="text"
                                  value={ms.end}
                                  onChange={(e) =>
                                    updateData({
                                      weeklySchedule: {
                                        ...data.weeklySchedule,
                                        [day]: {
                                          ...cfg,
                                          sessions: cfg.sessions.map((x) =>
                                            x.id === ms.id ? { ...x, end: e.target.value } : x
                                          ),
                                        },
                                      },
                                    })
                                  }
                                  className="w-16 h-7 px-1.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Special Dates (Festival / Eclipse / Closed) */}
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Special Dates (Festival / Eclipse)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const item: SpecialDateEntry = {
                        id: `sd-${Date.now()}`,
                        dateFrom: '',
                        dateTo: '',
                        name: '',
                        type: '',
                        notice: '',
                      };
                      updateData({ specialDates: [...data.specialDates, item] });
                    }}
                    className="text-xs font-semibold text-[#0A3161] dark:text-blue-300 hover:underline"
                  >
                    + Add Special Date
                  </button>
                </div>
                {data.specialDates.length === 0 ? (
                  <p className="text-xs text-slate-400">No special dates yet.</p>
                ) : (
                  data.specialDates.map((sd) => (
                    <div key={sd.id} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 space-y-2 text-xs">
                      <div className="flex flex-wrap items-end gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">From date</label>
                          <input
                            type="date"
                            min={todayStr}
                            value={sd.dateFrom}
                            onChange={(e) =>
                              updateData({
                                specialDates: data.specialDates.map((x) => (x.id === sd.id ? { ...x, dateFrom: e.target.value } : x)),
                              })
                            }
                            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">To date (optional)</label>
                          <input
                            type="date"
                            min={sd.dateFrom || todayStr}
                            value={sd.dateTo}
                            onChange={(e) =>
                              updateData({
                                specialDates: data.specialDates.map((x) => (x.id === sd.id ? { ...x, dateTo: e.target.value } : x)),
                              })
                            }
                            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <input
                          type="text"
                          value={sd.name}
                          onChange={(e) =>
                            updateData({
                              specialDates: data.specialDates.map((x) => (x.id === sd.id ? { ...x, name: e.target.value } : x)),
                            })
                          }
                          placeholder="Festival / Event name"
                          className="flex-1 min-w-[140px] h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => updateData({ specialDates: data.specialDates.filter((x) => x.id !== sd.id) })}
                          className="text-rose-500 p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="flex gap-1.5">
                        {(['Closed', 'Different timing'] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() =>
                              updateData({
                                specialDates: data.specialDates.map((x) => (x.id === sd.id ? { ...x, type: t as any } : x)),
                              })
                            }
                            className={chipClass(sd.type === t)}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        value={sd.notice}
                        onChange={(e) =>
                          updateData({
                            specialDates: data.specialDates.map((x) => (x.id === sd.id ? { ...x, notice: e.target.value } : x)),
                          })
                        }
                        placeholder="Notice message (optional)"
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                      />
                    </div>
                  ))
                )}
              </div>

              {/* Blocked Time Windows (Mass / Namaz / Abhishekam) */}
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    Blocked Time Windows (optional — e.g. {(data.faith || 'hindu') === 'christian' ? 'Mass timings' : (data.faith || 'hindu') === 'muslim' ? 'Namaz / Friday Jummah' : 'Abhishekam / Pooja'})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const list = Array.isArray(data.blockedWindows) ? data.blockedWindows : [];
                      updateData({
                        blockedWindows: [
                          ...list,
                          {
                            id: `bw-${Date.now()}`,
                            label: (data.faith || 'hindu') === 'christian' ? 'Mass' : (data.faith || 'hindu') === 'muslim' ? 'Namaz' : 'Abhishekam',
                            start: '12:00',
                            end: '13:00',
                          },
                        ],
                      });
                    }}
                    className="text-xs font-semibold text-[#0A3161] dark:text-blue-300 hover:underline"
                  >
                    + Add Blocked Window
                  </button>
                </div>
                {Array.isArray(data.blockedWindows) && data.blockedWindows.length > 0 && (
                  <div className="space-y-2">
                    {data.blockedWindows.map((bw, idx) => (
                      <div key={bw.id} className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 text-xs">
                        <input
                          type="text"
                          value={bw.label}
                          onChange={(e) => {
                            const next = [...(data.blockedWindows || [])];
                            next[idx] = { ...next[idx], label: e.target.value };
                            updateData({ blockedWindows: next });
                          }}
                          placeholder="Label (e.g. Namaz / Mass)"
                          className="flex-1 min-w-[120px] h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                        />
                        <input
                          type="time"
                          value={bw.start}
                          onChange={(e) => {
                            const next = [...(data.blockedWindows || [])];
                            next[idx] = { ...next[idx], start: e.target.value };
                            updateData({ blockedWindows: next });
                          }}
                          className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                        />
                        <span className="text-slate-400">to</span>
                        <input
                          type="time"
                          value={bw.end}
                          onChange={(e) => {
                            const next = [...(data.blockedWindows || [])];
                            next[idx] = { ...next[idx], end: e.target.value };
                            updateData({ blockedWindows: next });
                          }}
                          className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => updateData({ blockedWindows: (data.blockedWindows || []).filter((x) => x.id !== bw.id) })}
                          className="text-rose-500 p-1"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Map Lat / Lng */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold mb-1">Map Lat (-90..90)</label>
                  <input
                    type="text"
                    value={data.lat}
                    onChange={(e) => updateData({ lat: e.target.value })}
                    placeholder="13.0338"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  {errors.lat && <p className="text-xs text-rose-500 mt-1">{errors.lat}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Map Lng (-180..180)</label>
                  <input
                    type="text"
                    value={data.lng}
                    onChange={(e) => updateData({ lng: e.target.value })}
                    placeholder="80.2695"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  {errors.lng && <p className="text-xs text-rose-500 mt-1">{errors.lng}</p>}
                </div>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={locating}
                  className="h-9 px-3 rounded-lg bg-[#0A3161]/10 text-[#0A3161] dark:text-blue-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <LocateFixed size={13} />
                  <span>{locating ? 'Locating...' : 'Use my current location'}</span>
                </button>
              </div>

              {/* Facilities + Custom */}
              <div>
                <label className="block text-xs font-semibold mb-1.5">Facilities</label>
                <div className="flex flex-wrap gap-1.5 items-center">
                  {FACILITIES.map((fac) => (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => updateData({ facilities: toggleArrayItem(data.facilities, fac) })}
                      className={chipClass(data.facilities.includes(fac))}
                    >
                      {fac}
                    </button>
                  ))}
                  {data.customFacilities.map((fac) => (
                    <span key={fac} className={`${chipClass(data.facilities.includes(fac))} inline-flex items-center gap-1`}>
                      <button type="button" onClick={() => updateData({ facilities: toggleArrayItem(data.facilities, fac) })}>
                        {fac}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateData({
                            customFacilities: data.customFacilities.filter((x) => x !== fac),
                            facilities: data.facilities.filter((x) => x !== fac),
                          })
                        }
                        aria-label={`Remove ${fac}`}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                  {addingFacility ? (
                    <div className="inline-flex items-center gap-1">
                      <input
                        type="text"
                        autoFocus
                        maxLength={30}
                        value={facilityDraft}
                        onChange={(e) => setFacilityDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const v = facilityDraft.trim().slice(0, 30);
                            if (v && ![...FACILITIES, ...data.customFacilities].some((x) => x.toLowerCase() === v.toLowerCase())) {
                              updateData({
                                customFacilities: [...data.customFacilities, v],
                                facilities: [...data.facilities, v],
                              });
                            }
                            setFacilityDraft('');
                            setAddingFacility(false);
                          } else if (e.key === 'Escape') {
                            setAddingFacility(false);
                          }
                        }}
                        placeholder="Facility..."
                        className="w-28 h-7 px-2 rounded-lg border border-[#0A3161] bg-white dark:bg-slate-900 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const v = facilityDraft.trim().slice(0, 30);
                          if (v && ![...FACILITIES, ...data.customFacilities].some((x) => x.toLowerCase() === v.toLowerCase())) {
                            updateData({
                              customFacilities: [...data.customFacilities, v],
                              facilities: [...data.facilities, v],
                            });
                          }
                          setFacilityDraft('');
                          setAddingFacility(false);
                        }}
                        className="h-7 px-2 rounded-lg bg-[#0A3161] text-white text-xs font-semibold"
                      >
                        ✓ Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingFacility(true)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-dashed border-slate-300 dark:border-white/20 text-[#0A3161] dark:text-blue-300"
                    >
                      + Custom
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Description (optional)</label>
                  <textarea
                    rows={3}
                    value={data.description}
                    onChange={(e) => updateData({ description: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">How to Reach (optional)</label>
                  <textarea
                    rows={3}
                    value={data.howToReach}
                    onChange={(e) => updateData({ howToReach: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              {/* Media: Cover (optional), Proof of temple, Gallery (max 3) */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="h-10 px-3 rounded-xl border border-dashed border-slate-300 dark:border-white/20 flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer hover:border-[#FF5201]">
                    <Upload size={14} />
                    <span>{data.coverPhoto ? 'Change Cover Photo' : 'Cover Photo (optional)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) updateData({ coverPhoto: URL.createObjectURL(f) });
                      }}
                    />
                  </label>
                  <div>
                    <label className="h-10 px-3 rounded-xl border border-dashed border-slate-300 dark:border-white/20 flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer hover:border-[#0A3161]">
                      <Upload size={14} />
                      <span className="truncate">
                        {data.templeProofName || ((data.faith || 'hindu') === 'christian' ? 'Proof of church (PDF/JPG/PNG, max 5MB)' : (data.faith || 'hindu') === 'muslim' ? 'Proof of dargah / mosque (PDF/JPG/PNG, max 5MB)' : 'Proof of temple (PDF/JPG/PNG, max 5MB)')}
                      </span>
                      <input
                        type="file"
                        accept=".pdf,image/jpeg,image/png"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          if (f.size > 5 * 1024 * 1024) {
                            setErrors((p) => ({ ...p, trustRegNumber: 'Proof must be <= 5 MB' }));
                            return;
                          }
                          updateData({ templeProofName: f.name, templeProofSize: f.size });
                        }}
                      />
                    </label>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Listing stays &apos;Verification pending&apos; until reviewed.
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold">Gallery Photos (optional, {data.galleryPhotos.length}/3)</span>
                    {data.galleryPhotos.length < 3 && (
                      <label className="text-xs font-semibold text-[#FF5201] cursor-pointer hover:underline">
                        + Add Gallery Photos
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            const rem = Math.max(0, 3 - data.galleryPhotos.length);
                            updateData({
                              galleryPhotos: [
                                ...data.galleryPhotos,
                                ...files.slice(0, rem).map((f) => URL.createObjectURL(f)),
                              ],
                            });
                          }}
                        />
                      </label>
                    )}
                  </div>
                  {data.galleryPhotos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {data.galleryPhotos.map((src, idx) => (
                        <div key={idx} className="relative h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-white/10">
                          <img src={src} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => updateData({ galleryPhotos: data.galleryPhotos.filter((_, i) => i !== idx) })}
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#0A3161] dark:text-white">
                  {isPooja
                    ? ((data.faith || 'hindu') === 'christian' ? 'Step 2 — Prayer Packages & Offerings' : (data.faith || 'hindu') === 'muslim' ? 'Step 2 — Offering Packages & Dua' : 'Step 2 — Pooja Packages & Samagri')
                    : 'Step 2 — Ticket Types & Pricing'}
                </h2>
                {!isPooja && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextTier: DarshanTier = {
                        id: `tier-${Date.now()}`,
                        name: 'Special Entry',
                        price: 300,
                        maxDevotees: 4,
                        requiredIdTypes: ['Aadhaar'],
                        eligibilityNote: '',
                      };
                      updateData({ tiers: [...data.tiers, nextTier] });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#FF5201] text-white text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>Add Tier</span>
                  </button>
                )}
              </div>

              {isPooja && (
                <div className="p-4 rounded-2xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200/70 dark:border-orange-900/30 space-y-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-800 dark:text-white">
                      {(data.faith || 'hindu') === 'christian'
                        ? 'Add Prayer / Mass Type (Quick pick or Custom)'
                        : (data.faith || 'hindu') === 'muslim'
                        ? 'Add Offering / Dua Type (Quick pick or Custom)'
                        : 'Add Pooja Type (Quick pick or Custom)'}
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {((data.faith || 'hindu') === 'christian'
                        ? ['Mass Intention', 'Special Prayer Service', 'Blessing', 'Novena']
                        : (data.faith || 'hindu') === 'muslim'
                        ? ['Chadar Offering', 'Fatiha / Dua', 'Niyaz']
                        : ['Archana', 'Abhishekam', 'Homam', 'Sahasranamam', 'Navagraha Pooja', 'Ganapathi Homam']
                      ).map((pt) => {
                        const existing: any[] = Array.isArray((data as any).poojaItems) ? (data as any).poojaItems : [];
                        const already = existing.some((p) => p.name === pt);
                        return (
                          <button
                            key={pt}
                            type="button"
                            onClick={() => {
                              if (already) return;
                              const next = [
                                ...existing,
                                {
                                  id: `pooja-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                                  name: pt,
                                  price: 250,
                                  duration: '30 mins',
                                  timings: '07:00 - 08:00, 18:00 - 19:00',
                                  samagriMode: 'included',
                                  samagriItems: 'Flowers, Coconut, Fruits, Incense',
                                },
                              ];
                              updateData({ poojaItems: next, poojaType: pt } as any);
                            }}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                              already ? 'bg-[#ff6325] text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {already ? `✓ ${pt}` : `+ ${pt}`}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={customPoojaDraft}
                        onChange={(e) => setCustomPoojaDraft(e.target.value)}
                        placeholder="Custom pooja name (e.g. Ayushya Homam)"
                        className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-xs font-semibold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const name = customPoojaDraft.trim();
                          if (!name) return;
                          const existing: any[] = Array.isArray((data as any).poojaItems) ? (data as any).poojaItems : [];
                          const next = [
                            ...existing,
                            {
                              id: `pooja-${Date.now()}`,
                              name,
                              price: 500,
                              duration: '1 hr',
                              timings: '07:00 - 08:00',
                              samagriMode: 'included',
                              samagriItems: 'Flowers, Coconut, Ghee, Fruits',
                            },
                          ];
                          updateData({ poojaItems: next, poojaType: name } as any);
                          setCustomPoojaDraft('');
                        }}
                        className="px-4 h-9 rounded-xl bg-[#0A3161] text-white text-xs font-bold"
                      >
                        + Add Custom
                      </button>
                    </div>
                  </div>

                  {Array.isArray((data as any).poojaItems) && (data as any).poojaItems.length > 0 && (
                    <div className="space-y-3">
                      {(data as any).poojaItems.map((pItem: any, idx: number) => {
                        const updatePoojaItem = (patch: Record<string, any>) => {
                          const list = [...((data as any).poojaItems || [])];
                          list[idx] = { ...list[idx], ...patch };
                          updateData({ poojaItems: list } as any);
                        };
                        return (
                          <div key={pItem.id} className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-[#0A3161] dark:text-white">{pItem.name}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  const list = ((data as any).poojaItems || []).filter((_: any, i: number) => i !== idx);
                                  updateData({ poojaItems: list } as any);
                                }}
                                className="text-[11px] font-bold text-red-500 hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                  {pItem.samagriMode === 'optional' ? 'Base Price (Without Samagri ₹)' : 'Price (₹)'}
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  value={pItem.price}
                                  onChange={(e) => updatePoojaItem({ price: Number(e.target.value) || 0 })}
                                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Max Persons</label>
                                <input
                                  type="number"
                                  min={1}
                                  value={pItem.maxPersons ?? 4}
                                  onChange={(e) => updatePoojaItem({ maxPersons: Math.max(1, Number(e.target.value) || 1) })}
                                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Duration (Custom)</label>
                                <input
                                  type="text"
                                  value={pItem.duration || ''}
                                  onChange={(e) => updatePoojaItem({ duration: e.target.value })}
                                  placeholder="e.g. 45 mins, 1 hr 30 mins"
                                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold"
                                />
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {['15 mins', '30 mins', '1 hr', '2 hrs'].map((d) => (
                                    <button
                                      key={d}
                                      type="button"
                                      onClick={() => updatePoojaItem({ duration: d })}
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                                        pItem.duration === d
                                          ? 'bg-[#0A3161] text-white border-[#0A3161]'
                                          : 'bg-slate-50 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-white/10'
                                      }`}
                                    >
                                      {d}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Samagri</label>
                                <select
                                  value={pItem.samagriMode || 'included'}
                                  onChange={(e) => updatePoojaItem({ samagriMode: e.target.value })}
                                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold bg-white dark:bg-slate-800"
                                >
                                  <option value="included">Included by Temple</option>
                                  <option value="bring_own">Devotee Brings Own</option>
                                  <option value="optional">Optional (+ Extra ₹)</option>
                                </select>
                                {pItem.samagriMode === 'optional' && (
                                  <div className="mt-1.5">
                                    <input
                                      type="number"
                                      min={0}
                                      value={pItem.samagriPrice ?? 200}
                                      onChange={(e) => updatePoojaItem({ samagriPrice: Math.max(0, Number(e.target.value) || 0) })}
                                      placeholder="Samagri +₹"
                                      className="w-full h-7 px-2 rounded-lg border border-orange-200 dark:border-orange-900/40 bg-orange-50/50 dark:bg-orange-950/20 text-[11px] font-bold text-[#FF5201]"
                                    />
                                    <p className="text-[9px] text-slate-500 mt-0.5">
                                      Without: ₹{Number(pItem.price || 0)} • With: ₹{Number(pItem.price || 0) + Number(pItem.samagriPrice ?? 200)}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="block text-[10px] font-bold text-slate-500">Pooja Timings (Custom slots)</label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const existingSlots = String(pItem.timings || '')
                                        .split(',')
                                        .map((s) => s.trim())
                                        .filter(Boolean);
                                      updatePoojaItem({ timings: [...existingSlots, '09:00 - 10:00'].join(', ') });
                                    }}
                                    className="text-[10px] font-bold text-[#FF5201] hover:underline"
                                  >
                                    + Add Slot
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={pItem.timings}
                                  onChange={(e) => updatePoojaItem({ timings: e.target.value })}
                                  placeholder="e.g. 07:00 - 08:00, 18:00 - 19:00"
                                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Pooja Things / Samagri List</label>
                                <input
                                  type="text"
                                  value={pItem.samagriItems}
                                  onChange={(e) => updatePoojaItem({ samagriItems: e.target.value })}
                                  placeholder="e.g. Flowers, Coconut, Ghee, Fruits"
                                  className="w-full h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {!isPooja && (
                <>
                  {errors.tiers && <p className="text-xs text-rose-500">{errors.tiers}</p>}

                  <div className="space-y-3">
                    {data.tiers.map((tier, idx) => (
                  <div key={tier.id} className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0A3161] dark:text-blue-300">Tier #{idx + 1}</span>
                      {data.tiers.length > 1 && (
                        <button
                          type="button"
                          onClick={() => store.deleteTier(serviceId, tier.id)}
                          className="text-rose-500 hover:text-rose-600 p-1"
                          aria-label="Remove tier"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 items-center">
                      {((data.faith || 'hindu') === 'christian'
                        ? ['General Visit', 'Special Prayer', 'Senior Citizen']
                        : (data.faith || 'hindu') === 'muslim'
                        ? ['General Ziyarat', 'Senior Citizen']
                        : TIER_PRESETS
                      ).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            updateData({
                              tiers: data.tiers.map((t) =>
                                t.id === tier.id
                                  ? { ...t, name: preset, price: preset.includes('Free') ? 0 : t.price }
                                  : t
                              ),
                            })
                          }
                          className={chipClass(tier.name === preset)}
                        >
                          {preset}
                        </button>
                      ))}
                      {data.customTierTypes.map((preset) => (
                        <span key={preset} className={`${chipClass(tier.name === preset)} inline-flex items-center gap-1`}>
                          <button
                            type="button"
                            onClick={() =>
                              updateData({
                                tiers: data.tiers.map((t) => (t.id === tier.id ? { ...t, name: preset } : t)),
                              })
                            }
                          >
                            {preset}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateData({
                                customTierTypes: data.customTierTypes.filter((x) => x !== preset),
                                tiers: data.tiers.map((t) => (t.name === preset ? { ...t, name: '' } : t)),
                              })
                            }
                            aria-label={`Remove ${preset}`}
                          >
                            <X size={11} />
                          </button>
                        </span>
                      ))}
                      {customTierForId === tier.id ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            autoFocus
                            maxLength={30}
                            value={customTierDraft}
                            onChange={(e) => setCustomTierDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const v = customTierDraft.trim().slice(0, 30);
                                if (v) {
                                  const exists = [...TIER_PRESETS, ...data.customTierTypes].some(
                                    (x) => x.toLowerCase() === v.toLowerCase()
                                  );
                                  updateData({
                                    ...(exists ? {} : { customTierTypes: [...data.customTierTypes, v] }),
                                    tiers: data.tiers.map((t) => (t.id === tier.id ? { ...t, name: v } : t)),
                                  });
                                }
                                setCustomTierDraft('');
                                setCustomTierForId(null);
                              } else if (e.key === 'Escape') {
                                setCustomTierForId(null);
                              }
                            }}
                            placeholder="Custom tier..."
                            className="w-28 h-7 px-2 rounded-lg border border-[#0A3161] bg-white dark:bg-slate-900 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const v = customTierDraft.trim().slice(0, 30);
                              if (v) {
                                const exists = [...TIER_PRESETS, ...data.customTierTypes].some(
                                  (x) => x.toLowerCase() === v.toLowerCase()
                                );
                                updateData({
                                  ...(exists ? {} : { customTierTypes: [...data.customTierTypes, v] }),
                                  tiers: data.tiers.map((t) => (t.id === tier.id ? { ...t, name: v } : t)),
                                });
                              }
                              setCustomTierDraft('');
                              setCustomTierForId(null);
                            }}
                            className="h-7 px-2 rounded-lg bg-[#0A3161] text-white text-xs font-semibold"
                          >
                            ✓ Add
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCustomTierForId(tier.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-dashed border-slate-300 dark:border-white/20 text-[#0A3161] dark:text-blue-300"
                        >
                          + Custom
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Ticket Name</label>
                        <input
                          type="text"
                          value={tier.name}
                          onChange={(e) =>
                            updateData({
                              tiers: data.tiers.map((t) => (t.id === tier.id ? { ...t, name: e.target.value } : t)),
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                      {data.ticketMode !== 'info_only' && (
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Price (₹, 0 allowed)</label>
                          <input
                            type="number"
                            min={0}
                            value={tier.price}
                            onChange={(e) =>
                              updateData({
                                tiers: data.tiers.map((t) =>
                                  t.id === tier.id ? { ...t, price: Math.max(0, Number(e.target.value) || 0) } : t
                                ),
                              })
                            }
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Max persons per ticket</label>
                        <input
                          type="number"
                          min={1}
                          value={tier.maxDevotees}
                          onChange={(e) =>
                            updateData({
                              tiers: data.tiers.map((t) =>
                                t.id === tier.id ? { ...t, maxDevotees: Math.max(1, Number(e.target.value) || 1) } : t
                              ),
                            })
                          }
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                  </div>
                </>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0A3161] dark:text-white">
                  Step 3 — Timings & Capacity
                </h2>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Booking type:</span>
                  {(['slots', 'walkin'] as const).map((bm) => {
                    const isSelected = data.bookingMode === bm || data.bookingMode === 'both';
                    return (
                      <button
                        key={bm}
                        type="button"
                        onClick={() => {
                          const hasSlots = data.bookingMode === 'slots' || data.bookingMode === 'both';
                          const hasWalkin = data.bookingMode === 'walkin' || data.bookingMode === 'both';
                          if (bm === 'slots') {
                            if (hasSlots && hasWalkin) updateData({ bookingMode: 'walkin' });
                            else if (!hasSlots) updateData({ bookingMode: 'both' });
                          } else {
                            if (hasWalkin && hasSlots) updateData({ bookingMode: 'slots' });
                            else if (!hasWalkin) updateData({ bookingMode: 'both' });
                          }
                        }}
                        className={chipClass(isSelected)}
                      >
                        {bm === 'slots' ? 'Slot booking' : 'Walk-in'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="text-xs text-slate-500">
                <strong>Open days:</strong> {openDays.length > 0 ? openDays.join(', ') : 'None selected'}
              </div>

              {data.ticketMode === 'special_tickets' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        {isPooja ? 'Max Pooja Bookings per day (optional)' : 'Max people per day (optional)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={data.maxPeoplePerDay ?? ''}
                        onChange={(e) =>
                          updateData({
                            maxPeoplePerDay: e.target.value === '' ? undefined : Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        placeholder="Unlimited"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Booking opens (days in advance)</label>
                      <input
                        type="number"
                        min={0}
                        value={data.bookingWindowDays}
                        onChange={(e) => updateData({ bookingWindowDays: Math.max(0, Number(e.target.value) || 0) })}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                      />
                    </div>
                    {!data.useTimeSlots && (
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          {isPooja ? 'Booking cutoff (mins before pooja)' : 'Booking closes (mins before closing)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={data.bookingClosesMinsBefore}
                          onChange={(e) => updateData({ bookingClosesMinsBefore: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {isPooja
                      ? ((data.faith || 'hindu') === 'christian' ? 'Reporting / Parish Counter *' : (data.faith || 'hindu') === 'muslim' ? 'Reporting / Offering Counter *' : 'Reporting / Pooja Counter *')
                      : 'Show ticket at *'}
                    </label>
                    <input
                      type="text"
                      value={data.showTicketAt}
                      onChange={(e) => updateData({ showTicketAt: e.target.value })}
                      placeholder={isPooja ? 'e.g. Pooja Counter, Main Mandapam, Temple Office' : 'e.g. Special queue entrance, North Gate'}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                    />
                    {errors.showTicketAt && <p className="text-xs text-rose-500 mt-1">{errors.showTicketAt}</p>}
                  </div>

                  {!isPooja && (
                    <label className="flex items-center gap-2 text-xs font-semibold pt-1">
                      <input
                        type="checkbox"
                        checked={data.useTimeSlots}
                        onChange={(e) => updateData({ useTimeSlots: e.target.checked })}
                        className="accent-[#FF5201]"
                      />
                      <span>Use time slots (optional)</span>
                    </label>
                  )}

                  {data.useTimeSlots && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Slot length (mins)</label>
                          <div className="flex gap-1.5">
                            {[15, 30, 60].map((len) => (
                              <button
                                key={len}
                                type="button"
                                onClick={() => updateData({ slotLengthMins: len })}
                                className={chipClass((data.slotLengthMins || 60) === len)}
                              >
                                {len}m
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">People per slot *</label>
                          <input
                            type="number"
                            min={1}
                            value={data.peoplePerSlot}
                            onChange={(e) => updateData({ peoplePerSlot: Math.max(1, Number(e.target.value) || 1) })}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                          {errors.peoplePerSlot && <p className="text-xs text-rose-500 mt-1">{errors.peoplePerSlot}</p>}
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Cutoff (minutes before slot)</label>
                          <input
                            type="number"
                            min={0}
                            value={data.cutoffMins}
                            onChange={(e) => updateData({ cutoffMins: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Reporting buffer (mins)</label>
                          <input
                            type="number"
                            min={0}
                            value={data.reportingBufferMins}
                            onChange={(e) => updateData({ reportingBufferMins: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                      </div>

                      <div className="text-xs font-medium text-[#0A3161] dark:text-blue-300">
                        {data.sharedSlots.length > 0 && firstSlot && lastSlot
                          ? `Creates ${data.sharedSlots.length} slots per open day (e.g. ${firstSlot.start}–${firstSlot.end} ... ${lastSlot.start}–${lastSlot.end})`
                          : 'No slots generated — check Step 1 sessions.'}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {(data.bookingMode === 'walkin' || data.bookingMode === 'both') && (
                <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-1.5 text-xs">
                  <div className="font-bold text-amber-800 dark:text-amber-300">
                    Walk-in Darshan Enabled
                  </div>
                  <p className="text-amber-700 dark:text-amber-200/80">
                    Devotees can visit directly during your Step 1 sessions (
                    {data.sessions.map((s) => `${s.start}–${s.end}`).join(', ')}) without pre-booking a time slot.
                  </p>
                </div>
              )}

              {/* Special Dates (Closed | Different timing) */}
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Special Dates</span>
                  <button
                    type="button"
                    onClick={() => {
                      const item: SpecialDateEntry = {
                        id: `sd-${Date.now()}`,
                        dateFrom: '',
                        dateTo: '',
                        name: '',
                        type: '',
                        notice: '',
                      };
                      updateData({ specialDates: [...data.specialDates, item] });
                    }}
                    className="text-xs font-semibold text-[#0A3161] dark:text-blue-300 hover:underline"
                  >
                    + Add Special Date
                  </button>
                </div>
                {errors.specialDates && <p className="text-xs text-rose-500">{errors.specialDates}</p>}
                {data.specialDates.length === 0 ? (
                  <p className="text-xs text-slate-400">No special dates yet.</p>
                ) : (
                  data.specialDates.map((sd) => (
                    <div key={sd.id} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/40 space-y-2 text-xs">
                      <div className="flex flex-wrap items-end gap-2">
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">From date</label>
                          <input
                            type="date"
                            min={todayStr}
                            value={sd.dateFrom}
                            onChange={(e) =>
                              updateData({
                                specialDates: data.specialDates.map((x) =>
                                  x.id === sd.id ? { ...x, dateFrom: e.target.value } : x
                                ),
                              })
                            }
                            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] text-slate-500 mb-0.5">To date (optional)</label>
                          <input
                            type="date"
                            min={sd.dateFrom || todayStr}
                            value={sd.dateTo}
                            onChange={(e) =>
                              updateData({
                                specialDates: data.specialDates.map((x) =>
                                  x.id === sd.id ? { ...x, dateTo: e.target.value } : x
                                ),
                              })
                            }
                            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                          />
                        </div>
                        <input
                          type="text"
                          value={sd.name}
                          onChange={(e) =>
                            updateData({
                              specialDates: data.specialDates.map((x) =>
                                x.id === sd.id ? { ...x, name: e.target.value } : x
                              ),
                            })
                          }
                          placeholder="Festival / Event name"
                          className="flex-1 min-w-[120px] h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => updateData({ specialDates: data.specialDates.filter((x) => x.id !== sd.id) })}
                          className="text-rose-500 p-1"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div className="flex gap-1.5">
                        {(['Closed', 'Special Timing'] as const).map((tp) => (
                          <button
                            key={tp}
                            type="button"
                            onClick={() =>
                              updateData({
                                specialDates: data.specialDates.map((x) =>
                                  x.id === sd.id
                                    ? {
                                        ...x,
                                        type: tp,
                                        customSessions:
                                          tp === 'Special Timing'
                                            ? x.customSessions?.length
                                              ? x.customSessions
                                              : [{ id: `sp-${Date.now()}`, name: 'Special', start: '06:00', end: '12:00' }]
                                            : undefined,
                                      }
                                    : x
                                ),
                              })
                            }
                            className={chipClass(sd.type === tp)}
                          >
                            {tp === 'Special Timing' ? 'Different timing' : tp}
                          </button>
                        ))}
                      </div>

                      {sd.type === 'Special Timing' && sd.customSessions?.[0] && (
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-500">Timing:</span>
                          <input
                            type="text"
                            value={sd.customSessions[0].start}
                            onChange={(e) => {
                              const start = e.target.value;
                              const end = sd.customSessions![0].end;
                              const ses = [{ ...sd.customSessions![0], start }];
                              const slots = autoGenerateSlots({
                                sessions: ses,
                                durationMins: data.slotLengthMins || 60,
                                gapMins: 0,
                                defaultQuota: data.peoplePerSlot || 50,
                                tiers: data.tiers,
                              });
                              updateData({
                                specialDates: data.specialDates.map((x) =>
                                  x.id === sd.id ? { ...x, customSessions: ses, customSlots: slots } : x
                                ),
                              });
                            }}
                            className="w-20 h-7 px-2 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                          />
                          <span>to</span>
                          <input
                            type="text"
                            value={sd.customSessions[0].end}
                            onChange={(e) => {
                              const end = e.target.value;
                              const ses = [{ ...sd.customSessions![0], end }];
                              const slots = autoGenerateSlots({
                                sessions: ses,
                                durationMins: data.slotLengthMins || 60,
                                gapMins: 0,
                                defaultQuota: data.peoplePerSlot || 50,
                                tiers: data.tiers,
                              });
                              updateData({
                                specialDates: data.specialDates.map((x) =>
                                  x.id === sd.id ? { ...x, customSessions: ses, customSlots: slots } : x
                                ),
                              });
                            }}
                            className="w-20 h-7 px-2 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                          />
                        </div>
                      )}

                      <input
                        type="text"
                        value={sd.notice}
                        onChange={(e) =>
                          updateData({
                            specialDates: data.specialDates.map((x) =>
                              x.id === sd.id ? { ...x, notice: e.target.value } : x
                            ),
                          })
                        }
                        placeholder="Notice message (optional)"
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                      />
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-[#0A3161] dark:text-white">
                Step 3 — Rules, Add-ons & Payment
              </h2>

              {data.ticketMode === 'special_tickets' && (
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {isPooja
                      ? ((data.faith || 'hindu') === 'christian' ? 'Reporting / Parish Counter *' : (data.faith || 'hindu') === 'muslim' ? 'Reporting / Offering Counter *' : 'Reporting / Pooja Counter *')
                      : 'Show ticket at *'}
                  </label>
                  <input
                    type="text"
                    value={data.showTicketAt}
                    onChange={(e) => updateData({ showTicketAt: e.target.value })}
                    placeholder={isPooja ? 'e.g. Pooja Counter, Main Mandapam, Temple Office' : 'e.g. Special queue entrance, North Gate'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  {errors.showTicketAt && <p className="text-xs text-rose-500 mt-1">{errors.showTicketAt}</p>}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={data.mandatoryIdProof}
                  onChange={(e) => updateData({ mandatoryIdProof: e.target.checked })}
                  className="accent-[#FF5201]"
                />
                <span>Mandatory Original ID Proof at Entry</span>
              </label>

              {isPooja && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 space-y-2.5">
                  <label className="block text-xs font-semibold">
                    {(data.faith || 'hindu') === 'christian'
                      ? 'Blessed Item / Card Delivery Options (Customer Dropdown)'
                      : (data.faith || 'hindu') === 'muslim'
                      ? 'Tabarruk / Offering Delivery Options (Customer Dropdown)'
                      : 'Prasadam Delivery / Collection Options (Customer Dropdown)'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(
                      new Set([
                        'Collect at Temple',
                        'Collect at Mandapam / Venue',
                        'Prasadam Courier',
                        ...(Array.isArray((data as any).prasadamOptions) ? (data as any).prasadamOptions : []),
                      ])
                    ).map((opt: string) => {
                      const opts: string[] = Array.isArray((data as any).prasadamOptions) && (data as any).prasadamOptions.length > 0
                        ? (data as any).prasadamOptions
                        : ['Collect at Temple'];
                      const active = opts.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            const next = active ? opts.filter((o) => o !== opt) : [...opts, opt];
                            updateData({ prasadamOptions: next.length > 0 ? next : ['Collect at Temple'] } as any);
                          }}
                          className={`${chipClass(active)} inline-flex items-center gap-1.5`}
                        >
                          <span>{active ? `✓ ${opt}` : `+ ${opt}`}</span>
                          {active && !['Collect at Temple', 'Collect at Mandapam / Venue', 'Prasadam Courier'].includes(opt) && (
                            <span
                              role="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const next = opts.filter((o) => o !== opt);
                                updateData({ prasadamOptions: next.length > 0 ? next : ['Collect at Temple'] } as any);
                              }}
                              className="ml-0.5 text-white/80 hover:text-white font-black leading-none"
                            >
                              ×
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <input
                      id="custom-prasadam-opt-input"
                      type="text"
                      placeholder="Custom option (e.g. Home Delivery, Office Pickup)"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const val = (e.currentTarget.value || '').trim();
                          if (!val) return;
                          const opts: string[] = Array.isArray((data as any).prasadamOptions) && (data as any).prasadamOptions.length > 0
                            ? (data as any).prasadamOptions
                            : ['Collect at Temple'];
                          if (!opts.includes(val)) {
                            updateData({ prasadamOptions: [...opts, val] } as any);
                          }
                          e.currentTarget.value = '';
                        }
                      }}
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('custom-prasadam-opt-input') as HTMLInputElement | null;
                        const val = (el?.value || '').trim();
                        if (!val) return;
                        const opts: string[] = Array.isArray((data as any).prasadamOptions) && (data as any).prasadamOptions.length > 0
                          ? (data as any).prasadamOptions
                          : ['Collect at Temple'];
                        if (!opts.includes(val)) {
                          updateData({ prasadamOptions: [...opts, val] } as any);
                        }
                        if (el) el.value = '';
                      }}
                      className="px-3 h-8 rounded-lg bg-[#0A3161] text-white text-xs font-bold shrink-0"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1">Dress Code</label>
                <input
                  type="text"
                  value={data.dressCodeMen}
                  onChange={(e) => updateData({ dressCodeMen: e.target.value })}
                  placeholder="e.g. Modest / Traditional attire"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              {/* Temple Facilities & Free/Paid Info (Custom) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 space-y-2.5">
                <label className="block text-xs font-semibold">Facilities & Free/Paid Info (Quick pick or Custom)</label>
                <div className="flex flex-wrap gap-1.5">
                  {((data.faith || 'hindu') === 'christian'
                    ? ['Candle Counter', 'Souvenir / Rosary Shop', 'Footwear Stand', 'Drinking Water']
                    : (data.faith || 'hindu') === 'muslim'
                    ? ['Footwear Stand', 'Wudu / Ablution Area', 'Free Food / Niyaz', 'Drinking Water']
                    : ['Annadhanam', 'Footwear / Slipper Stand', 'Prasadam Counter', 'Drinking Water']
                  ).map((preset) => {
                    const list: any[] = Array.isArray((data as any).templeInfoItems) ? (data as any).templeInfoItems : [];
                    const exists = list.some((x) => x.name === preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          if (exists) return;
                          const next = [...list, { id: `info-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, name: preset, feeType: 'free', price: 0, note: '' }];
                          updateData({ templeInfoItems: next } as any);
                        }}
                        className={chipClass(exists)}
                      >
                        {exists ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    id="custom-temple-info-input"
                    type="text"
                    placeholder="Custom facility (e.g. Shoe Stand, Wheel Chair, Tonsure)"
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('custom-temple-info-input') as HTMLInputElement | null;
                      const val = (el?.value || '').trim();
                      if (!val) return;
                      const list: any[] = Array.isArray((data as any).templeInfoItems) ? (data as any).templeInfoItems : [];
                      if (!list.some((x) => x.name.toLowerCase() === val.toLowerCase())) {
                        updateData({ templeInfoItems: [...list, { id: `info-${Date.now()}`, name: val, feeType: 'free', price: 0, note: '' }] } as any);
                      }
                      if (el) el.value = '';
                    }}
                    className="px-3 h-8 rounded-lg bg-[#0A3161] text-white text-xs font-bold shrink-0"
                  >
                    + Add
                  </button>
                </div>
                {Array.isArray((data as any).templeInfoItems) && (data as any).templeInfoItems.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {(data as any).templeInfoItems.map((item: any, idx: number) => {
                      const updateItem = (patch: Record<string, any>) => {
                        const next = [...((data as any).templeInfoItems || [])];
                        next[idx] = { ...next[idx], ...patch };
                        updateData({ templeInfoItems: next } as any);
                      };
                      return (
                        <div key={item.id} className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#0A3161] dark:text-white">{item.name}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const next = ((data as any).templeInfoItems || []).filter((_: any, i: number) => i !== idx);
                                updateData({ templeInfoItems: next } as any);
                              }}
                              className="text-[11px] font-bold text-rose-500 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={item.feeType || 'free'}
                              onChange={(e) => updateItem({ feeType: e.target.value })}
                              className="h-7 px-2 rounded-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold"
                            >
                              <option value="free">Free</option>
                              <option value="paid">Paid (₹)</option>
                            </select>
                            {item.feeType === 'paid' && (
                              <input
                                type="number"
                                min={0}
                                value={item.price ?? 0}
                                onChange={(e) => updateItem({ price: Math.max(0, Number(e.target.value) || 0) })}
                                placeholder="₹"
                                className="w-20 h-7 px-2 rounded-md border border-slate-200 dark:border-white/10 text-[11px] font-semibold"
                              />
                            )}
                            <input
                              type="text"
                              value={item.timing || ''}
                              onChange={(e) => updateItem({ timing: e.target.value })}
                              placeholder="Timing (e.g. 12:00–14:30)"
                              className="w-36 h-7 px-2 rounded-md border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                            <input
                              type="text"
                              value={item.place || ''}
                              onChange={(e) => updateItem({ place: e.target.value })}
                              placeholder="Place (e.g. East Gate)"
                              className="flex-1 min-w-[120px] h-7 px-2 rounded-md border border-slate-200 dark:border-white/10 text-[11px]"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Temple Restrictions (Custom) */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/10 space-y-2.5">
                <label className="block text-xs font-semibold">Restrictions & Rules (Quick pick or Custom)</label>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Set([
                      ...((data.faith || 'hindu') === 'christian'
                        ? ['No Photography during Mass', 'Silence Inside', 'Modest Attire', 'No Outside Food']
                        : (data.faith || 'hindu') === 'muslim'
                        ? ['Head Covering', 'Modest Attire', 'Footwear Outside', 'No Photography', "Separate Women's Entry"]
                        : ['No Mobile Phones', 'No Camera / Photography', 'No Leather Items', 'Footwear Outside']),
                      ...(Array.isArray((data as any).restrictions) ? (data as any).restrictions : []),
                    ])
                  ).map((r: string) => {
                    const list: string[] = Array.isArray((data as any).restrictions) ? (data as any).restrictions : [];
                    const active = list.includes(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          const next = active ? list.filter((x) => x !== r) : [...list, r];
                          updateData({ restrictions: next } as any);
                        }}
                        className={`${chipClass(active)} inline-flex items-center gap-1`}
                      >
                        <span>{active ? `✓ ${r}` : `+ ${r}`}</span>
                        {active && !['No Mobile Phones', 'No Camera / Photography', 'No Leather Items', 'Footwear Outside'].includes(r) && (
                          <span
                            role="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateData({ restrictions: list.filter((x) => x !== r) } as any);
                            }}
                            className="ml-0.5 text-white/80 hover:text-white font-black leading-none"
                          >
                            ×
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    id="custom-restriction-input"
                    type="text"
                    placeholder="Custom restriction (e.g. No Shorts, Men Shirtless inside Sanctum)"
                    className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('custom-restriction-input') as HTMLInputElement | null;
                      const val = (el?.value || '').trim();
                      if (!val) return;
                      const list: string[] = Array.isArray((data as any).restrictions) ? (data as any).restrictions : [];
                      if (!list.includes(val)) {
                        updateData({ restrictions: [...list, val] } as any);
                      }
                      if (el) el.value = '';
                    }}
                    className="px-3 h-8 rounded-lg bg-[#0A3161] text-white text-xs font-bold shrink-0"
                  >
                    + Add
                  </button>
                </div>
              </div>

              {data.ticketMode !== 'info_only' && (
                <>
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0A3161] dark:text-white block">
                      OPTIONAL ADD-ONS
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {(data.faith || 'hindu') === 'christian'
                        ? 'Candle, Flowers, Mass Card, Wheelchair'
                        : (data.faith || 'hindu') === 'muslim'
                        ? 'Chadar, Rose Flowers, Attar, Tabarruk Packet'
                        : 'Prasadam / Laddu, Cloakroom Locker, Wheelchair, Pooja Thali'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {((data.faith || 'hindu') === 'christian'
                      ? ['Candle', 'Flowers', 'Mass Card']
                      : (data.faith || 'hindu') === 'muslim'
                      ? ['Chadar', 'Rose Flowers', 'Attar', 'Tabarruk Packet']
                      : ['Prasadam / Laddu', 'Cloakroom Locker']
                    ).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          const next: DarshanAddon = {
                            id: `ad-${Date.now()}`,
                            name: preset,
                            price: preset.includes('Laddu') ? 100 : 30,
                            stockLimit: 5,
                            stockMode: preset.includes('Locker') ? 'reusable' : 'consumable',
                          };
                          updateData({ addons: [...data.addons, next] });
                        }}
                        className="text-xs font-semibold text-[#FF5201] hover:underline"
                      >
                        + {preset}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const next: DarshanAddon = {
                          id: `ad-${Date.now()}`,
                          name: '',
                          price: 0,
                          stockLimit: 5,
                          stockMode: 'reusable',
                        };
                        updateData({ addons: [...data.addons, next] });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#FF5201] text-white text-xs font-semibold hover:bg-[#e04800]"
                    >
                      + Add Add-on
                    </button>
                  </div>
                </div>
                {data.addons.map((ad) => {
                  const mode = ad.stockMode || 'reusable';
                  return (
                    <div
                      key={ad.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={ad.name}
                          onChange={(e) =>
                            updateData({
                              addons: data.addons.map((x) => (x.id === ad.id ? { ...x, name: e.target.value } : x)),
                            })
                          }
                          placeholder="Add-on name (e.g. Prasadam Box)"
                          className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 font-medium"
                        />
                        <div className="flex items-center h-9 px-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900">
                          <span className="text-slate-400 mr-1">₹</span>
                          <input
                            type="number"
                            min={0}
                            value={ad.price}
                            onChange={(e) =>
                              updateData({
                                addons: data.addons.map((x) =>
                                  x.id === ad.id ? { ...x, price: Math.max(0, Number(e.target.value) || 0) } : x
                                ),
                              })
                            }
                            className="w-16 bg-transparent focus:outline-none font-semibold"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => updateData({ addons: data.addons.filter((x) => x.id !== ad.id) })}
                          aria-label="Remove add-on"
                          className="h-9 w-9 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-500 flex items-center justify-center hover:bg-rose-100"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-white/10">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                            STOCK MODE:
                          </span>
                          {(
                            [
                              { id: 'reusable', label: 'Reusable (Slot Lock)' },
                              { id: 'consumable', label: 'Consumable (Stock)' },
                              { id: 'unlimited', label: 'Unlimited' },
                            ] as const
                          ).map((sm) => (
                            <button
                              key={sm.id}
                              type="button"
                              onClick={() =>
                                updateData({
                                  addons: data.addons.map((x) =>
                                    x.id === ad.id ? { ...x, stockMode: sm.id } : x
                                  ),
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border ${
                                mode === sm.id
                                  ? 'bg-[#0A3161]/10 border-[#0A3161] text-[#0A3161] dark:text-blue-300 font-semibold'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              {sm.label}
                            </button>
                          ))}
                        </div>

                        {mode !== 'unlimited' && (
                          <div className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-[11px]">
                            <span className="text-slate-400">Max Limit:</span>
                            <input
                              type="number"
                              min={1}
                              value={ad.stockLimit}
                              onChange={(e) =>
                                updateData({
                                  addons: data.addons.map((x) =>
                                    x.id === ad.id ? { ...x, stockLimit: Math.max(1, Number(e.target.value) || 1) } : x
                                  ),
                                })
                              }
                              className="w-12 bg-transparent font-semibold text-center focus:outline-none"
                            />
                            <span className="text-slate-400">units</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Cancellation Policy</label>
                  <div className="flex gap-1.5">
                    {(['Refundable', 'Partial', 'Non-refundable'] as const).map((pol) => (
                      <button
                        key={pol}
                        type="button"
                        onClick={() => updateData({ cancellationPolicy: pol })}
                        className={chipClass(data.cancellationPolicy === pol)}
                      >
                        {pol}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={data.nameChangeAllowed}
                  onChange={(e) => updateData({ nameChangeAllowed: e.target.checked })}
                  className="accent-[#FF5201]"
                />
                <span>Allow devotee name change after booking</span>
              </label>
                </>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => step > 1 && setStep(step === 4 ? 2 : step - 1)}
              disabled={step === 1}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2 rounded-xl bg-[#0A3161] hover:bg-[#072448] text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <span>Next Step</span>
                <ChevronRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="px-5 py-2 rounded-xl bg-[#FF5201] hover:bg-[#e04800] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ShieldCheck size={14} />
                <span>Submit for Approval</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Live Customer Preview */}
        <div className="lg:col-span-4 space-y-3 lg:sticky lg:top-20">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Sparkles size={13} className="text-[#FF5201]" />
            <span>Live Customer Preview</span>
          </div>

          <div className="rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm">
            <div className="h-40 bg-gradient-to-br from-[#0A3161] to-[#1a4b8c] relative flex items-center justify-center">
              {data.coverPhoto ? (
                <img src={data.coverPhoto} alt="Temple cover" className="w-full h-full object-cover" />
              ) : (
                <span className="text-white/70 text-xs font-medium">Cover Photo</span>
              )}
              <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#FF5201] text-white text-xs font-bold shadow-xs">
                {isPooja
                  ? Array.isArray((data as any).poojaItems) && (data as any).poojaItems.length > 0
                    ? `Pooja from ₹${Math.min(...(data as any).poojaItems.map((p: any) => Number(p.price) || 0)).toLocaleString('en-IN')}`
                    : 'Add a pooja package'
                  : minPrice === null
                  ? 'Add a ticket type'
                  : minPrice === 0
                  ? 'Free Darshan'
                  : `Special ticket from ₹${minPrice.toLocaleString('en-IN')}`}
              </span>
              {!hasTrustNumber && (
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-amber-400 text-[#0A3161] text-[10px] font-bold">
                  Verification pending
                </span>
              )}
            </div>

            <div className="p-4 space-y-2.5">
              <div>
                <h3 className="text-base font-bold text-[#0A3161] dark:text-white truncate">
                  {data.templeName || 'Temple Name'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {data.mainDeity || 'Main Deity'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="text-[#FF5201]" />
                  {data.city || 'City'}
                </span>
                {data.sessions[0] && (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} className="text-[#0A3161] dark:text-blue-300" />
                    {data.sessions.map((s) => `${s.start}–${s.end}`).join(', ')}
                  </span>
                )}
              </div>

              {closedDays.length > 0 && (
                <p className="text-[11px] text-rose-500 font-medium">
                  Closed on {closedDays.join(', ')}
                </p>
              )}

              {(data.ticketMode === 'info_only' || data.useTimeSlots) && (
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    data.ticketMode === 'info_only'
                      ? 'bg-amber-500/10 text-amber-600'
                      : nextSlotInfo
                      ? 'bg-emerald-500/10 text-emerald-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <CalendarIcon size={11} />
                  <span>
                    {data.ticketMode === 'info_only'
                      ? 'Info only (walk-in)'
                      : !hasTiers
                      ? 'Add a ticket type'
                      : nextSlotInfo
                      ? `Next Slot: ${nextSlotInfo.label}`
                      : 'No slots available'}
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500">
                <span>
                  {isPooja
                    ? Array.isArray((data as any).poojaItems) && (data as any).poojaItems.length > 0
                      ? `${(data as any).poojaItems.length} Pooja Package(s)`
                      : 'Add a pooja package'
                    : hasTiers
                    ? `${data.tiers.length} Darshan Tier(s)`
                    : 'Add a darshan tier'}
                </span>
                <span className="font-semibold text-[#0A3161] dark:text-blue-300">
                  {data.paymentMode === 'full'
                    ? 'Full Pay'
                    : data.paymentMode === 'advance_30'
                    ? '30% Advance'
                    : data.paymentMode === 'venue'
                    ? 'Pay at Venue'
                    : 'Select payment mode'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
