'use client';

import { create } from 'zustand';
import { z } from 'zod';

export type ConcertGenre =
  | 'Rock / Indie'
  | 'Pop / Live Band'
  | 'EDM / DJ Night'
  | 'Hip-Hop / Rap'
  | 'Classical / Fusion'
  | 'Sufi / Acoustic'
  | 'Custom';

export type ArenaLayoutPreset = 'stadium' | 'amphitheatre' | 'indoor_club';
export type ZoneAccessType = 'standing' | 'seated';
export type ZonePhase = 'Early Bird' | 'Phase 1' | 'Phase 2' | 'Final Release';

export interface ConcertZone {
  id: string;
  name: string;
  accessType: ZoneAccessType;
  phase: ZonePhase;
  price: number;
  capacity: number;
  proximityNote: string;
  wheelchairAccessible: boolean;
  maxPerBooking: number;
}

export interface ConcertAddon {
  id: string;
  name: string;
  price: number;
  stockLimit: number;
}

export const step1Schema = z.object({
  title: z.string().trim().min(3, 'Concert title must be at least 3 characters'),
  genre: z.string().min(1, 'Select a music genre'),
  headliner: z.string().trim().min(2, 'Headliner / band name is required'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
});

export const step2Schema = z.object({
  arenaName: z.string().trim().min(2, 'Arena / ground name is required'),
  zones: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().trim().min(1, 'Zone name is required'),
        accessType: z.enum(['standing', 'seated']),
        phase: z.enum(['Early Bird', 'Phase 1', 'Phase 2', 'Final Release']),
        price: z.number().min(0, 'Price cannot be negative'),
        capacity: z.number().min(1, 'Capacity must be at least 1'),
        proximityNote: z.string(),
        wheelchairAccessible: z.boolean(),
        maxPerBooking: z.number().min(1),
      })
    )
    .min(1, 'Add at least one arena zone'),
});

export const step3Schema = z.object({
  concertDate: z.string().min(1, 'Concert date is required'),
  gatesOpenTime: z.string().min(1, 'Gates open time is required'),
  openingActTime: z.string(),
  headlinerTime: z.string().min(1, 'Headliner start time is required'),
  curfewTime: z.string().min(1, 'End / curfew time is required'),
});

export const step4Schema = z.object({
  cancellationPolicy: z.enum(['flexible', 'moderate', 'non_refundable']),
  gstPercent: z.number().min(0).max(28),
});

export interface ConcertFormState {
  step: number;
  title: string;
  genre: ConcertGenre;
  customGenre: string;
  headliner: string;
  supportingActs: string[];
  ageLimit: string;
  description: string;
  coverImage: string;

  arenaName: string;
  layoutPreset: ArenaLayoutPreset;
  zones: ConcertZone[];
  addons: ConcertAddon[];

  concertDate: string;
  gatesOpenTime: string;
  openingActTime: string;
  headlinerTime: string;
  curfewTime: string;

  facilities: string[];
  entryMode: 'qr_mticket' | 'rfid_wristband';
  reEntryAllowed: boolean;
  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  gstPercent: number;
  gstInclusive: boolean;

  setField: <K extends keyof ConcertFormState>(key: K, value: ConcertFormState[K]) => void;
  setStep: (step: number) => void;
  reset: () => void;
  hydrate: (data: Partial<ConcertFormState>) => void;
}

const DEFAULT_ZONES: ConcertZone[] = [
  {
    id: 'zone-fanpit',
    name: 'Fan Pit (Front Stage)',
    accessType: 'standing',
    phase: 'Phase 1',
    price: 3999,
    capacity: 400,
    proximityNote: 'Closest to Main Stage • Standing',
    wheelchairAccessible: false,
    maxPerBooking: 6,
  },
  {
    id: 'zone-vip',
    name: 'VIP Elevated Deck',
    accessType: 'seated',
    phase: 'Phase 1',
    price: 5999,
    capacity: 200,
    proximityNote: 'Elevated Viewing Deck + Dedicated Bar',
    wheelchairAccessible: true,
    maxPerBooking: 6,
  },
  {
    id: 'zone-ga',
    name: 'GA Standing (Gold)',
    accessType: 'standing',
    phase: 'Early Bird',
    price: 1499,
    capacity: 1500,
    proximityNote: 'Main Ground Standing • First-Come Entry',
    wheelchairAccessible: true,
    maxPerBooking: 10,
  },
];

const INITIAL_STATE = {
  step: 1,
  title: '',
  genre: 'Rock / Indie' as ConcertGenre,
  customGenre: '',
  headliner: '',
  supportingActs: [] as string[],
  ageLimit: '16+',
  description: '',
  coverImage: '',

  arenaName: 'YMCA Open Air Arena',
  layoutPreset: 'stadium' as ArenaLayoutPreset,
  zones: DEFAULT_ZONES,
  addons: [
    { id: 'addon-merch', name: 'Official Tour T-Shirt', price: 799, stockLimit: 200 },
    { id: 'addon-token', name: 'F&B Drink Tokens (₹500)', price: 450, stockLimit: 500 },
  ] as ConcertAddon[],

  concertDate: new Date().toISOString().slice(0, 10),
  gatesOpenTime: '17:00',
  openingActTime: '18:30',
  headlinerTime: '20:00',
  curfewTime: '22:30',

  facilities: ['Medical Aid', 'Food & Bar Zones', 'Parking', 'Wheelchair Platform'],
  entryMode: 'qr_mticket' as const,
  reEntryAllowed: false,
  cancellationPolicy: 'non_refundable' as const,
  gstPercent: 18,
  gstInclusive: false,
};

export const useConcertFormStore = create<ConcertFormState>((set) => ({
  ...INITIAL_STATE,
  setField: (key, value) => set((s) => ({ ...s, [key]: value })),
  setStep: (step) => set({ step }),
  reset: () => set({ ...INITIAL_STATE }),
  hydrate: (data) => set((s) => ({ ...s, ...data })),
}));

