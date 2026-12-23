'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Car, MapPin, Clock, CheckCircle2, ShieldCheck, Users, RefreshCw, AlertTriangle, Phone, XCircle
} from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { useCabOpsStore } from '@/lib/cabOpsStore';
import { computeOwnerPayoutBreakdown } from '@/lib/cabPlatformRates';

type DispatchFilter = 'ALL' | 'UNASSIGNED' | 'ONGOING' | 'COMPLETED' | 'NO_SHOW';

export default function CabLiveDispatchPage() {
  const { currentMerchant, bookings, completeBooking } = useVendorStore();
  const { byMerchant, loadMerchantOps, addVehicle, addDriver } = useCabOpsStore();

  const merchantId = currentMerchant?.id || 'default';
  const [liveBookings, setLiveBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<DispatchFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Dispatch Controls
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualPlate, setManualPlate] = useState('');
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
        const data = await res.json();
        if (Array.isArray(data)) setLiveBookings(data);
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadMerchantOps(merchantId);
    fetchBookings();
    const timer = setInterval(fetchBookings, 15000);
    return () => clearInterval(timer);
  }, [merchantId, loadMerchantOps]);

  const ops = byMerchant[merchantId] || { vehicles: [], drivers: [] };

  // Merge live synced bookings + local vendor store bookings (dedup by id)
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

  const filteredBookings = useMemo(() => {
    return cabBookings.filter((b) => {
      const st = String(b.status || '').toUpperCase();
      const hasDriver = Boolean(b.metadata?.cabBooking?.assignedDriver?.driverName);
      if (filter === 'UNASSIGNED') return !hasDriver && st !== 'COMPLETED' && st !== 'CANCELLED' && st !== 'NO_SHOW';
      if (filter === 'ONGOING') return hasDriver && st !== 'COMPLETED' && st !== 'CANCELLED' && st !== 'NO_SHOW';
      if (filter === 'COMPLETED') return st === 'COMPLETED';
      if (filter === 'NO_SHOW') return st === 'NO_SHOW' || st === 'CANCELLED';
      return true;
    });
  }, [cabBookings, filter]);

  const selectedBooking = useMemo(
    () => cabBookings.find((b) => b.id === selectedId) || filteredBookings[0] || null,
    [cabBookings, filteredBookings, selectedId]
  );

  // Active conflict detection across ALL non-closed cab bookings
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

  const handleAssignRoster = async () => {
    if (!selectedBooking) return;
    const drv = ops.drivers.find((d) => d.id === selectedDriverId);
    const veh = ops.vehicles.find((v) => v.id === (selectedVehicleId || drv?.assignedVehicleId));
    if (!drv || !veh) {
      alert('Please select both an Online Driver and an Available Vehicle.');
      return;
    }
    const conflict = findActiveConflict(drv.phone, veh.plateNumber, selectedBooking.id);
    if (conflict) {
      alert(`Conflict! ${drv.name} (${veh.plateNumber}) is already on an active trip for ${conflict.customerName || 'another passenger'}.`);
      return;
    }
    setBusySaving(true);
    const cbMeta = selectedBooking.metadata?.cabBooking || {};
    const updated = {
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
    };
    await syncBookingUpdate(updated);
    setBusySaving(false);
    setSelectedDriverId('');
    setSelectedVehicleId('');
  };

  const handleManualAssign = async () => {
    if (!selectedBooking) return;
    const dName = manualName.trim();
    const dPhone = manualPhone.trim();
    const vNum = manualPlate.trim().toUpperCase();
    if (!dName || !dPhone || !vNum) {
      alert('Enter Driver Name, Driver Mobile, and Cab Plate Number.');
      return;
    }
    const conflict = findActiveConflict(dPhone, vNum, selectedBooking.id);
    if (conflict) {
      alert(`Conflict! ${dName} (${vNum}) is already on an active trip for ${conflict.customerName || 'another passenger'}.`);
      return;
    }
    setBusySaving(true);
    // Auto-register into Fleet & Drivers so next time it's 1-click!
    const existingVeh = ops.vehicles.find((v) => v.plateNumber.replace(/\s+/g, '') === vNum.replace(/\s+/g, ''));
    const veh =
      existingVeh ||
      addVehicle(merchantId, {
        plateNumber: vNum,
        model: selectedBooking.metadata?.cabBooking?.cabTier || 'Sedan',
        cabTier: selectedBooking.metadata?.cabBooking?.cabTier || 'Sedan',
        seats: Number(selectedBooking.metadata?.cabBooking?.seats || 4),
        fuelType: 'Diesel / CNG',
        acEnabled: true,
        status: 'AVAILABLE',
      });
    const existingDrv = ops.drivers.find((d) => d.phone.replace(/\D/g, '').slice(-10) === dPhone.replace(/\D/g, '').slice(-10));
    const drv =
      existingDrv ||
      addDriver(merchantId, {
        name: dName,
        phone: dPhone,
        licenseNumber: 'PENDING-KYC',
        assignedVehicleId: veh.id,
        dutyStatus: 'ONLINE',
      });

    const cbMeta = selectedBooking.metadata?.cabBooking || {};
    const updated = {
      ...selectedBooking,
      metadata: {
        ...(selectedBooking.metadata || {}),
        cabBooking: {
          ...cbMeta,
          assignedDriver: {
            driverId: drv.id,
            vehicleId: veh.id,
            driverName: dName,
            driverPhone: dPhone,
            vehicleNumber: vNum,
            assignedAt: new Date().toISOString(),
          },
        },
      },
    };
    await syncBookingUpdate(updated);
    setManualName('');
    setManualPhone('');
    setManualPlate('');
    setBusySaving(false);
  };

  const handleVerifyOtp = async () => {
    if (!selectedBooking) return;
    const cbMeta = selectedBooking.metadata?.cabBooking || {};
    if (!cbMeta.assignedDriver?.driverName) {
      alert('Assign a Chauffeur & Cab Vehicle before verifying Ride Start OTP.');
      return;
    }
    const expected = String(cbMeta.rideOtp || '');
    if (expected && otpInput.trim() !== expected) {
      alert('Invalid Ride Start OTP! Ask the passenger for their 4-digit OTP.');
      return;
    }
    const updated = {
      ...selectedBooking,
      status: 'CHECKED_IN',
      checkedInAt: new Date().toISOString(),
      metadata: {
        ...(selectedBooking.metadata || {}),
        cabBooking: { ...cbMeta, otpVerified: true, tripStartedAt: new Date().toISOString() },
      },
    };
    await syncBookingUpdate(updated);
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
    await syncBookingUpdate(updated);
    setExtraKm(0);
    setExtraToll(0);
    alert('Trip completed! Driver & Cab are now released and Available.');
  };

  const handleNoShow = async () => {
    if (!selectedBooking) return;
    if (!confirm('Mark this trip as NO-SHOW? Assigned driver and cab will be released immediately.')) return;
    const updated = { ...selectedBooking, status: 'NO_SHOW', noShowAt: new Date().toISOString() };
    await syncBookingUpdate(updated);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-text-primary flex items-center gap-2.5">
            <Car className="text-[#ff6325]" size={24} />
            Live Cab Dispatch Console
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Assign online chauffeurs &amp; available cabs with zero double-booking conflicts, verify Ride Start OTP, and settle trips.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/cabs/fleet" className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 text-xs font-bold text-text-primary hover:border-[#ff6325]">
            Fleet ({ops.vehicles.length})
          </Link>
          <Link href="/cabs/drivers" className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 text-xs font-bold text-text-primary hover:border-[#ff6325]">
            Drivers ({ops.drivers.length})
          </Link>
          <button
            type="button"
            onClick={fetchBookings}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-black text-white hover:bg-[#ff6325] cursor-pointer"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'ALL', label: `All Trips (${cabBookings.length})` },
          { id: 'UNASSIGNED', label: 'Unassigned' },
          { id: 'ONGOING', label: 'Assigned / Ongoing' },
          { id: 'COMPLETED', label: 'Completed' },
          { id: 'NO_SHOW', label: 'No-Show / Cancelled' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold border cursor-pointer transition-colors ${
              filter === t.id
                ? 'border-[#ff6325] bg-[#ff6325] text-white'
                : 'border-border-brand bg-bg-secondary text-text-secondary hover:border-[#ff6325]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Split Dispatch Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Trip Queue */}
        <div className="lg:col-span-5 space-y-3 max-h-[75vh] overflow-y-auto pr-1">
          {filteredBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-8 text-center">
              <p className="text-sm font-black text-text-primary">No cab trips in this queue</p>
              <p className="text-xs text-text-secondary mt-1">New passenger rides booked on BOKSPOT will appear here live.</p>
            </div>
          ) : (
            filteredBookings.map((b) => {
              const cb = b.metadata?.cabBooking || {};
              const st = String(b.status || 'CONFIRMED').toUpperCase();
              const isSelected = selectedBooking?.id === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full text-left rounded-2xl border p-4 space-y-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#ff6325] bg-orange-500/5 shadow-sm'
                      : 'border-border-brand bg-bg-secondary hover:border-[#ff6325]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-text-primary">
                      {b.customerName || 'Passenger'} • {cb.cabTier || 'Cab'}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                        st === 'COMPLETED'
                          ? 'bg-emerald-500/15 text-emerald-700'
                          : st === 'CHECKED_IN'
                          ? 'bg-sky-500/15 text-sky-700'
                          : st === 'NO_SHOW' || st === 'CANCELLED'
                          ? 'bg-rose-500/15 text-rose-700'
                          : 'bg-amber-500/15 text-amber-700'
                      }`}
                    >
                      {st === 'CHECKED_IN' ? 'ON TRIP' : st}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-[#ff6325]">{cb.tripLabel || 'Cab Ride'}</p>
                  <div className="text-[11px] text-text-secondary space-y-0.5">
                    <p className="truncate"><span className="font-bold text-text-primary">From:</span> {cb.pickupAddress || '—'}</p>
                    <p className="truncate"><span className="font-bold text-text-primary">To:</span> {cb.dropAddress || '—'}</p>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-[11px] font-bold">
                    <span className="text-text-secondary">
                      {cb.assignedDriver?.driverName ? `✓ ${cb.assignedDriver.driverName} (${cb.assignedDriver.vehicleNumber})` : '⚠ Unassigned'}
                    </span>
                    <span className="text-text-primary font-black">₹{Number(b.amount || 0).toLocaleString()}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Active Trip Control Console */}
        <div className="lg:col-span-7">
          {!selectedBooking ? (
            <div className="rounded-2xl border border-border-brand bg-bg-secondary p-10 text-center text-xs font-bold text-text-secondary">
              Select a cab booking from the left queue to dispatch driver &amp; manage trip.
            </div>
          ) : (() => {
            const cb = selectedBooking.metadata?.cabBooking || {};
            const st = String(selectedBooking.status || 'CONFIRMED').toUpperCase();
            const isClosed = st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW';
            const assigned = cb.assignedDriver;
            const onlineFreeDrivers = ops.drivers.filter(
              (d) => d.dutyStatus !== 'OFFLINE' && !findActiveConflict(d.phone, '', selectedBooking.id)
            );
            const availableVehicles = ops.vehicles.filter(
              (v) => v.status !== 'MAINTENANCE' && !findActiveConflict('', v.plateNumber, selectedBooking.id)
            );

            return (
              <div className="rounded-2xl border border-border-brand bg-bg-secondary p-5 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-brand pb-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-[#ff6325]">
                      {cb.tripLabel || 'Cab Trip'} • {cb.cabTier || 'Sedan'} ({cb.seats || 4} Seats)
                    </span>
                    <h2 className="text-lg font-black text-text-primary mt-0.5">{selectedBooking.customerName || 'Passenger'}</h2>
                    <p className="text-xs font-semibold text-text-secondary flex items-center gap-2 mt-0.5">
                      <Phone size={12} /> {selectedBooking.customerPhone || '—'} • <Clock size={12} /> {cb.pickupDate || ''} {cb.pickupTime || ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase text-text-secondary">Booked Fare</span>
                    <p className="text-xl font-black text-text-primary">₹{Number(selectedBooking.amount || 0).toLocaleString()}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-bg-primary border border-border-brand p-3.5 text-xs space-y-1.5">
                  <div className="flex items-start gap-2">
                    <MapPin size={14} className="text-[#ff6325] shrink-0 mt-0.5" />
                    <div><span className="font-bold text-text-primary">Pickup:</span> {cb.pickupAddress || '—'}</div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div><span className="font-bold text-text-primary">Drop:</span> {cb.dropAddress || '—'}</div>
                  </div>
                </div>

                {/* Rule 1 & 4: Rate Card Version & Transparent Owner Payout Breakdown */}
                {(() => {
                  const gross = Number(selectedBooking.amount || 0);
                  const gstAmt = Number(selectedBooking.metadata?.gstAmount ?? Math.round((gross * 5) / 105));
                  const drvAllow = Number(cb.driverAllowance || 0);
                  const payout = cb.payoutBreakdown || computeOwnerPayoutBreakdown(gross, gstAmt, drvAllow);
                  return (
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-black text-emerald-800">
                        <span>💰 Payout &amp; Commission Breakdown</span>
                        {cb.rateCardVersion && (
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] border border-emerald-200">
                            Rate Card v{cb.rateCardVersion}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="rounded-lg bg-bg-secondary p-2 border border-border-brand">
                          <span className="text-[10px] font-bold text-text-secondary">Customer Paid</span>
                          <p className="font-black text-text-primary">₹{payout.customerTotal.toLocaleString()}</p>
                        </div>
                        <div className="rounded-lg bg-bg-secondary p-2 border border-border-brand">
                          <span className="text-[10px] font-bold text-text-secondary">GST</span>
                          <p className="font-black text-text-primary">₹{payout.gstAmount.toLocaleString()}</p>
                        </div>
                        <div className="rounded-lg bg-bg-secondary p-2 border border-border-brand">
                          <span className="text-[10px] font-bold text-text-secondary">BOKSPOT ({payout.commissionPercent}%)</span>
                          <p className="font-black text-rose-600">-₹{payout.platformCommission.toLocaleString()}</p>
                        </div>
                        <div className="rounded-lg bg-emerald-500/15 p-2 border border-emerald-500/30">
                          <span className="text-[10px] font-bold text-emerald-800">Owner Net</span>
                          <p className="font-black text-emerald-700">₹{payout.ownerNetEarnings.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Step 1: Assign Driver & Vehicle */}
                <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-black text-text-primary flex items-center gap-1.5">
                      <Users size={14} className="text-sky-600" />
                      1. Assign Chauffeur &amp; Cab Vehicle
                    </span>
                    {assigned?.driverName && (
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-black text-emerald-700">
                        ✓ {assigned.driverName} ({assigned.driverPhone}) • {assigned.vehicleNumber}
                      </span>
                    )}
                  </div>

                  {!isClosed && (
                    <>
                      {ops.drivers.length > 0 && ops.vehicles.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <select
                            value={selectedDriverId}
                            onChange={(e) => {
                              const id = e.target.value;
                              setSelectedDriverId(id);
                              const drv = ops.drivers.find((d) => d.id === id);
                              if (drv?.assignedVehicleId) setSelectedVehicleId(drv.assignedVehicleId);
                            }}
                            className="rounded-xl border border-border-brand bg-bg-secondary px-2.5 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
                          >
                            <option value="">-- Select Online Driver ({onlineFreeDrivers.length}) --</option>
                            {onlineFreeDrivers.map((d) => (
                              <option key={d.id} value={d.id}>{d.name} ({d.phone})</option>
                            ))}
                          </select>
                          <select
                            value={selectedVehicleId}
                            onChange={(e) => setSelectedVehicleId(e.target.value)}
                            className="rounded-xl border border-border-brand bg-bg-secondary px-2.5 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
                          >
                            <option value="">-- Select Available Cab ({availableVehicles.length}) --</option>
                            {availableVehicles.map((v) => (
                              <option key={v.id} value={v.id}>{v.plateNumber} • {v.model} ({v.cabTier})</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={busySaving}
                            onClick={handleAssignRoster}
                            className="rounded-xl bg-[#ff6325] hover:bg-[#e04e13] px-3 py-2 text-xs font-black text-white cursor-pointer disabled:opacity-50"
                          >
                            {busySaving ? 'Assigning...' : 'Assign Driver & Cab'}
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] font-semibold text-amber-700 flex items-center gap-1.5">
                          <AlertTriangle size={13} /> Tip: Add your fleet in Fleet Vehicles &amp; Driver Roster for 1-click dropdown assignment, or enter below:
                        </p>
                      )}

                      {/* Quick Manual Fallback (Auto-saves to Fleet & Roster) */}
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                        <input
                          type="text"
                          value={manualName}
                          onChange={(e) => setManualName(e.target.value)}
                          placeholder="Driver Name"
                          className="rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#ff6325]"
                        />
                        <input
                          type="tel"
                          value={manualPhone}
                          onChange={(e) => setManualPhone(e.target.value.replace(/[^\d+\s-]/g, ''))}
                          placeholder="Driver Mobile"
                          className="rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#ff6325]"
                        />
                        <input
                          type="text"
                          value={manualPlate}
                          onChange={(e) => setManualPlate(e.target.value.toUpperCase())}
                          placeholder="Plate No. (TN 58 ...)"
                          className="rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-semibold uppercase outline-none focus:border-[#ff6325]"
                        />
                        <button
                          type="button"
                          disabled={busySaving}
                          onClick={handleManualAssign}
                          className="rounded-lg bg-slate-900 hover:bg-[#ff6325] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                        >
                          Quick Assign &amp; Save
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Step 2: Ride Start OTP Verification */}
                {!isClosed && (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-black text-text-primary">
                      <ShieldCheck size={16} className="text-amber-600" />
                      <span>2. Passenger Ride Start OTP:</span>
                    </div>
                    {cb.otpVerified ? (
                      <span className="rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-black text-emerald-700">
                        ✓ OTP Verified • Trip Started
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                          placeholder="4-digit OTP"
                          className="w-28 rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#ff6325]"
                        />
                        <button
                          type="button"
                          onClick={handleVerifyOtp}
                          className="rounded-lg bg-slate-900 hover:bg-[#ff6325] px-3.5 py-1.5 text-xs font-black text-white cursor-pointer"
                        >
                          Verify &amp; Start Trip
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Step 3: Extra Charges & Complete / No-Show */}
                {!isClosed ? (
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-3">
                    <p className="text-xs font-black text-text-primary">3. Trip Settlement &amp; Release Fleet</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">Extra KM (if any)</label>
                        <input
                          type="number"
                          min={0}
                          value={extraKm}
                          onChange={(e) => setExtraKm(Number(e.target.value))}
                          className="w-full rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1">Tolls / Parking (₹)</label>
                        <input
                          type="number"
                          min={0}
                          value={extraToll}
                          onChange={(e) => setExtraToll(Number(e.target.value))}
                          className="w-full rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-bold outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleCompleteTrip}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 px-4 text-xs font-black uppercase text-white cursor-pointer"
                      >
                        <CheckCircle2 size={15} /> Complete Trip &amp; Release Cab
                      </button>
                      <button
                        type="button"
                        onClick={handleNoShow}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 py-2.5 px-3.5 text-xs font-black uppercase text-rose-600 cursor-pointer"
                      >
                        <XCircle size={14} /> No-Show
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-500/10 p-3 text-xs font-bold text-text-secondary text-center">
                    Trip closed ({st}). Driver &amp; vehicle are released for new rides.
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

