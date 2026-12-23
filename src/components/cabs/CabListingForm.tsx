'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plane,
  Plus,
  Route,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { api } from '@/lib/api';
import { useCabOpsStore } from '@/lib/cabOpsStore';
import {
  CAB_PLATFORM_COMMISSION_PERCENT,
  CAB_PLATFORM_GST_PERCENT,
  CAB_RATE_CARD_VERSION,
  PLATFORM_CAB_ADDONS,
  computeOwnerPayoutBreakdown,
  getPlatformTierTariff,
} from '@/lib/cabPlatformRates';
import {
  cabStep1Schema,
  DEFAULT_CAB_ADDONS,
  DEFAULT_CAB_INCLUSIONS,
  DEFAULT_CAB_SLOTS,
  DEFAULT_LOCAL_PACKAGES,
  useCabFormStore,
} from '@/lib/cabFormStore';

function CabComboField({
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
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <div ref={ref} className="relative">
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

export default function CabListingForm({
  serviceId,
  listingId,
  onClose,
}: {
  serviceId: string;
  listingId: string;
  onClose: () => void;
}) {
  const { services, currentMerchant, updateService } = useVendorStore();
  const state = useCabFormStore();
  const { byMerchant: opsByMerchant, loadMerchantOps } = useCabOpsStore();

  const merchantId = currentMerchant?.id || 'default';
  useEffect(() => {
    loadMerchantOps(merchantId);
  }, [merchantId, loadMerchantOps]);

  const registeredTierVehicles = useMemo(() => {
    const vehicles = opsByMerchant[merchantId]?.vehicles || [];
    const tierLower = (state.cabTier || '').toLowerCase();
    return vehicles.filter(
      (v) => v.status !== 'MAINTENANCE' && v.cabTier.toLowerCase() === tierLower
    );
  }, [opsByMerchant, merchantId, state.cabTier]);

  const registeredTierFleetCount = registeredTierVehicles.length;
  const platformTariff = useMemo(() => getPlatformTierTariff(state.cabTier), [state.cabTier]);

  useEffect(() => {
    // Enforce Rule 1: Sync tier tariff fields from BOKSPOT Platform Rate Card
    state.setField('rideNowBaseFare', platformTariff.rideNowBaseFare);
    state.setField('rideNowIncludedKm', platformTariff.rideNowIncludedKm);
    state.setField('rideNowPerKm', platformTariff.rideNowExtraPerKm);
    state.setField('rideNowMinFare', platformTariff.rideNowMinFare);
    state.setField('airportFlatFare', platformTariff.airportFlatFare);
    state.setField('airportFreeWaitMins', platformTariff.airportFreeWaitMins);
    state.setField('waitingChargePerHr', platformTariff.airportWaitPerHr);
    state.setField('oneWayPerKm', platformTariff.oneWayPerKm);
    state.setField('oneWayMinKm', platformTariff.oneWayMinKm);
    state.setField('roundTripPerKm', platformTariff.roundTripPerKm);
    state.setField('roundTripMinKmPerDay', platformTariff.roundTripMinKmPerDay);
    state.setField('driverAllowancePerDay', platformTariff.driverAllowancePerDay);
    state.setField('extraKmRate', platformTariff.extraKmRate);
    state.setField('extraHrRate', platformTariff.extraHrRate);
    state.setField('nightAllowance', platformTariff.nightAllowance);
    state.setField('gstPercent', CAB_PLATFORM_GST_PERCENT);
    state.setField('localPackages', platformTariff.hourlyPackages.map((p) => {
      const existing = state.localPackages.find((lp) => lp.id === p.id);
      return { ...p, enabled: existing ? existing.enabled : true };
    }));
  }, [platformTariff]);

  useEffect(() => {
    if (registeredTierFleetCount > 0) {
      if (state.fleetCount !== registeredTierFleetCount) {
        state.setField('fleetCount', registeredTierFleetCount);
      }
      if (!state.vehicleModels.trim()) {
        const models = Array.from(new Set(registeredTierVehicles.map((v) => v.model).filter(Boolean))).join(' / ');
        if (models) state.setField('vehicleModels', models);
      }
    }
  }, [registeredTierFleetCount, registeredTierVehicles, state.cabTier]);

  const [newInclusion, setNewInclusion] = useState('');
  const [customPkgHours, setCustomPkgHours] = useState('6');
  const [customPkgKm, setCustomPkgKm] = useState('60');
  const [customPkgPrice, setCustomPkgPrice] = useState('1499');
  const [slotHour, setSlotHour] = useState('07');
  const [slotMinute, setSlotMinute] = useState('00');
  const [slotPeriod, setSlotPeriod] = useState<'AM' | 'PM'>('AM');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentService = useMemo(() => {
    for (const s of services) {
      if (s.id === serviceId || s.category === serviceId || s.name === serviceId) return s;
    }
    return null;
  }, [services, serviceId]);

  useEffect(() => {
    if (listingId === 'new') {
      state.resetDefaults();
      return;
    }
    const existing = currentService?.listings?.find((l: any) => l.id === listingId) as any;
    if (!existing) return;
    const m = existing.cabMeta || {};
    state.hydrate({
      step: 1,
      title: existing.name || '',
      cabTier: m.cabTier || 'Sedan',
      vehicleModels: m.vehicleModels || '',
      seats: Number(m.seats ?? 4),
      luggageBags: Number(m.luggageBags ?? 3),
      fuelType: m.fuelType || 'Diesel / CNG',
      acEnabled: Boolean(m.acEnabled ?? true),
      fleetCount: Number(m.fleetCount ?? 5),
      description: existing.description || '',
      coverImage: existing.imageUrl || '',
      enableRideNow: Boolean(m.enableRideNow ?? true),
      rideNowBaseFare: Number(m.rideNowBaseFare ?? 50),
      rideNowIncludedKm: Number(m.rideNowIncludedKm ?? 2),
      rideNowPerKm: Number(m.rideNowPerKm ?? 14),
      rideNowMinFare: Number(m.rideNowMinFare ?? 100),
      enableLocal: Boolean(m.enableLocal ?? true),
      localPackages: Array.isArray(m.localPackages) ? m.localPackages : DEFAULT_LOCAL_PACKAGES,
      enableAirport: Boolean(m.enableAirport ?? true),
      airportFlatFare: Number(m.airportFlatFare ?? 1199),
      airportFreeWaitMins: Number(m.airportFreeWaitMins ?? 45),
      waitingChargePerHr: Number(m.waitingChargePerHr ?? 180),
      enableOneWay: Boolean(m.enableOneWay ?? true),
      oneWayPerKm: Number(m.oneWayPerKm ?? 15),
      oneWayMinKm: Number(m.oneWayMinKm ?? 130),
      enableRoundTrip: Boolean(m.enableRoundTrip ?? true),
      roundTripPerKm: Number(m.roundTripPerKm ?? 14),
      roundTripMinKmPerDay: Number(m.roundTripMinKmPerDay ?? 250),
      driverAllowancePerDay: Number(m.driverAllowancePerDay ?? 350),
      extraKmRate: Number(m.extraKmRate ?? 15),
      extraHrRate: Number(m.extraHrRate ?? 180),
      nightAllowance: Number(m.nightAllowance ?? 250),
      inclusions: Array.isArray(m.inclusions) ? m.inclusions : DEFAULT_CAB_INCLUSIONS,
      exclusionsNote: m.exclusionsNote || 'Toll, State Permit & Parking payable on actuals unless All-Inclusive pack is selected.',
      addons: Array.isArray(m.addons) ? m.addons : DEFAULT_CAB_ADDONS,
      pickupTimeSlots: Array.isArray(m.pickupTimeSlots) && m.pickupTimeSlots.length > 0 ? m.pickupTimeSlots : DEFAULT_CAB_SLOTS,
      cancellationPolicy: m.cancellationPolicy || 'flexible',
      gstPercent: Number(m.gstPercent ?? 5),
      gstInclusive: Boolean(m.gstInclusive ?? false),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listingId, currentService?.id]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') state.setField('coverImage', reader.result);
    };
    reader.readAsDataURL(file);
  };

  const validateStep = (s: number): boolean => {
    setErrors({});
    if (s === 1) {
      const res = cabStep1Schema.safeParse({
        title: state.title,
        vehicleModels: state.vehicleModels,
        description: state.description,
        fleetCount: Number(state.fleetCount),
      });
      if (!res.success) {
        const next: Record<string, string> = {};
        res.error.issues.forEach((iss) => {
          next[String(iss.path[0])] = iss.message;
        });
        setErrors(next);
        return false;
      }
      return true;
    }
    if (s === 2) {
      if (!state.enableRideNow && !state.enableLocal && !state.enableAirport && !state.enableOneWay && !state.enableRoundTrip) {
        setErrors({ tripModes: 'Enable at least one trip mode (Ride Now, Local, Airport, One-Way, or Round-Trip)' });
        return false;
      }
      return true;
    }
    return true;
  };

  const computeBaseStartingPrice = () => {
    const candidates: number[] = [];
    if (state.enableRideNow && state.rideNowMinFare > 0) candidates.push(Number(state.rideNowMinFare));
    if (state.enableLocal) {
      const enabledPkgs = state.localPackages.filter((p) => p.enabled && p.price > 0);
      if (enabledPkgs.length > 0) candidates.push(Math.min(...enabledPkgs.map((p) => Number(p.price))));
    }
    if (state.enableAirport && state.airportFlatFare > 0) candidates.push(Number(state.airportFlatFare));
    if (state.enableOneWay && state.oneWayPerKm > 0) candidates.push(Number(state.oneWayPerKm) * Number(state.oneWayMinKm || 100));
    if (state.enableRoundTrip && state.roundTripPerKm > 0) candidates.push(Number(state.roundTripPerKm) * Number(state.roundTripMinKmPerDay || 250));
    return candidates.length > 0 ? Math.min(...candidates) : 999;
  };

  const handleSave = async () => {
    if (!validateStep(1) || !validateStep(2)) return;
    setIsSubmitting(true);
    try {
      const startingPrice = computeBaseStartingPrice();
      const newListingId = listingId === 'new' ? `list_${Date.now()}` : listingId;
      const targetId = currentService?.id || serviceId;
      const targetService: any = currentService || {
        id: targetId,
        merchantId: currentMerchant?.id || '',
        name: currentMerchant?.category || 'Cab / Taxi Booking',
        category: currentMerchant?.category || 'Cab / Taxi Booking',
        listings: [],
      };
      const payload = {
        id: newListingId,
        name: state.title.trim(),
        description: state.description.trim(),
        basePrice: startingPrice,
        priceUnit: '/ trip',
        imageUrl: state.coverImage.trim(),
        isAvailable: true,
        cabMeta: {
          rateCardVersion: CAB_RATE_CARD_VERSION,
          platformControlled: true,
          cabTier: state.cabTier.trim() || 'Sedan',
          vehicleModels: state.vehicleModels.trim(),
          seats: Number(state.seats),
          luggageBags: Number(state.luggageBags),
          fuelType: state.fuelType,
          acEnabled: state.acEnabled,
          fleetCount: Number(state.fleetCount),
          enableRideNow: state.enableRideNow,
          rideNowBaseFare: Number(state.rideNowBaseFare),
          rideNowIncludedKm: Number(state.rideNowIncludedKm),
          rideNowPerKm: Number(state.rideNowPerKm),
          rideNowMinFare: Number(state.rideNowMinFare),
          enableLocal: state.enableLocal,
          localPackages: state.localPackages,
          enableAirport: state.enableAirport,
          airportFlatFare: Number(state.airportFlatFare),
          airportFreeWaitMins: Number(state.airportFreeWaitMins),
          waitingChargePerHr: Number(state.waitingChargePerHr),
          enableOneWay: state.enableOneWay,
          oneWayPerKm: Number(state.oneWayPerKm),
          oneWayMinKm: Number(state.oneWayMinKm),
          enableRoundTrip: state.enableRoundTrip,
          roundTripPerKm: Number(state.roundTripPerKm),
          roundTripMinKmPerDay: Number(state.roundTripMinKmPerDay),
          driverAllowancePerDay: Number(state.driverAllowancePerDay),
          extraKmRate: Number(state.extraKmRate),
          extraHrRate: Number(state.extraHrRate),
          nightAllowance: Number(state.nightAllowance),
          inclusions: state.inclusions,
          exclusionsNote: state.exclusionsNote.trim(),
          addons: state.addons,
          pickupTimeSlots: state.pickupTimeSlots,
          cancellationPolicy: state.cancellationPolicy,
          gstPercent: Number(state.gstPercent),
          gstInclusive: state.gstInclusive,
        },
      };

      const existingListings = targetService.listings || [];
      const exists = existingListings.some((l: any) => l.id === newListingId);
      const updatedListings = exists
        ? existingListings.map((l: any) => (l.id === newListingId ? payload : l))
        : [...existingListings, payload];

      const updatedSvc = { ...targetService, basePrice: startingPrice, listings: updatedListings };
      if (typeof window !== 'undefined') {
        try {
          if (localStorage.getItem(`custom_service_override_${targetId}`)) {
            localStorage.setItem(`custom_service_override_${targetId}`, JSON.stringify(updatedSvc));
          }
        } catch {}
      }
      await updateService(updatedSvc);
      try {
        await api.services.update(targetId, { basePrice: startingPrice, listings: updatedListings });
      } catch (err) {
        console.warn('Backend cab listing sync warning:', err);
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-orange-50 text-[#ff6325]">
            <Car className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-900">
                {listingId === 'new' ? 'Create Cab / Taxi Listing' : 'Edit Cab / Taxi Listing'}
              </h2>
              <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#ff6325]">
                CAB & TAXI BOOKING
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Chauffeur-driven local packages, airport transfers & outstation cabs (0% security deposit)
            </p>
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
      <div className="my-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { num: 1, label: '1. Cab & Specs' },
          { num: 2, label: '2. Trip Modes & Fare' },
          { num: 3, label: '3. Inclusions & Add-ons' },
          { num: 4, label: '4. Slots & Tax' },
        ].map((st) => {
          const active = state.step === st.num;
          const done = state.step > st.num;
          return (
            <button
              key={st.num}
              type="button"
              onClick={() => {
                if (st.num < state.step || validateStep(state.step)) state.setStep(st.num);
              }}
              className={`rounded-xl px-3 py-2 text-xs font-bold transition-all ${
                active
                  ? 'bg-[#ff6325] text-white shadow-xs'
                  : done
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {st.label}
            </button>
          );
        })}
      </div>

      {/* STEP 1: CAB & SPECS */}
      {state.step === 1 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Cab / Service Title *</label>
              <input
                type="text"
                value={state.title}
                onChange={(e) => state.setField('title', e.target.value)}
                placeholder="e.g. Executive AC Sedan (Dzire / Etios)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Vehicle Model(s) *</label>
              <input
                type="text"
                value={state.vehicleModels}
                onChange={(e) => state.setField('vehicleModels', e.target.value)}
                placeholder="e.g. Swift Dzire / Toyota Etios / Aura"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.vehicleModels && <p className="mt-1 text-xs text-rose-600">{errors.vehicleModels}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <CabComboField
              label="Cab Tier"
              value={state.cabTier}
              onChange={(v) => state.setField('cabTier', v)}
              options={['Mini / Hatchback', 'Sedan', 'SUV', 'Premium SUV / Innova', 'EV Cab', 'Auto Rickshaw', 'Tempo Traveller', 'Luxury Sedan']}
            />
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Passenger Seats</label>
              <input
                type="number"
                min={1}
                value={state.seats}
                onChange={(e) => state.setField('seats', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Luggage Bags</label>
              <input
                type="number"
                min={0}
                value={state.luggageBags}
                onChange={(e) => state.setField('luggageBags', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label className="block text-xs font-bold text-slate-700">Available Fleet Count *</label>
                {registeredTierFleetCount > 0 && (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                    ✓ Auto-synced from Fleet ({registeredTierFleetCount})
                  </span>
                )}
              </div>
              <input
                type="number"
                min={1}
                value={state.fleetCount}
                onChange={(e) => state.setField('fleetCount', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              {errors.fleetCount && <p className="mt-1 text-xs text-rose-600">{errors.fleetCount}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 items-end">
            <CabComboField
              label="Fuel Type"
              value={state.fuelType}
              onChange={(v) => state.setField('fuelType', v)}
              options={['Diesel / CNG', 'Petrol / CNG', 'Petrol', 'Diesel', 'EV Electric']}
            />
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={state.acEnabled}
                onChange={(e) => state.setField('acEnabled', e.target.checked)}
              />
              Air-Conditioned (AC) Cab Included
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Cab Service Description *</label>
            <textarea
              rows={3}
              value={state.description}
              onChange={(e) => state.setField('description', e.target.value)}
              placeholder="Describe vehicle comfort, verified chauffeurs, airport meet-and-greet, and highway readiness..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
            />
            {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Cab Photo (URL or Upload)</label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={state.coverImage}
                onChange={(e) => state.setField('coverImage', e.target.value)}
                placeholder="https://... or upload photo"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" /> Upload
                <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: TRIP MODES & BOKSPOT STANDARD RATE CARD (READ-ONLY) */}
      {state.step === 2 && (
        <div className="space-y-4">
          {errors.tripModes && <p className="text-xs font-bold text-rose-600">{errors.tripModes}</p>}

          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-indigo-800">
                🔒 BOKSPOT Standard Rate Card (v{CAB_RATE_CARD_VERSION}) • {platformTariff.tierKey}
              </p>
              <p className="text-[11px] font-semibold text-indigo-700 mt-0.5">
                Rates are controlled by BOKSPOT for zero price conflicts. Toggle the trip modes you accept below.
              </p>
            </div>
            <span className="rounded-full bg-white border border-indigo-200 px-3 py-1 text-[11px] font-black text-indigo-700">
              Platform Fee: {CAB_PLATFORM_COMMISSION_PERCENT}% • GST: {CAB_PLATFORM_GST_PERCENT}%
            </span>
          </div>

          {/* 0. Ride Now */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
                <Car className="h-4 w-4 text-[#ff6325]" /> Ride Now (City Point-to-Point • 5–10 mins)
              </span>
              <input
                type="checkbox"
                checked={state.enableRideNow}
                onChange={(e) => state.setField('enableRideNow', e.target.checked)}
              />
            </label>
            {state.enableRideNow && (
              <div className="grid gap-2 sm:grid-cols-4 text-xs">
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Base Fare</span>
                  <p className="font-black text-slate-900">₹{platformTariff.rideNowBaseFare} ({platformTariff.rideNowIncludedKm} km incl.)</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Extra Distance</span>
                  <p className="font-black text-slate-900">₹{platformTariff.rideNowExtraPerKm}/km</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Minimum Fare</span>
                  <p className="font-black text-slate-900">₹{platformTariff.rideNowMinFare}</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Waiting</span>
                  <p className="font-black text-slate-900">{platformTariff.rideNowFreeWaitMins}m free • ₹{platformTariff.rideNowWaitPerMin}/min</p>
                </div>
              </div>
            )}
          </div>

          {/* 1. Local Hourly Packages */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
                <Clock className="h-4 w-4 text-[#ff6325]" /> Local Hourly Packages
              </span>
              <input
                type="checkbox"
                checked={state.enableLocal}
                onChange={(e) => state.setField('enableLocal', e.target.checked)}
              />
            </label>
            {state.enableLocal && (
              <div className="grid gap-3 sm:grid-cols-3">
                {state.localPackages.map((pkg, idx) => (
                  <label key={pkg.id} className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{pkg.label}</p>
                      <p className="text-sm font-black text-[#ff6325]">₹{pkg.price}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={pkg.enabled}
                      onChange={(e) => {
                        const next = [...state.localPackages];
                        next[idx] = { ...pkg, enabled: e.target.checked };
                        state.setField('localPackages', next);
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* 2. Airport Transfer */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
                <Plane className="h-4 w-4 text-[#ff6325]" /> Airport Transfer (Flat Pickup / Drop)
              </span>
              <input
                type="checkbox"
                checked={state.enableAirport}
                onChange={(e) => state.setField('enableAirport', e.target.checked)}
              />
            </label>
            {state.enableAirport && (
              <div className="grid gap-2 sm:grid-cols-2 text-xs">
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Platform Flat Fare</span>
                  <p className="font-black text-slate-900">₹{platformTariff.airportFlatFare}</p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Airport Waiting Policy</span>
                  <p className="font-black text-slate-900">{platformTariff.airportFreeWaitMins} mins free • ₹{platformTariff.airportWaitPerHr}/hr post-grace</p>
                </div>
              </div>
            )}
          </div>

          {/* 3. Outstation One-Way & Round-Trip */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
              <Route className="h-4 w-4 text-[#ff6325]" /> Outstation Trips
            </div>
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3">
                <div>
                  <p className="font-bold text-slate-800">Outstation One-Way</p>
                  <p className="text-slate-600 font-semibold">₹{platformTariff.oneWayPerKm}/km • Min {platformTariff.oneWayMinKm} km</p>
                </div>
                <input
                  type="checkbox"
                  checked={state.enableOneWay}
                  onChange={(e) => state.setField('enableOneWay', e.target.checked)}
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white p-3">
                <div>
                  <p className="font-bold text-slate-800">Outstation Round-Trip</p>
                  <p className="text-slate-600 font-semibold">₹{platformTariff.roundTripPerKm}/km • Min {platformTariff.roundTripMinKmPerDay} km/d • Driver ₹{platformTariff.driverAllowancePerDay}/d</p>
                </div>
                <input
                  type="checkbox"
                  checked={state.enableRoundTrip}
                  onChange={(e) => state.setField('enableRoundTrip', e.target.checked)}
                />
              </label>
            </div>
          </div>

          {/* Sample Owner Payout Breakdown */}
          {(() => {
            const sampleBase = platformTariff.hourlyPackages[0]?.price || 999;
            const gst = Math.round((sampleBase * CAB_PLATFORM_GST_PERCENT) / 100);
            const payout = computeOwnerPayoutBreakdown(sampleBase + gst, gst, 0);
            return (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                <p className="text-xs font-black uppercase tracking-wider text-emerald-800">
                  💰 Sample Owner Payout Transparency (on {platformTariff.hourlyPackages[0]?.label || '4 Hr'} Trip)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-100">
                    <span className="text-[10px] font-bold text-slate-400">Customer Pays</span>
                    <p className="font-black text-slate-900">₹{payout.customerTotal}</p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-100">
                    <span className="text-[10px] font-bold text-slate-400">GST ({CAB_PLATFORM_GST_PERCENT}%)</span>
                    <p className="font-black text-slate-700">₹{payout.gstAmount}</p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-100">
                    <span className="text-[10px] font-bold text-slate-400">BOKSPOT Fee ({payout.commissionPercent}%)</span>
                    <p className="font-black text-rose-600">-₹{payout.platformCommission}</p>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-200">
                    <span className="text-[10px] font-bold text-emerald-700">Your Net Earnings</span>
                    <p className="font-black text-emerald-700">₹{payout.ownerNetEarnings}</p>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* STEP 3: INCLUSIONS & ADD-ONS */}
      {state.step === 3 && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
              Included in Base Fare
            </label>
            <div className="flex flex-wrap gap-2">
              {state.inclusions.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700"
                >
                  ✓ {item}
                  <button
                    type="button"
                    onClick={() => state.setField('inclusions', state.inclusions.filter((_, i) => i !== idx))}
                    className="ml-1 text-emerald-500 hover:text-rose-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newInclusion}
                onChange={(e) => setNewInclusion(e.target.value)}
                placeholder="Add inclusion (e.g. Mineral Water / Newspaper)..."
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#ff6325]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newInclusion.trim()) return;
                  state.setField('inclusions', [...state.inclusions, newInclusion.trim()]);
                  setNewInclusion('');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-[#ff6325]"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Exclusions / Extra Charges Note</label>
              <input
                type="text"
                value={state.exclusionsNote}
                onChange={(e) => state.setField('exclusionsNote', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-[#ff6325]"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700">
                <Sparkles className="h-3.5 w-3.5 text-[#ff6325]" /> Platform Add-ons (Owner Availability &amp; Stock)
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                Prices are fixed by BOKSPOT Rate Card
              </span>
            </div>

            {PLATFORM_CAB_ADDONS.map((pad) => {
              const existing = state.addons.find((a) => a.id === pad.id || a.name === pad.name);
              const enabled = Boolean(existing);
              const maxQty = existing?.maxStock ?? pad.defaultMaxStock;
              return (
                <div key={pad.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => {
                        if (e.target.checked) {
                          state.setField('addons', [
                            ...state.addons.filter((a) => a.id !== pad.id),
                            {
                              id: pad.id,
                              name: pad.name,
                              price: pad.price,
                              pricingType: pad.pricingType,
                              stockType: pad.stockType,
                              maxStock: pad.defaultMaxStock,
                            },
                          ]);
                        } else {
                          state.setField('addons', state.addons.filter((a) => a.id !== pad.id && a.name !== pad.name));
                        }
                      }}
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{pad.name}</p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        🔒 ₹{pad.price} {pad.pricingType === 'per_day' ? '/ day' : 'flat'} • {pad.stockType}
                      </p>
                    </div>
                  </label>
                  {enabled && pad.stockType !== 'UNLIMITED' && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">STOCK QTY:</span>
                      <input
                        type="number"
                        min={1}
                        value={maxQty}
                        onChange={(e) => {
                          const qty = Math.max(1, Number(e.target.value));
                          state.setField(
                            'addons',
                            state.addons.map((a) => (a.id === pad.id || a.name === pad.name ? { ...a, maxStock: qty } : a))
                          );
                        }}
                        className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-bold outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP 4: SLOTS & TAX */}
      {state.step === 4 && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <label className="block text-xs font-bold text-slate-700">
              Available Pickup Time Slots ({state.pickupTimeSlots.length})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {state.pickupTimeSlots.map((slot, idx) => (
                <span
                  key={`${slot}-${idx}`}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700"
                >
                  {slot}
                  {state.pickupTimeSlots.length > 1 && (
                    <button
                      type="button"
                      onClick={() => state.setField('pickupTimeSlots', state.pickupTimeSlots.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5">
                <Clock className="h-3.5 w-3.5 text-[#ff6325]" />
                <select
                  value={slotHour}
                  onChange={(e) => setSlotHour(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                >
                  {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                <span className="text-xs font-bold text-slate-400">:</span>
                <select
                  value={slotMinute}
                  onChange={(e) => setSlotMinute(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer"
                >
                  {['00', '15', '30', '45'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <div className="ml-1 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[10px] font-bold">
                  {(['AM', 'PM'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSlotPeriod(p)}
                      className={`rounded-md px-2 py-0.5 ${slotPeriod === p ? 'bg-white text-[#ff6325] shadow-2xs' : 'text-slate-500'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const f = `${slotHour}:${slotMinute} ${slotPeriod}`;
                  if (!state.pickupTimeSlots.includes(f)) state.setField('pickupTimeSlots', [...state.pickupTimeSlots, f]);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-[#ff6325]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Slot
              </button>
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
                <option value="flexible">Flexible (Free cancel up to 2h before pickup)</option>
                <option value="moderate">Moderate (50% refund up to 6h before)</option>
                <option value="non_refundable">Non-Refundable</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">GST Slab (Transport Cab Standard: 5%)</label>
              <select
                value={state.gstPercent}
                onChange={(e) => state.setField('gstPercent', Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value={5}>5% GST (Standard Cab)</option>
                <option value={12}>12% GST</option>
                <option value={0}>0% Exempt</option>
              </select>
              <label className="mt-2 flex items-center gap-2 text-xs font-semibold text-slate-600">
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
          <div className="rounded-2xl border border-orange-200 bg-orange-50/50 p-4">
            <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-[#ff6325]">Live User App Preview</p>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-black text-white">
                    {state.cabTier.toUpperCase()}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {state.seats} Seats • {state.luggageBags} Bags • {state.acEnabled ? 'AC' : 'Non-AC'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-black text-slate-900">{state.title || 'Cab Title'}</p>
                <p className="text-[11px] font-semibold text-slate-500">
                  Chauffeur Included • ₹0 Security Deposit • {state.fleetCount} Cabs Ready
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase text-slate-400">Starting From</span>
                <p className="text-lg font-black text-[#ff6325]">₹{computeBaseStartingPrice()}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer Nav */}
      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <button
          type="button"
          onClick={() => (state.step > 1 ? state.setStep(state.step - 1) : onClose())}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ChevronLeft className="h-4 w-4" /> {state.step > 1 ? 'Back' : 'Cancel'}
        </button>

        {state.step < 4 ? (
          <button
            type="button"
            onClick={() => {
              if (validateStep(state.step)) state.setStep(state.step + 1);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-[#ff6325] px-5 py-2.5 text-xs font-black text-white hover:bg-[#e5551c]"
          >
            Continue <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Check className="h-4 w-4" /> {isSubmitting ? 'Publishing...' : 'Publish Cab Service'}
          </button>
        )}
      </div>
    </div>
  );
}
