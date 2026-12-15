'use client';

import { create } from 'zustand';
import { z } from 'zod';

export type GamingZoneType =
  | 'PS5 Pod'
  | 'Xbox Series X'
  | 'PC Gaming Rig'
  | 'VR Arena'
  | 'Racing Simulator'
  | 'Snooker / Pool'
  | 'Bowling Lane'
  | 'Custom';

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export interface GamingPackage {
  id: string;
  name: string;
  hours: number;
  price: number;
  description: string;
}

export interface GamingAddon {
  id: string;
  name: string;
  price: number;
  stockLimit: number;
  stockMode?: 'reusable' | 'consumable' | 'unlimited';
  deliveryMode?: 'counter' | 'post';
}

export const step1Schema = z.object({
  title: z.string().trim().min(3, 'Station/Zone title must be at least 3 characters'),
  gamingType: z.string().min(1, 'Select a gaming zone type'),
  hardwareSpecs: z.string().trim().min(3, 'Enter hardware/display specs'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
});

export const step2Schema = z.object({
  hourlyRate: z.number().min(1, 'Hourly rate must be greater than 0'),
  includedPlayers: z.number().min(1, 'Included players must be at least 1'),
  maxPlayersPerStation: z.number().min(1, 'Max players must be at least 1'),
  extraPlayerFee: z.number().min(0, 'Extra player fee cannot be negative'),
});

export const step3Schema = z
  .object({
    openTime: z.string().min(1, 'Open time is required'),
    closeTime: z.string().min(1, 'Close time is required'),
    totalStations: z.number().min(1, 'Total stations must be at least 1'),
    slotIntervalMins: z.number().min(30, 'Slot interval must be at least 30 mins'),
    minBookingHours: z.number().min(1),
    maxBookingHours: z.number().min(1),
  })
  .superRefine((data, ctx) => {
    if (data.closeTime <= data.openTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Close time must be after open time',
        path: ['closeTime'],
      });
    }
    if (data.maxBookingHours < data.minBookingHours) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Max hours must be >= Min hours',
        path: ['maxBookingHours'],
      });
    }
  });

export const step4Schema = z.object({
  cancellationPolicy: z.enum(['flexible', 'moderate', 'non_refundable']),
  gstPercent: z.number().min(0).max(28),
});

export interface GamingFormState {
  step: number;
  title: string;
  gamingType: GamingZoneType;
  customGamingType: string;
  hardwareSpecs: string;
  popularGames: string[];
  description: string;
  coverImage: string;
  facilities: string[];

  hourlyRate: number;
  weekendHourlyRate?: number;
  weekendPricingEnabled: boolean;
  includedPlayers: number;
  maxPlayersPerStation: number;
  extraPlayerFee: number;
  packages: GamingPackage[];
  addons: GamingAddon[];

  openTime: string;
  closeTime: string;
  totalStations: number;
  slotIntervalMins: number;
  minBookingHours: number;
  maxBookingHours: number;
  weeklyOff: Weekday[];

  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  instantQrEnabled: boolean;
  gstPercent: number;
  gstInclusive: boolean;
  rulesText: string;

  setField: <K extends keyof GamingFormState>(key: K, value: GamingFormState[K]) => void;
  setStep: (step: number) => void;
  resetForm: () => void;
  loadFromListing: (listing: any) => void;
}

const initialState = {
  step: 1,
  title: '',
  gamingType: 'PS5 Pod' as GamingZoneType,
  customGamingType: '',
  hardwareSpecs: 'PS5 • 4K 120Hz OLED • DualSense',
  popularGames: ['EA FC 25', 'Tekken 8', 'GTA V'],
  description: '',
  coverImage: '',
  facilities: ['AC Lounge', 'High-Speed Fiber', 'Pro Headsets', 'Parking'],

  hourlyRate: 150,
  weekendHourlyRate: 200,
  weekendPricingEnabled: false,
  includedPlayers: 2,
  maxPlayersPerStation: 4,
  extraPlayerFee: 50,
  packages: [
    { id: 'pkg-3h', name: '3-Hour Squad Pack', hours: 3, price: 399, description: 'Save ₹51 on 3 continuous hours' },
  ] as GamingPackage[],
  addons: [
    { id: 'addon-ctrl', name: 'Extra DualSense Controller', price: 50, stockLimit: 10, stockMode: 'reusable', deliveryMode: 'counter' },
    { id: 'addon-snack', name: 'Energy Drink + Nachos', price: 149, stockLimit: 50, stockMode: 'consumable', deliveryMode: 'counter' },
  ] as GamingAddon[],

  openTime: '10:00',
  closeTime: '23:00',
  totalStations: 6,
  slotIntervalMins: 60,
  minBookingHours: 1,
  maxBookingHours: 4,
  weeklyOff: [] as Weekday[],

  cancellationPolicy: 'moderate' as const,
  instantQrEnabled: true,
  gstPercent: 18,
  gstInclusive: false,
  rulesText: 'Arrive 10 mins before your slot. Outside food & drinks are not allowed. Controller/equipment damage charges apply.',
};

export const useGamingFormStore = create<GamingFormState>((set) => ({
  ...initialState,
  setField: (key, value) => set((state) => ({ ...state, [key]: value })),
  setStep: (step) => set({ step }),
  resetForm: () => set({ ...initialState }),
  loadFromListing: (listing) => {
    if (!listing) return;
    const meta = listing.gamingMeta || {};
    set({
      step: 1,
      title: listing.name || '',
      gamingType: meta.gamingType || 'PS5 Pod',
      customGamingType: meta.customGamingType || '',
      hardwareSpecs: meta.hardwareSpecs || initialState.hardwareSpecs,
      popularGames: Array.isArray(meta.popularGames) ? meta.popularGames : initialState.popularGames,
      description: listing.description || '',
      coverImage: listing.imageUrl || '',
      facilities: Array.isArray(meta.facilities) ? meta.facilities : initialState.facilities,
      hourlyRate: typeof meta.hourlyRate === 'number' ? meta.hourlyRate : Number(listing.basePrice || 150),
      weekendHourlyRate: meta.weekendHourlyRate,
      weekendPricingEnabled: Boolean(meta.weekendPricingEnabled),
      includedPlayers: meta.includedPlayers || 2,
      maxPlayersPerStation: meta.maxPlayersPerStation || 4,
      extraPlayerFee: typeof meta.extraPlayerFee === 'number' ? meta.extraPlayerFee : 50,
      packages: Array.isArray(meta.packages) ? meta.packages : initialState.packages,
      addons: Array.isArray(meta.addons) ? meta.addons : initialState.addons,
      openTime: meta.openTime || '10:00',
      closeTime: meta.closeTime || '23:00',
      totalStations: meta.totalStations || 6,
      slotIntervalMins: meta.slotIntervalMins || 60,
      minBookingHours: meta.minBookingHours || 1,
      maxBookingHours: meta.maxBookingHours || 4,
      weeklyOff: Array.isArray(meta.weeklyOff) ? meta.weeklyOff : [],
      cancellationPolicy: meta.cancellationPolicy || 'moderate',
      instantQrEnabled: meta.instantQrEnabled !== false,
      gstPercent: typeof meta.gstPercent === 'number' ? meta.gstPercent : 18,
      gstInclusive: Boolean(meta.gstInclusive),
      rulesText: meta.rulesText || initialState.rulesText,
    });
  },
}));

