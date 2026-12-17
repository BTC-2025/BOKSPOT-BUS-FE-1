'use client';

import { create } from 'zustand';
import { z } from 'zod';

export type TheatreGenre =
  | 'Drama'
  | 'Musical'
  | 'Comedy Play'
  | 'Classical / Dance Drama'
  | 'Experimental'
  | 'Kids Theatre'
  | 'Custom';

export type AuditoriumLayoutPreset = 'proscenium' | 'thrust' | 'black_box';
export type AisleStyle = 'center' | 'two_aisles' | 'continuous';
export type TheatreScheduleMode = 'single_day' | 'multi_day';

export interface TheatreSection {
  id: string;
  name: string;
  price: number;
  rowCount: number;
  seatsPerRow: number;
  aisleStyle: AisleStyle;
  sightlineNote: string;
  wheelchairAccessible: boolean;
  maxPerBooking: number;
}

export interface TheatreAddon {
  id: string;
  name: string;
  price: number;
  stockLimit: number;
}

export interface TheatreShowtime {
  id: string;
  time: string;
  label: string;
}

export const step1Schema = z.object({
  title: z.string().trim().min(3, 'Show title must be at least 3 characters'),
  genre: z.string().min(1, 'Select a genre'),
  language: z.string().trim().min(1, 'Language is required'),
  duration: z.string().trim().min(1, 'Duration is required'),
  description: z.string().trim().min(10, 'Synopsis must be at least 10 characters'),
});

export const step2Schema = z.object({
  auditoriumName: z.string().trim().min(2, 'Auditorium name is required'),
  sections: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().trim().min(1, 'Section name is required'),
        price: z.number().min(0, 'Price cannot be negative'),
        rowCount: z.number().min(1).max(12),
        seatsPerRow: z.number().min(4).max(24),
        aisleStyle: z.enum(['center', 'two_aisles', 'continuous']),
        sightlineNote: z.string(),
        wheelchairAccessible: z.boolean(),
        maxPerBooking: z.number().min(1),
      })
    )
    .min(1, 'Add at least one auditorium section'),
});

export const step3Schema = z
  .object({
    scheduleMode: z.enum(['single_day', 'multi_day']),
    showDate: z.string().min(1, 'Performance start date is required'),
    endDate: z.string(),
    doorsOpenMinutes: z.number().min(5).max(120),
    showtimes: z
      .array(
        z.object({
          id: z.string(),
          time: z.string().min(1),
          label: z.string(),
        })
      )
      .min(1, 'Add at least one showtime'),
  })
  .superRefine((data, ctx) => {
    if (data.scheduleMode === 'multi_day') {
      if (!data.endDate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'End date is required', path: ['endDate'] });
      } else if (data.endDate < data.showDate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'End date must be on or after start date', path: ['endDate'] });
      }
    }
  });

export const step4Schema = z.object({
  cancellationPolicy: z.enum(['flexible', 'moderate', 'non_refundable']),
  gstPercent: z.number().min(0).max(28),
});

export interface TheatreFormState {
  step: number;
  title: string;
  genre: TheatreGenre;
  customGenre: string;
  language: string;
  ageRating: string;
  duration: string;
  intermission: string;
  director: string;
  cast: string[];
  description: string;
  coverImage: string;

  auditoriumName: string;
  layoutPreset: AuditoriumLayoutPreset;
  sections: TheatreSection[];
  blockedSeats: string[];
  addons: TheatreAddon[];

  scheduleMode: TheatreScheduleMode;
  showDate: string;
  endDate: string;
  doorsOpenMinutes: number;
  showtimes: TheatreShowtime[];

  facilities: string[];
  lateEntryPolicy: 'intermission_only' | 'not_allowed' | 'usher_guided';
  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  instantQrEnabled: boolean;
  gstPercent: number;
  gstInclusive: boolean;

  setField: <K extends keyof TheatreFormState>(key: K, value: TheatreFormState[K]) => void;
  setStep: (step: number) => void;
  reset: () => void;
  hydrate: (data: Partial<TheatreFormState>) => void;
}

const DEFAULT_SECTIONS: TheatreSection[] = [
  {
    id: 'sec-orchestra',
    name: 'Orchestra (Front)',
    price: 800,
    rowCount: 3,
    seatsPerRow: 10,
    aisleStyle: 'center',
    sightlineNote: 'Direct Stage View • Front Acoustics',
    wheelchairAccessible: true,
    maxPerBooking: 6,
  },
  {
    id: 'sec-dress-circle',
    name: 'Dress Circle',
    price: 500,
    rowCount: 3,
    seatsPerRow: 12,
    aisleStyle: 'two_aisles',
    sightlineNote: 'Elevated Center View • Best Acoustics',
    wheelchairAccessible: false,
    maxPerBooking: 8,
  },
  {
    id: 'sec-balcony',
    name: 'Balcony',
    price: 300,
    rowCount: 2,
    seatsPerRow: 12,
    aisleStyle: 'center',
    sightlineNote: 'Upper Gallery • Full Stage Overview',
    wheelchairAccessible: false,
    maxPerBooking: 8,
  },
];

const INITIAL_STATE = {
  step: 1,
  title: '',
  genre: 'Drama' as TheatreGenre,
  customGenre: '',
  language: 'Tamil',
  ageRating: 'All Ages',
  duration: '2h 15m',
  intermission: '15 min Intermission',
  director: '',
  cast: [] as string[],
  description: '',
  coverImage: '',

  auditoriumName: 'Main Auditorium',
  layoutPreset: 'proscenium' as AuditoriumLayoutPreset,
  sections: DEFAULT_SECTIONS,
  blockedSeats: [] as string[],
  addons: [
    { id: 'addon-prog', name: 'Printed Programme Booklet', price: 100, stockLimit: 100 },
    { id: 'addon-refresh', name: 'Intermission Coffee & Snacks', price: 220, stockLimit: 100 },
  ] as TheatreAddon[],

  scheduleMode: 'single_day' as TheatreScheduleMode,
  showDate: new Date().toISOString().slice(0, 10),
  endDate: new Date().toISOString().slice(0, 10),
  doorsOpenMinutes: 30,
  showtimes: [
    { id: 'st-matinee', time: '03:30 PM', label: 'Matinee' },
    { id: 'st-evening', time: '07:00 PM', label: 'Evening' },
  ] as TheatreShowtime[],

  facilities: ['AC Auditorium', 'Acoustic Sound', 'Wheelchair Access', 'Valet Parking'],
  lateEntryPolicy: 'intermission_only' as const,
  cancellationPolicy: 'moderate' as const,
  instantQrEnabled: true,
  gstPercent: 18,
  gstInclusive: false,
};

export const useTheatreFormStore = create<TheatreFormState>((set) => ({
  ...INITIAL_STATE,
  setField: (key, value) => set((s) => ({ ...s, [key]: value })),
  setStep: (step) => set({ step }),
  reset: () => set({ ...INITIAL_STATE }),
  hydrate: (data) => set((s) => ({ ...s, ...data })),
}));

