'use client';

import React, { useState } from 'react';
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
  Copy,
  Wand2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import {
  useDarshanFormStore,
  step1Schema,
  step2Schema,
  step4Schema,
  DarshanAddon,
} from '@/lib/darshanFormStore';
import {
  WEEKDAYS,
  Weekday,
  DarshanSession,
  DarshanTier,
  DarshanTimeSlot,
  SpecialDateEntry,
  toMins,
  minsToTime,
  toDateStr,
  getNextAvailableSlot,
  autoGenerateSlots,
  validateStep3,
  slotFitsInSessions,
} from '@/lib/darshanSchedule';

const STEPS = [
  { num: 1, label: 'Temple Overview & Media' },
  { num: 2, label: 'Darshan Tiers & Pricing' },
  { num: 3, label: 'Slots, Quota & Dates' },
  { num: 4, label: 'Rules, Add-ons & Policies' },
];

const FACILITIES = ['Parking', 'Drinking Water', 'Medical', 'Wheelchair Ramp', 'Cloakroom'];
const ID_TYPES = ['Aadhaar', 'Passport', 'Voter ID', 'Driving License'];
const TIER_PRESETS = ['Sarva / Free', 'Special Entry', 'VIP / Break', 'Senior Citizen', 'NRI / Foreign', 'Infant'];

function createNextSession(existing: DarshanSession[]): DarshanSession {
  if (existing.length === 0) {
    return { id: `ses-${Date.now()}`, name: 'Morning Darshan', start: '06:00', end: '12:00' };
  }
  const last = existing[existing.length - 1];
  const startM = toMins(last.end);
  const endM = Math.min(23 * 60 + 59, startM + 240);
  return {
    id: `ses-${Date.now()}`,
    name: `Session ${existing.length + 1}`,
    start: minsToTime(startM),
    end: minsToTime(endM),
  };
}

function createNextSlot(existing: DarshanTimeSlot[]): DarshanTimeSlot {
  if (existing.length === 0) {
    return { id: `s-${Date.now()}`, start: '06:00', end: '07:00', quotaByTier: {}, disabledTiers: [] };
  }
  const last = existing[existing.length - 1];
  const dur = Math.max(15, toMins(last.end) - toMins(last.start) || 60);
  const startMins = toMins(last.end);
  const endMins = Math.min(23 * 60 + 59, startMins + dur);
  return {
    id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    start: minsToTime(startMins),
    end: minsToTime(endMins),
    quotaByTier: {},
    disabledTiers: [],
  };
}

