'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Car, Plus, Trash2, Wrench, CheckCircle2, ShieldAlert, Search } from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { useCabOpsStore, CabVehicle, VehicleStatus } from '@/lib/cabOpsStore';
import { CabOwnerPreferences, fetchCabPreferencesFromBackend, getDefaultCabPreferences, syncCabFleetToCatalogServices } from '@/lib/cabFleetSync';
import { getPlatformTierTariff } from '@/lib/cabPlatformRates';

const CAB_TIERS = ['Mini', 'Sedan', 'SUV', 'MUV / Innova', 'Luxury Sedan', 'EV Cab', 'Traveller (12+ Seater)'];
const FUEL_TYPES = ['Diesel / CNG', 'Petrol', 'Electric (EV)', 'Hybrid'];

export default function CabFleetPage() {
  const { currentMerchant, bookings, services, updateService } = useVendorStore();
  const { byMerchant, loadMerchantOps, addVehicle, updateVehicleStatus, deleteVehicle } = useCabOpsStore();

  const merchantId = currentMerchant?.id || 'default';
  const [liveBookings, setLiveBookings] = useState<any[]>([]);
  const [prefs, setPrefs] = useState<CabOwnerPreferences>(() => getDefaultCabPreferences());
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<string>('ALL');
  const [showAdd, setShowAdd] = useState(false);

  // Add Vehicle Form State
  const [plateNumber, setPlateNumber] = useState('');
  const [model, setModel] = useState('');
  const [cabTier, setCabTier] = useState('Sedan');
  const [seats, setSeats] = useState(4);
  const [fuelType, setFuelType] = useState('Diesel / CNG');
  const [acEnabled, setAcEnabled] = useState(true);
  const [rcExpiry, setRcExpiry] = useState('');
  const [insuranceExpiry, setInsuranceExpiry] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadMerchantOps(merchantId);
    fetchCabPreferencesFromBackend(merchantId).then((p) => setPrefs(p));
    const fetchSync = async () => {
      try {
        let res = await fetch(`/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) res = await fetch(`http://localhost:9000/api/v1/bookings/sync?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          const list = Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
          setLiveBookings(list);
        }
      } catch {}
    };
    fetchSync();
  }, [merchantId, loadMerchantOps]);

  const ops = byMerchant[merchantId] || { vehicles: [], drivers: [] };
  const autoSyncedRef = useRef(false);

  useEffect(() => {
    if (!autoSyncedRef.current && ops.vehicles.length > 0 && services.length > 0) {
      autoSyncedRef.current = true;
      fetchCabPreferencesFromBackend(merchantId).then((latestPrefs) => {
        setPrefs(latestPrefs);
        syncCabFleetToCatalogServices({
          merchantId,
          merchantName: currentMerchant?.merchantName,
          merchantCity: currentMerchant?.city,
          merchantCategory: currentMerchant?.category,
          vehicles: ops.vehicles,
          drivers: ops.drivers,
          prefs: latestPrefs,
          services,
          updateService,
        });
      });
    }
  }, [merchantId, ops.vehicles, ops.drivers, services, currentMerchant?.merchantName, currentMerchant?.city, currentMerchant?.category, updateService]);

  const syncTierFleetCounts = (nextVehicles: CabVehicle[]) => {
    syncCabFleetToCatalogServices({
      merchantId,
      merchantName: currentMerchant?.merchantName,
      merchantCity: currentMerchant?.city,
      merchantCategory: currentMerchant?.category,
      vehicles: nextVehicles,
      drivers: ops.drivers,
      prefs,
      services,
      updateService,
    });
  };

  // Detect vehicles currently locked on active trips
  const activePlatesOnTrip = useMemo(() => {
    const map = new Map<string, any>();
    const all = [...(liveBookings || []), ...(bookings || [])];
    all.forEach((b: any) => {
      const st = String(b?.status || '').toUpperCase();
      if (st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW') return;
      const plate = String(b?.metadata?.cabBooking?.assignedDriver?.vehicleNumber || '')
        .replace(/\s+/g, '')
        .toUpperCase();
      if (plate) map.set(plate, b);
    });
    return map;
  }, [liveBookings, bookings]);

  const getEffectiveStatus = (v: CabVehicle): VehicleStatus => {
    if (v.status === 'MAINTENANCE') return 'MAINTENANCE';
    const norm = v.plateNumber.replace(/\s+/g, '').toUpperCase();
    if (activePlatesOnTrip.has(norm)) return 'ON_TRIP';
    return 'AVAILABLE';
  };

  const filteredVehicles = useMemo(() => {
    return ops.vehicles.filter((v) => {
      if (tierFilter !== 'ALL' && v.cabTier !== tierFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return v.plateNumber.toLowerCase().includes(q) || v.model.toLowerCase().includes(q) || v.cabTier.toLowerCase().includes(q);
      }
      return true;
    });
  }, [ops.vehicles, tierFilter, search]);

  const counts = useMemo(() => {
    let available = 0;
    let onTrip = 0;
    let maintenance = 0;
    ops.vehicles.forEach((v) => {
      const st = getEffectiveStatus(v);
      if (st === 'AVAILABLE') available++;
      else if (st === 'ON_TRIP') onTrip++;
      else maintenance++;
    });
    return { total: ops.vehicles.length, available, onTrip, maintenance };
  }, [ops.vehicles, activePlatesOnTrip]);

  const handleAddVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanPlate = plateNumber.trim().toUpperCase();
    if (cleanPlate.length < 4) {
      setError('Enter a valid vehicle registration number (e.g. TN 58 AB 1234).');
      return;
    }
    if (!model.trim()) {
      setError('Enter the vehicle model (e.g. Swift Dzire / Innova Crysta).');
      return;
    }
    const dup = ops.vehicles.some((v) => v.plateNumber.replace(/\s+/g, '').toUpperCase() === cleanPlate.replace(/\s+/g, ''));
    if (dup) {
      setError(`Vehicle ${cleanPlate} is already registered in your fleet.`);
      return;
    }
    const created = addVehicle(merchantId, {
      plateNumber: cleanPlate,
      model: model.trim(),
      cabTier,
      seats: Number(seats) || 4,
      fuelType,
      acEnabled,
      rcExpiry: rcExpiry || undefined,
      insuranceExpiry: insuranceExpiry || undefined,
      status: 'AVAILABLE',
    });
    syncTierFleetCounts([created, ...ops.vehicles]);
    setPlateNumber('');
    setModel('');
    setRcExpiry('');
    setInsuranceExpiry('');
    setShowAdd(false);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text-primary flex items-center gap-2.5">
            <Car className="text-[#ff6325]" size={24} />
            Cab Fleet Vehicles
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Register individual cabs once. Active vehicles automatically sync with your Cab Tier listings &amp; Live Dispatch.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] px-4 py-2.5 text-xs font-black text-white shadow-md cursor-pointer transition-colors"
        >
          <Plus size={15} />
          {showAdd ? 'Close Form' : 'Add Vehicle'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <span className="text-[11px] font-bold uppercase text-text-secondary">Total Fleet</span>
          <p className="text-2xl font-black text-text-primary mt-1">{counts.total}</p>
        </div>
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
          <span className="text-[11px] font-bold uppercase text-emerald-700">Available Now</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{counts.available}</p>
        </div>
        <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4">
          <span className="text-[11px] font-bold uppercase text-sky-700">On Active Trip</span>
          <p className="text-2xl font-black text-sky-600 mt-1">{counts.onTrip}</p>
        </div>
        <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
          <span className="text-[11px] font-bold uppercase text-amber-700">Maintenance</span>
          <p className="text-2xl font-black text-amber-600 mt-1">{counts.maintenance}</p>
        </div>
      </div>

      {/* Add Vehicle Form */}
      {showAdd && (
        <form onSubmit={handleAddVehicle} className="rounded-2xl border border-[#ff6325]/30 bg-bg-secondary p-5 space-y-4 shadow-sm">
          <h2 className="text-sm font-black text-text-primary">Register New Cab Vehicle</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Registration / Plate No. *</label>
              <input
                type="text"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                placeholder="e.g. TN 58 AB 1234"
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold uppercase placeholder:normal-case outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Vehicle Brand &amp; Model *</label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. Maruti Swift Dzire"
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Cab Tier *</label>
              <select
                value={cabTier}
                onChange={(e) => {
                  const nextTier = e.target.value;
                  setCabTier(nextTier);
                  setSeats(getPlatformTierTariff(nextTier).seats);
                }}
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              >
                {CAB_TIERS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Passenger Seats</label>
              <input
                type="number"
                min={2}
                max={20}
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Fuel Type</label>
              <select
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold w-full cursor-pointer">
                <input type="checkbox" checked={acEnabled} onChange={(e) => setAcEnabled(e.target.checked)} className="accent-[#ff6325]" />
                <span>Air-Conditioned (AC)</span>
              </label>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">RC Expiry (Optional)</label>
              <input
                type="date"
                value={rcExpiry}
                onChange={(e) => setRcExpiry(e.target.value)}
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Insurance Expiry (Optional)</label>
              <input
                type="date"
                value={insuranceExpiry}
                onChange={(e) => setInsuranceExpiry(e.target.value)}
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              />
            </div>
          </div>
          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-border-brand px-4 py-2 text-xs font-bold text-text-secondary">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#ff6325] hover:bg-[#e04e13] px-5 py-2 text-xs font-black text-white cursor-pointer">
              Save Vehicle
            </button>
          </div>
        </form>
      )}

      {/* Search & Tier Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search plate no. or model..."
            className="w-full rounded-xl border border-border-brand bg-bg-secondary pl-9 pr-3 py-2 text-xs font-semibold outline-none focus:border-[#ff6325]"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...CAB_TIERS].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTierFilter(t)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold border cursor-pointer transition-colors ${
                tierFilter === t
                  ? 'border-[#ff6325] bg-[#ff6325] text-white'
                  : 'border-border-brand bg-bg-secondary text-text-secondary hover:border-[#ff6325]'
              }`}
            >
              {t === 'ALL' ? 'All Tiers' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle List */}
      {filteredVehicles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-10 text-center space-y-2">
          <Car size={32} className="mx-auto text-text-secondary opacity-50" />
          <p className="text-sm font-black text-text-primary">No vehicles registered yet</p>
          <p className="text-xs text-text-secondary">
            Click &ldquo;Add Vehicle&rdquo; to register your cabs (e.g. TN 58 AB 1234 • Swift Dzire • Sedan).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVehicles.map((v) => {
            const eff = getEffectiveStatus(v);
            const activeTrip = activePlatesOnTrip.get(v.plateNumber.replace(/\s+/g, '').toUpperCase());
            const assignedDriver = ops.drivers.find((d) => d.assignedVehicleId === v.id);
            return (
              <div key={v.id} className="rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-lg bg-slate-900 px-2.5 py-0.5 text-xs font-black tracking-wider text-white">
                      {v.plateNumber}
                    </span>
                    <h3 className="text-sm font-black text-text-primary mt-1.5">{v.model}</h3>
                    <p className="text-[11px] font-semibold text-text-secondary">
                      {v.cabTier} • {v.seats} Seats • {v.fuelType} • {v.acEnabled ? 'AC' : 'Non-AC'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                      eff === 'AVAILABLE'
                        ? 'bg-emerald-500/15 text-emerald-700'
                        : eff === 'ON_TRIP'
                        ? 'bg-sky-500/15 text-sky-700'
                        : 'bg-amber-500/15 text-amber-700'
                    }`}
                  >
                    {eff === 'AVAILABLE' ? '🟢 Available' : eff === 'ON_TRIP' ? '🔵 On Trip' : '🟡 Maintenance'}
                  </span>
                </div>

                {assignedDriver && (
                  <div className="rounded-xl bg-bg-primary px-3 py-2 text-[11px] font-semibold text-text-secondary">
                    Default Driver: <span className="font-bold text-text-primary">{assignedDriver.name}</span> ({assignedDriver.phone})
                  </div>
                )}

                {activeTrip && (
                  <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 px-3 py-2 text-[11px] font-bold text-sky-700">
                    Active Trip: {activeTrip.customerName || 'Passenger'} • {activeTrip.metadata?.cabBooking?.pickupAddress || ''}
                  </div>
                )}

                {(v.rcExpiry || v.insuranceExpiry) && (
                  <div className="flex flex-wrap gap-2 text-[10px] font-semibold text-text-secondary">
                    {v.rcExpiry && <span>RC Exp: {v.rcExpiry}</span>}
                    {v.insuranceExpiry && <span>Ins Exp: {v.insuranceExpiry}</span>}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-border-brand">
                  <button
                    type="button"
                    disabled={eff === 'ON_TRIP'}
                    onClick={() => {
                      const nextStatus: VehicleStatus = v.status === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE';
                      updateVehicleStatus(merchantId, v.id, nextStatus);
                      syncTierFleetCounts(ops.vehicles.map((item) => (item.id === v.id ? { ...item, status: nextStatus } : item)));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 text-[11px] font-bold text-text-primary hover:border-[#ff6325] disabled:opacity-40 cursor-pointer"
                  >
                    {v.status === 'MAINTENANCE' ? <CheckCircle2 size={13} className="text-emerald-600" /> : <Wrench size={13} className="text-amber-600" />}
                    {v.status === 'MAINTENANCE' ? 'Mark Available' : 'Send to Maintenance'}
                  </button>
                  <button
                    type="button"
                    disabled={eff === 'ON_TRIP'}
                    onClick={() => {
                      if (confirm(`Remove ${v.plateNumber} from fleet?`)) {
                        deleteVehicle(merchantId, v.id);
                        syncTierFleetCounts(ops.vehicles.filter((item) => item.id !== v.id));
                      }
                    }}
                    className="rounded-lg p-1.5 text-text-secondary hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                    title="Delete vehicle"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

