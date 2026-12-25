'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bus, Clock, MapPin, Plus, RefreshCw, Route, Trash2, X } from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import {
  fetchShuttleRoutes,
  saveShuttleRoute,
  ShuttleRouteDto,
  ShuttleStopDto,
  toggleShuttleRouteStatus,
} from '@/lib/shuttleApi';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ShuttleRoutesPage() {
  const { currentMerchant } = useVendorStore();
  const merchantId = currentMerchant?.id || 'default';

  const [routes, setRoutes] = useState<ShuttleRouteDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create Route UI Form State
  const [routeName, setRouteName] = useState('');
  const [transitMode, setTransitMode] = useState<'shuttle' | 'carpool' | 'airport'>('shuttle');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [vehicleName, setVehicleName] = useState('Force Traveller 12-Seater');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [acEnabled, setAcEnabled] = useState(true);
  const [totalSeats, setTotalSeats] = useState(12);
  const [pricePerSeat, setPricePerSeat] = useState(299);
  const [luggageAllowance, setLuggageAllowance] = useState('1 Cabin Bag + 1 Backpack');
  const [exteriorPhotoUrl, setExteriorPhotoUrl] = useState('');
  const [interiorPhotoUrl, setInteriorPhotoUrl] = useState('');
  const [freeCancellation, setFreeCancellation] = useState(true);
  const [negotiable, setNegotiable] = useState(false);
  const [departuresText, setDeparturesText] = useState('06:30 AM, 09:30 AM, 02:00 PM, 06:30 PM');
  const [operatingDays, setOperatingDays] = useState<string[]>(DAYS);
  const [stops, setStops] = useState<ShuttleStopDto[]>([
    { id: 's-1', name: '', landmark: '', time: '06:30 AM', fareFromOrigin: 0 },
    { id: 's-2', name: '', landmark: '', time: '09:15 AM', fareFromOrigin: 299 },
  ]);

  const loadRoutes = useCallback(async () => {
    setLoading(true);
    const list = await fetchShuttleRoutes(merchantId);
    setRoutes(list);
    setLoading(false);
  }, [merchantId]);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  const handleCreateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!origin.trim() || !destination.trim()) {
      setFeedback('Origin and Destination are required.');
      return;
    }
    setSaving(true);
    const departures = departuresText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api/v1';
    const resolveCoords = async (text: string): Promise<{ lat?: number; lng?: number }> => {
      try {
        const res = await fetch(`${apiBase}/geo/autocomplete?input=${encodeURIComponent(text)}`);
        if (res.ok) {
          const json = await res.json();
          const first = (Array.isArray(json) ? json : json?.data || [])[0];
          if (first && typeof first.lat === 'number' && typeof first.lng === 'number') {
            return { lat: first.lat, lng: first.lng };
          }
        }
      } catch {}
      return {};
    };

    const resolvedStops = await Promise.all(
      stops.map(async (s, idx) => {
        const stopName = s.name.trim() || (idx === 0 ? origin.trim() : destination.trim());
        const coords = s.lat && s.lng ? { lat: s.lat, lng: s.lng } : await resolveCoords(stopName);
        return { ...s, name: stopName, ...coords };
      })
    );

    const payload: Omit<ShuttleRouteDto, 'id'> = {
      routeName: routeName.trim() || `${origin.trim()} → ${destination.trim()}`,
      transitMode,
      origin: origin.trim(),
      destination: destination.trim(),
      vehicleName: vehicleNumber.trim() ? `${vehicleName.trim()} (${vehicleNumber.trim()})` : vehicleName.trim(),
      acEnabled,
      totalSeats,
      pricePerSeat,
      luggageAllowance: luggageAllowance.trim() || '1 Cabin Bag + 1 Backpack',
      vehiclePhotos:
        exteriorPhotoUrl.trim() || interiorPhotoUrl.trim()
          ? {
              exterior: exteriorPhotoUrl.trim() || undefined,
              interior: interiorPhotoUrl.trim() || undefined,
            }
          : undefined,
      freeCancellation,
      negotiable: transitMode === 'carpool' || negotiable,
      departures,
      operatingDays,
      stops: resolvedStops,
      isActive: true,
    };

    const res = await saveShuttleRoute(merchantId, payload);
    setSaving(false);
    if (res.ok) {
      setShowCreate(false);
      setFeedback('Route saved via micro-transit API.');
      loadRoutes();
    } else {
      setFeedback(res.error || 'Could not save route — Sort Team micro-transit API not reachable yet.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-text-primary flex items-center gap-2">
            <Route className="h-5 w-5 text-[#ff6325]" />
            Shuttle Routes &amp; Fixed Timelines
          </h1>
          <p className="text-xs text-text-secondary mt-0.5">
            Configure intercity carpool paths, stop sequences &amp; departure schedules via micro-transit API.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRoutes}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 text-xs font-bold text-text-primary cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff6325] px-4 py-2 text-xs font-black text-white hover:bg-[#e5551c] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add Route &amp; Timeline
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-900">
          {feedback}
        </div>
      )}

      {/* Routes List */}
      {loading ? (
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-10 text-center text-xs font-bold text-text-secondary">
          Loading routes from micro-transit API...
        </div>
      ) : routes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-10 text-center space-y-2">
          <Bus className="mx-auto h-8 w-8 text-text-secondary" />
          <p className="text-sm font-black text-text-primary">No shuttle routes configured yet</p>
          <p className="text-xs text-text-secondary max-w-md mx-auto">
            Click &ldquo;Add Route &amp; Timeline&rdquo; to publish an intercity carpool or fixed-timeline shuttle route to the Sort Team API.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {routes.map((r) => (
            <div key={r.id} className="rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-black text-[#ff6325] uppercase">
                    {r.transitMode}
                  </span>
                  <h3 className="text-sm font-black text-text-primary mt-1">{r.routeName}</h3>
                  <p className="text-xs text-text-secondary">{r.vehicleName} • {r.totalSeats} Seats • ₹{r.pricePerSeat}/seat</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${r.isActive ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {r.isActive ? 'Active' : 'Paused'}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = !r.isActive;
                      const res = await toggleShuttleRouteStatus(r.id, next);
                      if (res.ok) {
                        setRoutes((prev) => prev.map((x) => (x.id === r.id ? { ...x, isActive: next } : x)));
                      } else {
                        setFeedback(res.error || 'Could not update route status');
                      }
                    }}
                    className="rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1 text-[10px] font-black text-text-primary hover:border-[#ff6325] cursor-pointer"
                  >
                    {r.isActive ? 'Pause' : 'Resume'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {r.departures.map((d) => (
                  <span key={d} className="inline-flex items-center gap-1 rounded-lg border border-border-brand bg-bg-primary px-2 py-1 text-[11px] font-bold text-text-primary">
                    <Clock className="h-3 w-3 text-[#ff6325]" /> {d}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-text-secondary border-t border-border-brand pt-2">
                <MapPin className="h-3.5 w-3.5 text-[#ff6325]" />
                {r.stops.map((s) => s.name).join(' → ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Route Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateRoute}
            className="w-full max-w-2xl rounded-3xl border border-border-brand bg-bg-primary p-5 sm:p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-border-brand pb-3">
              <h2 className="text-base font-black text-text-primary">New Shuttle / Carpool Route</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg p-1 text-text-secondary hover:bg-bg-secondary cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-text-secondary mb-1">Transit Mode</label>
                <select
                  value={transitMode}
                  onChange={(e) => setTransitMode(e.target.value as any)}
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                >
                  <option value="shuttle">Fixed Shuttle</option>
                  <option value="carpool">Intercity Carpool</option>
                  <option value="airport">Airport Express</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Origin City / Hub *</label>
                <input
                  type="text"
                  required
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="Chennai Guindy"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Destination *</label>
                <input
                  type="text"
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Pondicherry"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-text-secondary mb-1">Vehicle Name</label>
                <input
                  type="text"
                  value={vehicleName}
                  onChange={(e) => setVehicleName(e.target.value)}
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Total Seats</label>
                <input
                  type="number"
                  min={2}
                  max={45}
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(Number(e.target.value))}
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Fare / Seat (₹)</label>
                <input
                  type="number"
                  min={10}
                  value={pricePerSeat}
                  onChange={(e) => setPricePerSeat(Number(e.target.value))}
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-text-secondary mb-1">Fixed Departure Timelines (comma separated)</label>
                <input
                  type="text"
                  value={departuresText}
                  onChange={(e) => setDeparturesText(e.target.value)}
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Route Name (Optional)</label>
                <input
                  type="text"
                  value={routeName}
                  onChange={(e) => setRouteName(e.target.value)}
                  placeholder="Chennai → Pondicherry ECR Express"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-text-secondary mb-1">Vehicle No. (Optional)</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                  placeholder="TN 01 AB 1234"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Driver Name (Optional)</label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Assigned Driver"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Luggage Allowance</label>
                <input
                  type="text"
                  value={luggageAllowance}
                  onChange={(e) => setLuggageAllowance(e.target.value)}
                  placeholder="1 Cabin Bag + 1 Backpack"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-text-secondary mb-1">Exterior Photo URL (Optional)</label>
                <input
                  type="url"
                  value={exteriorPhotoUrl}
                  onChange={(e) => setExteriorPhotoUrl(e.target.value)}
                  placeholder="https://... (Outside van photo)"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
              <div>
                <label className="block font-bold text-text-secondary mb-1">Interior Photo URL (Optional)</label>
                <input
                  type="url"
                  value={interiorPhotoUrl}
                  onChange={(e) => setInteriorPhotoUrl(e.target.value)}
                  placeholder="https://... (Seats & legroom photo)"
                  className="w-full rounded-xl border border-border-brand bg-bg-secondary px-3 py-2 font-bold text-text-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap gap-1">
                {DAYS.map((d) => {
                  const active = operatingDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setOperatingDays((prev) => (active ? prev.filter((x) => x !== d) : [...prev, d]))}
                      className={`rounded-lg px-2.5 py-1 font-bold cursor-pointer ${active ? 'bg-[#ff6325] text-white' : 'bg-bg-secondary text-text-secondary'}`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 font-bold text-text-primary cursor-pointer">
                  <input type="checkbox" checked={acEnabled} onChange={(e) => setAcEnabled(e.target.checked)} className="accent-[#ff6325]" />
                  AC Coach
                </label>
                <label className="flex items-center gap-1.5 font-bold text-text-primary cursor-pointer">
                  <input type="checkbox" checked={freeCancellation} onChange={(e) => setFreeCancellation(e.target.checked)} className="accent-[#ff6325]" />
                  Zero Cancellation Fee
                </label>
                {transitMode === 'carpool' && (
                  <label className="flex items-center gap-1.5 font-bold text-text-primary cursor-pointer">
                    <input type="checkbox" checked={negotiable} onChange={(e) => setNegotiable(e.target.checked)} className="accent-[#ff6325]" />
                    Allow Fare Negotiate
                  </label>
                )}
              </div>
            </div>

            {/* Stops Builder */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black text-text-primary">Ordered Boarding &amp; Drop Stops</span>
                <button
                  type="button"
                  onClick={() =>
                    setStops((prev) => [
                      ...prev,
                      { id: `s-${Date.now()}`, name: '', landmark: '', time: '08:00 AM', fareFromOrigin: pricePerSeat },
                    ])
                  }
                  className="text-[11px] font-black text-[#ff6325] hover:underline cursor-pointer"
                >
                  + Add Stop
                </button>
              </div>
              <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase text-text-secondary px-1">
                <span className="col-span-4">Stop Name</span>
                <span className="col-span-3">Landmark</span>
                <span className="col-span-2">Time</span>
                <span className="col-span-2">₹ Fare</span>
                <span className="col-span-1" />
              </div>
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {stops.map((st, idx) => (
                  <div key={st.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={st.name}
                      onChange={(e) => setStops((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                      placeholder={`Stop ${idx + 1} Name`}
                      className="col-span-4 rounded-xl border border-border-brand bg-bg-secondary px-2.5 py-1.5 font-bold text-text-primary"
                    />
                    <input
                      type="text"
                      value={st.landmark || ''}
                      onChange={(e) => setStops((p) => p.map((x, i) => (i === idx ? { ...x, landmark: e.target.value } : x)))}
                      placeholder="Landmark"
                      className="col-span-3 rounded-xl border border-border-brand bg-bg-secondary px-2.5 py-1.5 font-bold text-text-primary"
                    />
                    <input
                      type="text"
                      value={st.time}
                      onChange={(e) => setStops((p) => p.map((x, i) => (i === idx ? { ...x, time: e.target.value } : x)))}
                      placeholder="07:00 AM"
                      className="col-span-2 rounded-xl border border-border-brand bg-bg-secondary px-2.5 py-1.5 font-bold text-text-primary"
                    />
                    <input
                      type="number"
                      value={st.fareFromOrigin ?? 0}
                      onChange={(e) => setStops((p) => p.map((x, i) => (i === idx ? { ...x, fareFromOrigin: Number(e.target.value) } : x)))}
                      placeholder="₹ Fare"
                      className="col-span-2 rounded-xl border border-border-brand bg-bg-secondary px-2.5 py-1.5 font-bold text-text-primary"
                    />
                    <button
                      type="button"
                      disabled={stops.length <= 2}
                      onClick={() => setStops((p) => p.filter((_, i) => i !== idx))}
                      className="col-span-1 text-rose-500 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border-brand pt-3">
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-border-brand px-4 py-2 text-xs font-bold text-text-primary cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="rounded-xl bg-[#ff6325] px-5 py-2 text-xs font-black text-white hover:bg-[#e5551c] disabled:opacity-50 cursor-pointer">
                {saving ? 'Saving...' : 'Publish Route'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

