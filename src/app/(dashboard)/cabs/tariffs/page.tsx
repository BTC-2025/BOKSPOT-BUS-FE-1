'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Car, CheckCircle2, Clock, Lock, Plane, Route, Sparkles } from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { useCabOpsStore } from '@/lib/cabOpsStore';
import {
  CAB_PLATFORM_COMMISSION_PERCENT,
  CAB_PLATFORM_GST_PERCENT,
  CAB_RATE_CARD_VERSION,
  PLATFORM_CAB_ADDONS,
  PLATFORM_TIER_TARIFFS,
  computeOwnerPayoutBreakdown,
} from '@/lib/cabPlatformRates';
import {
  CabOwnerPreferences,
  fetchCabPreferencesFromBackend,
  loadCabPreferences,
  saveCabPreferences,
  syncCabFleetToCatalogServices,
} from '@/lib/cabFleetSync';

export default function CabTariffsAndPrefsPage() {
  const { currentMerchant, services, updateService } = useVendorStore();
  const { byMerchant, loadMerchantOps } = useCabOpsStore();

  const merchantId = currentMerchant?.id || 'default';
  const [prefs, setPrefs] = useState<CabOwnerPreferences>(() => loadCabPreferences(merchantId));
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    loadMerchantOps(merchantId);
    fetchCabPreferencesFromBackend(merchantId).then((p) => setPrefs(p));
  }, [merchantId, loadMerchantOps]);

  const vehicles = byMerchant[merchantId]?.vehicles || [];
  const drivers = byMerchant[merchantId]?.drivers || [];

  const handleSavePrefs = (nextPrefs: CabOwnerPreferences) => {
    setPrefs(nextPrefs);
    saveCabPreferences(merchantId, nextPrefs);
    syncCabFleetToCatalogServices({
      merchantId,
      merchantName: currentMerchant?.merchantName,
      merchantCity: currentMerchant?.city,
      merchantCategory: currentMerchant?.category,
      vehicles,
      drivers,
      prefs: nextPrefs,
      services,
      updateService,
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2500);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text-primary flex items-center gap-2.5">
            <Lock className="text-[#ff6325]" size={22} />
            BOKSPOT Standard Rate Card &amp; Preferences
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Rates are standardized by BOKSPOT (v{CAB_RATE_CARD_VERSION}). Add cars in Fleet Vehicles and they go live automatically at these rates.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedMsg && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-2 text-xs font-black text-emerald-700">
              <CheckCircle2 size={14} /> Preferences Synced Live
            </span>
          )}
          <Link
            href="/cabs/fleet"
            className="rounded-xl bg-[#ff6325] hover:bg-[#e04e13] px-4 py-2 text-xs font-black text-white shadow-sm"
          >
            + Manage Fleet Vehicles ({vehicles.length})
          </Link>
        </div>
      </div>

      {/* Owner Operational Preferences (1-Page Toggles — Zero 4-Step Form) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Accepted Trip Modes */}
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-5 space-y-3">
          <h2 className="text-sm font-black text-text-primary">Accepted Trip Modes</h2>
          <p className="text-[11px] text-text-secondary">
            Choose which ride types your fleet accepts. Changes sync immediately to the User App.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {([
              { key: 'enableRideNow', label: 'Ride Now (City 5–10 mins)', icon: Car },
              { key: 'enableLocal', label: 'Local Hourly Rentals', icon: Clock },
              { key: 'enableAirport', label: 'Airport Pickup / Drop', icon: Plane },
              { key: 'enableOneWay', label: 'Outstation One-Way', icon: Route },
              { key: 'enableRoundTrip', label: 'Outstation Round-Trip', icon: Route },
            ] as const).map((m) => {
              const Icon = m.icon;
              const checked = prefs[m.key];
              return (
                <label
                  key={m.key}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-xs font-bold transition-colors ${
                    checked ? 'border-[#ff6325]/40 bg-orange-500/5 text-text-primary' : 'border-border-brand bg-bg-primary text-text-secondary'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon size={14} className={checked ? 'text-[#ff6325]' : 'text-text-secondary'} />
                    {m.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => handleSavePrefs({ ...prefs, [m.key]: e.target.checked })}
                    className="accent-[#ff6325]"
                  />
                </label>
              );
            })}
          </div>
        </div>

        {/* Platform Add-ons Availability & Stock */}
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-text-primary flex items-center gap-1.5">
              <Sparkles size={15} className="text-[#ff6325]" /> Platform Add-ons &amp; Stock
            </h2>
            <span className="text-[10px] font-bold uppercase text-text-secondary">Platform-Priced</span>
          </div>
          <div className="space-y-2">
            {PLATFORM_CAB_ADDONS.map((pad) => {
              const existing = prefs.enabledAddons.find((a) => a.id === pad.id);
              const enabled = Boolean(existing);
              const maxQty = existing?.maxStock ?? pad.defaultMaxStock;
              return (
                <div key={pad.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-brand bg-bg-primary p-3">
                  <label className="flex cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) => {
                        const nextAddons = e.target.checked
                          ? [
                              ...prefs.enabledAddons.filter((a) => a.id !== pad.id),
                              {
                                id: pad.id,
                                name: pad.name,
                                price: pad.price,
                                pricingType: pad.pricingType,
                                stockType: pad.stockType,
                                maxStock: pad.defaultMaxStock,
                              },
                            ]
                          : prefs.enabledAddons.filter((a) => a.id !== pad.id);
                        handleSavePrefs({ ...prefs, enabledAddons: nextAddons });
                      }}
                      className="accent-[#ff6325]"
                    />
                    <div>
                      <p className="text-xs font-bold text-text-primary">{pad.name}</p>
                      <p className="text-[11px] text-text-secondary">
                        🔒 ₹{pad.price} flat • {pad.stockType}
                      </p>
                    </div>
                  </label>
                  {enabled && pad.stockType !== 'UNLIMITED' && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase text-text-secondary">Stock:</span>
                      <input
                        type="number"
                        min={1}
                        value={maxQty}
                        onChange={(e) => {
                          const qty = Math.max(1, Number(e.target.value));
                          handleSavePrefs({
                            ...prefs,
                            enabledAddons: prefs.enabledAddons.map((a) => (a.id === pad.id ? { ...a, maxStock: qty } : a)),
                          });
                        }}
                        className="w-16 rounded-lg border border-border-brand bg-bg-secondary px-2 py-1 text-center text-xs font-bold outline-none focus:border-[#ff6325]"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Read-Only BOKSPOT Standard Rate Cards by Tier */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-black text-text-primary uppercase tracking-wider">
            BOKSPOT Standard Tier Rate Cards (Read-Only • Commission {CAB_PLATFORM_COMMISSION_PERCENT}% • GST {CAB_PLATFORM_GST_PERCENT}%)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(PLATFORM_TIER_TARIFFS).map((t) => {
            const activeInFleet = vehicles.filter(
              (v) => v.status !== 'MAINTENANCE' && v.cabTier.toLowerCase() === t.tierKey.toLowerCase()
            ).length;
            const sampleBase = t.hourlyPackages[0]?.price || 999;
            const sampleGst = Math.round((sampleBase * CAB_PLATFORM_GST_PERCENT) / 100);
            const payout = computeOwnerPayoutBreakdown(sampleBase + sampleGst, sampleGst, 0);

            return (
              <div
                key={t.tierKey}
                className={`rounded-2xl border p-4 space-y-3 ${
                  activeInFleet > 0
                    ? 'border-emerald-500/35 bg-bg-secondary'
                    : 'border-border-brand bg-bg-secondary opacity-85'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-black text-text-primary">{t.tierKey}</h3>
                    <p className="text-[11px] font-semibold text-text-secondary">
                      {t.seats} Seats • {t.luggageBags} Bags
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                      activeInFleet > 0 ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-500/15 text-text-secondary'
                    }`}
                  >
                    {activeInFleet > 0 ? `🟢 ${activeInFleet} Live in Fleet` : '0 Cars Registered'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-bg-primary p-2.5 border border-border-brand">
                    <span className="text-[10px] font-bold uppercase text-text-secondary">Ride Now</span>
                    <p className="font-black text-text-primary">₹{t.rideNowBaseFare} + ₹{t.rideNowExtraPerKm}/km</p>
                    <span className="text-[10px] text-text-secondary">Min ₹{t.rideNowMinFare}</span>
                  </div>
                  <div className="rounded-xl bg-bg-primary p-2.5 border border-border-brand">
                    <span className="text-[10px] font-bold uppercase text-text-secondary">Airport Flat</span>
                    <p className="font-black text-text-primary">₹{t.airportFlatFare}</p>
                    <span className="text-[10px] text-text-secondary">{t.airportFreeWaitMins}m free wait</span>
                  </div>
                  <div className="rounded-xl bg-bg-primary p-2.5 border border-border-brand">
                    <span className="text-[10px] font-bold uppercase text-text-secondary">4 Hr / 40 KM</span>
                    <p className="font-black text-text-primary">₹{t.hourlyPackages[0]?.price}</p>
                    <span className="text-[10px] text-text-secondary">Extra ₹{t.extraKmRate}/km</span>
                  </div>
                  <div className="rounded-xl bg-bg-primary p-2.5 border border-border-brand">
                    <span className="text-[10px] font-bold uppercase text-text-secondary">Outstation</span>
                    <p className="font-black text-text-primary">₹{t.roundTripPerKm}/km</p>
                    <span className="text-[10px] text-text-secondary">Driver ₹{t.driverAllowancePerDay}/d</span>
                  </div>
                </div>

                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-emerald-800">Owner Net (on ₹{sampleBase} trip):</span>
                  <span className="font-black text-emerald-700">₹{payout.ownerNetEarnings}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

