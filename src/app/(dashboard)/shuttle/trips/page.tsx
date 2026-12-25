'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bus, CheckCircle2, Clock, MapPin, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import CabLiveMap from '@/components/cabs/CabLiveMap';
import {
  fetchShuttleTrips,
  ShuttleTripDto,
  updateShuttleTripStatus,
} from '@/lib/shuttleApi';

export default function ShuttleLiveTripsPage() {
  const { currentMerchant, bookings } = useVendorStore();
  const merchantId = currentMerchant?.id || 'default';
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [trips, setTrips] = useState<ShuttleTripDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SCHEDULED' | 'BOARDING' | 'ON_ROUTE' | 'COMPLETED'>('ALL');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    const apiTrips = await fetchShuttleTrips(merchantId, selectedDate);
    setTrips(apiTrips);
    setLoading(false);
  }, [merchantId, selectedDate]);

  useEffect(() => {
    loadTrips();
    const id = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadTrips();
      }
    }, 15000);
    return () => clearInterval(id);
  }, [loadTrips]);

  // Also merge any live shuttle bookings from vendor store if Sort Team API is not yet live
  const shuttleBookingsCount = useMemo(
    () => (bookings || []).filter((b: any) => Boolean(b.metadata?.shuttleBooking)).length,
    [bookings]
  );

  const filteredTrips = useMemo(() => {
    if (statusFilter === 'ALL') return trips;
    return trips.filter((t) => t.status === statusFilter);
  }, [trips, statusFilter]);

  useEffect(() => {
    if (filteredTrips.length > 0 && !filteredTrips.some((t) => t.tripId === selectedTripId)) {
      setSelectedTripId(filteredTrips[0].tripId);
    }
  }, [filteredTrips, selectedTripId]);

  const activeTrip = filteredTrips.find((t) => t.tripId === selectedTripId) || null;

  const activeCount = trips.filter((t) => t.status === 'BOARDING' || t.status === 'ON_ROUTE').length;
  const totalSeatsCount = trips.reduce((s, t) => s + t.totalSeats, 0);
  const filledSeatsCount = trips.reduce((s, t) => s + Math.max(0, t.totalSeats - t.availableSeats), 0);
  const fillRate = totalSeatsCount > 0 ? Math.round((filledSeatsCount / totalSeatsCount) * 100) : 0;
  const estRevenue = trips.reduce(
    (s, t) => s + Math.max(0, t.totalSeats - t.availableSeats) * t.pricePerSeat,
    0
  );

  const handleStatusUpdate = async (tripId: string, nextStatus: ShuttleTripDto['status'], stopIdx?: number) => {
    setActionMsg(null);
    const res = await updateShuttleTripStatus(tripId, nextStatus, stopIdx);
    if (res.ok) {
      setTrips((prev) =>
        prev.map((t) =>
          t.tripId === tripId
            ? { ...t, status: nextStatus, currentStopIndex: stopIdx ?? t.currentStopIndex }
            : t
        )
      );
      setActionMsg(`Trip updated to ${nextStatus}`);
    } else {
      setActionMsg(res.error || 'Could not update trip status via Sort API');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-text-primary flex items-center gap-2">
            <Bus className="h-5 w-5 text-[#ff6325]" />
            Shuttle Live Trips &amp; Boarding
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Monitor fixed-timeline shuttles &amp; intercity carpools powered by the micro-transit API.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-border-brand bg-bg-secondary px-3 py-1.5 text-xs font-bold text-text-primary"
          />
          <button
            type="button"
            onClick={loadTrips}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6325] px-3.5 py-2 text-xs font-black text-white hover:bg-[#e5551c] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <p className="text-[11px] font-bold text-text-secondary">Active Shuttles</p>
          <p className="mt-1 text-2xl font-black text-text-primary">{activeCount}</p>
          <p className="text-[11px] text-emerald-600 font-semibold">Boarding / On Route</p>
        </div>
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <p className="text-[11px] font-bold text-text-secondary">Scheduled Departures</p>
          <p className="mt-1 text-2xl font-black text-text-primary">{trips.length}</p>
          <p className="text-[11px] text-text-secondary">{shuttleBookingsCount} bookings synced</p>
        </div>
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <p className="text-[11px] font-bold text-text-secondary">Seat Occupancy</p>
          <p className="mt-1 text-2xl font-black text-text-primary">{fillRate}%</p>
          <p className="text-[11px] text-text-secondary">{filledSeatsCount}/{totalSeatsCount} seats filled</p>
        </div>
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <p className="text-[11px] font-bold text-text-secondary">Estimated Revenue</p>
          <p className="mt-1 text-2xl font-black text-[#ff6325]">₹{estRevenue.toLocaleString()}</p>
          <p className="text-[11px] text-text-secondary">From confirmed seats</p>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', 'SCHEDULED', 'BOARDING', 'ON_ROUTE', 'COMPLETED'] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-black border cursor-pointer transition-colors ${
              statusFilter === st
                ? 'border-[#ff6325] bg-[#ff6325] text-white'
                : 'border-border-brand bg-bg-secondary text-text-primary hover:border-[#ff6325]'
            }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {actionMsg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900">
          {actionMsg}
        </div>
      )}

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Trips Queue */}
        <div className="lg:col-span-5 space-y-2.5">
          {loading ? (
            <div className="rounded-2xl border border-border-brand bg-bg-secondary p-8 text-center text-xs font-bold text-text-secondary">
              Loading shuttle departures from micro-transit API...
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-8 text-center space-y-2">
              <Bus className="mx-auto h-7 w-7 text-text-secondary" />
              <p className="text-sm font-black text-text-primary">No shuttle departures on {selectedDate}</p>
              <p className="text-xs text-text-secondary">
                Trips created in Routes &amp; Timelines or pushed by the Sort Team micro-transit engine will appear here live.
              </p>
            </div>
          ) : (
            filteredTrips.map((t) => {
              const isSel = activeTrip?.tripId === t.tripId;
              const filled = Math.max(0, t.totalSeats - t.availableSeats);
              return (
                <div
                  key={t.tripId}
                  onClick={() => setSelectedTripId(t.tripId)}
                  className={`rounded-2xl border p-4 cursor-pointer transition-all ${
                    isSel
                      ? 'border-2 border-[#ff6325] bg-bg-secondary shadow-sm'
                      : 'border-border-brand bg-bg-secondary hover:border-[#ff6325]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-text-primary">
                      {t.departureTime} → {t.arrivalTime}
                    </span>
                    <span className="rounded-full bg-slate-100 dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-black text-text-primary">
                      {t.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-text-primary mt-1">{t.routeName}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-text-secondary">
                    <span>{t.vehicleName} • {t.transitMode}</span>
                    <span className="font-black text-emerald-600">
                      <Users className="inline h-3 w-3 mr-0.5" /> {filled}/{t.totalSeats} seats
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Map + Stop Stepper + Controls */}
        <div className="lg:col-span-7 rounded-2xl border border-border-brand bg-bg-secondary p-4 sm:p-5 space-y-4">
          <CabLiveMap
            drivers={
              activeTrip?.driverName
                ? [
                    {
                      id: activeTrip.tripId,
                      name: activeTrip.driverName,
                      status: activeTrip.status === 'ON_ROUTE' ? 'on_trip' : 'free',
                      vehicleLabel: activeTrip.vehicleNumber || activeTrip.vehicleName,
                    },
                  ]
                : []
            }
            pickupAddress={activeTrip?.origin}
            dropAddress={activeTrip?.destination}
            pickupCoords={
              activeTrip?.stops?.[0]?.lat && activeTrip?.stops?.[0]?.lng
                ? { lat: activeTrip.stops[0].lat, lng: activeTrip.stops[0].lng }
                : null
            }
            dropCoords={
              activeTrip?.stops?.[activeTrip.stops.length - 1]?.lat &&
              activeTrip?.stops?.[activeTrip.stops.length - 1]?.lng
                ? {
                    lat: activeTrip.stops[activeTrip.stops.length - 1].lat as number,
                    lng: activeTrip.stops[activeTrip.stops.length - 1].lng as number,
                  }
                : null
            }
          />

          {!activeTrip ? (
            <p className="text-xs font-bold text-text-secondary text-center py-6">
              Select a shuttle departure on the left to manage boarding &amp; live stop progress.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-brand pb-3">
                <div>
                  <h2 className="text-base font-black text-text-primary">{activeTrip.routeName}</h2>
                  <p className="text-xs text-text-secondary">
                    {activeTrip.vehicleName} {activeTrip.vehicleNumber ? `• ${activeTrip.vehicleNumber}` : ''} • Driver: {activeTrip.driverName || 'Assigned via API'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeTrip.status === 'SCHEDULED' && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(activeTrip.tripId, 'BOARDING', 0)}
                      className="rounded-xl bg-[#ff6325] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      Start Boarding
                    </button>
                  )}
                  {activeTrip.status === 'BOARDING' && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(activeTrip.tripId, 'ON_ROUTE', 0)}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      Depart Now
                    </button>
                  )}
                  {activeTrip.status === 'ON_ROUTE' && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(activeTrip.tripId, 'COMPLETED', activeTrip.stops.length - 1)}
                      className="rounded-xl bg-[#0A3161] px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      <CheckCircle2 className="inline h-3.5 w-3.5 mr-1" /> Complete Trip
                    </button>
                  )}
                  {(activeTrip.status === 'SCHEDULED' || activeTrip.status === 'BOARDING') && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(activeTrip.tripId, 'CANCELLED')}
                      className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-black text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      Cancel Departure
                    </button>
                  )}
                </div>
              </div>

              {/* Stop-by-Stop Timeline */}
              <div className="space-y-2">
                <p className="text-xs font-black text-text-primary flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#ff6325]" /> Fixed Stop Timeline
                </p>
                <div className="space-y-2 pl-2">
                  {activeTrip.stops.map((st, idx) => {
                    const curIdx = activeTrip.currentStopIndex ?? 0;
                    const passed = activeTrip.status === 'COMPLETED' || idx < curIdx;
                    const isCurrent = activeTrip.status === 'ON_ROUTE' && idx === curIdx;
                    return (
                      <div key={st.id} className="flex items-center justify-between rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs">
                        <div className="flex items-center gap-2">
                          <MapPin className={`h-3.5 w-3.5 ${passed ? 'text-emerald-600' : isCurrent ? 'text-[#ff6325]' : 'text-text-secondary'}`} />
                          <span className="font-bold text-text-primary">{st.name}</span>
                          {st.landmark && <span className="text-text-secondary">• {st.landmark}</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-text-secondary">{st.time}</span>
                          {activeTrip.status === 'ON_ROUTE' && idx > curIdx && (
                            <button
                              type="button"
                              onClick={() => handleStatusUpdate(activeTrip.tripId, 'ON_ROUTE', idx)}
                              className="rounded-lg bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[10px] font-black text-[#ff6325] cursor-pointer"
                            >
                              Mark Reached
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-700">
                <ShieldCheck className="h-4 w-4" /> All trip updates sync directly with Sort Team micro-transit API.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

