'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car, CheckCircle2, MapPin, Navigation, Phone, Power, RefreshCw, ShieldCheck, XCircle, Clock, Banknote, Gauge
} from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { CabDriver, useCabOpsStore } from '@/lib/cabOpsStore';
import { loadCabPreferences, syncCabFleetToCatalogServices } from '@/lib/cabFleetSync';
import { getPlatformTierTariff } from '@/lib/cabPlatformRates';
import { summarizeWallet, useCabWalletStore } from '@/lib/cabWalletStore';

const REJECT_REASONS = [
  'Too far from pickup',
  'Heavy traffic / route delay',
  'Vehicle issue / maintenance',
  'Shift ending / on break',
];

function playRideAlertSound() {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {}
}

export default function CabDriverConsolePage() {
  const { currentMerchant, bookings, services, updateService, completeBooking } = useVendorStore();
  const { byMerchant, loadMerchantOps, updateDriverDuty } = useCabOpsStore();
  const { txByMerchant, loadWallet, recordCompletedTrip } = useCabWalletStore();

  const merchantId = currentMerchant?.id || 'default';
  const [liveBookings, setLiveBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeDriverId, setActiveDriverId] = useState<string>('');
  const [otpInput, setOtpInput] = useState('');
  const [startOdometer, setStartOdometer] = useState<string>('');
  const [endOdometer, setEndOdometer] = useState<string>('');
  const [extraKmManual, setExtraKmManual] = useState(0);
  const [extraToll, setExtraToll] = useState(0);
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0]);
  const [nowMs, setNowMs] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const alertedTripIdRef = useRef<string | null>(null);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      let res = await fetch(`/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) res = await fetch(`http://localhost:9000/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
        setLiveBookings(list);
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadMerchantOps(merchantId);
    loadWallet(merchantId);
    fetchBookings();
    const timer = setInterval(fetchBookings, 10000);
    return () => clearInterval(timer);
  }, [merchantId, loadMerchantOps, loadWallet]);

  const ops = byMerchant[merchantId] || { vehicles: [], drivers: [] };

  const activeDriver: CabDriver | null = useMemo(() => {
    if (activeDriverId) {
      const found = ops.drivers.find((d) => d.id === activeDriverId);
      if (found) return found;
    }
    return ops.drivers[0] || null;
  }, [ops.drivers, activeDriverId]);

  const myTrips = useMemo(() => {
    if (!activeDriver) return [];
    const myPhone = activeDriver.phone.replace(/\D/g, '').slice(-10);
    const map = new Map<string, any>();
    [...(bookings || []), ...(liveBookings || [])].forEach((b: any) => {
      if (!b?.id) return;
      const assigned = b.metadata?.cabBooking?.assignedDriver;
      if (!assigned) return;
      const assignedPhone = String(assigned.driverPhone || '').replace(/\D/g, '').slice(-10);
      if (assigned.driverId === activeDriver.id || (myPhone && assignedPhone === myPhone)) {
        map.set(b.id, b);
      }
    });
    return Array.from(map.values()).sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [bookings, liveBookings, activeDriver]);

  const currentTrip = useMemo(
    () =>
      myTrips.find((b) => {
        const st = String(b.status || '').toUpperCase();
        return st !== 'COMPLETED' && st !== 'CANCELLED' && st !== 'NO_SHOW';
      }) || null,
    [myTrips]
  );

  // Auto-broadcast: Online drivers directly receive unassigned Ride Now / Cab requests (no owner manual assign needed)
  const incomingBroadcastTrip = useMemo(() => {
    if (!activeDriver || activeDriver.dutyStatus === 'OFFLINE' || currentTrip) return null;
    const linkedVeh = activeDriver.assignedVehicleId
      ? ops.vehicles.find((v) => v.id === activeDriver.assignedVehicleId)
      : null;
    const driverTier = linkedVeh?.cabTier ? linkedVeh.cabTier.toLowerCase() : '';
    const map = new Map<string, any>();
    [...(bookings || []), ...(liveBookings || [])].forEach((b: any) => {
      if (!b?.id) return;
      const bMid = String(b.merchantId || '').trim();
      if (merchantId !== 'default' && bMid && bMid !== merchantId) return;
      const cb = b.metadata?.cabBooking;
      if (!cb) return;
      const st = String(b.status || '').toUpperCase();
      if (st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW') return;
      if (cb.assignedDriver?.driverName) return;
      const declinedBy: string[] = Array.isArray(cb.declinedByIds) ? cb.declinedByIds : [];
      if (declinedBy.includes(activeDriver.id)) return;
      if (driverTier && cb.cabTier && String(cb.cabTier).toLowerCase() !== driverTier) return;
      map.set(b.id, b);
    });
    const list = Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    return list[0] || null;
  }, [activeDriver, currentTrip, ops.vehicles, bookings, liveBookings, merchantId]);

  const activeOrIncomingTrip = currentTrip || incomingBroadcastTrip;

  const pastTrips = useMemo(
    () =>
      myTrips.filter((b) => {
        const st = String(b.status || '').toUpperCase();
        return st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW';
      }),
    [myTrips]
  );

  const todaysCompletedCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return pastTrips.filter((t) => String(t.status || '').toUpperCase() === 'COMPLETED' && String(t.completedAt || t.createdAt || '').slice(0, 10) === today).length;
  }, [pastTrips]);

  // Audio chime for newly assigned or incoming broadcast ride
  useEffect(() => {
    if (activeOrIncomingTrip && !activeOrIncomingTrip.metadata?.cabBooking?.driverAccepted && alertedTripIdRef.current !== activeOrIncomingTrip.id) {
      alertedTripIdRef.current = activeOrIncomingTrip.id;
      playRideAlertSound();
    }
  }, [activeOrIncomingTrip]);

  // 1-second live waiting timer while driver has arrived and trip hasn't started
  useEffect(() => {
    const cb = currentTrip?.metadata?.cabBooking;
    if (cb?.driverArrived && !cb?.otpVerified) {
      const iv = setInterval(() => setNowMs(Date.now()), 1000);
      return () => clearInterval(iv);
    }
  }, [currentTrip]);

  const waitingSummary = useMemo(() => {
    const cb = currentTrip?.metadata?.cabBooking;
    if (!cb?.driverArrivedAt) return { elapsedSec: 0, freeMins: 5, billableMins: 0, waitFee: 0 };
    const pt = getPlatformTierTariff(cb.cabTier);
    const freeMins = cb.tripMode === 'airport' ? pt.airportFreeWaitMins : pt.rideNowFreeWaitMins;
    const endTs = cb.tripStartedAt ? new Date(cb.tripStartedAt).getTime() : nowMs;
    const elapsedSec = Math.max(0, Math.floor((endTs - new Date(cb.driverArrivedAt).getTime()) / 1000));
    const elapsedMins = Math.floor(elapsedSec / 60);
    const billableMins = Math.max(0, elapsedMins - freeMins);
    const waitFee = cb.tripMode === 'airport'
      ? Math.ceil(billableMins / 60) * pt.airportWaitPerHr
      : billableMins * pt.rideNowWaitPerMin;
    return { elapsedSec, freeMins, billableMins, waitFee: cb.frozenWaitFee ?? waitFee };
  }, [currentTrip, nowMs]);

  const syncBookingUpdate = async (updated: any) => {
    setBusy(true);
    setLiveBookings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    useVendorStore.setState((state) => ({
      bookings: state.bookings.map((item) => (item.id === updated.id ? updated : item)),
    }));
    try {
      const r = await fetch('/api/v1/bookings/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (!r.ok) {
        await fetch('http://localhost:9000/api/v1/bookings/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated),
        });
      }
    } catch {}
    setBusy(false);
  };

  const toggleMyDuty = () => {
    if (!activeDriver || currentTrip) return;
    const nextDuty = activeDriver.dutyStatus === 'OFFLINE' ? 'ONLINE' : 'OFFLINE';
    updateDriverDuty(merchantId, activeDriver.id, nextDuty);
    syncCabFleetToCatalogServices({
      merchantId,
      merchantCategory: currentMerchant?.category,
      vehicles: ops.vehicles,
      drivers: ops.drivers.map((d) => (d.id === activeDriver.id ? { ...d, dutyStatus: nextDuty } : d)),
      prefs: loadCabPreferences(merchantId),
      services,
      updateService,
    });
  };

  const handleAccept = async () => {
    if (!activeOrIncomingTrip || !activeDriver) return;
    const cb = activeOrIncomingTrip.metadata?.cabBooking || {};
    const linkedVeh =
      (activeDriver.assignedVehicleId
        ? ops.vehicles.find((v) => v.id === activeDriver.assignedVehicleId && v.status !== 'MAINTENANCE')
        : null) ||
      ops.vehicles.find(
        (v) => v.status !== 'MAINTENANCE' && (!cb.cabTier || v.cabTier.toLowerCase() === String(cb.cabTier).toLowerCase())
      ) ||
      ops.vehicles[0];

    const assignedDriver = cb.assignedDriver?.driverName
      ? cb.assignedDriver
      : {
          driverId: activeDriver.id,
          vehicleId: linkedVeh?.id,
          driverName: activeDriver.name,
          driverPhone: activeDriver.phone,
          vehicleNumber: linkedVeh?.plateNumber || cb.cabTier || 'CAB',
          vehicleModel: linkedVeh?.model,
          assignedAt: new Date().toISOString(),
        };

    await syncBookingUpdate({
      ...activeOrIncomingTrip,
      metadata: {
        ...(activeOrIncomingTrip.metadata || {}),
        cabBooking: {
          ...cb,
          assignedDriver,
          driverAccepted: true,
          driverAcceptedAt: new Date().toISOString(),
        },
      },
    });
  };

  const handleReject = async () => {
    if (!activeOrIncomingTrip || !activeDriver) return;
    const cb = activeOrIncomingTrip.metadata?.cabBooking || {};
    const { assignedDriver: _removed, ...restCb } = cb;
    const prevDeclined: string[] = Array.isArray(cb.declinedByIds) ? cb.declinedByIds : [];
    await syncBookingUpdate({
      ...activeOrIncomingTrip,
      metadata: {
        ...(activeOrIncomingTrip.metadata || {}),
        cabBooking: {
          ...restCb,
          driverAccepted: false,
          driverArrived: false,
          declinedByIds: prevDeclined.includes(activeDriver.id) ? prevDeclined : [...prevDeclined, activeDriver.id],
          lastRejectedBy: activeDriver.name,
          lastRejectedReason: rejectReason,
          lastRejectedAt: new Date().toISOString(),
        },
      },
    });
    setRejectMode(false);
  };

  const handleArrived = async () => {
    if (!currentTrip) return;
    const cb = currentTrip.metadata?.cabBooking || {};
    await syncBookingUpdate({
      ...currentTrip,
      metadata: {
        ...(currentTrip.metadata || {}),
        cabBooking: { ...cb, driverArrived: true, driverArrivedAt: new Date().toISOString() },
      },
    });
  };

  const handleVerifyOtp = async () => {
    if (!currentTrip) return;
    const cb = currentTrip.metadata?.cabBooking || {};
    const expected = String(cb.rideOtp || '');
    if (expected && otpInput.trim() !== expected) {
      alert('Invalid 4-digit Ride Start OTP! Ask the passenger for their OTP.');
      return;
    }
    const startOdoNum = startOdometer.trim() ? Number(startOdometer) : undefined;
    await syncBookingUpdate({
      ...currentTrip,
      status: 'CHECKED_IN',
      checkedInAt: new Date().toISOString(),
      metadata: {
        ...(currentTrip.metadata || {}),
        cabBooking: {
          ...cb,
          otpVerified: true,
          tripStartedAt: new Date().toISOString(),
          startOdometerKm: startOdoNum,
          frozenWaitFee: waitingSummary.waitFee,
        },
      },
    });
    setOtpInput('');
    setStartOdometer('');
  };

  const handleComplete = async () => {
    if (!currentTrip) return;
    const cb = currentTrip.metadata?.cabBooking || {};
    const pt = getPlatformTierTariff(cb.cabTier);
    const startOdo = Number(cb.startOdometerKm || 0);
    const endOdo = endOdometer.trim() ? Number(endOdometer) : 0;
    const actualKm = startOdo > 0 && endOdo > startOdo ? endOdo - startOdo : 0;
    const extraKmRate = Number(currentTrip.metadata?.extraKmRate ?? pt.extraKmRate);
    const extraKmCost = Math.max(0, extraKmManual) * extraKmRate;
    const waitFee = Number(cb.frozenWaitFee ?? waitingSummary.waitFee ?? 0);
    const extraCharge = extraKmCost + Math.max(0, extraToll) + waitFee;

    const completedBooking = {
      ...currentTrip,
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      metadata: {
        ...(currentTrip.metadata || {}),
        cabBooking: {
          ...cb,
          settlement: {
            startOdometerKm: startOdo || undefined,
            endOdometerKm: endOdo || undefined,
            actualKm: actualKm || undefined,
            extraKm: extraKmManual,
            extraToll,
            waitingFee: waitFee,
            extraCharge,
            settledAt: new Date().toISOString(),
          },
        },
      },
    };
    completeBooking(currentTrip.id);
    recordCompletedTrip(merchantId, completedBooking);
    await syncBookingUpdate(completedBooking);
    setEndOdometer('');
    setExtraKmManual(0);
    setExtraToll(0);
  };

  const fmtTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-5">
      {/* Header & Driver Selector */}
      <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-text-primary flex items-center gap-2">
              <Navigation className="text-[#ff6325]" size={20} />
              Driver Real-Time Console
            </h1>
            <p className="text-[11px] text-text-secondary">
              Accept/Reject assigned rides, navigate via Maps, track waiting timer, verify OTP &amp; settle trips live.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {currentMerchant?.phone && (
              <a
                href={`tel:${currentMerchant.phone}`}
                className="inline-flex items-center gap-1 rounded-xl border border-border-brand bg-bg-primary px-3 py-1.5 text-xs font-bold text-text-primary hover:border-[#ff6325]"
              >
                <Phone size={12} className="text-[#ff6325]" /> Fleet Support
              </a>
            )}
            <button
              type="button"
              onClick={fetchBookings}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-black text-white hover:bg-[#ff6325] cursor-pointer"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Sync
            </button>
          </div>
        </div>

        {/* Today's Driver Summary Strip */}
        {activeDriver && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            <div className="rounded-xl bg-bg-primary border border-border-brand px-3 py-2">
              <span className="text-[10px] font-bold uppercase text-text-secondary">Today&apos;s Completed</span>
              <p className="text-sm font-black text-text-primary">{todaysCompletedCount} Trips</p>
            </div>
            <div className="rounded-xl bg-bg-primary border border-border-brand px-3 py-2">
              <span className="text-[10px] font-bold uppercase text-text-secondary">Total Closed</span>
              <p className="text-sm font-black text-text-primary">{pastTrips.length} Rides</p>
            </div>
            <div className="rounded-xl bg-bg-primary border border-border-brand px-3 py-2 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase text-text-secondary">Duty Status</span>
              <p className={`text-sm font-black ${currentTrip ? 'text-sky-600' : activeDriver.dutyStatus === 'OFFLINE' ? 'text-text-secondary' : 'text-emerald-600'}`}>
                {currentTrip ? 'On Active Trip' : activeDriver.dutyStatus === 'OFFLINE' ? 'Offline' : 'Online & Ready'}
              </p>
            </div>
          </div>
        )}

        {ops.drivers.length === 0 ? (
          <p className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 text-xs font-bold text-amber-800">
            No drivers registered yet. Add your drivers in Driver Roster first.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <select
              value={activeDriver?.id || ''}
              onChange={(e) => setActiveDriverId(e.target.value)}
              className="flex-1 min-w-[200px] rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
            >
              {ops.drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.phone})
                </option>
              ))}
            </select>
            {activeDriver && (
              <button
                type="button"
                disabled={Boolean(currentTrip)}
                onClick={toggleMyDuty}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black cursor-pointer disabled:opacity-50 ${
                  activeDriver.dutyStatus === 'OFFLINE'
                    ? 'bg-slate-200 text-slate-700'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                <Power size={13} />
                {currentTrip ? 'On Active Trip' : activeDriver.dutyStatus === 'OFFLINE' ? 'Go Online' : 'Set Offline'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Active Assigned or Incoming Broadcast Trip Card */}
      {activeDriver && (
        activeOrIncomingTrip ? (() => {
          const cb = activeOrIncomingTrip.metadata?.cabBooking || {};
          const accepted = Boolean(cb.driverAccepted);
          const arrived = Boolean(cb.driverArrived);
          const started = Boolean(cb.otpVerified);
          const pt = getPlatformTierTariff(cb.cabTier);
          const balanceAtVenue = Number(activeOrIncomingTrip.balanceAtVenue ?? (activeOrIncomingTrip.payMode === 'PAY_AT_VENUE' ? activeOrIncomingTrip.amount : 0));
          const extraKmRate = Number(activeOrIncomingTrip.metadata?.extraKmRate ?? pt.extraKmRate);
          const liveExtrasTotal = Math.max(0, extraKmManual) * extraKmRate + Math.max(0, extraToll) + Number(cb.frozenWaitFee ?? waitingSummary.waitFee ?? 0);
          const cashToCollect = Math.max(0, balanceAtVenue) + liveExtrasTotal;
          const navAddress = started ? cb.dropAddress : cb.pickupAddress;
          const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(navAddress || '')}`;

          return (
            <div className="rounded-2xl border-2 border-[#ff6325]/40 bg-bg-secondary p-5 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border-brand pb-3">
                <div>
                  <span className="rounded-full bg-[#ff6325]/15 px-2.5 py-0.5 text-[10px] font-black uppercase text-[#ff6325]">
                    {!accepted && !cb.assignedDriver?.driverName ? '🔔 New Incoming Request • ' : ''}
                    {cb.tripLabel || 'Cab Trip'} • {cb.assignedDriver?.vehicleNumber || cb.cabTier}
                  </span>
                  <h2 className="text-lg font-black text-text-primary mt-1.5">
                    {activeOrIncomingTrip.customerName || 'Passenger'}
                  </h2>
                  <p className="text-xs font-semibold text-text-secondary flex items-center gap-2">
                    <Clock size={12} /> {cb.pickupDate} {cb.pickupTime}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {navAddress && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-black text-white hover:bg-sky-700"
                    >
                      <Navigation size={13} /> {started ? 'Navigate Drop' : 'Navigate Pickup'}
                    </a>
                  )}
                  {activeOrIncomingTrip.customerPhone && (
                    <a
                      href={`tel:${activeOrIncomingTrip.customerPhone}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-black text-white hover:bg-emerald-700"
                    >
                      <Phone size={13} /> Call
                    </a>
                  )}
                </div>
              </div>

              {/* Cash-to-Collect vs Paid Online Banner */}
              <div className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-xs font-black ${
                cashToCollect > 0
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-800'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
              }`}>
                <span className="flex items-center gap-1.5">
                  <Banknote size={15} />
                  {cashToCollect > 0 ? 'Cash to Collect from Passenger:' : 'Payment Status:'}
                </span>
                <span>{cashToCollect > 0 ? `₹${cashToCollect.toLocaleString()}` : '✓ Paid Online (₹0 to Collect)'}</span>
              </div>

              <div className="rounded-xl bg-bg-primary border border-border-brand p-3.5 text-xs space-y-2">
                <div className="flex items-start gap-2">
                  <MapPin size={14} className="text-[#ff6325] shrink-0 mt-0.5" />
                  <div><span className="font-bold text-text-primary">Pickup:</span> {cb.pickupAddress}</div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div><span className="font-bold text-text-primary">Drop:</span> {cb.dropAddress}</div>
                </div>
              </div>

              {/* Step 1: Accept or Reject with Reason */}
              {!accepted && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleAccept}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-3 text-xs font-black uppercase text-white cursor-pointer"
                    >
                      <CheckCircle2 size={15} /> Accept Ride
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setRejectMode((p) => !p)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 py-3 text-xs font-black uppercase text-rose-600 cursor-pointer"
                    >
                      <XCircle size={15} /> Reject Ride
                    </button>
                  </div>
                  {rejectMode && (
                    <div className="rounded-xl border border-rose-300 bg-rose-500/5 p-3 space-y-2">
                      <label className="block text-[11px] font-bold text-rose-700">Select Reject Reason (sent to Owner Dispatch):</label>
                      <select
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        className="w-full rounded-lg border border-rose-200 bg-bg-secondary px-2.5 py-1.5 text-xs font-bold"
                      >
                        {REJECT_REASONS.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleReject}
                        className="w-full rounded-lg bg-rose-600 hover:bg-rose-700 py-2 text-xs font-black text-white cursor-pointer"
                      >
                        Confirm Reject &amp; Return to Dispatch
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Arrived at Pickup */}
              {accepted && !arrived && !started && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleArrived}
                  className="w-full rounded-xl bg-[#ff6325] hover:bg-[#e04e13] py-3 text-xs font-black uppercase text-white cursor-pointer"
                >
                  📍 Mark Arrived at Pickup
                </button>
              )}

              {/* Step 3: Live Waiting Timer + Verify Ride Start OTP + Start Odometer */}
              {accepted && arrived && !started && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-bg-secondary px-3 py-2 border border-border-brand text-xs">
                    <span className="font-bold text-text-secondary">
                      ⏱️ Pickup Waiting ({waitingSummary.freeMins}m free):
                    </span>
                    <span className={`font-black ${waitingSummary.waitFee > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {fmtTimer(waitingSummary.elapsedSec)} {waitingSummary.waitFee > 0 ? `(+₹${waitingSummary.waitFee})` : '(Free Grace)'}
                    </span>
                  </div>
                  <p className="text-xs font-black text-text-primary flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-amber-600" />
                    Enter Passenger&apos;s 4-Digit Ride Start OTP
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                      placeholder="4-digit OTP"
                      className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 text-sm font-black tracking-widest outline-none focus:border-[#ff6325]"
                    />
                    <input
                      type="number"
                      min={0}
                      value={startOdometer}
                      onChange={(e) => setStartOdometer(e.target.value)}
                      placeholder="Start Odometer KM (opt)"
                      className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleVerifyOtp}
                      className="rounded-xl bg-slate-900 hover:bg-[#ff6325] px-4 py-2 text-xs font-black uppercase text-white cursor-pointer"
                    >
                      Start Trip
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Complete Trip with End Odometer & Extra Settlement */}
              {started && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-black text-emerald-700">✓ Trip In Progress • Settle &amp; Complete</span>
                    {cb.startOdometerKm > 0 && (
                      <span className="font-bold text-text-secondary flex items-center gap-1">
                        <Gauge size={13} /> Start Odo: {cb.startOdometerKm} km
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">End Odometer KM</label>
                      <input
                        type="number"
                        min={0}
                        value={endOdometer}
                        onChange={(e) => setEndOdometer(e.target.value)}
                        placeholder="e.g. 45280"
                        className="w-full rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">Extra KM (₹{extraKmRate}/km)</label>
                      <input
                        type="number"
                        min={0}
                        value={extraKmManual}
                        onChange={(e) => setExtraKmManual(Number(e.target.value))}
                        className="w-full rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">Tolls / Parking (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={extraToll}
                        onChange={(e) => setExtraToll(Number(e.target.value))}
                        className="w-full rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleComplete}
                    className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 py-3 text-xs font-black uppercase text-white cursor-pointer"
                  >
                    ✓ Complete Trip &amp; Go Available {cashToCollect > 0 ? `(Collect ₹${cashToCollect.toLocaleString()})` : ''}
                  </button>
                </div>
              )}
            </div>
          );
        })() : (
          <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-8 text-center space-y-1.5">
            <Car size={28} className="mx-auto text-text-secondary opacity-50" />
            <p className="text-sm font-black text-text-primary">No active ride assigned to {activeDriver.name}</p>
            <p className="text-xs text-text-secondary">
              When Owner Dispatch assigns a ride to {activeDriver.name}, it will appear here automatically.
            </p>
          </div>
        )
      )}

      {/* Driver Wallet & Ledger Card */}
      {activeDriver && (() => {
        const wallet = summarizeWallet(txByMerchant[merchantId] || [], activeDriver.id);
        return (
          <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-text-primary flex items-center gap-1.5">
                <Banknote size={14} className="text-emerald-600" />
                Driver Wallet &amp; Cash Ledger
              </h3>
              {wallet.isCashBlocked && (
                <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-black text-rose-700">
                  ⚠ Negative Limit (&lt; -₹500) • Settle Commission
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-bg-primary border border-border-brand p-2.5">
                <span className="text-[10px] font-bold text-text-secondary">Wallet Balance</span>
                <p className={`text-sm font-black ${wallet.balance < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {wallet.balance < 0 ? `-₹${Math.abs(wallet.balance).toLocaleString()}` : `₹${wallet.balance.toLocaleString()}`}
                </p>
              </div>
              <div className="rounded-xl bg-bg-primary border border-border-brand p-2.5">
                <span className="text-[10px] font-bold text-text-secondary">Cash Collected</span>
                <p className="text-sm font-black text-text-primary">₹{wallet.cashCollected.toLocaleString()}</p>
              </div>
              <div className="rounded-xl bg-bg-primary border border-border-brand p-2.5">
                <span className="text-[10px] font-bold text-text-secondary">Online Credited</span>
                <p className="text-sm font-black text-sky-600">₹{wallet.totalOnlineNet.toLocaleString()}</p>
              </div>
            </div>
            {wallet.transactions.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {wallet.transactions.slice(0, 3).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between rounded-lg bg-bg-primary px-3 py-1.5 text-[11px] border border-border-brand">
                    <span className="text-text-secondary truncate max-w-[70%]">{tx.note}</span>
                    <span className={`font-black ${tx.netDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {tx.netDelta >= 0 ? `+₹${tx.netDelta}` : `-₹${Math.abs(tx.netDelta)}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Completed Trips History */}
      {pastTrips.length > 0 && (
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-text-secondary">
            Completed / Closed Rides ({pastTrips.length})
          </h3>
          <div className="space-y-2">
            {pastTrips.slice(0, 5).map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl bg-bg-primary px-3 py-2 text-xs border border-border-brand">
                <div>
                  <p className="font-bold text-text-primary">{t.customerName || 'Passenger'}</p>
                  <p className="text-[11px] text-text-secondary truncate max-w-xs">{t.metadata?.cabBooking?.pickupAddress} → {t.metadata?.cabBooking?.dropAddress}</p>
                </div>
                <span className="font-black text-emerald-600">₹{Number(t.amount || 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
