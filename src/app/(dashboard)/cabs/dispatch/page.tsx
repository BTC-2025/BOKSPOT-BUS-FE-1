'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Car, CheckCircle2, Phone, RefreshCw, Search, ShieldCheck, XCircle
} from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { useCabOpsStore } from '@/lib/cabOpsStore';
import { computeOwnerPayoutBreakdown } from '@/lib/cabPlatformRates';
import { summarizeWallet, useCabWalletStore } from '@/lib/cabWalletStore';
import CabLiveMap from '@/components/cabs/CabLiveMap';

type DispatchFilter = 'ALL' | 'SEARCHING' | 'ONGOING' | 'SCHEDULED' | 'COMPLETED' | 'NO_SHOW';

export default function CabLiveDispatchPage() {
  const { currentMerchant, bookings, completeBooking } = useVendorStore();
  const { byMerchant, loadMerchantOps } = useCabOpsStore();
  const { txByMerchant, loadWallet, recordCompletedTrip, requestPayout, settleCommission } = useCabWalletStore();

  const merchantId = currentMerchant?.id || 'default';
  const [liveBookings, setLiveBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<DispatchFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateScope, setDateScope] = useState<'TODAY' | 'ALL'>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [otpInput, setOtpInput] = useState('');
  const [extraKm, setExtraKm] = useState(0);
  const [extraToll, setExtraToll] = useState(0);
  const [busySaving, setBusySaving] = useState(false);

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
    const timer = setInterval(fetchBookings, 15000);
    return () => clearInterval(timer);
  }, [merchantId, loadMerchantOps, loadWallet]);

  const ops = byMerchant[merchantId] || { vehicles: [], drivers: [] };
  const todayStr = new Date().toISOString().slice(0, 10);

  const cabBookings = useMemo(() => {
    const map = new Map<string, any>();
    [...(bookings || []), ...(liveBookings || [])].forEach((b: any) => {
      if (!b?.id) return;
      const bMid = String(b.merchantId || '').trim();
      const mName = String(b.merchantName || '').toLowerCase();
      const curName = String(currentMerchant?.merchantName || '').toLowerCase();
      const matchesMerchant = !bMid || !merchantId || merchantId === 'default' || bMid === merchantId || (curName && mName === curName);
      if (!matchesMerchant) return;
      if (!b.metadata?.cabBooking && !String(b.category || '').toLowerCase().includes('cab')) return;
      map.set(b.id, b);
    });
    return Array.from(map.values()).sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [bookings, liveBookings, merchantId, currentMerchant?.merchantName]);

  const scopedBookings = useMemo(() => {
    return cabBookings.filter((b) => {
      if (dateScope === 'TODAY') {
        const d = String(b.metadata?.cabBooking?.pickupDate || b.date || b.createdAt || '').slice(0, 10);
        if (d && d !== todayStr) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const ref = String(b.bookingRef || b.ref || b.id || '').toLowerCase();
        const phone = String(b.customerPhone || '').toLowerCase();
        const name = String(b.customerName || '').toLowerCase();
        return ref.includes(q) || phone.includes(q) || name.includes(q);
      }
      return true;
    });
  }, [cabBookings, dateScope, todayStr, searchQuery]);

  const tabCounts = useMemo(() => {
    let searching = 0;
    let ongoing = 0;
    let scheduled = 0;
    let completed = 0;
    let closed = 0;
    scopedBookings.forEach((b) => {
      const st = String(b.status || '').toUpperCase();
      const cb = b.metadata?.cabBooking || {};
      const hasDriver = Boolean(cb.assignedDriver?.driverName);
      if (st === 'COMPLETED') completed++;
      else if (st === 'NO_SHOW' || st === 'CANCELLED') closed++;
      else if (hasDriver) ongoing++;
      else if (cb.tripMode && cb.tripMode !== 'ride_now') scheduled++;
      else searching++;
    });
    return { all: scopedBookings.length, searching, ongoing, scheduled, completed, closed };
  }, [scopedBookings]);

  const filteredBookings = useMemo(() => {
    return scopedBookings.filter((b) => {
      const st = String(b.status || '').toUpperCase();
      const cb = b.metadata?.cabBooking || {};
      const hasDriver = Boolean(cb.assignedDriver?.driverName);
      const isClosed = st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW';
      if (filter === 'SEARCHING') return !isClosed && !hasDriver && (!cb.tripMode || cb.tripMode === 'ride_now');
      if (filter === 'ONGOING') return !isClosed && hasDriver;
      if (filter === 'SCHEDULED') return !isClosed && !hasDriver && Boolean(cb.tripMode && cb.tripMode !== 'ride_now');
      if (filter === 'COMPLETED') return st === 'COMPLETED';
      if (filter === 'NO_SHOW') return st === 'NO_SHOW' || st === 'CANCELLED';
      return true;
    });
  }, [scopedBookings, filter]);

  const selectedBooking = useMemo(
    () => scopedBookings.find((b) => b.id === selectedId) || filteredBookings[0] || null,
    [scopedBookings, filteredBookings, selectedId]
  );

  const findActiveConflict = (dPhone: string, vPlate: string, excludeId?: string) => {
    const normPlate = vPlate.replace(/\s+/g, '').toUpperCase();
    const normPhone = dPhone.replace(/\D/g, '').slice(-10);
    return cabBookings.find((b) => {
      if (b.id === excludeId) return false;
      const st = String(b.status || '').toUpperCase();
      if (st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW') return false;
      const d = b.metadata?.cabBooking?.assignedDriver;
      if (!d) return false;
      const samePlate = normPlate && String(d.vehicleNumber || '').replace(/\s+/g, '').toUpperCase() === normPlate;
      const samePhone = normPhone && String(d.driverPhone || '').replace(/\D/g, '').slice(-10) === normPhone;
      return Boolean(samePlate || samePhone);
    });
  };

  const onlineDrivers = useMemo(
    () => ops.drivers.filter((d) => d.dutyStatus !== 'OFFLINE'),
    [ops.drivers]
  );
  const freeOnlineDrivers = useMemo(
    () => onlineDrivers.filter((d) => !findActiveConflict(d.phone, '')),
    [onlineDrivers, cabBookings]
  );

  const syncBookingUpdate = async (updated: any) => {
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
  };

  const handleQuickAssignDriver = async (driverId: string) => {
    if (!selectedBooking) return;
    const drv = ops.drivers.find((d) => d.id === driverId);
    if (!drv) return;
    const cbMeta = selectedBooking.metadata?.cabBooking || {};
    const veh =
      (drv.assignedVehicleId
        ? ops.vehicles.find((v) => v.id === drv.assignedVehicleId && v.status !== 'MAINTENANCE')
        : null) ||
      ops.vehicles.find(
        (v) => v.status !== 'MAINTENANCE' && !findActiveConflict('', v.plateNumber, selectedBooking.id)
      );
    if (!veh) {
      alert('No available vehicle in Fleet Vehicles for this driver.');
      return;
    }
    const conflict = findActiveConflict(drv.phone, veh.plateNumber, selectedBooking.id);
    if (conflict) {
      alert(`Conflict! ${drv.name} (${veh.plateNumber}) is already on an active trip.`);
      return;
    }
    setBusySaving(true);
    await syncBookingUpdate({
      ...selectedBooking,
      metadata: {
        ...(selectedBooking.metadata || {}),
        cabBooking: {
          ...cbMeta,
          assignedDriver: {
            driverId: drv.id,
            vehicleId: veh.id,
            driverName: drv.name,
            driverPhone: drv.phone,
            vehicleNumber: veh.plateNumber,
            vehicleModel: veh.model,
            assignedAt: new Date().toISOString(),
          },
        },
      },
    });
    setBusySaving(false);
  };

  const handleVerifyOtp = async () => {
    if (!selectedBooking) return;
    const cbMeta = selectedBooking.metadata?.cabBooking || {};
    if (!cbMeta.assignedDriver?.driverName) {
      alert('Assign a driver first.');
      return;
    }
    const expected = String(cbMeta.rideOtp || '');
    if (expected && otpInput.trim() !== expected) {
      alert('Invalid 4-digit Ride Start OTP.');
      return;
    }
    await syncBookingUpdate({
      ...selectedBooking,
      status: 'CHECKED_IN',
      checkedInAt: new Date().toISOString(),
      metadata: {
        ...(selectedBooking.metadata || {}),
        cabBooking: { ...cbMeta, otpVerified: true, tripStartedAt: new Date().toISOString() },
      },
    });
    setOtpInput('');
  };

  const handleCompleteTrip = async () => {
    if (!selectedBooking) return;
    const cbMeta = selectedBooking.metadata?.cabBooking || {};
    const extraKmRate = Number(selectedBooking.metadata?.extraKmRate ?? 15);
    const extraCharge = Math.max(0, extraKm) * extraKmRate + Math.max(0, extraToll);
    completeBooking(selectedBooking.id);
    const updated = {
      ...selectedBooking,
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      metadata: {
        ...(selectedBooking.metadata || {}),
        cabBooking: {
          ...cbMeta,
          settlement: { extraKm, extraToll, extraCharge, settledAt: new Date().toISOString() },
        },
      },
    };
    recordCompletedTrip(merchantId, updated);
    await syncBookingUpdate(updated);
    setExtraKm(0);
    setExtraToll(0);
  };

  const handleCancelOrNoShow = async () => {
    if (!selectedBooking) return;
    if (!confirm('Cancel / mark No-Show for this ride? Driver & vehicle will be released.')) return;
    await syncBookingUpdate({ ...selectedBooking, status: 'NO_SHOW', noShowAt: new Date().toISOString() });
  };

  const wallet = summarizeWallet(txByMerchant[merchantId] || []);

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5">
      {/* Top Header Row (Matching Mockup) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-black text-text-primary">Live Trips</h1>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Live
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search booking no. / phone"
              className="w-full rounded-xl border border-border-brand bg-bg-secondary pl-8 pr-3 py-1.5 text-xs font-semibold outline-none focus:border-[#ff6325]"
            />
          </div>
          <button
            type="button"
            onClick={() => setDateScope((p) => (p === 'TODAY' ? 'ALL' : 'TODAY'))}
            className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-1.5 text-xs font-bold text-text-primary hover:border-[#ff6325] cursor-pointer"
          >
            {dateScope === 'TODAY' ? 'Today ▾' : 'All Dates ▾'}
          </button>
          <Link
            href="/cabs/drivers"
            className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-1.5 text-xs font-bold text-text-primary hover:border-[#ff6325]"
          >
            Drivers ({ops.drivers.length})
          </Link>
          <button
            type="button"
            onClick={fetchBookings}
            className="rounded-xl bg-slate-900 hover:bg-[#ff6325] px-3 py-1.5 text-xs font-black text-white cursor-pointer inline-flex items-center gap-1"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <span className="text-[11px] font-bold text-text-secondary">Active rides</span>
          <p className="text-2xl font-black text-text-primary mt-1">{tabCounts.ongoing}</p>
          <span className="text-[11px] text-text-secondary">On trip / en route</span>
        </div>
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <span className="text-[11px] font-bold text-text-secondary">Searching driver</span>
          <p className="text-2xl font-black text-text-primary mt-1">{tabCounts.searching}</p>
          <span className="text-[11px] text-text-secondary">Waiting for driver accept</span>
        </div>
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <span className="text-[11px] font-bold text-text-secondary">Online drivers</span>
          <p className="text-2xl font-black text-text-primary mt-1">
            {onlineDrivers.length} / {ops.drivers.length}
          </p>
          <span className="text-[11px] text-text-secondary">{freeOnlineDrivers.length} free now</span>
        </div>
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4 flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-bold text-text-secondary">Fleet wallet</span>
            <p className={`text-2xl font-black mt-1 ${wallet.balance < 0 ? 'text-rose-600' : 'text-text-primary'}`}>
              {wallet.balance < 0 ? `-₹${Math.abs(wallet.balance).toLocaleString()}` : `₹${wallet.balance.toLocaleString()}`}
            </p>
            <span className="text-[11px] text-text-secondary">
              online ₹{wallet.totalOnlineNet.toLocaleString()} • cash ₹{wallet.cashCollected.toLocaleString()}
            </span>
          </div>
          {wallet.balance > 0 && (
            <button
              type="button"
              onClick={() => {
                const dest = prompt('Enter UPI ID or Bank Account:', 'owner@upi');
                if (dest) requestPayout(merchantId, wallet.balance, dest);
              }}
              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-black text-white cursor-pointer"
            >
              Withdraw
            </button>
          )}
          {wallet.balance < 0 && (
            <button
              type="button"
              onClick={() => settleCommission(merchantId, Math.abs(wallet.balance))}
              className="rounded-lg bg-[#ff6325] px-2.5 py-1 text-[10px] font-black text-white cursor-pointer"
            >
              Settle
            </button>
          )}
        </div>
      </div>

      {/* Compact Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'ALL', label: `All ${tabCounts.all}` },
          { id: 'SEARCHING', label: `Searching ${tabCounts.searching}` },
          { id: 'ONGOING', label: `On Trip ${tabCounts.ongoing}` },
          { id: 'SCHEDULED', label: `Scheduled ${tabCounts.scheduled}` },
          { id: 'COMPLETED', label: `Completed ${tabCounts.completed}` },
          { id: 'NO_SHOW', label: `Cancelled ${tabCounts.closed}` },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer transition-colors ${
              filter === t.id
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-border-brand bg-bg-secondary text-text-secondary hover:border-[#ff6325]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Split 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Trip Cards */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[72vh] overflow-y-auto pr-1">
          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-8 text-center">
              <Car size={24} className="mx-auto text-text-secondary opacity-50 mb-1.5" />
              <p className="text-xs font-black text-text-primary">No rides in this queue</p>
              <p className="text-[11px] text-text-secondary mt-0.5">New cab bookings appear here live.</p>
            </div>
          ) : (
            filteredBookings.map((b) => {
              const cb = b.metadata?.cabBooking || {};
              const st = String(b.status || 'CONFIRMED').toUpperCase();
              const isSelected = selectedBooking?.id === b.id;
              const refCode = b.bookingRef || b.ref || `BK-${String(b.id).slice(-5).toUpperCase()}`;
              const badge =
                st === 'COMPLETED'
                  ? { text: 'COMPLETED', cls: 'text-emerald-600' }
                  : st === 'NO_SHOW' || st === 'CANCELLED'
                  ? { text: st, cls: 'text-rose-600' }
                  : cb.otpVerified
                  ? { text: 'ON TRIP', cls: 'text-emerald-600' }
                  : cb.driverAccepted
                  ? { text: 'EN ROUTE', cls: 'text-sky-600' }
                  : cb.assignedDriver?.driverName
                  ? { text: 'ASSIGNED', cls: 'text-indigo-600' }
                  : { text: 'SEARCHING', cls: 'text-[#ff6325]' };
              const payLabel = String(b.payMode || '').toUpperCase() === 'PAY_AT_VENUE' ? 'Cash' : 'Online';

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full text-left rounded-2xl border p-3.5 space-y-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#ff6325] bg-orange-500/5 shadow-sm'
                      : 'border-border-brand bg-bg-secondary hover:border-[#ff6325]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-text-primary">{refCode}</span>
                    <span className={`text-[10px] font-black uppercase ${badge.cls}`}>{badge.text}</span>
                  </div>
                  <p className="text-xs font-semibold text-text-secondary truncate">
                    {cb.pickupAddress || 'Pickup'} → {cb.dropAddress || 'Drop'}
                  </p>
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-[11px] text-text-secondary">
                      {b.customerName || 'Passenger'} • {payLabel}
                    </span>
                    <span className="font-black text-text-primary">₹{Number(b.amount || 0).toLocaleString()}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Visual Live Board + Selected Trip Details */}
        <div className="lg:col-span-8 rounded-2xl border border-border-brand bg-bg-secondary p-4 sm:p-5 space-y-4">
          {/* Real-Time Fleet & Driver Status Board (GPS Map Ready) */}
          <div className="rounded-2xl border border-border-brand bg-bg-primary p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-text-primary flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Fleet &amp; Driver Status ({onlineDrivers.length} Online)
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-text-secondary">
                Live Interactive GPS Map
              </span>
            </div>

            <CabLiveMap
              drivers={ops.drivers.map((d) => {
                const busyTrip = findActiveConflict(d.phone, '');
                const isOffline = d.dutyStatus === 'OFFLINE';
                const veh = d.assignedVehicleId ? ops.vehicles.find((v) => v.id === d.assignedVehicleId) : null;
                return {
                  id: d.id,
                  name: d.name,
                  status: busyTrip ? 'on_trip' : isOffline ? 'offline' : 'free',
                  vehicleLabel: veh ? `${veh.plateNumber} • ${veh.model}` : d.name,
                };
              })}
              pickupAddress={selectedBooking?.metadata?.cabBooking?.pickupAddress}
              dropAddress={selectedBooking?.metadata?.cabBooking?.dropAddress}
              pickupCoords={selectedBooking?.metadata?.cabBooking?.pickupCoords || null}
              dropCoords={selectedBooking?.metadata?.cabBooking?.dropCoords || null}
            />

            {ops.drivers.length === 0 ? (
              <p className="text-xs font-semibold text-text-secondary py-2">
                No drivers registered yet. Add drivers in Driver Roster to monitor live status here.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ops.drivers.map((d) => {
                  const busyTrip = findActiveConflict(d.phone, '');
                  const isOffline = d.dutyStatus === 'OFFLINE';
                  const veh = d.assignedVehicleId ? ops.vehicles.find((v) => v.id === d.assignedVehicleId) : null;
                  return (
                    <div
                      key={d.id}
                      className="rounded-xl border border-border-brand bg-bg-secondary p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-text-primary truncate">{d.name}</span>
                          <span className="text-[10px] font-semibold text-text-secondary">• {d.phone}</span>
                        </div>
                        <p className="text-[11px] font-semibold text-text-secondary truncate mt-0.5">
                          {veh ? `${veh.plateNumber} • ${veh.model} (${veh.cabTier})` : 'No default vehicle linked'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${
                          busyTrip
                            ? 'bg-slate-900 text-white'
                            : isOffline
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-emerald-500/15 text-emerald-700'
                        }`}
                      >
                        {busyTrip ? '🔵 On Trip' : isOffline ? '⚫ Offline' : '🟢 Free'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedBooking && (
              <div className="rounded-xl bg-[#ff6325]/10 border border-[#ff6325]/25 px-3 py-2 text-[11px] font-bold text-[#ff6325]">
                📍 Selected Pickup: {selectedBooking.metadata?.cabBooking?.pickupAddress || 'Selected Ride'}
              </div>
            )}
          </div>

          {!selectedBooking ? (
            <div className="py-10 text-center text-xs font-bold text-text-secondary">
              Select a ride from the left list to view live status, payout breakdown, or assign a free driver.
            </div>
          ) : (() => {
            const cb = selectedBooking.metadata?.cabBooking || {};
            const st = String(selectedBooking.status || 'CONFIRMED').toUpperCase();
            const isClosed = st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW';
            const refCode = selectedBooking.bookingRef || selectedBooking.ref || `BK-${String(selectedBooking.id).slice(-5).toUpperCase()}`;
            const assigned = cb.assignedDriver;
            const stepIdx = st === 'COMPLETED' ? 4 : cb.otpVerified ? 3 : cb.driverArrived ? 2 : assigned?.driverName ? 1 : 0;

            const gross = Number(selectedBooking.amount || 0);
            const gstAmt = Number(selectedBooking.metadata?.gstAmount ?? Math.round((gross * 5) / 105));
            const payout = cb.payoutBreakdown || computeOwnerPayoutBreakdown(gross, gstAmt, Number(cb.driverAllowance || 0));

            return (
              <div className="space-y-4">
                {/* Selected Trip Header + Call / Cancel Ride */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-black text-text-primary">
                      {refCode} • {cb.pickupAddress || 'Pickup'} → {cb.dropAddress || 'Drop'} • ₹{gross.toLocaleString()}
                    </h2>
                    <p className="text-[11px] font-semibold text-text-secondary">
                      {selectedBooking.customerName || 'Passenger'} • {cb.tripLabel || 'Cab Ride'} ({cb.cabTier || 'Cab'})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedBooking.customerPhone && (
                      <a
                        href={`tel:${selectedBooking.customerPhone}`}
                        className="rounded-xl border border-border-brand bg-bg-primary px-3 py-1.5 text-xs font-bold text-text-primary hover:border-[#ff6325] inline-flex items-center gap-1"
                      >
                        <Phone size={12} /> Call
                      </a>
                    )}
                    {!isClosed && (
                      <button
                        type="button"
                        onClick={handleCancelOrNoShow}
                        className="rounded-xl border border-border-brand bg-bg-primary px-3 py-1.5 text-xs font-bold text-rose-600 hover:border-rose-400 cursor-pointer inline-flex items-center gap-1"
                      >
                        <XCircle size={12} /> Cancel ride
                      </button>
                    )}
                  </div>
                </div>

                {/* 5-Step Progress Bar (Booked -> Assigned -> Arrived -> Started -> Completed) */}
                <div className="grid grid-cols-5 gap-2">
                  {['Booked', 'Assigned', 'Arrived', 'Started', 'Completed'].map((lbl, idx) => (
                    <div key={lbl} className="space-y-1">
                      <div className={`h-1 rounded-full ${idx <= stepIdx ? 'bg-[#ff6325]' : 'bg-slate-200 dark:bg-white/10'}`} />
                      <span className={`block text-[11px] font-bold ${idx <= stepIdx ? 'text-text-primary' : 'text-text-secondary'}`}>
                        {lbl}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Assigned Driver Badge or Reject Reason */}
                {assigned?.driverName ? (
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-black text-emerald-700">
                      ✓ {assigned.driverName} ({assigned.driverPhone}) • {assigned.vehicleNumber}
                    </span>
                    <span className="font-bold text-emerald-700">
                      {cb.otpVerified ? 'Trip Started' : cb.driverArrived ? 'Arrived at Pickup' : cb.driverAccepted ? 'Driver Accepted' : 'Awaiting Driver Accept'}
                    </span>
                  </div>
                ) : cb.lastRejectedBy ? (
                  <div className="rounded-xl border border-rose-300 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-700">
                    Declined by {cb.lastRejectedBy}: {cb.lastRejectedReason || 'Unavailable'}
                  </div>
                ) : null}

                {/* Free Drivers Quick-Assign Fallback List (Matching Mockup) */}
                {!isClosed && freeOnlineDrivers.length > 0 && (
                  <div className="divide-y divide-border-brand rounded-xl border border-border-brand bg-bg-primary">
                    {freeOnlineDrivers.map((d, idx) => {
                      const veh = d.assignedVehicleId ? ops.vehicles.find((v) => v.id === d.assignedVehicleId) : null;
                      return (
                        <div key={d.id} className="flex items-center justify-between px-3.5 py-2.5">
                          <div>
                            <p className="text-xs font-black text-text-primary">{d.name}</p>
                            <p className="text-[11px] text-text-secondary">
                              {veh ? `${veh.plateNumber} • ${veh.cabTier} (${veh.model})` : d.phone}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={busySaving}
                            onClick={() => handleQuickAssignDriver(d.id)}
                            className={`rounded-xl px-4 py-1.5 text-xs font-black cursor-pointer disabled:opacity-50 ${
                              idx === 0
                                ? 'bg-[#ff6325] text-white hover:bg-[#e04e13]'
                                : 'border border-border-brand bg-bg-secondary text-text-primary hover:border-[#ff6325]'
                            }`}
                          >
                            {assigned?.driverId === d.id ? 'Assigned' : 'Assign'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* OTP & Complete Controls + Payout Transparency */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border-brand bg-bg-primary p-3 space-y-2 text-xs">
                    <span className="font-black text-text-primary">Payout Breakdown</span>
                    <div className="flex justify-between text-text-secondary">
                      <span>Customer Paid (incl. ₹{payout.gstAmount} GST)</span>
                      <span className="font-bold text-text-primary">₹{payout.customerTotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-text-secondary">
                      <span>BOKSPOT Fee ({payout.commissionPercent}%)</span>
                      <span className="font-bold text-rose-600">-₹{payout.platformCommission.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-t border-border-brand pt-1.5 font-black text-emerald-700">
                      <span>Owner Net Earnings</span>
                      <span>₹{payout.ownerNetEarnings.toLocaleString()}</span>
                    </div>
                  </div>

                  {!isClosed && (
                    <div className="rounded-xl border border-border-brand bg-bg-primary p-3 space-y-2 text-xs">
                      {!cb.otpVerified ? (
                        <div className="flex items-center gap-2">
                          <ShieldCheck size={14} className="text-amber-600 shrink-0" />
                          <input
                            type="text"
                            maxLength={4}
                            value={otpInput}
                            onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                            placeholder="4-digit Ride OTP"
                            className="flex-1 rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleVerifyOtp}
                            className="rounded-lg bg-slate-900 hover:bg-[#ff6325] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                          >
                            Start
                          </button>
                        </div>
                      ) : (
                        <span className="inline-block rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-black text-emerald-700">
                          ✓ OTP Verified • In Progress
                        </span>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={0}
                          value={extraKm}
                          onChange={(e) => setExtraKm(Number(e.target.value))}
                          placeholder="Extra KM"
                          className="rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold"
                        />
                        <input
                          type="number"
                          min={0}
                          value={extraToll}
                          onChange={(e) => setExtraToll(Number(e.target.value))}
                          placeholder="Tolls (₹)"
                          className="rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleCompleteTrip}
                        className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 py-2 text-xs font-black text-white cursor-pointer inline-flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 size={13} /> Complete Trip &amp; Release
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