export default function TempleDarshanListingForm({ serviceId = 'default' }: { serviceId?: string }) {
  const store = useDarshanFormStore();
  const entry = store.getEntry(serviceId);
  const { step, data, submittedStatus } = entry;

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeDay, setActiveDay] = useState<Weekday>('Mon');
  const [locating, setLocating] = useState(false);

  // Custom chip inputs
  const [addingFacility, setAddingFacility] = useState(false);
  const [facilityDraft, setFacilityDraft] = useState('');
  const [customTierForId, setCustomTierForId] = useState<string | null>(null);
  const [customTierDraft, setCustomTierDraft] = useState('');
  const [addingIdForTier, setAddingIdForTier] = useState<string | null>(null);
  const [customIdDraft, setCustomIdDraft] = useState('');

  // Copy day & Auto-generate modal
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyTargets, setCopyTargets] = useState<Weekday[]>([]);
  const [autoGenOpen, setAutoGenOpen] = useState(false);
  const [autoGenDur, setAutoGenDur] = useState(60);
  const [autoGenGap, setAutoGenGap] = useState(0);
  const [autoGenQuota, setAutoGenQuota] = useState(50);
  const [autoGenScope, setAutoGenScope] = useState<'day' | 'all'>('day');
  const [autoGenSessionIds, setAutoGenSessionIds] = useState<string[]>([]);

  const todayStr = toDateStr(new Date());
  const updateData = (patch: Partial<typeof data>) => store.updateData(serviceId, patch);
  const setStep = (next: number) => store.setStep(serviceId, next);

  const scheduleState = {
    sessions: data.sessions,
    openPastMidnight: data.openPastMidnight,
    weeklySchedule: data.weeklySchedule,
    tiers: data.tiers,
    slotMode: data.slotMode,
    sharedSlots: data.sharedSlots,
    weeklySlots: data.weeklySlots,
    reportingBufferMins: data.reportingBufferMins,
    entryGate: data.entryGate,
    bookingWindowDays: data.bookingWindowDays,
    cutoffHours: data.cutoffHours,
    specialDates: data.specialDates,
  };

  const validateCurrentStep = (): boolean => {
    if (step === 3) {
      const s3Errors = validateStep3(scheduleState);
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

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (step < 4) setStep(step + 1);
  };

  const handleStepClick = (targetStep: number) => {
    if (targetStep < step) {
      setErrors({});
      setStep(targetStep);
    } else if (targetStep === step + 1) {
      if (validateCurrentStep()) setStep(targetStep);
    }
  };

  const handleSubmit = () => {
    if (!validateCurrentStep()) return;
    store.submitForm(serviceId);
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

  // Custom chip helpers
  const commitCustomFacility = () => {
    const val = facilityDraft.trim().slice(0, 30);
    if (val) {
      const exists = [...FACILITIES, ...data.customFacilities].some(
        (x) => x.toLowerCase() === val.toLowerCase()
      );
      if (!exists) {
        updateData({
          customFacilities: [...data.customFacilities, val],
          facilities: [...data.facilities, val],
        });
      }
    }
    setFacilityDraft('');
    setAddingFacility(false);
  };

  const commitCustomTierType = (tierId: string) => {
    const val = customTierDraft.trim().slice(0, 30);
    if (val) {
      const exists = [...TIER_PRESETS, ...data.customTierTypes].some(
        (x) => x.toLowerCase() === val.toLowerCase()
      );
      updateData({
        ...(exists ? {} : { customTierTypes: [...data.customTierTypes, val] }),
        tiers: data.tiers.map((t) => (t.id === tierId ? { ...t, name: val } : t)),
      });
    }
    setCustomTierDraft('');
    setCustomTierForId(null);
  };

  const commitCustomIdType = (tierId: string) => {
    const val = customIdDraft.trim().slice(0, 30);
    if (val) {
      const exists = [...ID_TYPES, ...data.customIdTypes].some(
        (x) => x.toLowerCase() === val.toLowerCase()
      );
      if (!exists) {
        updateData({
          customIdTypes: [...data.customIdTypes, val],
          tiers: data.tiers.map((t) =>
            t.id === tierId ? { ...t, requiredIdTypes: [...t.requiredIdTypes, val] } : t
          ),
        });
      }
    }
    setCustomIdDraft('');
    setAddingIdForTier(null);
  };

  // Preview computations
  const hasTiers = data.tiers.length > 0;
  const minPrice = hasTiers ? Math.min(...data.tiers.map((t) => Number(t.price) || 0)) : null;
  const nextSlotInfo = getNextAvailableSlot(scheduleState);
  const closedDays = WEEKDAYS.filter((d) => data.weeklySchedule[d]?.status === 'Closed');
  const hasSpecialInNext7Days = data.specialDates.some((sd) => {
    if (!sd.dateFrom || !sd.type) return false;
    const now = new Date();
    const in7 = new Date();
    in7.setDate(now.getDate() + 7);
    const d = new Date(sd.dateFrom);
    return !Number.isNaN(d.getTime()) && d >= new Date(now.toDateString()) && d <= in7;
  });

  const activeSlotsList =
    data.slotMode === 'all' ? data.sharedSlots : data.weeklySlots[activeDay] || [];

  const activeDayCfg = data.weeklySchedule[activeDay];
  const activeDaySessions =
    data.slotMode === 'custom' && activeDayCfg?.status === 'Modified'
      ? activeDayCfg.sessions
      : data.sessions;

  const hiddenCountOnActiveDay =
    data.slotMode === 'all' && activeDayCfg?.status === 'Modified'
      ? data.sharedSlots.filter((s) => !slotFitsInSessions(s, activeDayCfg.sessions, data.openPastMidnight)).length
      : 0;

  if (submittedStatus === 'pending_approval') {
    return (
      <div className="max-w-2xl mx-auto my-10 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-center space-y-4 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 size={28} />
        </div>
        <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600">
          Pending Approval
        </span>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {data.templeName || 'Temple Darshan'} Submitted!
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Your Temple Darshan listing has been submitted for verification.
        </p>
        <button
          type="button"
          onClick={() => store.resetForm(serviceId)}
          className="px-5 py-2.5 rounded-xl bg-[#0A3161] text-white text-sm font-semibold hover:bg-[#072448]"
        >
          Create Another Listing
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-white/10">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF5201]">
            Religious Services • PASS_ENTRY
          </span>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0A3161] dark:text-white">
            Temple Darshan Booking Setup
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
            {STEPS.map((s) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              const canClick = s.num < step || s.num === step + 1;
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
                    {isDone ? <Check size={10} /> : s.num}
                  </span>
                  <span>{s.label}</span>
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
              <h2 className="text-base font-bold text-[#0A3161] dark:text-white">
                Step 1 — Temple Overview & Media
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Temple Name *</label>
                  <input
                    type="text"
                    value={data.templeName}
                    onChange={(e) => updateData({ templeName: e.target.value })}
                    placeholder="e.g. Sri Kapaleeshwarar Temple"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.templeName && <p className="text-xs text-rose-500 mt-1">{errors.templeName}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Main Deity *</label>
                  <input
                    type="text"
                    value={data.mainDeity}
                    onChange={(e) => updateData({ mainDeity: e.target.value })}
                    placeholder="e.g. Lord Shiva"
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
                  <label className="block text-xs font-semibold mb-1">Trust Registration Number *</label>
                  <input
                    type="text"
                    value={data.trustRegNumber}
                    onChange={(e) => updateData({ trustRegNumber: e.target.value })}
                    placeholder="e.g. TN-TRUST-2024-8812"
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

              {/* Darshan Sessions (1-3) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Darshan Sessions (1–3, IST HH:mm) *</label>
                  {data.sessions.length < 3 && (
                    <button
                      type="button"
                      onClick={() => updateData({ sessions: [...data.sessions, createNextSession(data.sessions)] })}
                      className="text-xs font-semibold text-[#FF5201] hover:underline"
                    >
                      + Add Session
                    </button>
                  )}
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
                      placeholder={`Session ${idx + 1} name`}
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
                <label className="flex items-center gap-2 text-xs font-medium pt-1">
                  <input
                    type="checkbox"
                    checked={data.openPastMidnight}
                    onChange={(e) => updateData({ openPastMidnight: e.target.checked })}
                    className="accent-[#FF5201]"
                  />
                  <span>Open past midnight</span>
                </label>
              </div>

              {/* Weekly Schedule Table (7 rows) */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                <label className="block text-xs font-semibold">Weekly Schedule</label>
                {errors.weeklySchedule && <p className="text-xs text-rose-500">{errors.weeklySchedule}</p>}
                <div className="space-y-2">
                  {WEEKDAYS.map((day) => {
                    const cfg = data.weeklySchedule[day] || { status: 'Regular', sessions: [] };
                    return (
                      <div key={day} className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/40 space-y-2">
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
                          <div className="pl-4 space-y-1.5">
                            {cfg.sessions.map((ms) => (
                              <div key={ms.id} className="flex flex-wrap items-center gap-2 text-xs">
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
                                  className="flex-1 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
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
                                  className="w-16 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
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
                                  className="w-16 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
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
                            commitCustomFacility();
                          } else if (e.key === 'Escape') {
                            setAddingFacility(false);
                          }
                        }}
                        onBlur={commitCustomFacility}
                        placeholder="Facility..."
                        className="w-28 h-7 px-2 rounded-lg border border-[#0A3161] bg-white dark:bg-slate-900 text-xs"
                      />
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={commitCustomFacility}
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
                  <label className="block text-xs font-semibold mb-1">Description *</label>
                  <textarea
                    rows={3}
                    value={data.description}
                    onChange={(e) => updateData({ description: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                  {errors.description && <p className="text-xs text-rose-500 mt-1">{errors.description}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">How to Reach</label>
                  <textarea
                    rows={3}
                    value={data.howToReach}
                    onChange={(e) => updateData({ howToReach: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-sm"
                  />
                </div>
              </div>

              {/* Media */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="h-10 px-3 rounded-xl border border-dashed border-slate-300 dark:border-white/20 flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer hover:border-[#FF5201]">
                    <Upload size={14} />
                    <span>{data.coverPhoto ? 'Change Cover Photo' : 'Upload Cover Photo'}</span>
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
                  <label className="h-10 px-3 rounded-xl border border-dashed border-slate-300 dark:border-white/20 flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer hover:border-[#0A3161]">
                    <Upload size={14} />
                    <span className="truncate">
                      {data.authLetterName || 'Auth Letter (PDF/JPG/PNG, max 5MB)'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (f.size > 5 * 1024 * 1024) {
                          setErrors((p) => ({ ...p, authLetterName: 'Max 5 MB' }));
                          return;
                        }
                        updateData({ authLetterName: f.name, authLetterSize: f.size });
                      }}
                    />
                  </label>
                </div>
                {errors.authLetterName && <p className="text-xs text-rose-500">{errors.authLetterName}</p>}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold">Gallery Photos ({data.galleryPhotos.length}/6)</span>
                    {data.galleryPhotos.length < 6 && (
                      <label className="text-xs font-semibold text-[#FF5201] cursor-pointer hover:underline">
                        + Add Gallery Photos
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            const rem = Math.max(0, 6 - data.galleryPhotos.length);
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
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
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
                  Step 2 — Darshan Tiers & Pricing
                </h2>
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
                      entryGate: '',
                    };
                    updateData({ tiers: [...data.tiers, nextTier] });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FF5201] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus size={14} />
                  <span>Add Tier</span>
                </button>
              </div>

              {errors.tiers && <p className="text-xs text-rose-500">{errors.tiers}</p>}

              {data.tiers.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-white/15 text-center text-xs text-slate-500">
                  No darshan tiers added yet. Click <strong>+ Add Tier</strong> to create one.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.tiers.map((tier, idx) => (
                    <div key={tier.id} className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/50 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-[#0A3161] dark:text-blue-300">Tier #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => store.deleteTier(serviceId, tier.id)}
                          className="text-rose-500 hover:text-rose-600 p-1"
                          aria-label="Remove tier"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5 items-center">
                        {TIER_PRESETS.map((preset) => (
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
                                  commitCustomTierType(tier.id);
                                } else if (e.key === 'Escape') {
                                  setCustomTierForId(null);
                                }
                              }}
                              onBlur={() => commitCustomTierType(tier.id)}
                              placeholder="Tier name..."
                              className="w-28 h-7 px-2 rounded-lg border border-[#0A3161] bg-white dark:bg-slate-900 text-xs"
                            />
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => commitCustomTierType(tier.id)}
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

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[11px] font-semibold mb-1">Tier Name</label>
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
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Price (₹)</label>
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
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Max Devotees</label>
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
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Min Age</label>
                          <input
                            type="number"
                            min={0}
                            value={tier.minAge ?? ''}
                            onChange={(e) =>
                              updateData({
                                tiers: data.tiers.map((t) =>
                                  t.id === tier.id
                                    ? { ...t, minAge: e.target.value === '' ? undefined : Number(e.target.value) }
                                    : t
                                ),
                              })
                            }
                            placeholder="Any"
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Max Age</label>
                          <input
                            type="number"
                            min={0}
                            value={tier.maxAge ?? ''}
                            onChange={(e) =>
                              updateData({
                                tiers: data.tiers.map((t) =>
                                  t.id === tier.id
                                    ? { ...t, maxAge: e.target.value === '' ? undefined : Number(e.target.value) }
                                    : t
                                ),
                              })
                            }
                            placeholder="Any"
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                      </div>
                      {errors[`tiers.${idx}.minAge`] && (
                        <p className="text-xs text-rose-500">{errors[`tiers.${idx}.minAge`]}</p>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Entry Gate / Queue Line (optional)</label>
                          <input
                            type="text"
                            value={tier.entryGate || ''}
                            onChange={(e) =>
                              updateData({
                                tiers: data.tiers.map((t) =>
                                  t.id === tier.id ? { ...t, entryGate: e.target.value } : t
                                ),
                              })
                            }
                            placeholder="Falls back to Step 3 default gate"
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Eligibility Note</label>
                          <input
                            type="text"
                            value={tier.eligibilityNote}
                            onChange={(e) =>
                              updateData({
                                tiers: data.tiers.map((t) =>
                                  t.id === tier.id ? { ...t, eligibilityNote: e.target.value } : t
                                ),
                              })
                            }
                            placeholder="e.g. Senior citizens must carry age proof"
                            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold mb-1">Required ID Types</label>
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {ID_TYPES.map((idType) => (
                            <button
                              key={idType}
                              type="button"
                              onClick={() =>
                                updateData({
                                  tiers: data.tiers.map((t) =>
                                    t.id === tier.id
                                      ? { ...t, requiredIdTypes: toggleArrayItem(t.requiredIdTypes, idType) }
                                      : t
                                  ),
                                })
                              }
                              className={chipClass(tier.requiredIdTypes.includes(idType))}
                            >
                              {idType}
                            </button>
                          ))}
                          {data.customIdTypes.map((idType) => (
                            <span key={idType} className={`${chipClass(tier.requiredIdTypes.includes(idType))} inline-flex items-center gap-1`}>
                              <button
                                type="button"
                                onClick={() =>
                                  updateData({
                                    tiers: data.tiers.map((t) =>
                                      t.id === tier.id
                                        ? { ...t, requiredIdTypes: toggleArrayItem(t.requiredIdTypes, idType) }
                                        : t
                                    ),
                                  })
                                }
                              >
                                {idType}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateData({
                                    customIdTypes: data.customIdTypes.filter((x) => x !== idType),
                                    tiers: data.tiers.map((t) => ({
                                      ...t,
                                      requiredIdTypes: t.requiredIdTypes.filter((x) => x !== idType),
                                    })),
                                  })
                                }
                                aria-label={`Remove ${idType}`}
                              >
                                <X size={11} />
                              </button>
                            </span>
                          ))}
                          {addingIdForTier === tier.id ? (
                            <div className="inline-flex items-center gap-1">
                              <input
                                type="text"
                                autoFocus
                                maxLength={30}
                                value={customIdDraft}
                                onChange={(e) => setCustomIdDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitCustomIdType(tier.id);
                                  } else if (e.key === 'Escape') {
                                    setAddingIdForTier(null);
                                  }
                                }}
                                onBlur={() => commitCustomIdType(tier.id)}
                                placeholder="ID name..."
                                className="w-24 h-7 px-2 rounded-lg border border-[#0A3161] bg-white dark:bg-slate-900 text-xs"
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => commitCustomIdType(tier.id)}
                                className="h-7 px-2 rounded-lg bg-[#0A3161] text-white text-xs font-semibold"
                              >
                                ✓ Add
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setAddingIdForTier(tier.id)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-dashed border-slate-300 dark:border-white/20 text-[#0A3161] dark:text-blue-300"
                            >
                              + Custom
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#0A3161] dark:text-white">
                  Step 3 — Slots, Quota & Dates
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setAutoGenSessionIds(activeDaySessions.map((s) => s.id));
                      setAutoGenOpen((v) => !v);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#0A3161]/10 text-[#0A3161] dark:text-blue-300 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Wand2 size={13} />
                    <span>Auto-generate slots</span>
                  </button>
                  <label className="flex items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={data.slotMode === 'custom'}
                      onChange={(e) => {
                        if (!e.target.checked) {
                          const hasCustom = Object.values(data.weeklySlots).some((arr) => arr.length > 0);
                          if (hasCustom && !window.confirm('Discard custom day slots and use same slots for all open days?')) {
                            return;
                          }
                          updateData({ slotMode: 'all', weeklySlots: {} });
                        } else {
                          const seeded: Record<string, DarshanTimeSlot[]> = {};
                          WEEKDAYS.forEach((d) => {
                            if (data.weeklySchedule[d]?.status !== 'Closed') {
                              seeded[d] = data.sharedSlots.map((s) => ({
                                ...s,
                                id: `s-${d}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                              }));
                            }
                          });
                          updateData({ slotMode: 'custom', weeklySlots: seeded });
                        }
                      }}
                      className="accent-[#FF5201]"
                    />
                    <span>Customise a day</span>
                  </label>
                </div>
              </div>

              {/* Auto-generate slots panel */}
              {autoGenOpen && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 space-y-3 text-xs">
                  <div className="font-semibold text-[#0A3161] dark:text-white">Auto-generate slots inside sessions</div>
                  {data.slotMode === 'custom' && (
                    <div className="flex items-center gap-4">
                      <span className="text-[11px] font-medium">Generate for:</span>
                      <label className="inline-flex items-center gap-1">
                        <input type="radio" checked={autoGenScope === 'day'} onChange={() => setAutoGenScope('day')} />
                        <span>{activeDay} only</span>
                      </label>
                      <label className="inline-flex items-center gap-1">
                        <input type="radio" checked={autoGenScope === 'all'} onChange={() => setAutoGenScope('all')} />
                        <span>All open days</span>
                      </label>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {activeDaySessions.map((ses) => (
                      <label key={ses.id} className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10">
                        <input
                          type="checkbox"
                          checked={autoGenSessionIds.includes(ses.id)}
                          onChange={() => setAutoGenSessionIds((p) => toggleArrayItem(p, ses.id))}
                        />
                        <span>{ses.name} ({ses.start}–{ses.end})</span>
                      </label>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] mb-1">Duration (mins)</label>
                      <div className="flex flex-wrap gap-1">
                        {[15, 30, 45, 60, 90, 120].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setAutoGenDur(d)}
                            className={`px-2 py-0.5 rounded border ${
                              autoGenDur === d ? 'bg-[#0A3161] text-white border-[#0A3161]' : 'bg-white dark:bg-slate-900'
                            }`}
                          >
                            {d}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] mb-1">Gap (mins)</label>
                      <input
                        type="number"
                        min={0}
                        value={autoGenGap}
                        onChange={(e) => setAutoGenGap(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] mb-1">Default Quota</label>
                      <input
                        type="number"
                        min={1}
                        value={autoGenQuota}
                        onChange={(e) => setAutoGenQuota(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#0A3161] dark:text-blue-300">
                      Will create{' '}
                      {autoGenerateSlots({
                        sessions: activeDaySessions.filter((s) => autoGenSessionIds.includes(s.id)),
                        durationMins: autoGenDur,
                        gapMins: autoGenGap,
                        defaultQuota: autoGenQuota,
                        tiers: data.tiers,
                      }).length}{' '}
                      slots
                    </span>
                    <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAutoGenOpen(false)}
                      className="px-3 py-1 rounded-lg border border-slate-200 dark:border-white/10"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const selectedSes = activeDaySessions.filter((s) => autoGenSessionIds.includes(s.id));
                        const gen = autoGenerateSlots({
                          sessions: selectedSes,
                          durationMins: autoGenDur,
                          gapMins: autoGenGap,
                          defaultQuota: autoGenQuota,
                          tiers: data.tiers,
                        });
                        if (activeSlotsList.length > 0 && !window.confirm('Replace existing slots? (Cancel to keep existing)')) {
                          return;
                        }
                        if (data.slotMode === 'all') {
                          updateData({ sharedSlots: gen });
                        } else if (autoGenScope === 'all') {
                          const nextWeekly = { ...data.weeklySlots };
                          WEEKDAYS.forEach((d) => {
                            if (data.weeklySchedule[d]?.status !== 'Closed') {
                              nextWeekly[d] = gen.map((s) => ({ ...s, id: `auto-${d}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}` }));
                            }
                          });
                          updateData({ weeklySlots: nextWeekly });
                        } else {
                          updateData({ weeklySlots: { ...data.weeklySlots, [activeDay]: gen } });
                        }
                        setAutoGenOpen(false);
                      }}
                      className="px-3 py-1 rounded-lg bg-[#FF5201] text-white font-semibold"
                    >
                      Generate
                    </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Day Tabs when Customise a day is ON */}
              {data.slotMode === 'custom' && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {WEEKDAYS.map((day) => {
                      const isClosed = data.weeklySchedule[day]?.status === 'Closed';
                      const hasErr = Boolean(errors[`weeklySlots.${day}`]);
                      return (
                        <button
                          key={day}
                          type="button"
                          disabled={isClosed}
                          onClick={() => setActiveDay(day)}
                          className={`relative px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            isClosed
                              ? 'bg-slate-100 dark:bg-slate-800/40 text-slate-400 opacity-50 cursor-not-allowed'
                              : activeDay === day
                              ? 'bg-[#0A3161] text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {day} {isClosed ? '(Closed)' : ''}
                          {hasErr && <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500" />}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setCopyOpen((v) => !v)}
                      className="ml-auto px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold text-[#0A3161] dark:text-blue-300 inline-flex items-center gap-1"
                    >
                      <Copy size={12} />
                      <span>Copy {activeDay} to...</span>
                    </button>
                  </div>

                  {copyOpen && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2 text-xs">
                      {WEEKDAYS.filter((d) => d !== activeDay && data.weeklySchedule[d]?.status !== 'Closed').map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setCopyTargets((p) => toggleArrayItem(p, d) as Weekday[])}
                          className={chipClass(copyTargets.includes(d))}
                        >
                          {d}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={activeSlotsList.length === 0 || copyTargets.length === 0}
                        onClick={() => {
                          const src = data.weeklySlots[activeDay] || [];
                          if (src.length === 0) return;
                          const nonEmptyTargets = copyTargets.filter((d) => (data.weeklySlots[d] || []).length > 0);
                          if (nonEmptyTargets.length > 0 && !window.confirm(`Overwrite existing slots on: ${nonEmptyTargets.join(', ')}?`)) {
                            return;
                          }
                          const nextWeekly = { ...data.weeklySlots };
                          copyTargets.forEach((d) => {
                            nextWeekly[d] = src.map((s) => ({
                              ...s,
                              id: `s-${d}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                            }));
                          });
                          updateData({ weeklySlots: nextWeekly });
                          setCopyTargets([]);
                          setCopyOpen(false);
                        }}
                        className="ml-auto px-3 py-1 rounded-lg bg-[#FF5201] text-white font-semibold disabled:opacity-40"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
              )}

              {hiddenCountOnActiveDay > 0 && (
                <div className="px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/30 text-[#0A3161] dark:text-blue-200 text-xs flex items-center gap-2">
                  <Info size={14} />
                  <span>{hiddenCountOnActiveDay} slots hidden on {activeDay} (outside its sessions)</span>
                </div>
              )}

              {data.slotMode === 'all' && errors.sharedSlots && (
                <p className="text-xs text-rose-500">{errors.sharedSlots}</p>
              )}
              {data.slotMode === 'custom' && errors[`weeklySlots.${activeDay}`] && (
                <p className="text-xs text-rose-500">{errors[`weeklySlots.${activeDay}`]}</p>
              )}
              {errors.weeklySlots && <p className="text-xs text-rose-500">{errors.weeklySlots}</p>}

              <div className="space-y-2">
                {activeSlotsList.length === 0 ? (
                  <div className="p-5 rounded-xl border border-dashed border-slate-300 dark:border-white/15 text-center text-xs text-slate-500">
                    No slots for this day. Click <strong>+ Add Time Slot</strong> or <strong>Auto-generate slots</strong>.
                  </div>
                ) : (
                  activeSlotsList.map((slot) => {
                    const updateSlot = (updater: (s: DarshanTimeSlot) => DarshanTimeSlot) => {
                      if (data.slotMode === 'all') {
                        updateData({ sharedSlots: data.sharedSlots.map((s) => (s.id === slot.id ? updater(s) : s)) });
                      } else {
                        updateData({
                          weeklySlots: {
                            ...data.weeklySlots,
                            [activeDay]: (data.weeklySlots[activeDay] || []).map((s) =>
                              s.id === slot.id ? updater(s) : s
                            ),
                          },
                        });
                      }
                    };
                    const deleteSlot = () => {
                      if (data.slotMode === 'all') {
                        updateData({ sharedSlots: data.sharedSlots.filter((s) => s.id !== slot.id) });
                      } else {
                        updateData({
                          weeklySlots: {
                            ...data.weeklySlots,
                            [activeDay]: (data.weeklySlots[activeDay] || []).filter((s) => s.id !== slot.id),
                          },
                        });
                      }
                    };

                    const firstSesStart = activeDaySessions[0] ? toMins(activeDaySessions[0].start) : 0;
                    const reportingEarly =
                      data.reportingBufferMins > 0 &&
                      toMins(slot.start) - data.reportingBufferMins < firstSesStart;

                    return (
                      <div key={slot.id} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            type="text"
                            value={slot.start}
                            onChange={(e) => updateSlot((s) => ({ ...s, start: e.target.value }))}
                            className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                          <span className="text-xs text-slate-400">to</span>
                          <input
                            type="text"
                            value={slot.end}
                            onChange={(e) => updateSlot((s) => ({ ...s, end: e.target.value }))}
                            className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                          <input
                            type="number"
                            min={1}
                            value={slot.totalCapacity ?? ''}
                            onChange={(e) =>
                              updateSlot((s) => ({
                                ...s,
                                totalCapacity: e.target.value === '' ? undefined : Math.max(1, Number(e.target.value) || 1),
                              }))
                            }
                            placeholder="Total cap (opt)"
                            className="w-28 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 text-xs"
                          />
                          <button
                            type="button"
                            onClick={deleteSlot}
                            aria-label="Delete time slot"
                            className="ml-auto text-rose-500 hover:text-rose-600 p-1"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {reportingEarly && (
                          <div className="text-[11px] text-amber-600 flex items-center gap-1">
                            <AlertTriangle size={12} />
                            <span>Reporting time is before the temple opens</span>
                          </div>
                        )}

                        {data.tiers.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {data.tiers.map((tier) => {
                              const isDisabled = (slot.disabledTiers || []).includes(tier.id);
                              return (
                                <div key={tier.id} className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs">
                                  <input
                                    type="checkbox"
                                    checked={!isDisabled}
                                    onChange={() =>
                                      updateSlot((s) => {
                                        const cur = s.disabledTiers || [];
                                        return {
                                          ...s,
                                          disabledTiers: isDisabled
                                            ? cur.filter((x) => x !== tier.id)
                                            : [...cur, tier.id],
                                        };
                                      })
                                    }
                                    className="accent-[#FF5201]"
                                  />
                                  <span className={isDisabled ? 'line-through text-slate-400' : ''}>{tier.name}:</span>
                                  {!isDisabled && (
                                    <input
                                      type="number"
                                      min={1}
                                      value={slot.quotaByTier[tier.id] ?? 100}
                                      onChange={(e) =>
                                        updateSlot((s) => ({
                                          ...s,
                                          quotaByTier: {
                                            ...s.quotaByTier,
                                            [tier.id]: Math.max(1, Number(e.target.value) || 1),
                                          },
                                        }))
                                      }
                                      className="w-16 h-6 px-1.5 rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                <button
                  type="button"
                  onClick={() => {
                    const nextSlot = createNextSlot(activeSlotsList);
                    if (data.slotMode === 'all') {
                      updateData({ sharedSlots: [...data.sharedSlots, nextSlot] });
                    } else {
                      updateData({
                        weeklySlots: {
                          ...data.weeklySlots,
                          [activeDay]: [...(data.weeklySlots[activeDay] || []), nextSlot],
                        },
                      });
                    }
                  }}
                  className="text-xs font-semibold text-[#FF5201] hover:underline inline-flex items-center gap-1"
                >
                  <Plus size={13} /> Add Time Slot
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">Entry Gate / Reporting Point *</label>
                  <input
                    type="text"
                    value={data.entryGate}
                    onChange={(e) => updateData({ entryGate: e.target.value })}
                    placeholder="e.g. East Gopuram Gate 2"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                  {errors.entryGate && <p className="text-xs text-rose-500 mt-1">{errors.entryGate}</p>}
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Reporting Buffer (mins before slot)</label>
                  <input
                    type="number"
                    min={0}
                    value={data.reportingBufferMins}
                    onChange={(e) => updateData({ reportingBufferMins: Number(e.target.value) || 0 })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Booking Window (days in advance)</label>
                  <input
                    type="number"
                    min={1}
                    value={data.bookingWindowDays}
                    onChange={(e) => updateData({ bookingWindowDays: Number(e.target.value) || 1 })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cutoff (hours before slot)</label>
                  <input
                    type="number"
                    min={0}
                    value={data.cutoffHours}
                    onChange={(e) => updateData({ cutoffHours: Number(e.target.value) || 0 })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium pt-1">
                <input
                  type="checkbox"
                  checked={data.oneIdPerDay}
                  onChange={(e) => updateData({ oneIdPerDay: e.target.checked })}
                  className="accent-[#FF5201]"
                />
                <span>One ID = One booking per day (per ID per date per temple across tiers)</span>
              </label>

              {/* Special Dates */}
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Special Dates (override weekly template)</span>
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
                      <div className="flex flex-wrap items-center gap-2">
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
                          placeholder="Event / Festival name"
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
                      <div className="flex flex-wrap gap-1.5">
                        {(['Closed', 'Special Timing', 'Price/Quota Change'] as const).map((tp) => (
                          <button
                            key={tp}
                            type="button"
                            onClick={() =>
                              updateData({
                                specialDates: data.specialDates.map((x) =>
                                  x.id === sd.id ? { ...x, type: tp } : x
                                ),
                              })
                            }
                            className={chipClass(sd.type === tp)}
                          >
                            {tp}
                          </button>
                        ))}
                      </div>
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
                        placeholder="Notice message shown to customers..."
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
                Step 4 — Rules, Add-ons & Policies
              </h2>

              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={data.mandatoryIdProof}
                  onChange={(e) => updateData({ mandatoryIdProof: e.target.checked })}
                  className="accent-[#FF5201]"
                />
                <span>Mandatory Original ID Proof at Entry</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Dress Code (Men) *</label>
                  <input
                    type="text"
                    value={data.dressCodeMen}
                    onChange={(e) => updateData({ dressCodeMen: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Dress Code (Women) *</label>
                  <input
                    type="text"
                    value={data.dressCodeWomen}
                    onChange={(e) => updateData({ dressCodeWomen: e.target.value })}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Prohibited Items *</label>
                <input
                  type="text"
                  value={data.prohibitedItems}
                  onChange={(e) => updateData({ prohibitedItems: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0A3161] dark:text-white">Temple Add-ons</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next: DarshanAddon = {
                        id: `ad-${Date.now()}`,
                        name: 'Prasadam / Laddu',
                        price: 100,
                        stockLimit: 100,
                      };
                      updateData({ addons: [...data.addons, next] });
                    }}
                    className="text-xs font-semibold text-[#FF5201] hover:underline"
                  >
                    + Add Add-on
                  </button>
                </div>
                {data.addons.map((ad) => (
                  <div key={ad.id} className="flex flex-wrap items-center gap-2 text-xs">
                    <input
                      type="text"
                      value={ad.name}
                      onChange={(e) =>
                        updateData({
                          addons: data.addons.map((x) => (x.id === ad.id ? { ...x, name: e.target.value } : x)),
                        })
                      }
                      className="flex-1 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800"
                    />
                    <input
                      type="number"
                      min={0}
                      value={ad.price}
                      onChange={(e) =>
                        updateData({
                          addons: data.addons.map((x) =>
                            x.id === ad.id ? { ...x, price: Number(e.target.value) || 0 } : x
                          ),
                        })
                      }
                      className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => updateData({ addons: data.addons.filter((x) => x.id !== ad.id) })}
                      className="text-rose-500 p-1"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-white/10">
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

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Payment Options *</label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'full', label: 'Full pay' },
                      { id: 'advance_30', label: '30% advance' },
                      { id: 'venue', label: 'Pay at venue' },
                    ].map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => updateData({ paymentMode: pm.id as any })}
                        className={chipClass(data.paymentMode === pm.id)}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>
                  {errors.paymentMode && <p className="text-xs text-rose-500 mt-1">{errors.paymentMode}</p>}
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
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-white/10">
            <button
              type="button"
              onClick={() => step > 1 && setStep(step - 1)}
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
                <span className="text-white/70 text-xs font-medium">Temple Cover Photo</span>
              )}
              <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#FF5201] text-white text-xs font-bold shadow-xs">
                {minPrice === null
                  ? 'Add a darshan tier'
                  : minPrice === 0
                  ? 'Free Darshan'
                  : `From ₹${minPrice.toLocaleString('en-IN')}`}
              </span>
              {hasSpecialInNext7Days && (
                <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-amber-400 text-[#0A3161] text-[10px] font-bold">
                  Special timing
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

              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                  nextSlotInfo
                    ? 'bg-emerald-500/10 text-emerald-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                <CalendarIcon size={11} />
                <span>
                  {!hasTiers
                    ? 'Add a darshan tier'
                    : nextSlotInfo
                    ? `Next Slot: ${nextSlotInfo.label}`
                    : 'No slots available'}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500">
                <span>{hasTiers ? `${data.tiers.length} Darshan Tier(s)` : 'Add a darshan tier'}</span>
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
