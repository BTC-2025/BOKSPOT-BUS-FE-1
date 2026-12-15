'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
  Gamepad2,
  Sparkles,
  QrCode,
  Image as ImageIcon,
  Upload,
  X,
  Users,
  Cpu,
} from 'lucide-react';
import {
  useGamingFormStore,
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  WEEKDAYS,
  Weekday,
  GamingZoneType,
  GamingPackage,
  GamingAddon,
} from '@/lib/gamingFormStore';
import { useVendorStore } from '@/lib/store';

const STEPS = [
  { num: 1, label: 'Station Overview' },
  { num: 2, label: 'Pricing & Add-ons' },
  { num: 3, label: 'Timings & Capacity' },
  { num: 4, label: 'Rules & GST' },
];

const GAMING_TYPES: GamingZoneType[] = [
  'PS5 Pod',
  'Xbox Series X',
  'PC Gaming Rig',
  'VR Arena',
  'Racing Simulator',
  'Snooker / Pool',
  'Bowling Lane',
  'Custom',
];

const FACILITIES = [
  'AC Lounge',
  'High-Speed Fiber',
  'Pro Headsets',
  'Cafe / Snacks',
  'Parking',
  'Tournament Ready',
  'Restrooms',
];

const GAME_PRESETS = ['EA FC 25', 'Tekken 8', 'GTA V', 'Valorant', 'CS2', 'Call of Duty', 'F1 24', 'Beat Saber'];

const ADDON_PRESETS: Omit<GamingAddon, 'id'>[] = [
  { name: 'Extra DualSense Controller', price: 50, stockLimit: 12, stockMode: 'reusable', deliveryMode: 'counter' },
  { name: 'Pro Gaming Headset', price: 60, stockLimit: 15, stockMode: 'reusable', deliveryMode: 'counter' },
  { name: 'Energy Drink + Nachos', price: 149, stockLimit: 50, stockMode: 'consumable', deliveryMode: 'counter' },
];

const RULE_PRESETS = [
  'Arrive 10 mins before your slot.',
  'Outside food & drinks are not allowed.',
  'Controller/equipment damage charges apply.',
  'Valid ID required for late-night sessions.',
];

