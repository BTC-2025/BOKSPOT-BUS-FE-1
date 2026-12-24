'use client';

import { create } from 'zustand';

export type VehicleStatus = 'AVAILABLE' | 'ON_TRIP' | 'MAINTENANCE';
export type DriverDutyStatus = 'ONLINE' | 'ON_TRIP' | 'OFFLINE';

export interface CabVehicle {
  id: string;
  merchantId: string;
  plateNumber: string;
  model: string;
  cabTier: string;
  seats: number;
  fuelType: string;
  acEnabled: boolean;
  rcExpiry?: string;
  insuranceExpiry?: string;
  status: VehicleStatus;
  createdAt: string;
}

export interface CabDriver {
  id: string;
  merchantId: string;
  name: string;
  phone: string;
  licenseNumber: string;
  assignedVehicleId?: string;
  dutyStatus: DriverDutyStatus;
  createdAt: string;
}

interface MerchantOpsData {
  vehicles: CabVehicle[];
  drivers: CabDriver[];
}

interface CabOpsState {
  byMerchant: Record<string, MerchantOpsData>;
  loadingByMerchant: Record<string, boolean>;
  loadMerchantOps: (merchantId: string) => Promise<void>;
  addVehicle: (merchantId: string, vehicle: Omit<CabVehicle, 'id' | 'merchantId' | 'createdAt'>) => CabVehicle;
  updateVehicleStatus: (merchantId: string, vehicleId: string, status: VehicleStatus) => void;
  deleteVehicle: (merchantId: string, vehicleId: string) => void;
  addDriver: (merchantId: string, driver: Omit<CabDriver, 'id' | 'merchantId' | 'createdAt'>) => CabDriver;
  updateDriverDuty: (merchantId: string, driverId: string, dutyStatus: DriverDutyStatus) => void;
  linkDriverVehicle: (merchantId: string, driverId: string, vehicleId?: string) => void;
  deleteDriver: (merchantId: string, driverId: string) => void;
}

const getApiBase = () => {
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return process.env.NEXT_PUBLIC_API_URL || 'https://bokspot-be.onrender.com/api/v1';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api/v1';
};

async function pushCabOpsToBackend(merchantId: string, data: Partial<MerchantOpsData>) {
  if (!merchantId || merchantId === 'default') return;
  try {
    await fetch(`${getApiBase()}/merchants/${merchantId}/cab-ops`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  } catch (err) {
    console.error('Failed to sync cab ops to backend:', err);
  }
}

export const useCabOpsStore = create<CabOpsState>((set, get) => ({
  byMerchant: {},
  loadingByMerchant: {},

  loadMerchantOps: async (merchantId) => {
    if (!merchantId || merchantId === 'default') return;
    set((s) => ({ loadingByMerchant: { ...s.loadingByMerchant, [merchantId]: true } }));
    try {
      const res = await fetch(`${getApiBase()}/merchants/${merchantId}/cab-ops?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        const data = json?.data ?? json;
        set((s) => ({
          byMerchant: {
            ...s.byMerchant,
            [merchantId]: {
              vehicles: Array.isArray(data?.vehicles) ? data.vehicles : [],
              drivers: Array.isArray(data?.drivers) ? data.drivers : [],
            },
          },
          loadingByMerchant: { ...s.loadingByMerchant, [merchantId]: false },
        }));
        return;
      }
    } catch (err) {
      console.error('Failed to load cab ops from backend:', err);
    }
    set((s) => ({ loadingByMerchant: { ...s.loadingByMerchant, [merchantId]: false } }));
  },

  addVehicle: (merchantId, v) => {
    const current = get().byMerchant[merchantId] || { vehicles: [], drivers: [] };
    const created: CabVehicle = {
      ...v,
      id: `veh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      merchantId,
      plateNumber: v.plateNumber.trim().toUpperCase(),
      createdAt: new Date().toISOString(),
    };
    const next: MerchantOpsData = { ...current, vehicles: [created, ...current.vehicles] };
    set((s) => ({ byMerchant: { ...s.byMerchant, [merchantId]: next } }));
    void pushCabOpsToBackend(merchantId, { vehicles: next.vehicles });
    return created;
  },

  updateVehicleStatus: (merchantId, vehicleId, status) => {
    const current = get().byMerchant[merchantId] || { vehicles: [], drivers: [] };
    const next: MerchantOpsData = {
      ...current,
      vehicles: current.vehicles.map((v) => (v.id === vehicleId ? { ...v, status } : v)),
    };
    set((s) => ({ byMerchant: { ...s.byMerchant, [merchantId]: next } }));
    void pushCabOpsToBackend(merchantId, { vehicles: next.vehicles });
  },

  deleteVehicle: (merchantId, vehicleId) => {
    const current = get().byMerchant[merchantId] || { vehicles: [], drivers: [] };
    const next: MerchantOpsData = {
      vehicles: current.vehicles.filter((v) => v.id !== vehicleId),
      drivers: current.drivers.map((d) => (d.assignedVehicleId === vehicleId ? { ...d, assignedVehicleId: undefined } : d)),
    };
    set((s) => ({ byMerchant: { ...s.byMerchant, [merchantId]: next } }));
    void pushCabOpsToBackend(merchantId, { vehicles: next.vehicles, drivers: next.drivers });
  },

  addDriver: (merchantId, d) => {
    const current = get().byMerchant[merchantId] || { vehicles: [], drivers: [] };
    const created: CabDriver = {
      ...d,
      id: `drv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      merchantId,
      createdAt: new Date().toISOString(),
    };
    const next: MerchantOpsData = { ...current, drivers: [created, ...current.drivers] };
    set((s) => ({ byMerchant: { ...s.byMerchant, [merchantId]: next } }));
    void pushCabOpsToBackend(merchantId, { drivers: next.drivers });
    return created;
  },

  updateDriverDuty: (merchantId, driverId, dutyStatus) => {
    const current = get().byMerchant[merchantId] || { vehicles: [], drivers: [] };
    const next: MerchantOpsData = {
      ...current,
      drivers: current.drivers.map((d) => (d.id === driverId ? { ...d, dutyStatus } : d)),
    };
    set((s) => ({ byMerchant: { ...s.byMerchant, [merchantId]: next } }));
    void pushCabOpsToBackend(merchantId, { drivers: next.drivers });
  },

  linkDriverVehicle: (merchantId, driverId, vehicleId) => {
    const current = get().byMerchant[merchantId] || { vehicles: [], drivers: [] };
    const next: MerchantOpsData = {
      ...current,
      drivers: current.drivers.map((d) => (d.id === driverId ? { ...d, assignedVehicleId: vehicleId } : d)),
    };
    set((s) => ({ byMerchant: { ...s.byMerchant, [merchantId]: next } }));
    void pushCabOpsToBackend(merchantId, { drivers: next.drivers });
  },

  deleteDriver: (merchantId, driverId) => {
    const current = get().byMerchant[merchantId] || { vehicles: [], drivers: [] };
    const next: MerchantOpsData = {
      ...current,
      drivers: current.drivers.filter((d) => d.id !== driverId),
    };
    set((s) => ({ byMerchant: { ...s.byMerchant, [merchantId]: next } }));
    void pushCabOpsToBackend(merchantId, { drivers: next.drivers });
  },
}));

export function isCabCategory(category?: string | null, archetype?: string | null): boolean {
  const s = `${category || ''} ${archetype || ''}`.toLowerCase();
  return /\b(cab|taxi|chauffeur|airport-transfer|airport transfer)\b/.test(s);
}
