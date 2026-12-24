'use client';

import { useEffect, useMemo, useState } from 'react';
import { Users, Plus, Trash2, Phone, Car, Search, Power } from 'lucide-react';
import { useVendorStore } from '@/lib/store';
import { useCabOpsStore, CabDriver, DriverDutyStatus } from '@/lib/cabOpsStore';
import { CabOwnerPreferences, fetchCabPreferencesFromBackend, getDefaultCabPreferences, syncCabFleetToCatalogServices } from '@/lib/cabFleetSync';

export default function CabDriversPage() {
  const { currentMerchant, bookings, services, updateService } = useVendorStore();
  const { byMerchant, loadMerchantOps, addDriver, updateDriverDuty, linkDriverVehicle, deleteDriver } = useCabOpsStore();

  const merchantId = currentMerchant?.id || 'default';
  const [liveBookings, setLiveBookings] = useState<any[]>([]);
  const [prefs, setPrefs] = useState<CabOwnerPreferences>(() => getDefaultCabPreferences());
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  // Add Driver Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [assignedVehicleId, setAssignedVehicleId] = useState('');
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

  const syncDriversToCatalog = (nextDrivers: CabDriver[]) => {
    syncCabFleetToCatalogServices({
      merchantId,
      merchantName: currentMerchant?.merchantName,
      merchantCity: currentMerchant?.city,
      merchantCategory: currentMerchant?.category,
      vehicles: ops.vehicles,
      drivers: nextDrivers,
      prefs,
      services,
      updateService,
    });
  };

  const activePhonesOnTrip = useMemo(() => {
    const map = new Map<string, any>();
    const all = [...(liveBookings || []), ...(bookings || [])];
    all.forEach((b: any) => {
      const st = String(b?.status || '').toUpperCase();
      if (st === 'COMPLETED' || st === 'CANCELLED' || st === 'NO_SHOW') return;
      const p = String(b?.metadata?.cabBooking?.assignedDriver?.driverPhone || '')
        .replace(/\D/g, '')
        .slice(-10);
      if (p) map.set(p, b);
    });
    return map;
  }, [liveBookings, bookings]);

  const getEffectiveDuty = (d: CabDriver): DriverDutyStatus => {
    const norm = d.phone.replace(/\D/g, '').slice(-10);
    if (norm && activePhonesOnTrip.has(norm)) return 'ON_TRIP';
    return d.dutyStatus === 'OFFLINE' ? 'OFFLINE' : 'ONLINE';
  };

  const filteredDrivers = useMemo(() => {
    if (!search.trim()) return ops.drivers;
    const q = search.toLowerCase();
    return ops.drivers.filter(
      (d) => d.name.toLowerCase().includes(q) || d.phone.includes(q) || d.licenseNumber.toLowerCase().includes(q)
    );
  }, [ops.drivers, search]);

  const counts = useMemo(() => {
    let online = 0;
    let onTrip = 0;
    let offline = 0;
    ops.drivers.forEach((d) => {
      const st = getEffectiveDuty(d);
      if (st === 'ONLINE') online++;
      else if (st === 'ON_TRIP') onTrip++;
      else offline++;
    });
    return { total: ops.drivers.length, online, onTrip, offline };
  }, [ops.drivers, activePhonesOnTrip]);

  const handleAddDriver = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Driver name is required.');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (!licenseNumber.trim()) {
      setError('Driving Licence number is required.');
      return;
    }
    const dup = ops.drivers.some((d) => d.phone.replace(/\D/g, '').slice(-10) === cleanPhone.slice(-10));
    if (dup) {
      setError('A driver with this mobile number is already registered.');
      return;
    }
    const created = addDriver(merchantId, {
      name: name.trim(),
      phone: phone.trim(),
      licenseNumber: licenseNumber.trim().toUpperCase(),
      assignedVehicleId: assignedVehicleId || undefined,
      dutyStatus: 'ONLINE',
    });
    syncDriversToCatalog([created, ...ops.drivers]);
    setName('');
    setPhone('');
    setLicenseNumber('');
    setAssignedVehicleId('');
    setShowAdd(false);
  };

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-text-primary flex items-center gap-2.5">
            <Users className="text-[#ff6325]" size={24} />
            Chauffeur &amp; Driver Roster
          </h1>
          <p className="text-xs text-text-secondary mt-1">
            Add verified chauffeurs, link them to registered fleet vehicles, and toggle Online / Offline duty status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((p) => !p)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#ff6325] hover:bg-[#e04e13] px-4 py-2.5 text-xs font-black text-white shadow-md cursor-pointer transition-colors"
        >
          <Plus size={15} />
          {showAdd ? 'Close Form' : 'Add Driver'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-border-brand bg-bg-secondary p-4">
          <span className="text-[11px] font-bold uppercase text-text-secondary">Total Drivers</span>
          <p className="text-2xl font-black text-text-primary mt-1">{counts.total}</p>
        </div>
        <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4">
          <span className="text-[11px] font-bold uppercase text-emerald-700">Online &amp; Ready</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">{counts.online}</p>
        </div>
        <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4">
          <span className="text-[11px] font-bold uppercase text-sky-700">On Active Trip</span>
          <p className="text-2xl font-black text-sky-600 mt-1">{counts.onTrip}</p>
        </div>
        <div className="rounded-2xl border border-slate-400/25 bg-slate-500/5 p-4">
          <span className="text-[11px] font-bold uppercase text-text-secondary">Offline</span>
          <p className="text-2xl font-black text-text-secondary mt-1">{counts.offline}</p>
        </div>
      </div>

      {/* Add Driver Form */}
      {showAdd && (
        <form onSubmit={handleAddDriver} className="rounded-2xl border border-[#ff6325]/30 bg-bg-secondary p-5 space-y-4 shadow-sm">
          <h2 className="text-sm font-black text-text-primary">Register New Chauffeur / Driver</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Driver Full Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Kumar S."
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Mobile Number *</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s-]/g, ''))}
                placeholder="e.g. 9876543210"
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Driving Licence No. *</label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value.toUpperCase())}
                placeholder="e.g. TN58 20210012345"
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold uppercase placeholder:normal-case outline-none focus:border-[#ff6325]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-text-secondary mb-1">Default Assigned Cab</label>
              <select
                value={assignedVehicleId}
                onChange={(e) => setAssignedVehicleId(e.target.value)}
                className="w-full rounded-xl border border-border-brand bg-bg-primary px-3 py-2 text-xs font-bold outline-none focus:border-[#ff6325]"
              >
                <option value="">-- Select Later at Dispatch --</option>
                {ops.vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} ({v.model} • {v.cabTier})
                  </option>
                ))}
              </select>
            </div>
          </div>
          {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-border-brand px-4 py-2 text-xs font-bold text-text-secondary">
              Cancel
            </button>
            <button type="submit" className="rounded-xl bg-[#ff6325] hover:bg-[#e04e13] px-5 py-2 text-xs font-black text-white cursor-pointer">
              Save Driver
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative w-full sm:w-80">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search driver name, phone, or DL..."
          className="w-full rounded-xl border border-border-brand bg-bg-secondary pl-9 pr-3 py-2 text-xs font-semibold outline-none focus:border-[#ff6325]"
        />
      </div>

      {/* Driver List */}
      {filteredDrivers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-brand bg-bg-secondary p-10 text-center space-y-2">
          <Users size={32} className="mx-auto text-text-secondary opacity-50" />
          <p className="text-sm font-black text-text-primary">No chauffeurs added yet</p>
          <p className="text-xs text-text-secondary">
            Add your drivers here so Live Dispatch can assign them to incoming rides in 1 click.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDrivers.map((d) => {
            const eff = getEffectiveDuty(d);
            const activeTrip = activePhonesOnTrip.get(d.phone.replace(/\D/g, '').slice(-10));
            return (
              <div key={d.id} className="rounded-2xl border border-border-brand bg-bg-secondary p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-text-primary">{d.name}</h3>
                    <p className="text-xs font-semibold text-text-secondary flex items-center gap-1 mt-0.5">
                      <Phone size={12} /> {d.phone}
                    </p>
                    <p className="text-[11px] font-semibold text-text-secondary mt-0.5">
                      DL: <span className="font-bold text-text-primary">{d.licenseNumber}</span>
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                      eff === 'ONLINE'
                        ? 'bg-emerald-500/15 text-emerald-700'
                        : eff === 'ON_TRIP'
                        ? 'bg-sky-500/15 text-sky-700'
                        : 'bg-slate-500/15 text-text-secondary'
                    }`}
                  >
                    {eff === 'ONLINE' ? '🟢 Online' : eff === 'ON_TRIP' ? '🔵 On Trip' : '⚫ Offline'}
                  </span>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-text-secondary mb-1 flex items-center gap-1">
                    <Car size={11} /> Linked Fleet Vehicle
                  </label>
                  <select
                    disabled={eff === 'ON_TRIP'}
                    value={d.assignedVehicleId || ''}
                    onChange={(e) => linkDriverVehicle(merchantId, d.id, e.target.value || undefined)}
                    className="w-full rounded-xl border border-border-brand bg-bg-primary px-2.5 py-1.5 text-xs font-bold outline-none focus:border-[#ff6325] disabled:opacity-50"
                  >
                    <option value="">No Default Cab Linked</option>
                    {ops.vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.plateNumber} • {v.model} ({v.cabTier})
                      </option>
                    ))}
                  </select>
                </div>

                {activeTrip && (
                  <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 px-3 py-2 text-[11px] font-bold text-sky-700">
                    On Trip: {activeTrip.customerName || 'Passenger'}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-border-brand">
                  <button
                    type="button"
                    disabled={eff === 'ON_TRIP'}
                    onClick={() => {
                      const nextDuty: DriverDutyStatus = d.dutyStatus === 'OFFLINE' ? 'ONLINE' : 'OFFLINE';
                      updateDriverDuty(merchantId, d.id, nextDuty);
                      syncDriversToCatalog(ops.drivers.map((item) => (item.id === d.id ? { ...item, dutyStatus: nextDuty } : item)));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border-brand bg-bg-primary px-2.5 py-1.5 text-[11px] font-bold text-text-primary hover:border-[#ff6325] disabled:opacity-40 cursor-pointer"
                  >
                    <Power size={13} className={d.dutyStatus === 'OFFLINE' ? 'text-emerald-600' : 'text-slate-500'} />
                    {d.dutyStatus === 'OFFLINE' ? 'Go Online' : 'Set Offline'}
                  </button>
                  <button
                    type="button"
                    disabled={eff === 'ON_TRIP'}
                    onClick={() => {
                      if (confirm(`Remove ${d.name} from roster?`)) {
                        deleteDriver(merchantId, d.id);
                        syncDriversToCatalog(ops.drivers.filter((item) => item.id !== d.id));
                      }
                    }}
                    className="rounded-lg p-1.5 text-text-secondary hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                    title="Delete driver"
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

