'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bike,
  Camera,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Package,
  Plus,
  ShieldCheck,
  Sparkles,
  Speaker,
  Trash2,
  Truck,
  Upload,
  Wrench,
} from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { api } from '@/lib/api';
import {
  detectRentalKind,
  RENTAL_PRESETS,
  RentalKind,
  step1Schema,
  step2Schema,
  step3Schema,
  step4Schema,
  useRentalFormStore,
} from '@/lib/rentalFormStore';

const KIND_ICONS: Record<RentalKind, React.ReactNode> = {
  cycle: <Bike className="h-5 w-5" />,
  'sports-bike': <Bike className="h-5 w-5" />,
  'bike-rental': <Bike className="h-5 w-5" />,
  'car-rental': <Car className="h-5 w-5" />,
  camera: <Camera className="h-5 w-5" />,
  'sound-system': <Speaker className="h-5 w-5" />,
  'event-equip': <Package className="h-5 w-5" />,
  vehicle: <Truck className="h-5 w-5" />,
};

function ComboField({
  label,
  value,
  onChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1 block text-xs font-bold text-slate-700">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder || `Select or type ${label.toLowerCase()}`}
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-sm outline-none focus:border-[#ff6325]"
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#ff6325]"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-48 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onChange(opt);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                value === opt
                  ? 'bg-orange-50 font-bold text-[#ff6325]'
                  : 'font-medium text-slate-700 hover:bg-orange-50/50 hover:text-[#ff6325]'
              }`}
            >
              <span>{opt}</span>
              {value === opt && <Check className="h-3.5 w-3.5 text-[#ff6325]" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RentalListingForm({
  serviceId,
  listingId,
  onClose,
}: {
  serviceId: string;
  listingId: string;
  onClose: () => void;
}) {
  const { services, currentMerchant, updateService } = useVendorStore();
  const state = useRentalFormStore();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [manualKind, setManualKind] = useState(false);
  const [customKycInput, setCustomKycInput] = useState('');
  const [slotHour, setSlotHour] = useState('07');
  const [slotMinute, setSlotMinute] = useState('00');
  const [slotPeriod, setSlotPeriod] = useState<'AM' | 'PM'>('AM');
  const [newKitItem, setNewKitItem] = useState('');
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState(199);
  const [newSpecLabel, setNewSpecLabel] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');

  const currentService = useMemo(() => {
    const found = services.find((s) => s.id === serviceId);
    if (found) return found;
    if (typeof window !== 'undefined') {
      try {
        const storedOverride = localStorage.getItem(`custom_service_override_${serviceId}`);
        if (storedOverride) return JSON.parse(storedOverride);
      } catch { }
    }
    return null;
  }, [services, serviceId]);

  const detectedKind = useMemo(
    () =>
      detectRentalKind(
        `${currentService?.category || ''} ${currentService?.name || ''} ${currentMerchant?.category || ''} ${(currentMerchant as any)?.businessName || (currentMerchant as any)?.name || ''} ${serviceId}`
      ),
    [currentService?.category, currentService?.name, currentMerchant, serviceId]
  );

  useEffect(() => {
    if (listingId === 'new') {
      if (!manualKind) {
        state.initForKind(detectedKind);
      }
      return;
    }
    const existing = currentService?.listings?.find((l: any) => l.id === listingId) as any;
    if (!existing) {
      if (!manualKind) state.setField('rentalKind', detectedKind);
      return;
    }
    if (existing) {
      const m = existing.rentalMeta || {};
      const k: RentalKind = m.rentalKind || detectedKind;
      const preset = RENTAL_PRESETS[k] || RENTAL_PRESETS.camera;
      state.hydrate({
        step: 1,
        rentalKind: k,
        title: existing.name || '',
        brandModel: m.brandModel || preset.defaultBrand,
        description: existing.description || '',
        coverImage: existing.imageUrl || '',
        stockUnits: Number(m.stockUnits ?? preset.defaultStock),
        minOrderQty: Number(m.minOrderQty ?? preset.defaultMinOrderQty),
        cycleType: m.cycleType || 'MTB',
        frameSize: m.frameSize || 'M (17")',
        gearCount: m.gearCount || '21-Speed',
        engineCc: m.engineCc || (k === 'bike-rental' ? '110cc' : '648cc'),
        bikeType: m.bikeType || 'Gearless Scooter',
        carBodyType: m.carBodyType || 'SUV',
        transmission: m.transmission || 'Automatic',
        fuelType: m.fuelType || 'Petrol',
        seatingCapacity: m.seatingCapacity || '5-Seater',
        fastagIncluded: Boolean(m.fastagIncluded ?? true),
        kmLimitPerDay: Number(m.kmLimitPerDay ?? (k === 'car-rental' ? 250 : 150)),
        extraKmRate: Number(m.extraKmRate ?? 8),
        fuelPolicy: m.fuelPolicy || 'Full-to-Full',
        cameraMount: m.cameraMount || 'Sony E-Mount',
        sensorFormat: m.sensorFormat || 'Full Frame',
        audioWattage: m.audioWattage || '2000W Active PA',
        micCount: m.micCount || '2 Wireless Mics',
        eventUnitLabel: m.eventUnitLabel || 'Per Unit',
        dimensions: m.dimensions || 'Standard Event Grade',
        customSpecs: Array.isArray(m.customSpecs) ? m.customSpecs : [],
        cycleVariants:
          Array.isArray(m.cycleVariants) && m.cycleVariants.length > 0
            ? m.cycleVariants
            : [{ cycleType: m.cycleType || 'MTB', frameSize: m.frameSize || 'M (17")', gearCount: m.gearCount || '21-Speed' }],
        billingMode: m.billingMode || (Number(m.hourlyRate) > 0 ? 'hourly_and_daily' : 'daily_only'),
        hourlyRate: Number(m.hourlyRate ?? 0),
        dailyRate: Number(m.dailyRate ?? existing.basePrice ?? preset.defaultDailyRate),
        weekendRate: Number(m.weekendRate ?? 0),
        securityDeposit: Number(m.securityDeposit ?? preset.defaultDeposit),
        depositMode: m.depositMode || (k === 'sound-system' || k === 'event-equip' ? 'per_booking' : 'per_unit'),
        minDurationDays: Number(m.minDurationDays ?? 1),
        maxDurationDays: Number(m.maxDurationDays ?? 14),
        lateFeePerHour: Number(m.lateFeePerHour ?? 150),
        includedKit: Array.isArray(m.includedKit) ? m.includedKit : [...preset.defaultKit],
        addons: Array.isArray(m.addons) ? m.addons : [...preset.defaultAddons],
        handoverModes: Array.isArray(m.handoverModes) ? m.handoverModes : [...preset.defaultHandover],
        pickupTimeSlots:
          Array.isArray(m.pickupTimeSlots) && m.pickupTimeSlots.length > 0
            ? m.pickupTimeSlots
            : ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM'],
        deliveryFee: Number(m.deliveryFee ?? 199),
        operatorAvailable: Boolean(m.operatorAvailable ?? preset.defaultOperatorAvailable),
        operatorFee: Number(m.operatorFee ?? preset.defaultOperatorFee),
        kycRequirement: m.kycRequirement || preset.defaultKyc,
        customKycText: m.customKycText || '',
        damageWaiverAvailable: Boolean(m.damageWaiverAvailable ?? false),
        damageWaiverFee: Number(m.damageWaiverFee ?? 199),
        cancellationPolicy: m.cancellationPolicy || 'flexible',
        gstPercent: Number(m.gstPercent ?? 18),
        gstInclusive: Boolean(m.gstInclusive ?? false),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingId, currentService?.id, detectedKind]);

  const preset = RENTAL_PRESETS[state.rentalKind] || RENTAL_PRESETS.camera;

  const validateStep = (s: number): boolean => {
    setErrors({});
    if (s === 1) {
      const res = step1Schema.safeParse({
        title: state.title,
        brandModel: state.brandModel,
        description: state.description,
        stockUnits: Number(state.stockUnits),
        minOrderQty: Number(state.minOrderQty),
      });
      if (!res.success) {
        const err: Record<string, string> = {};
        res.error.issues.forEach((i) => {
          err[String(i.path[0] || 'form')] = i.message;
        });
        setErrors(err);
        return false;
      }
      return true;
    }
    if (s === 2) {
      const res = step2Schema.safeParse({
        dailyRate: Number(state.dailyRate),
        hourlyRate: Number(state.hourlyRate),
        securityDeposit: Number(state.securityDeposit),
      });
      if (!res.success) {
        const err: Record<string, string> = {};
        res.error.issues.forEach((i) => {
          err[String(i.path[0] || 'form')] = i.message;
        });
        setErrors(err);
        return false;
      }
      return true;
    }
    if (s === 3) {
      const res = step3Schema.safeParse({ includedKit: state.includedKit });
      return res.success;
    }
    if (s === 4) {
      const res = step4Schema.safeParse({
        handoverModes: state.handoverModes,
        gstPercent: Number(state.gstPercent),
      });
      if (!res.success) {
        const err: Record<string, string> = {};
        res.error.issues.forEach((i) => {
          err[String(i.path[0] || 'form')] = i.message;
        });
        setErrors(err);
        return false;
      }
      return true;
    }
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
    if (!validateStep(4)) return;
    setSaving(true);
    try {
      const newListingId = listingId === 'new' ? `list_${Date.now()}` : listingId;
      const baseRate = Number(state.dailyRate) || Number(state.hourlyRate) || 499;
      const targetService: any = currentService || {
        id: serviceId,
        merchantId: currentMerchant?.id || '',
        name: currentMerchant?.category || preset.headerTitle,
        category: currentMerchant?.category || 'Rental',
        description: state.description.trim(),
        basePrice: baseRate,
        priceUnit: '/day',
        listings: [],
      };
      const listingObj: any = {
        id: newListingId,
        name: state.title.trim(),
        description: state.description.trim(),
        basePrice: baseRate,
        price: baseRate,
        priceUnit: '/day',
        imageUrl: state.coverImage.trim(),
        isAvailable: true,
        rentalMeta: {
          rentalKind: state.rentalKind,
          brandModel: state.brandModel.trim(),
          stockUnits: Number(state.stockUnits),
          minOrderQty: Number(state.minOrderQty),
          cycleType: state.rentalKind === 'cycle' ? (state.cycleVariants[0]?.cycleType || state.cycleType) : undefined,
          frameSize: state.rentalKind === 'cycle' ? (state.cycleVariants[0]?.frameSize || state.frameSize) : undefined,
          gearCount: state.rentalKind === 'cycle' ? (state.cycleVariants[0]?.gearCount || state.gearCount) : undefined,
          cycleVariants: state.rentalKind === 'cycle' ? state.cycleVariants : undefined,
          engineCc: state.engineCc,
          bikeType: state.rentalKind === 'bike-rental' ? state.bikeType : undefined,
          carBodyType: state.rentalKind === 'car-rental' ? state.carBodyType : undefined,
          transmission: state.rentalKind === 'car-rental' ? state.transmission : undefined,
          fuelType: state.rentalKind === 'car-rental' ? state.fuelType : undefined,
          seatingCapacity: state.rentalKind === 'car-rental' ? state.seatingCapacity : undefined,
          fastagIncluded: state.rentalKind === 'car-rental' ? state.fastagIncluded : undefined,
          kmLimitPerDay: Number(state.kmLimitPerDay),
          extraKmRate: Number(state.extraKmRate),
          fuelPolicy: state.fuelPolicy,
          cameraMount: state.cameraMount,
          sensorFormat: state.sensorFormat,
          audioWattage: state.audioWattage,
          micCount: state.micCount,
          eventUnitLabel: state.eventUnitLabel,
          dimensions: state.dimensions,
          customSpecs: state.customSpecs,
          billingMode: state.billingMode,
          hourlyRate: state.billingMode === 'hourly_and_daily' ? Number(state.hourlyRate) : 0,
          dailyRate: Number(state.dailyRate),
          weekendRate: Number(state.weekendRate || 0),
          securityDeposit: Number(state.securityDeposit),
          depositMode: state.depositMode,
          minDurationDays: Number(state.minDurationDays),
          maxDurationDays: Number(state.maxDurationDays),
          lateFeePerHour: Number(state.lateFeePerHour),
          includedKit: state.includedKit,
          addons: state.addons.filter((a) => a.name.trim()),
          handoverModes: state.handoverModes,
          pickupTimeSlots: state.pickupTimeSlots,
          deliveryFee: Number(state.deliveryFee),
          operatorAvailable: state.operatorAvailable,
          operatorFee: Number(state.operatorFee),
          kycRequirement: state.kycRequirement,
          customKycText:
            state.kycRequirement === 'custom' && customKycInput.trim()
              ? [state.customKycText, customKycInput.trim()].filter(Boolean).join(' + ')
              : state.customKycText.trim(),
          damageWaiverAvailable: state.damageWaiverAvailable,
          damageWaiverFee: Number(state.damageWaiverFee),
          cancellationPolicy: state.cancellationPolicy,
          gstPercent: Number(state.gstPercent),
          gstInclusive: state.gstInclusive,
        },
      };

      const existingListings = targetService.listings || [];
      const exists = existingListings.some((l: any) => l.id === newListingId);
      const updatedListings = exists
        ? existingListings.map((l: any) => (l.id === newListingId ? listingObj : l))
        : [...existingListings, listingObj];

      const updatedSvc = { ...targetService, basePrice: baseRate, listings: updatedListings };
      if (typeof window !== 'undefined') {
        try {
          if (localStorage.getItem(`custom_service_override_${serviceId}`)) {
            localStorage.setItem(`custom_service_override_${serviceId}`, JSON.stringify(updatedSvc));
          }
        } catch { }
      }
      await updateService(updatedSvc);
      try {
        await api.services.update(serviceId, { basePrice: baseRate, listings: updatedListings });
      } catch {
        // Local store already synced
      }
      onClose();
    } catch (err: any) {
      setErrors({ form: err?.message || 'Failed to publish rental gear. Please try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-[#ff6325]">
            {KIND_ICONS[state.rentalKind]}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">
                {listingId === 'new' ? preset.headerTitle : `Edit ${preset.badge.toLowerCase()} Listing`}
              </h2>
              <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-black text-[#ff6325]">
                {preset.badge}
              </span>
            </div>
            <p className="text-xs text-slate-500">{preset.headerSubtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
        >
          Close
        </button>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { num: 1, label: '1. Gear & Specs' },
          { num: 2, label: '2. Pricing & Deposit' },
          { num: 3, label: '3. Kit & Add-ons' },
          { num: 4, label: '4. Handover & KYC' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => {
              if (s.num < state.step || validateStep(state.step)) state.setStep(s.num);
            }}
            className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${state.step === s.num
              ? 'bg-[#ff6325] text-white shadow-sm'
              : state.step > s.num
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-slate-100 text-slate-500'
              }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* STEP 1 */}
      {state.step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Gear / Item Title *</label>
              <input
                type="text"
                value={state.title}
                onChange={(e) => state.setField('title', e.target.value)}
                placeholder={preset.titlePlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Brand / Model *</label>
              <input
                type="text"
                value={state.brandModel}
                onChange={(e) => state.setField('brandModel', e.target.value)}
                placeholder={preset.brandPlaceholder}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.brandModel && <p className="mt-1 text-xs text-rose-600">{errors.brandModel}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Available Stock Units *</label>
              <input
                type="number"
                min={1}
                value={state.stockUnits}
                onChange={(e) => state.setField('stockUnits', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.stockUnits && <p className="mt-1 text-xs text-rose-600">{errors.stockUnits}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Min Order Quantity</label>
              <input
                type="number"
                min={1}
                value={state.minOrderQty}
                onChange={(e) => state.setField('minOrderQty', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Rental Category Type</label>
              <select
                value={state.rentalKind}
                onChange={(e) => {
                  setManualKind(true);
                  state.initForKind(e.target.value as RentalKind);
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              >
                <option value="cycle">Cycle Rental</option>
                <option value="sports-bike">Sports Bike Rental</option>
                <option value="bike-rental">Bike Rental</option>
                <option value="car-rental">Self-Drive Car Rental</option>
                <option value="camera">Camera Rental</option>
                <option value="sound-system">Sound System Rental</option>
                <option value="event-equip">Event Equipment Rental</option>
                <option value="vehicle">Vehicle Rental</option>
              </select>
            </div>
          </div>

          {/* Dynamic Category Specs */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                {preset.badge} Specifications
              </p>
              {state.rentalKind === 'cycle' && (
                <button
                  type="button"
                  onClick={() =>
                    state.setField('cycleVariants', [
                      ...state.cycleVariants,
                      { cycleType: 'MTB', frameSize: 'M (17")', gearCount: '21-Speed' },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#ff6325]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              )}
            </div>
            {state.rentalKind === 'cycle' && (
              <div className="space-y-3">
                {state.cycleVariants.map((row, idx) => (
                  <div key={idx} className="grid gap-3 sm:grid-cols-12 items-end">
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs font-bold text-slate-700">Cycle Type</label>
                      <input
                        type="text"
                        value={row.cycleType}
                        onChange={(e) =>
                          state.setField(
                            'cycleVariants',
                            state.cycleVariants.map((r, i) => (i === idx ? { ...r, cycleType: e.target.value } : r))
                          )
                        }
                        placeholder="e.g. MTB / Road / E-Bike"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-xs font-bold text-slate-700">Frame Size</label>
                      <input
                        type="text"
                        value={row.frameSize}
                        onChange={(e) =>
                          state.setField(
                            'cycleVariants',
                            state.cycleVariants.map((r, i) => (i === idx ? { ...r, frameSize: e.target.value } : r))
                          )
                        }
                        placeholder='e.g. M (17")'
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <div className={state.cycleVariants.length > 1 ? 'sm:col-span-3' : 'sm:col-span-4'}>
                      <label className="mb-1 block text-xs font-bold text-slate-700">Gear Setup</label>
                      <input
                        type="text"
                        value={row.gearCount}
                        onChange={(e) =>
                          state.setField(
                            'cycleVariants',
                            state.cycleVariants.map((r, i) => (i === idx ? { ...r, gearCount: e.target.value } : r))
                          )
                        }
                        placeholder="e.g. 21-Speed"
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    {state.cycleVariants.length > 1 && (
                      <div className="sm:col-span-1 flex justify-end pb-1">
                        <button
                          type="button"
                          onClick={() =>
                            state.setField(
                              'cycleVariants',
                              state.cycleVariants.filter((_, i) => i !== idx)
                            )
                          }
                          className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {(state.rentalKind === 'sports-bike' || state.rentalKind === 'bike-rental' || state.rentalKind === 'vehicle') && (
              <div className="grid gap-3 sm:grid-cols-4">
                {state.rentalKind === 'bike-rental' && (
                  <ComboField
                    label="Two-Wheeler Type"
                    value={state.bikeType}
                    onChange={(v) => state.setField('bikeType', v)}
                    options={['Gearless Scooter', 'Commuter Bike', 'Cruiser / Touring', 'EV Scooter', 'Sports Commuter']}
                    placeholder="Select or type (e.g. Scooter / Cruiser)"
                  />
                )}
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">
                    {state.rentalKind === 'bike-rental' ? 'Engine / Range' : 'Engine / Variant'}
                  </label>
                  <input
                    type="text"
                    value={state.engineCc}
                    onChange={(e) => state.setField('engineCc', e.target.value)}
                    placeholder={state.rentalKind === 'bike-rental' ? 'e.g. 110cc / 100 km EV' : 'e.g. 648cc'}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">KM Limit / Day</label>
                  <input
                    type="number"
                    min={0}
                    value={state.kmLimitPerDay}
                    onChange={(e) => state.setField('kmLimitPerDay', Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Extra KM Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={state.extraKmRate}
                    onChange={(e) => state.setField('extraKmRate', Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <ComboField
                  label="Fuel Policy"
                  value={state.fuelPolicy}
                  onChange={(v) => state.setField('fuelPolicy', v)}
                  options={['Full-to-Full', 'Level-to-Level', 'EV Charged']}
                  placeholder="Select or type fuel policy"
                />
              </div>
            )}

            {state.rentalKind === 'car-rental' && (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-4">
                  <ComboField
                    label="Body Type"
                    value={state.carBodyType}
                    onChange={(v) => state.setField('carBodyType', v)}
                    options={['Hatchback', 'Sedan', 'SUV', 'MUV / 7-Seater', 'EV', 'Luxury Sedan']}
                    placeholder="Select or type body type"
                  />
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Transmission</label>
                    <select
                      value={state.transmission}
                      onChange={(e) => state.setField('transmission', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Automatic">Automatic</option>
                      <option value="Manual">Manual</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Fuel Type</label>
                    <select
                      value={state.fuelType}
                      onChange={(e) => state.setField('fuelType', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Petrol">Petrol</option>
                      <option value="Diesel">Diesel</option>
                      <option value="EV">EV</option>
                      <option value="CNG">CNG</option>
                    </select>
                  </div>
                  <ComboField
                    label="Seating"
                    value={state.seatingCapacity}
                    onChange={(v) => state.setField('seatingCapacity', v)}
                    options={['4-Seater', '5-Seater', '6-Seater', '7-Seater', '8-Seater']}
                    placeholder="Select or type seating"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-4 items-end">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">KM Limit / Day (0 = Unlimited)</label>
                    <input
                      type="number"
                      min={0}
                      value={state.kmLimitPerDay}
                      onChange={(e) => state.setField('kmLimitPerDay', Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700">Extra KM Fee (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={state.extraKmRate}
                      onChange={(e) => state.setField('extraKmRate', Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <ComboField
                    label="Fuel Policy"
                    value={state.fuelPolicy}
                    onChange={(v) => state.setField('fuelPolicy', v)}
                    options={['Level-to-Level (Without Fuel)', 'Full-to-Full', 'EV Charged']}
                    placeholder="Select or type fuel policy"
                  />
                  <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.fastagIncluded}
                      onChange={(e) => state.setField('fastagIncluded', e.target.checked)}
                    />
                    FASTag Active
                  </label>
                </div>
              </div>
            )}

            {state.rentalKind === 'camera' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Lens Mount / System</label>
                  <input
                    type="text"
                    value={state.cameraMount}
                    onChange={(e) => state.setField('cameraMount', e.target.value)}
                    placeholder="e.g. Sony E-Mount / Canon RF"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Sensor / Format</label>
                  <input
                    type="text"
                    value={state.sensorFormat}
                    onChange={(e) => state.setField('sensorFormat', e.target.value)}
                    placeholder="e.g. Full Frame 33MP • 4K60"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {state.rentalKind === 'sound-system' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Output Power / Coverage</label>
                  <input
                    type="text"
                    value={state.audioWattage}
                    onChange={(e) => state.setField('audioWattage', e.target.value)}
                    placeholder="e.g. 2000W Active PA (150-300 Guests)"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Mics & Channels</label>
                  <input
                    type="text"
                    value={state.micCount}
                    onChange={(e) => state.setField('micCount', e.target.value)}
                    placeholder="e.g. 2 Wireless Mics + 8-Ch Mixer"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {state.rentalKind === 'event-equip' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Unit Label</label>
                  <input
                    type="text"
                    value={state.eventUnitLabel}
                    onChange={(e) => state.setField('eventUnitLabel', e.target.value)}
                    placeholder="e.g. Per Chair / Per 10x10 Canopy"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Dimensions / Grade</label>
                  <input
                    type="text"
                    value={state.dimensions}
                    onChange={(e) => state.setField('dimensions', e.target.value)}
                    placeholder="e.g. 10ft × 10ft Waterproof"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {/* Custom Specifications */}
            <div className="mt-4 border-t border-slate-200/80 pt-3">
              <p className="mb-2 text-[11px] font-bold text-slate-600">Custom Specifications (Optional)</p>
              {state.customSpecs.length > 0 && (
                <div className="mb-2.5 flex flex-wrap gap-2">
                  {state.customSpecs.map((sp, idx) => (
                    <span
                      key={`${sp.label}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700"
                    >
                      <span className="text-slate-400">{sp.label}:</span> {sp.value}
                      <button
                        type="button"
                        onClick={() =>
                          state.setField(
                            'customSpecs',
                            state.customSpecs.filter((_, i) => i !== idx)
                          )
                        }
                        className="ml-1 text-slate-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {(() => {
                  const specPlaceholders: Record<string, { label: string; value: string }> = {
                    camera: { label: 'Spec name (e.g. Video / Max ISO)', value: 'Value (e.g. 4K 120fps / 100-51200)' },
                    cycle: { label: 'Spec name (e.g. Wheel Size / Range)', value: 'Value (e.g. 29 inch / 60 km)' },
                    'sports-bike': { label: 'Spec name (e.g. Top Speed / Tank)', value: 'Value (e.g. 170 km/h / 13.7L)' },
                    'bike-rental': { label: 'Spec name (e.g. Mileage / Boot Space)', value: 'Value (e.g. 48 kmpl / 22L Underseat)' },
                    'car-rental': { label: 'Spec name (e.g. Airbags / Sunroof)', value: 'Value (e.g. 6 Airbags / Panoramic)' },
                    'sound-system': { label: 'Spec name (e.g. Mixer / Channels)', value: 'Value (e.g. 12-Ch Digital)' },
                    'event-equip': { label: 'Spec name (e.g. Power / Dimensions)', value: 'Value (e.g. 2000W / 10x10 ft)' },
                  };
                  const ph = specPlaceholders[state.rentalKind] || specPlaceholders.camera;
                  return (
                    <>
                      <input
                        type="text"
                        value={newSpecLabel}
                        onChange={(e) => setNewSpecLabel(e.target.value)}
                        placeholder={ph.label}
                        className="flex-1 min-w-[140px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#ff6325]"
                      />
                      <input
                        type="text"
                        value={newSpecValue}
                        onChange={(e) => setNewSpecValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newSpecLabel.trim() && newSpecValue.trim()) {
                            e.preventDefault();
                            state.setField('customSpecs', [
                              ...state.customSpecs,
                              { label: newSpecLabel.trim(), value: newSpecValue.trim() },
                            ]);
                            setNewSpecLabel('');
                            setNewSpecValue('');
                          }
                        }}
                        placeholder={ph.value}
                        className="flex-1 min-w-[140px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#ff6325]"
                      />
                    </>
                  );
                })()}
                <button
                  type="button"
                  onClick={() => {
                    if (!newSpecLabel.trim() || !newSpecValue.trim()) return;
                    state.setField('customSpecs', [
                      ...state.customSpecs,
                      { label: newSpecLabel.trim(), value: newSpecValue.trim() },
                    ]);
                    setNewSpecLabel('');
                    setNewSpecValue('');
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#ff6325]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Spec
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Gear Description *</label>
            <textarea
              rows={3}
              value={state.description}
              onChange={(e) => state.setField('description', e.target.value)}
              placeholder="Describe gear condition, best use-case, maintenance, and pickup highlights..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
            />
            {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Gear Photo (URL or Upload)</label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={state.coverImage}
                onChange={(e) => state.setField('coverImage', e.target.value)}
                placeholder="https://... or upload photo"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                Upload
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {state.step === 2 && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-xs font-bold text-slate-700">Billing Mode</p>
              <p className="text-[11px] text-slate-500">Allow hourly bookings (for cycles/bikes) or daily/per-event pricing</p>
            </div>
            <div className="flex gap-2">
              {[
                { id: 'daily_only', label: 'Daily / Per Event' },
                { id: 'hourly_and_daily', label: 'Hourly + Daily' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => state.setField('billingMode', m.id as any)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${state.billingMode === m.id
                    ? 'border-[#ff6325] bg-orange-50 text-[#ff6325]'
                    : 'border-slate-200 bg-white text-slate-600'
                    }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {state.billingMode === 'hourly_and_daily' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Hourly Rate (₹/hr)</label>
                <input
                  type="number"
                  min={0}
                  value={state.hourlyRate}
                  onChange={(e) => state.setField('hourlyRate', Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Daily / Event Rate (₹/day) *</label>
              <input
                type="number"
                min={1}
                value={state.dailyRate}
                onChange={(e) => state.setField('dailyRate', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.dailyRate && <p className="mt-1 text-xs text-rose-600">{errors.dailyRate}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Weekend Rate (₹/day, optional)</label>
              <input
                type="number"
                min={0}
                value={state.weekendRate}
                onChange={(e) => state.setField('weekendRate', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-5">
            <div className="sm:col-span-2">
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-700">
                  Refundable Security Deposit (₹ • 0% Tax)
                </label>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[10px] font-bold">
                  {[
                    { id: 'per_unit', label: 'Per Unit' },
                    { id: 'per_booking', label: 'Per Booking' },
                  ].map((dm) => (
                    <button
                      key={dm.id}
                      type="button"
                      onClick={() => state.setField('depositMode', dm.id as any)}
                      className={`rounded-md px-2 py-0.5 transition-all ${
                        state.depositMode === dm.id ? 'bg-white text-[#ff6325] shadow-2xs' : 'text-slate-500'
                      }`}
                    >
                      {dm.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min={0}
                value={state.securityDeposit}
                onChange={(e) => state.setField('securityDeposit', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              <p className="mt-1 text-[11px] text-emerald-700">
                100% refundable upon safe gear return • Exempt from GST
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Min Days</label>
              <input
                type="number"
                min={1}
                value={state.minDurationDays}
                onChange={(e) => state.setField('minDurationDays', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Max Days</label>
              <input
                type="number"
                min={1}
                value={state.maxDurationDays}
                onChange={(e) => state.setField('maxDurationDays', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Late Fee (₹/hr)</label>
              <input
                type="number"
                min={0}
                value={state.lateFeePerHour}
                onChange={(e) => state.setField('lateFeePerHour', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {state.step === 3 && (
        <div className="space-y-5">
          {/* Included Free Kit */}
          <div className="space-y-2 rounded-2xl border border-slate-200 p-4">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Free Included Kit / Accessories
            </h4>
            <div className="flex flex-wrap gap-2">
              {state.includedKit.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700"
                >
                  ✓ {item}
                  <button
                    type="button"
                    onClick={() =>
                      state.setField(
                        'includedKit',
                        state.includedKit.filter((_, i) => i !== idx)
                      )
                    }
                    className="text-emerald-600 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={newKitItem}
                onChange={(e) => setNewKitItem(e.target.value)}
                placeholder="Add included kit item (e.g. Spare Battery / Helmet)..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#ff6325]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newKitItem.trim()) return;
                  state.setField('includedKit', [...state.includedKit, newKitItem.trim()]);
                  setNewKitItem('');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Optional Paid Add-ons */}
          <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                <Sparkles className="h-3.5 w-3.5 text-[#ff6325]" /> Optional Paid Add-ons
              </h4>
              <button
                type="button"
                onClick={() =>
                  state.setField('addons', [
                    ...state.addons,
                    {
                      id: `addon-${Date.now()}`,
                      name: '',
                      price: 99,
                      pricingType: 'per_day',
                      stockType: 'REUSABLE',
                      maxStock: 5,
                      currentStock: 5,
                    },
                  ])
                }
                className="text-xs font-bold text-[#ff6325] hover:text-[#e5531a]"
              >
                + Add Add-on
              </button>
            </div>
            {state.addons.map((addon, idx) => {
              const stockType = addon.stockType || 'REUSABLE';
              return (
                <div key={addon.id} className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={addon.name}
                      placeholder="Add-on name (e.g. Extra Helmet / Gimbal)"
                      onChange={(e) =>
                        state.setField(
                          'addons',
                          state.addons.map((a, i) => (i === idx ? { ...a, name: e.target.value } : a))
                        )
                      }
                      className="flex-1 min-w-[160px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#ff6325]"
                    />
                    <div className="relative w-24">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₹</span>
                      <input
                        type="number"
                        min={0}
                        value={addon.price}
                        onChange={(e) =>
                          state.setField(
                            'addons',
                            state.addons.map((a, i) => (i === idx ? { ...a, price: Number(e.target.value) } : a))
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white pl-6 pr-2 py-2 text-xs font-black outline-none focus:border-[#ff6325]"
                      />
                    </div>
                    <select
                      value={addon.pricingType}
                      onChange={(e) =>
                        state.setField(
                          'addons',
                          state.addons.map((a, i) => (i === idx ? { ...a, pricingType: e.target.value as any } : a))
                        )
                      }
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold"
                    >
                      <option value="per_day">Per Day</option>
                      <option value="flat">Flat / Booking</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        state.setField(
                          'addons',
                          state.addons.filter((_, i) => i !== idx)
                        )
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors"
                      title="Remove Add-on"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* 3-Mode Inventory Control */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2 text-[11px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Stock Mode:
                      </span>
                      <div className="inline-flex rounded-xl border border-slate-200 bg-slate-200/60 p-0.5">
                        {[
                          { id: 'REUSABLE', label: '🔄 Reusable (Slot Lock)', color: 'text-blue-600' },
                          { id: 'CONSUMABLE', label: '📦 Consumable (Stock)', color: 'text-amber-600' },
                          { id: 'UNLIMITED', label: '♾️ Unlimited', color: 'text-emerald-600' },
                        ].map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() =>
                              state.setField(
                                'addons',
                                state.addons.map((a, i) =>
                                  i === idx ? { ...a, stockType: mode.id as any } : a
                                )
                              )
                            }
                            className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold transition-all ${
                              stockType === mode.id
                                ? `bg-white ${mode.color} shadow-2xs`
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {stockType !== 'UNLIMITED' && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Max Qty:</span>
                        <input
                          type="number"
                          min={1}
                          value={addon.maxStock ?? 5}
                          onChange={(e) => {
                            const val = Math.max(1, Number(e.target.value));
                            state.setField(
                              'addons',
                              state.addons.map((a, i) =>
                                i === idx ? { ...a, maxStock: val, currentStock: val } : a
                              )
                            );
                          }}
                          className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-black"
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 4 */}
      {state.step === 4 && (
        <div className="space-y-5">
          {/* Handover modes */}
          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Handover &amp; Delivery Options *
            </label>
            <div className="flex flex-wrap gap-3">
              {[
                { id: 'hub_pickup', label: 'Store / Hub Pickup (Free)' },
                { id: 'delivery', label: 'Doorstep / Venue Delivery' },
              ].map((m) => {
                const active = state.handoverModes.includes(m.id as any);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? state.handoverModes.filter((x) => x !== m.id)
                        : [...state.handoverModes, m.id as any];
                      state.setField('handoverModes', next);
                    }}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition-all ${active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-600'
                      }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            {errors.handoverModes && <p className="text-xs text-rose-600">{errors.handoverModes}</p>}

            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              {state.handoverModes.includes('delivery') && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700">Delivery &amp; Pickup Fee (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={state.deliveryFee}
                    onChange={(e) => state.setField('deliveryFee', Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700">Mandatory KYC at Handover</label>
                <select
                  value={state.kycRequirement}
                  onChange={(e) => state.setField('kycRequirement', e.target.value as any)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="driving_license">Original Driving License + Govt ID</option>
                  <option value="govt_id">Original Govt ID (Aadhaar / PAN / Passport)</option>
                  <option value="govt_id_or_student">Aadhaar / College Student ID</option>
                  <option value="custom">Custom KYC...</option>
                </select>
                {state.kycRequirement === 'custom' && (
                  <div className="mt-2 space-y-2">
                    {state.customKycText && (
                      <div className="flex flex-wrap gap-1.5">
                        {state.customKycText
                          .split(' + ')
                          .map((k) => k.trim())
                          .filter(Boolean)
                          .map((item, idx, arr) => (
                            <span
                              key={`${item}-${idx}`}
                              className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#ff6325] border border-orange-200"
                            >
                              {item}
                              <button
                                type="button"
                                onClick={() =>
                                  state.setField(
                                    'customKycText',
                                    arr.filter((_, i) => i !== idx).join(' + ')
                                  )
                                }
                                className="hover:text-rose-600"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                      </div>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customKycInput}
                        onChange={(e) => setCustomKycInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && customKycInput.trim()) {
                            e.preventDefault();
                            const existing = state.customKycText
                              .split(' + ')
                              .map((k) => k.trim())
                              .filter(Boolean);
                            if (!existing.includes(customKycInput.trim())) {
                              state.setField('customKycText', [...existing, customKycInput.trim()].join(' + '));
                            }
                            setCustomKycInput('');
                          }
                        }}
                        placeholder="e.g. Passport / Local Address Proof / Company ID"
                        className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#ff6325]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!customKycInput.trim()) return;
                          const existing = state.customKycText
                            .split(' + ')
                            .map((k) => k.trim())
                            .filter(Boolean);
                          if (!existing.includes(customKycInput.trim())) {
                            state.setField('customKycText', [...existing, customKycInput.trim()].join(' + '));
                          }
                          setCustomKycInput('');
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-[#ff6325]"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={state.operatorAvailable}
                  onChange={(e) => state.setField('operatorAvailable', e.target.checked)}
                />
                <Wrench className="h-3.5 w-3.5 text-[#ff6325]" />
                Technician / Setup Operator Available (₹
                <input
                  type="number"
                  min={0}
                  value={state.operatorFee}
                  onChange={(e) => state.setField('operatorFee', Number(e.target.value))}
                  className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-xs font-bold"
                />
                )
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={state.damageWaiverAvailable}
                  onChange={(e) => state.setField('damageWaiverAvailable', e.target.checked)}
                />
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Offer Damage Waiver (₹
                <input
                  type="number"
                  min={0}
                  value={state.damageWaiverFee}
                  onChange={(e) => state.setField('damageWaiverFee', Number(e.target.value))}
                  className="w-16 rounded border border-slate-200 px-1.5 py-0.5 text-xs font-bold"
                />
                /day)
              </label>
            </div>

            {/* Available Pick-up Time Slots */}
            <div className="border-t border-slate-200/70 pt-3">
              <label className="mb-2 block text-xs font-bold text-slate-700">
                Available Pick-up Time Slots ({state.pickupTimeSlots.length})
              </label>
              <div className="flex flex-wrap gap-1.5">
                {state.pickupTimeSlots.map((slot, idx) => (
                  <span
                    key={`${slot}-${idx}`}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                  >
                    {slot}
                    {state.pickupTimeSlots.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          state.setField(
                            'pickupTimeSlots',
                            state.pickupTimeSlots.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-2xs">
                  <Clock className="h-3.5 w-3.5 text-[#ff6325]" />
                  <select
                    aria-label="Pick-up hour"
                    value={slotHour}
                    onChange={(e) => setSlotHour(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                  >
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs font-bold text-slate-400">:</span>
                  <select
                    aria-label="Pick-up minute"
                    value={slotMinute}
                    onChange={(e) => setSlotMinute(e.target.value)}
                    className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                  >
                    {['00', '15', '30', '45'].map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <div className="ml-1 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[10px] font-bold">
                    {(['AM', 'PM'] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSlotPeriod(p)}
                        className={`rounded-md px-2 py-0.5 transition-all ${
                          slotPeriod === p ? 'bg-white text-[#ff6325] shadow-2xs' : 'text-slate-500'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const formatted = `${slotHour}:${slotMinute} ${slotPeriod}`;
                    if (!state.pickupTimeSlots.includes(formatted)) {
                      state.setField('pickupTimeSlots', [...state.pickupTimeSlots, formatted]);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-[#ff6325] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Slot
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Cancellation Policy</label>
              <select
                value={state.cancellationPolicy}
                onChange={(e) => state.setField('cancellationPolicy', e.target.value as any)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="flexible">Flexible (Free cancel 24h before pickup)</option>
                <option value="moderate">Moderate (50% refund up to 12h before)</option>
                <option value="non_refundable">Non-Refundable</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">GST Slab (on rental only)</label>
              <select
                value={state.gstPercent}
                onChange={(e) => state.setField('gstPercent', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value={0}>0% GST (Exempt)</option>
                <option value={5}>5% GST</option>
                <option value={12}>12% GST</option>
                <option value={18}>18% GST</option>
              </select>
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={state.gstInclusive}
                  onChange={(e) => state.setField('gstInclusive', e.target.checked)}
                />
                Prices Inclusive of GST
              </label>
            </div>
          </div>

          {/* Live User App Preview */}
          <div className="rounded-2xl border border-orange-200 bg-orange-50/40 p-4">
            <p className="mb-2 text-[11px] font-black uppercase tracking-wider text-[#ff6325]">
              Live User App Preview
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-black text-white">
                    {preset.badge}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {state.brandModel || preset.defaultBrand} • {state.stockUnits} in stock
                  </span>
                </div>
                <p className="mt-1 text-base font-extrabold text-slate-900">
                  {state.title || preset.defaultTitle}
                </p>
                <p className="text-xs text-slate-500">
                  Deposit: ₹{state.securityDeposit}{state.depositMode === 'per_unit' ? '/unit' : ''} (Refundable) •{' '}
                  {state.kycRequirement === 'driving_license'
                    ? 'DL Required'
                    : state.kycRequirement === 'govt_id_or_student'
                      ? 'Aadhaar / Student ID'
                      : state.kycRequirement === 'custom'
                        ? state.customKycText || 'Custom KYC'
                        : 'Govt ID Required'}
                </p>
              </div>
              <div className="text-right">
                <span className="block text-[11px] font-bold text-slate-400">DAILY RATE</span>
                <span className="text-xl font-black text-[#ff6325]">₹{state.dailyRate}</span>
                <span className="text-xs text-slate-500"> / day</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Nav */}
      {errors.form && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700">
          {errors.form}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => (state.step > 1 ? state.setStep(state.step - 1) : onClose())}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
        >
          {state.step > 1 ? '← Back' : 'Cancel'}
        </button>

        {state.step < 4 ? (
          <button
            type="button"
            onClick={() => {
              if (validateStep(state.step)) state.setStep(state.step + 1);
            }}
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
            <Check className="h-4 w-4" /> {saving ? 'Publishing...' : 'Publish Rental Gear'}
          </button>
        )}
      </div>
    </div>
  );
}

