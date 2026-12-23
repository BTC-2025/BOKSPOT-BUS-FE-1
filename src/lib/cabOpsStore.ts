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
  loadMerchantOps: (merchantId: string) => void;
  addVehicle: (merchantId: string, vehicle: Omit<CabVehicle, 'id' | 'merchantId' | 'createdAt'>) => CabVehicle;
  updateVehicleStatus: (merchantId: string, vehicleId: string, status: VehicleStatus) => void;
  deleteVehicle: (merchantId: string, vehicleId: string) => void;
  addDriver: (merchantId: string, driver: Omit<CabDriver, 'id' | 'merchantId' | 'createdAt'>) => CabDriver;
  updateDriverDuty: (merchantId: string, driverId: string, dutyStatus: DriverDutyStatus) => void;
  linkDriverVehicle: (merchantId: string, driverId: string, vehicleId?: string) => void;
  deleteDriver: (merchantId: string, driverId: string) => void;
}

const STORAGE_PREFIX = 'bokspot_cab_ops_v1_';

function readStorage(merchantId: string): MerchantOpsData {
  if (typeof window === 'undefined') return { vehicles: [], drivers: [] };
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${merchantId || 'default'}`);
    if (!raw) return { vehicles: [], drivers: [] };
    const parsed = JSON.parse(raw);
    return {
      vehicles: Array.isArray(parsed?.vehicles) ? parsed.vehicles : [],
      drivers: Array.isArray(parsed?.drivers) ? parsed.drivers : [],
    };
  } catch {
    return { vehicles: [], drivers: [] };
  }
}

function writeStorage(merchantId: string, data: MerchantOpsData) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${merchantId || 'default'}`, JSON.stringify(data));
  } catch {}
}

export const useCabOpsStore = create<CabOpsState>((set, get) => ({
  byMerchant: {},

  loadMerchantOps: (merchantId) => {
    const key = merchantId || 'default';
    const data = readStorage(key);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: data } }));
  },

  addVehicle: (merchantId, v) => {
    const key = merchantId || 'default';
    const current = get().byMerchant[key] || readStorage(key);
    const created: CabVehicle = {
      ...v,
      id: `veh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      merchantId: key,
      plateNumber: v.plateNumber.trim().toUpperCase(),
      createdAt: new Date().toISOString(),
    };
    const next: MerchantOpsData = { ...current, vehicles: [created, ...current.vehicles] };
    writeStorage(key, next);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: next } }));
    return created;
  },

  updateVehicleStatus: (merchantId, vehicleId, status) => {
    const key = merchantId || 'default';
    const current = get().byMerchant[key] || readStorage(key);
    const next: MerchantOpsData = {
      ...current,
      vehicles: current.vehicles.map((v) => (v.id === vehicleId ? { ...v, status } : v)),
    };
    writeStorage(key, next);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: next } }));
  },

  deleteVehicle: (merchantId, vehicleId) => {
    const key = merchantId || 'default';
    const current = get().byMerchant[key] || readStorage(key);
    const next: MerchantOpsData = {
      vehicles: current.vehicles.filter((v) => v.id !== vehicleId),
      drivers: current.drivers.map((d) => (d.assignedVehicleId === vehicleId ? { ...d, assignedVehicleId: undefined } : d)),
    };
    writeStorage(key, next);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: next } }));
  },

  addDriver: (merchantId, d) => {
    const key = merchantId || 'default';
    const current = get().byMerchant[key] || readStorage(key);
    const created: CabDriver = {
      ...d,
      id: `drv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      merchantId: key,
      createdAt: new Date().toISOString(),
    };
    const next: MerchantOpsData = { ...current, drivers: [created, ...current.drivers] };
    writeStorage(key, next);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: next } }));
    return created;
  },

  updateDriverDuty: (merchantId, driverId, dutyStatus) => {
    const key = merchantId || 'default';
    const current = get().byMerchant[key] || readStorage(key);
    const next: MerchantOpsData = {
      ...current,
      drivers: current.drivers.map((d) => (d.id === driverId ? { ...d, dutyStatus } : d)),
    };
    writeStorage(key, next);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: next } }));
  },

  linkDriverVehicle: (merchantId, driverId, vehicleId) => {
    const key = merchantId || 'default';
    const current = get().byMerchant[key] || readStorage(key);
    const next: MerchantOpsData = {
      ...current,
      drivers: current.drivers.map((d) => (d.id === driverId ? { ...d, assignedVehicleId: vehicleId } : d)),
    };
    writeStorage(key, next);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: next } }));
  },

  deleteDriver: (merchantId, driverId) => {
    const key = merchantId || 'default';
    const current = get().byMerchant[key] || readStorage(key);
    const next: MerchantOpsData = {
      ...current,
      drivers: current.drivers.filter((d) => d.id !== driverId),
    };
    writeStorage(key, next);
    set((s) => ({ byMerchant: { ...s.byMerchant, [key]: next } }));
  },
}));

export function isCabCategory(category?: string | null, archetype?: string | null): boolean {
  const s = `${category || ''} ${archetype || ''}`.toLowerCase();
  return /\b(cab|taxi|chauffeur|airport-transfer|airport transfer)\b/.test(s);
}

