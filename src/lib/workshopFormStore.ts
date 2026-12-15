'use client';

import { create } from 'zustand';
import { z } from 'zod';

export type WorkshopType =
  | 'Art & Pottery'
  | 'Cooking & Baking'
  | 'Dance & Music'
  | 'Photography'
  | 'Coding & Tech'
  | 'DIY & Crafts'
  | 'Fitness & Yoga'
  | 'Custom';

export type SkillLevel = 'Beginner Friendly' | 'Intermediate' | 'Advanced' | 'All Levels';
export type ScheduleFormat = 'single_day' | 'recurring_weekly' | 'multi_day';
export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export interface WorkshopTier {
  id: string;
  name: string;
  price: number;
  description: string;
  maxPerBooking: number;
}

export interface WorkshopAddon {
  id: string;
  name: string;
  price: number;
  stockLimit: number;
  stockMode?: 'reusable' | 'consumable' | 'unlimited';
  deliveryMode?: 'counter' | 'post';
}

export const step1Schema = z.object({
  title: z.string().trim().min(3, 'Workshop title must be at least 3 characters'),
  workshopType: z.string().min(1, 'Select a workshop category'),
  instructorName: z.string().trim().min(2, 'Instructor / Mentor name is required'),
  language: z.string().trim().min(2, 'Language is required'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
});

export const step2Schema = z.object({
  tiers: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().trim().min(1, 'Tier name is required'),
        price: z.number().min(0, 'Price cannot be negative'),
        description: z.string(),
        maxPerBooking: z.number().min(1),
      })
    )
    .min(1, 'Add at least one seat tier'),
});

export const step3Schema = z
  .object({
    scheduleFormat: z.enum(['single_day', 'recurring_weekly', 'multi_day']),
    sessionDate: z.string(),
    endDate: z.string(),
    startTime: z.string().min(1, 'Start time is required'),
    endTime: z.string().min(1, 'End time is required'),
    maxSeats: z.number().min(1, 'Max seats must be at least 1'),
  })
  .superRefine((data, ctx) => {
    if (data.endTime <= data.startTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'End time must be after start time',
        path: ['endTime'],
      });
    }
    if (data.scheduleFormat !== 'recurring_weekly' && !data.sessionDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Session date is required',
        path: ['sessionDate'],
      });
    }
    if (data.scheduleFormat === 'multi_day' && data.endDate && data.sessionDate && data.endDate < data.sessionDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'End date must be on or after start date',
        path: ['endDate'],
      });
    }
  });

export const step4Schema = z.object({
  cancellationPolicy: z.enum(['flexible', 'moderate', 'non_refundable']),
  gstPercent: z.number().min(0).max(28),
});

export interface WorkshopFormState {
  step: number;
  title: string;
  workshopType: WorkshopType;
  customWorkshopType: string;
  instructorName: string;
  instructorBio: string;
  skillLevel: SkillLevel;
  ageGroup: string;
  language: string;
  materialsIncluded: boolean;
  materialsNote: string;
  description: string;
  coverImage: string;
  facilities: string[];

  tiers: WorkshopTier[];
  addons: WorkshopAddon[];

  scheduleFormat: ScheduleFormat;
  sessionDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  maxSeats: number;
  weeklyOff: Weekday[];

  certificateProvided: boolean;
  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  instantQrEnabled: boolean;
  gstPercent: number;
  gstInclusive: boolean;
  rulesText: string;

  setField: <K extends keyof WorkshopFormState>(key: K, value: WorkshopFormState[K]) => void;
  setStep: (step: number) => void;
  resetForm: () => void;
  loadFromListing: (listing: any) => void;
}

const DEFAULT_TIERS: WorkshopTier[] = [
  {
    id: 'tier-single',
    name: 'Single Seat',
    price: 500,
    description: '1 participant entry + all workshop materials',
    maxPerBooking: 6,
  },
  {
    id: 'tier-couple',
    name: 'Couple / Duo Pass',
    price: 900,
    description: '2 participants bundle (Save ₹100)',
    maxPerBooking: 3,
  },
];

const initialState = {
  step: 1,
  title: '',
  workshopType: 'Art & Pottery' as WorkshopType,
  customWorkshopType: '',
  instructorName: '',
  instructorBio: '',
  skillLevel: 'Beginner Friendly' as SkillLevel,
  ageGroup: 'All Ages (12+)',
  language: 'English, Tamil',
  materialsIncluded: true,
  materialsNote: 'All raw materials, tools & apron provided at the studio',
  description: '',
  coverImage: '',
  facilities: ['AC Studio', 'Materials Provided', 'Refreshments', 'Parking'],

  tiers: DEFAULT_TIERS,
  addons: [
    { id: 'addon-kit', name: 'Take-Home DIY Kit', price: 350, stockLimit: 30, stockMode: 'consumable', deliveryMode: 'counter' },
  ] as WorkshopAddon[],

  scheduleFormat: 'recurring_weekly' as ScheduleFormat,
  sessionDate: '',
  endDate: '',
  startTime: '10:00',
  endTime: '12:30',
  maxSeats: 15,
  weeklyOff: ['Mon'] as Weekday[],

  certificateProvided: true,
  cancellationPolicy: 'moderate' as const,
  instantQrEnabled: true,
  gstPercent: 18,
  gstInclusive: false,
  rulesText: 'No prior experience needed. Arrive 15 mins early for setup. All materials are provided at the venue.',
};

export const useWorkshopFormStore = create<WorkshopFormState>((set) => ({
  ...initialState,
  setField: (key, value) => set((state) => ({ ...state, [key]: value })),
  setStep: (step) => set({ step }),
  resetForm: () => set({ ...initialState }),
  loadFromListing: (listing) => {
    if (!listing) return;
    const meta = listing.workshopMeta || {};
    set({
      step: 1,
      title: listing.name || '',
      workshopType: meta.workshopType || 'Art & Pottery',
      customWorkshopType: meta.customWorkshopType || '',
      instructorName: meta.instructorName || '',
      instructorBio: meta.instructorBio || '',
      skillLevel: meta.skillLevel || 'Beginner Friendly',
      ageGroup: meta.ageGroup || 'All Ages (12+)',
      language: meta.language || 'English, Tamil',
      materialsIncluded: meta.materialsIncluded !== false,
      materialsNote: meta.materialsNote || initialState.materialsNote,
      description: listing.description || '',
      coverImage: listing.imageUrl || '',
      facilities: Array.isArray(meta.facilities) ? meta.facilities : initialState.facilities,
      tiers: Array.isArray(meta.tiers) && meta.tiers.length > 0 ? meta.tiers : DEFAULT_TIERS,
      addons: Array.isArray(meta.addons) ? meta.addons : initialState.addons,
      scheduleFormat: meta.scheduleFormat || 'recurring_weekly',
      sessionDate: meta.sessionDate || '',
      endDate: meta.endDate || '',
      startTime: meta.startTime || '10:00',
      endTime: meta.endTime || '12:30',
      maxSeats: meta.maxSeats || 15,
      weeklyOff: Array.isArray(meta.weeklyOff) ? meta.weeklyOff : ['Mon'],
      certificateProvided: meta.certificateProvided !== false,
      cancellationPolicy: meta.cancellationPolicy || 'moderate',
      instantQrEnabled: meta.instantQrEnabled !== false,
      gstPercent: typeof meta.gstPercent === 'number' ? meta.gstPercent : 18,
      gstInclusive: Boolean(meta.gstInclusive),
      rulesText: meta.rulesText || initialState.rulesText,
    });
  },
}));

