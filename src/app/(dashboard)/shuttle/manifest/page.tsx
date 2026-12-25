'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, RefreshCw, ShieldCheck, Users, X } from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import {
  createShuttleWalkinBooking,
  fetchShuttleTrips,
  ShuttleTripDto,
  verifyShuttlePassengerOtp,
} from '@/lib/shuttleApi';

export default function ShuttleManifestPage() {
  const { currentMerchant } = useVendorStore();
  const merchantId = currentMerchant?.id || 'default';
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [trips, setTrips] = useState<ShuttleTripDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTripId, setSelectedTripId] = useState<string>('');
  const [stopFilter, setStopFilter] = useState<string>('ALL');
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showWalkin, setShowWalkin] = useState(false);
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinSeats, setWalkinSeats] = useState(1);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    const list = await fetchShuttleTrips(merchantId, selectedDate);
    setTrips(list);
    if (list.length > 0 && !list.some((t) => t.tripId === selectedTripId)) {
      setSelectedTripId(list[0].tripId);
    }
    setLoading(false);
  }, [merchantId, selectedDate, selectedTripId]);

  useEffect(() => {
    loadTrips();
    const id = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadTrips();
      }
    }, 15000);
    return () => clearInterval(id);
  }, [loadTrips]);

  const activeTrip = trips.find((t) => t.tripId === selectedTripId) || trips[0] || null;
  const passengers = activeTrip?.passengers || [];

  const filteredPassengers = useMemo(() => {
    if (stopFilter === 'ALL') return passengers;
    return passengers.filter((p) => p.boardingStop.toLowerCase().includes(stopFilter.toLowerCase()));
  }, [passengers, stopFilter]);

  const handleCheckIn = async (bookingId: string) => {
    if (!activeTrip) return;
    setStatusMsg(null);
    const otp = (otpInputs[bookingId] || '').trim();
    if (otp.length < 4) {
      setStatusMsg('Enter 4-digit Boarding OTP from passenger.');
      return;
    }
    const res = await verifyShuttlePassengerOtp(activeTrip.tripId, bookingId, otp);
    if (res.ok) {
      setTrips((prev) =>
        prev.map((t) =>
          t.tripId === activeTrip.tripId
            ? {
                ...t,
                passengers: (t.passengers || []).map((p) =>
                  p.bookingId === bookingId ? { ...p, checkedIn: true } : p
                ),
              }
            : t
        )
      );
      setStatusMsg('Passenger checked in via Sort Team API.');
    } else {
      setStatusMsg(res.error || 'OTP check-in failed.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-text-primary flex items-center gap-2">
            <Users className="h-5 w-5 text-[#ff6325]" />
            Passenger Manifest &amp; Seat Map
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Verify passenger boarding OTPs, inspect seat assignments &amp; stop-wise boarding counts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-1.5 text-xs font-bold text-text-primary"
          />
          {trips.length > 0 && (
            <select
              value={selectedTripId}
              onChange={(e) => {
                setSelectedTripId(e.target.value);
                setStopFilter('ALL');
              }}
              className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-1.5 text-xs font-bold text-text-primary"
            >
              {trips.map((t) => (
                <option key={t.tripId} value={t.tripId}>
                  {t.departureTime} • {t.routeName}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={loadTrips}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6325] px-3.5 py-2 text-xs font-black text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Sync
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900">
          {statusMsg}
        </div>
      )}

      {!activeTrip ? (
        <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-10 text-center space-y-2">
          <Users className="mx-auto h-8 w-8 text-text-secondary" />
          <p className="text-sm font-black text-text-primary">No shuttle manifest available for {selectedDate}</p>
          <p className="text-xs text-text-secondary">
            Select a date with scheduled departures from the Sort Team micro-transit API to view seat layout and passenger check-in.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: 2+1 Seat Layout */}
          <div className="lg:col-span-4 rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border-brand pb-2">
              <span className="text-xs font-black text-text-primary">Seat Map ({activeTrip.totalSeats} Seats)</span>
              <span className="text-[11px] font-bold text-emerald-600">{activeTrip.availableSeats} Free</span>
            </div>

            <div className="space-y-1.5">
              {Array.from({ length: Math.ceil(Math.min(15, activeTrip.totalSeats) / 3) }, (_, r) => [
                `${r + 1}A`,
                `${r + 1}B`,
                `${r + 1}C`,
              ]).map((row, rIdx) => (
                <div key={rIdx} className="grid grid-cols-4 gap-1.5 items-center text-center">
                  {row.map((code, cIdx) => {
                    const occupant = passengers.find((p) => p.seatNumbers?.includes(code));
                    return (
                      <div key={code} className="contents">
                        {cIdx === 2 && <div className="h-6 border-x border-dashed border-border-brand" />}
                        <div
                          title={occupant ? `${code}: ${occupant.passengerName}` : `${code}: Available`}
                          className={`rounded-lg border py-1.5 text-[11px] font-black ${
                            occupant
                              ? occupant.checkedIn
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700'
                                : 'border-[#ff6325] bg-orange-50 text-[#ff6325]'
                              : 'border-border-brand bg-bg-primary text-text-secondary'
                          }`}
                        >
                          {code}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Passenger List & Boarding OTP Check-in */}
          <div className="lg:col-span-8 rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-text-primary">
                Passengers ({filteredPassengers.length})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowWalkin((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#ff6325] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" /> Walk-in Seat
                </button>
                <select
                  value={stopFilter}
                  onChange={(e) => setStopFilter(e.target.value)}
                  className="rounded-xl border border-border-brand bg-bg-primary px-3 py-1.5 text-xs font-bold text-text-primary"
                >
                  <option value="ALL">All Boarding Stops</option>
                  {activeTrip.stops.map((s) => (
                    <option key={s.id} value={s.name}>{s.name} ({s.time})</option>
                  ))}
                </select>
              </div>
            </div>

            {showWalkin && (
              <div className="rounded-xl border border-[#ff6325]/30 bg-orange-50/40 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-text-primary">Quick Counter / Walk-in Seat (Cash)</span>
                  <button type="button" onClick={() => setShowWalkin(false)} className="cursor-pointer"><X className="h-3.5 w-3.5" /></button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    type="text"
                    placeholder="Passenger Name *"
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    className="rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 font-bold"
                  />
                  <input
                    type="tel"
                    placeholder="Mobile (opt)"
                    value={walkinPhone}
                    onChange={(e) => setWalkinPhone(e.target.value)}
                    className="rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 font-bold"
                  />
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, activeTrip.availableSeats)}
                    value={walkinSeats}
                    onChange={(e) => setWalkinSeats(Number(e.target.value))}
                    className="rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 font-bold"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!walkinName.trim()) {
                        setStatusMsg('Enter passenger name for walk-in seat.');
                        return;
                      }
                      const res = await createShuttleWalkinBooking(activeTrip.tripId, {
                        passengerName: walkinName.trim(),
                        passengerPhone: walkinPhone.trim() || undefined,
                        boardingStop: activeTrip.stops[0]?.name || activeTrip.origin,
                        dropStop: activeTrip.stops[activeTrip.stops.length - 1]?.name || activeTrip.destination,
                        seatCount: walkinSeats,
                        paymentMode: 'CASH',
                      });
                      if (res.ok) {
                        setShowWalkin(false);
                        setWalkinName('');
                        setWalkinPhone('');
                        setStatusMsg('Walk-in seat booked via Sort API.');
                        loadTrips();
                      } else {
                        setStatusMsg(res.error || 'Walk-in booking failed via Sort API.');
                      }
                    }}
                    className="rounded-lg bg-[#0A3161] px-3 py-1.5 font-black text-white cursor-pointer"
                  >
                    Book Seat
                  </button>
                </div>
              </div>
            )}

            {filteredPassengers.length === 0 ? (
              <p className="py-8 text-center text-xs font-bold text-text-secondary">
                No passengers booked for this stop yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredPassengers.map((p) => (
                  <div key={p.bookingId} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-brand bg-bg-primary p-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-text-primary">{p.passengerName}</span>
                        <span className="rounded bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-bold">
                          {p.bookingRef}
                        </span>
                        {p.seatNumbers && p.seatNumbers.length > 0 && (
                          <span className="font-black text-[#ff6325]">Seats: {p.seatNumbers.join(', ')}</span>
                        )}
                      </div>
                      <p className="text-[11px] text-text-secondary">
                        {p.boardingStop} → {p.dropStop} • ₹{p.fareAmount}
                      </p>
                    </div>

                    {p.checkedIn ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-black text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Boarded
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="OTP"
                          value={otpInputs[p.bookingId] || ''}
                          onChange={(e) => setOtpInputs((prev) => ({ ...prev, [p.bookingId]: e.target.value }))}
                          className="w-20 rounded-lg border border-border-brand bg-bg-secondary px-2.5 py-1.5 text-xs font-black text-text-primary text-center"
                        />
                        <button
                          type="button"
                          onClick={() => handleCheckIn(p.bookingId)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#ff6325] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" /> Verify
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

