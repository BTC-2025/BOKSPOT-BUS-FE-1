'use client';

import { create } from 'zustand';
import { z } from 'zod';

export interface CabAddon {
  id: string;
  name: string;
  price: number;
  pricingType: 'per_day' | 'flat';
  stockType?: 'REUSABLE' | 'CONSUMABLE' | 'UNLIMITED';
  maxStock?: number;
}

export interface LocalPackage {
  id: string;
  label: string;
  hours: number;
  km: number;
  price: number;
  enabled: boolean;
}

export const cabStep1Schema = z.object({
  title: z.string().trim().min(3, 'Cab / package title must be at least 3 characters'),
  vehicleModels: z.string().trim().min(2, 'Vehicle model(s) is required'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  fleetCount: z.number().min(1, 'Available fleet count must be at least 1'),
});

export interface CabFormState {
  step: number;
  title: string;
  cabTier: string;
  vehicleModels: string;
  seats: number;
  luggageBags: number;
  fuelType: string;
  acEnabled: boolean;
  fleetCount: number;
  description: string;
  coverImage: string;

  // Trip modes & fares
  enableRideNow: boolean;
  rideNowBaseFare: number;
  rideNowIncludedKm: number;
  rideNowPerKm: number;
  rideNowMinFare: number;
  enableLocal: boolean;
  localPackages: LocalPackage[];
  enableAirport: boolean;
  airportFlatFare: number;
  airportFreeWaitMins: number;
  waitingChargePerHr: number;
  enableOneWay: boolean;
  oneWayPerKm: number;
  oneWayMinKm: number;
  enableRoundTrip: boolean;
  roundTripPerKm: number;
  roundTripMinKmPerDay: number;
  driverAllowancePerDay: number;
  extraKmRate: number;
  extraHrRate: number;
  nightAllowance: number;

  // Inclusions & Add-ons
  inclusions: string[];
  exclusionsNote: string;
  addons: CabAddon[];

  // Slots, Policy & Tax
  pickupTimeSlots: string[];
  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  gstPercent: number;
  gstInclusive: boolean;

  setField: <K extends keyof CabFormState>(key: K, value: CabFormState[K]) => void;
  setStep: (step: number) => void;
  resetDefaults: () => void;
  hydrate: (data: Partial<CabFormState>) => void;
}

export const DEFAULT_LOCAL_PACKAGES: LocalPackage[] = [
  { id: 'pkg-4-40', label: '4 Hr / 40 KM', hours: 4, km: 40, price: 999, enabled: true },
  { id: 'pkg-8-80', label: '8 Hr / 80 KM', hours: 8, km: 80, price: 1899, enabled: true },
  { id: 'pkg-12-120', label: '12 Hr / 120 KM', hours: 12, km: 120, price: 2699, enabled: true },
];

export const DEFAULT_CAB_INCLUSIONS: string[] = [
  'Experienced Chauffeur',
  'Fuel Included',
  'AC & Sanitised Cab',
  '24x7 Trip Support',
];

export const DEFAULT_CAB_ADDONS: CabAddon[] = [
  { id: 'cab-addon-carrier', name: 'Roof Luggage Carrier', price: 299, pricingType: 'flat', stockType: 'REUSABLE', maxStock: 5 },
  { id: 'cab-addon-new-model', name: 'Guaranteed 2023+ Model', price: 399, pricingType: 'flat', stockType: 'UNLIMITED', maxStock: 10 },
  { id: 'cab-addon-pet', name: 'Pet-Friendly Cab', price: 499, pricingType: 'flat', stockType: 'UNLIMITED', maxStock: 10 },
  { id: 'cab-addon-toll', name: 'All-Inclusive Toll & Airport Parking', price: 450, pricingType: 'flat', stockType: 'UNLIMITED', maxStock: 10 },
];

export const DEFAULT_CAB_SLOTS: string[] = [
  '05:00 AM', '06:00 AM', '08:00 AM', '10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM', '10:00 PM',
];

export const useCabFormStore = create<CabFormState>((set) => ({
  step: 1,
  title: '',
  cabTier: 'Sedan',
  vehicleModels: '',
  seats: 4,
  luggageBags: 3,
  fuelType: 'Diesel / CNG',
  acEnabled: true,
  fleetCount: 5,
  description: '',
  coverImage: '',

  enableRideNow: true,
  rideNowBaseFare: 50,
  rideNowIncludedKm: 2,
  rideNowPerKm: 14,
  rideNowMinFare: 100,
  enableLocal: true,
  localPackages: DEFAULT_LOCAL_PACKAGES.map((p) => ({ ...p })),
  enableAirport: true,
  airportFlatFare: 1199,
  airportFreeWaitMins: 45,
  waitingChargePerHr: 180,
  enableOneWay: true,
  oneWayPerKm: 15,
  oneWayMinKm: 130,
  enableRoundTrip: true,
  roundTripPerKm: 14,
  roundTripMinKmPerDay: 250,
  driverAllowancePerDay: 350,
  extraKmRate: 15,
  extraHrRate: 180,
  nightAllowance: 250,

  inclusions: [...DEFAULT_CAB_INCLUSIONS],
  exclusionsNote: 'Toll, State Permit & Parking payable on actuals unless All-Inclusive pack is selected.',
  addons: DEFAULT_CAB_ADDONS.map((a) => ({ ...a })),

  pickupTimeSlots: [...DEFAULT_CAB_SLOTS],
  cancellationPolicy: 'flexible',
  gstPercent: 5,
  gstInclusive: false,

  setField: (key, value) => set({ [key]: value } as Partial<CabFormState>),
  setStep: (step) => set({ step }),
  resetDefaults: () =>
    set({
      step: 1,
      title: '',
      cabTier: 'Sedan',
      vehicleModels: '',
      seats: 4,
      luggageBags: 3,
      fuelType: 'Diesel / CNG',
      acEnabled: true,
      fleetCount: 5,
      description: '',
      coverImage: '',
      enableRideNow: true,
      rideNowBaseFare: 50,
      rideNowIncludedKm: 2,
      rideNowPerKm: 14,
      rideNowMinFare: 100,
      enableLocal: true,
      localPackages: DEFAULT_LOCAL_PACKAGES.map((p) => ({ ...p })),
      enableAirport: true,
      airportFlatFare: 1199,
      airportFreeWaitMins: 45,
      waitingChargePerHr: 180,
      enableOneWay: true,
      oneWayPerKm: 15,
      oneWayMinKm: 130,
      enableRoundTrip: true,
      roundTripPerKm: 14,
      roundTripMinKmPerDay: 250,
      driverAllowancePerDay: 350,
      extraKmRate: 15,
      extraHrRate: 180,
      nightAllowance: 250,
      inclusions: [...DEFAULT_CAB_INCLUSIONS],
      exclusionsNote: 'Toll, State Permit & Parking payable on actuals unless All-Inclusive pack is selected.',
      addons: DEFAULT_CAB_ADDONS.map((a) => ({ ...a })),
      pickupTimeSlots: [...DEFAULT_CAB_SLOTS],
      cancellationPolicy: 'flexible',
      gstPercent: 5,
      gstInclusive: false,
    }),
  hydrate: (data) => set((state) => ({ ...state, ...data })),
}));