export default function GamingArenaListingForm({
  serviceId = 'default',
  listingId: propListingId,
  onClose,
}: {
  serviceId?: string;
  listingId?: string;
  onClose?: () => void;
}) {
  const router = useRouter();
  const store = useGamingFormStore();
  const { services, updateService } = useVendorStore();
  const currentService = services.find((s) => s.id === serviceId);
  const savedListings = currentService?.listings || [];

  const [editingListingId, setEditingListingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [customFacility, setCustomFacility] = useState('');
  const [customGame, setCustomGame] = useState('');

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
        gamingType: store.gamingType,
        hardwareSpecs: store.hardwareSpecs,
        description: store.description,
      });
    } else if (store.step === 2) {
      result = step2Schema.safeParse({
        hourlyRate: store.hourlyRate,
        includedPlayers: store.includedPlayers,
        maxPlayersPerStation: store.maxPlayersPerStation,
        extraPlayerFee: store.extraPlayerFee,
      });
    } else if (store.step === 3) {
      result = step3Schema.safeParse({
        openTime: store.openTime,
        closeTime: store.closeTime,
        totalStations: store.totalStations,
        slotIntervalMins: store.slotIntervalMins,
        minBookingHours: store.minBookingHours,
        maxBookingHours: store.maxBookingHours,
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
    const isNew = !propListingId || propListingId === 'new';
    const listingId = isNew ? `gam-${Date.now()}` : propListingId;

    const newListing: any = {
      id: listingId,
      name: store.title.trim(),
      description: store.description.trim(),
      basePrice: store.hourlyRate,
      priceUnit: 'per hour',
      imageUrl: store.coverImage.trim() || undefined,
      isAvailable: true,
      category: 'Gaming Arena Booking',
      archetype: 'gaming',
      gamingMeta: {
        gamingType: store.gamingType,
        customGamingType: store.customGamingType.trim(),
        hardwareSpecs: store.hardwareSpecs.trim(),
        popularGames: store.popularGames,
        facilities: store.facilities,
        hourlyRate: store.hourlyRate,
        weekendHourlyRate: store.weekendHourlyRate ?? store.hourlyRate,
        weekendPricingEnabled: store.weekendPricingEnabled,
        includedPlayers: store.includedPlayers,
        maxPlayersPerStation: store.maxPlayersPerStation,
        extraPlayerFee: store.extraPlayerFee,
        packages: store.packages,
        addons: store.addons,
        openTime: store.openTime,
        closeTime: store.closeTime,
        totalStations: store.totalStations,
        slotIntervalMins: store.slotIntervalMins,
        minBookingHours: store.minBookingHours,
        maxBookingHours: store.maxBookingHours,
        weeklyOff: store.weeklyOff,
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

  const toggleGame = (game: string) => {
    const exists = store.popularGames.includes(game);
    store.setField(
      'popularGames',
      exists ? store.popularGames.filter((g) => g !== game) : [...store.popularGames, game]
    );
  };

  const toggleWeekday = (day: Weekday) => {
    const exists = store.weeklyOff.includes(day);
    store.setField(
      'weeklyOff',
      exists ? store.weeklyOff.filter((d) => d !== day) : [...store.weeklyOff, day]
    );
  };

  const addPackage = () => {
    const next: GamingPackage = {
      id: `pkg-${Date.now()}`,
      name: 'Night Owl Pass',
      hours: 4,
      price: Math.round(store.hourlyRate * 3.2),
      description: 'Discounted multi-hour gaming pack',
    };
    store.setField('packages', [...store.packages, next]);
  };

  const updatePackage = (id: string, patch: Partial<GamingPackage>) => {
    store.setField('packages', store.packages.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePackage = (id: string) => {
    store.setField('packages', store.packages.filter((p) => p.id !== id));
  };

  const addAddon = (preset?: Omit<GamingAddon, 'id'>) => {
    const newAddon: GamingAddon = preset
      ? { ...preset, id: `addon-${Date.now()}` }
      : { id: `addon-${Date.now()}`, name: '', price: 50, stockLimit: 20, stockMode: 'reusable', deliveryMode: 'counter' };
    store.setField('addons', [...store.addons, newAddon]);
  };

  const updateAddon = (id: string, patch: Partial<GamingAddon>) => {
    store.setField('addons', store.addons.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const removeAddon = (id: string) => {
    store.setField('addons', store.addons.filter((a) => a.id !== id));
  };

  const displayType =
    store.gamingType === 'Custom'
      ? store.customGamingType.trim() || 'Custom Zone'
      : store.gamingType;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {propListingId && propListingId !== 'new' ? 'Edit Gaming Station' : 'Create Gaming Station Listing'}
          </h1>
          <p className="text-sm text-slate-500">
            Configure console/PC specs, hourly rates, multi-hour packs, and slot capacity.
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

      {/* 2-Column Layout: Form + Live Preview */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          {store.step === 1 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Station / Zone Title *
                  </label>
                  <input
                    type="text"
                    value={store.title}
                    onChange={(e) => store.setField('title', e.target.value)}
                    placeholder="e.g., VIP PS5 Lounge Pod"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                  />
                  {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Gaming Zone Type *
                  </label>
                  <select
                    value={store.gamingType}
                    onChange={(e) => store.setField('gamingType', e.target.value as GamingZoneType)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#ff6325] focus:outline-none"
                  >
                    {GAMING_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  {store.gamingType === 'Custom' && (
                    <input
                      type="text"
                      value={store.customGamingType}
                      onChange={(e) => store.setField('customGamingType', e.target.value)}
                      placeholder="Enter custom zone type..."
                      className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#ff6325] focus:outline-none"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Hardware &amp; Display Specs *
                </label>
                <div className="relative">
                  <Cpu className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={store.hardwareSpecs}
                    onChange={(e) => store.setField('hardwareSpecs', e.target.value)}
                    placeholder="e.g., RTX 4080 • 240Hz • 32GB RAM or PS5 • 4K OLED"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm focus:border-[#ff6325] focus:outline-none"
                  />
                </div>
                {errors.hardwareSpecs && <p className="mt-1 text-xs text-red-600">{errors.hardwareSpecs}</p>}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">Installed / Popular Games</label>
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set([...GAME_PRESETS, ...store.popularGames])).map((game) => {
                    const selected = store.popularGames.includes(game);
                    const isCustom = !GAME_PRESETS.includes(game);
                    return (
                      <span
                        key={game}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                          selected
                            ? 'border-[#ff6325] bg-orange-50 text-[#ff6325]'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <button type="button" onClick={() => toggleGame(game)}>
                          {game}
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() =>
                              store.setField(
                                'popularGames',
                                store.popularGames.filter((g) => g !== game)
                              )
                            }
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
                    value={customGame}
                    onChange={(e) => setCustomGame(e.target.value)}
                    placeholder="Add custom game (e.g., Elden Ring)..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#ff6325] focus:outline-none sm:max-w-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = customGame.trim();
                      if (val && !store.popularGames.includes(val)) {
                        store.setField('popularGames', [...store.popularGames, val]);
                        setCustomGame('');
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-[#ff6325] hover:text-[#ff6325]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Description *
                </label>
                <textarea
                  rows={3}
                  value={store.description}
                  onChange={(e) => store.setField('description', e.target.value)}
                  placeholder="Describe the gaming setup, seating comfort, and vibe..."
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
                <label className="mb-2 block text-sm font-medium text-slate-700">Arena Facilities</label>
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
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">Hourly Rate &amp; Player Rules</h2>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={store.weekendPricingEnabled}
                      onChange={(e) => store.setField('weekendPricingEnabled', e.target.checked)}
                      className="h-4 w-4 accent-[#ff6325]"
                    />
                    Weekend Pricing (Sat–Sun)
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      {store.weekendPricingEnabled ? 'Weekday Rate (₹/hr) *' : 'Hourly Rate (₹/hr) *'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={store.hourlyRate}
                      onChange={(e) => store.setField('hourlyRate', Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                    />
                    {errors.hourlyRate && <p className="mt-1 text-xs text-red-600">{errors.hourlyRate}</p>}
                  </div>
                  {store.weekendPricingEnabled && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-600">Weekend Rate (₹/hr)</label>
                      <input
                        type="number"
                        min={1}
                        value={store.weekendHourlyRate ?? store.hourlyRate}
                        onChange={(e) => store.setField('weekendHourlyRate', Math.max(0, Number(e.target.value) || 0))}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Included Players</label>
                    <input
                      type="number"
                      min={1}
                      value={store.includedPlayers}
                      onChange={(e) => store.setField('includedPlayers', Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Max Players / Station</label>
                    <input
                      type="number"
                      min={1}
                      value={store.maxPlayersPerStation}
                      onChange={(e) => store.setField('maxPlayersPerStation', Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Extra Player Fee (₹/hr)</label>
                    <input
                      type="number"
                      min={0}
                      value={store.extraPlayerFee}
                      onChange={(e) => store.setField('extraPlayerFee', Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Multi-hour Packages */}
              <div className="border-t border-slate-200 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Multi-Hour Packs (Optional)</h2>
                    <p className="text-xs text-slate-500">Discounted combos like 3-Hour Squad Pack or Night Owl.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addPackage}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#ff6325] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#e5531a]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Pack
                  </button>
                </div>
                <div className="space-y-2.5">
                  {store.packages.map((pkg) => (
                    <div key={pkg.id} className="grid gap-2.5 rounded-xl border border-slate-200 p-3 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={pkg.name}
                          onChange={(e) => updatePackage(pkg.id, { name: e.target.value })}
                          placeholder="Pack name"
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          min={1}
                          value={pkg.hours}
                          onChange={(e) => updatePackage(pkg.id, { hours: Math.max(1, Number(e.target.value) || 1) })}
                          placeholder="Hours"
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          min={0}
                          value={pkg.price}
                          onChange={(e) => updatePackage(pkg.id, { price: Math.max(0, Number(e.target.value) || 0) })}
                          placeholder="Price (₹)"
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
                        />
                      </div>
                      <div className="flex items-center justify-end sm:col-span-1">
                        <button
                          type="button"
                          onClick={() => removePackage(pkg.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Standard Add-ons */}
              <div className="border-t border-slate-200 pt-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <Sparkles className="h-4 w-4 text-[#ff6325]" /> Optional Add-ons
                    </h2>
                    <p className="text-xs text-slate-500">Extra controller, headset, snacks, etc.</p>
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
                          value={addon.stockMode || 'reusable'}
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
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Open Time</label>
                  <input
                    type="time"
                    value={store.openTime}
                    onChange={(e) => store.setField('openTime', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Close Time</label>
                  <input
                    type="time"
                    value={store.closeTime}
                    onChange={(e) => store.setField('closeTime', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                  {errors.closeTime && <p className="mt-1 text-xs text-red-600">{errors.closeTime}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Total Stations / Rigs</label>
                  <input
                    type="number"
                    min={1}
                    value={store.totalStations}
                    onChange={(e) => store.setField('totalStations', Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Slot Interval</label>
                  <select
                    value={store.slotIntervalMins}
                    onChange={(e) => store.setField('slotIntervalMins', Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    <option value={30}>Every 30 mins</option>
                    <option value={60}>Every 60 mins</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Min Hours</label>
                  <input
                    type="number"
                    min={1}
                    value={store.minBookingHours}
                    onChange={(e) => store.setField('minBookingHours', Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Max Hours</label>
                  <input
                    type="number"
                    min={1}
                    value={store.maxBookingHours}
                    onChange={(e) => store.setField('maxBookingHours', Math.max(1, Number(e.target.value) || 1))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                  {errors.maxBookingHours && <p className="mt-1 text-xs text-red-600">{errors.maxBookingHours}</p>}
                </div>
              </div>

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
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Cancellation Policy</label>
                  <select
                    value={store.cancellationPolicy}
                    onChange={(e) =>
                      store.setField('cancellationPolicy', e.target.value as 'flexible' | 'moderate' | 'non_refundable')
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  >
                    <option value="flexible">Flexible (Full refund up to 2h before)</option>
                    <option value="moderate">Moderate (50% refund up to 2h before)</option>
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

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-3">
                  <QrCode className="h-5 w-5 text-[#ff6325]" />
                  <div>
                    <div className="text-sm font-semibold text-slate-800">Instant QR Check-in Pass</div>
                    <div className="text-xs text-slate-500">Scan QR at arena desk to unlock station</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={store.instantQrEnabled}
                  onChange={(e) => store.setField('instantQrEnabled', e.target.checked)}
                  className="h-4 w-4 accent-[#ff6325]"
                />
              </label>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Arena Rules &amp; Instructions</label>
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
                <Check className="h-4 w-4" /> {isSaving ? 'Saving...' : 'Publish Gaming Station'}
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
              <div className="relative h-40 w-full bg-gradient-to-br from-slate-900 via-indigo-950 to-orange-600">
                {store.coverImage ? (
                  <img src={store.coverImage} alt={store.title || 'Gaming'} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-white/80">
                    <Gamepad2 className="h-10 w-10" />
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
                <h3 className="text-base font-bold text-slate-900">{store.title.trim() || 'Untitled Gaming Zone'}</h3>
                <p className="mt-1 text-xs font-medium text-[#ff6325]">{store.hardwareSpecs}</p>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {store.description.trim() || 'Gaming setup description will appear here...'}
                </p>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
                    <Clock className="h-3.5 w-3.5 text-[#ff6325]" />
                    {store.openTime} – {store.closeTime}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
                    <Users className="h-3.5 w-3.5 text-[#ff6325]" />
                    {store.totalStations} Stations • Up to {store.maxPlayersPerStation} Players
                  </span>
                </div>

                {store.popularGames.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {store.popularGames.slice(0, 4).map((g) => (
                      <span key={g} className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                        {g}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <div className="text-[11px] text-slate-400">
                      Hourly Rate {store.gstPercent > 0 ? `(${store.gstInclusive ? 'Incl.' : `+${store.gstPercent}%`} GST)` : ''}
                    </div>
                    <div className="text-lg font-extrabold text-slate-900">
                      ₹{store.hourlyRate}<span className="text-xs font-medium text-slate-500">/hr</span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#ff6325] px-4 py-2 text-xs font-bold text-white">BOOK SLOT →</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

