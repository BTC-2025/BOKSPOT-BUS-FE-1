'use client';

import { create } from 'zustand';
import { z } from 'zod';

export type ExhibitionType =
  | 'Art Gallery'
  | 'Museum'
  | 'Trade Fair'
  | 'Science Expo'
  | 'Cultural Expo'
  | 'Flower Show'
  | 'Theme Park'
  | 'Water Park'
  | 'Custom';

export type EntryMode = 'time_slot' | 'all_day';

export type Weekday = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export const WEEKDAYS: Weekday[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export interface ExhibitionTier {
  id: string;
  name: string;
  price: number;
  weekendPrice?: number;
  description: string;
  idRequired: boolean;
  maxPerBooking: number;
}

export interface ExhibitionAddon {
  id: string;
  name: string;
  price: number;
  stockLimit: number;
  stockMode?: 'reusable' | 'consumable' | 'unlimited';
  deliveryMode?: 'counter' | 'post';
}

export const step1Schema = z
  .object({
    title: z.string().trim().min(3, 'Exhibition title must be at least 3 characters'),
    exhibitionType: z.string().min(1, 'Select an exhibition type'),
    isOngoing: z.boolean(),
    startDate: z.string(),
    endDate: z.string(),
    description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  })
  .superRefine((data, ctx) => {
    if (!data.isOngoing) {
      if (!data.startDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Start date is required for limited-time exhibitions',
          path: ['startDate'],
        });
      }
      if (!data.endDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'End date is required for limited-time exhibitions',
          path: ['endDate'],
        });
      }
      if (data.startDate && data.endDate && data.endDate < data.startDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'End date must be on or after start date',
          path: ['endDate'],
        });
      }
    }
  });

export const step2Schema = z.object({
  tiers: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().trim().min(1, 'Tier name is required'),
        price: z.number().min(0, 'Price cannot be negative'),
        description: z.string(),
        idRequired: z.boolean(),
        maxPerBooking: z.number().min(1, 'Max per booking must be at least 1'),
      })
    )
    .min(1, 'Add at least one ticket tier'),
});

export const step3Schema = z
  .object({
    entryMode: z.enum(['time_slot', 'all_day']),
    openTime: z.string().min(1, 'Open time is required'),
    closeTime: z.string().min(1, 'Close time is required'),
    slotDurationMins: z.number().min(30, 'Slot duration must be at least 30 mins'),
    maxCapacity: z.number().min(1, 'Max capacity must be at least 1'),
    cutoffMins: z.number().min(0, 'Cutoff cannot be negative'),
  })
  .superRefine((data, ctx) => {
    if (data.closeTime <= data.openTime) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Close time must be after open time',
        path: ['closeTime'],
      });
    }
  });

export const step4Schema = z.object({
  cancellationPolicy: z.enum(['flexible', 'moderate', 'non_refundable']),
  gstPercent: z.number().min(0).max(28),
});

export interface ExhibitionFormState {
  step: number;
  title: string;
  exhibitionType: ExhibitionType;
  customExhibitionType: string;
  venueName: string;
  address: string;
  city: string;
  mapLink: string;
  isOngoing: boolean;
  startDate: string;
  endDate: string;
  description: string;
  highlights: string[];
  coverImage: string;
  galleryImages: string[];
  facilities: string[];

  tiers: ExhibitionTier[];
  weekendPricingEnabled: boolean;
  addons: ExhibitionAddon[];

  entryMode: EntryMode;
  openTime: string;
  closeTime: string;
  slotDurationMins: number;
  maxCapacity: number;
  weeklyOff: Weekday[];
  cutoffMins: number;

  reEntryAllowed: boolean;
  ageLimit: string;
  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  instantQrEnabled: boolean;
  gstPercent: number;
  gstInclusive: boolean;
  rulesText: string;

  setField: <K extends keyof ExhibitionFormState>(key: K, value: ExhibitionFormState[K]) => void;
  setStep: (step: number) => void;
  resetForm: () => void;
  loadFromListing: (listing: any) => void;
}

const DEFAULT_TIERS: ExhibitionTier[] = [
  {
    id: 'tier-adult',
    name: 'Adult Entry',
    price: 150,
    description: 'Standard general admission for ages 13+',
    idRequired: false,
    maxPerBooking: 10,
  },
  {
    id: 'tier-child',
    name: 'Child (3–12 yrs)',
    price: 80,
    description: 'Discounted entry for children',
    idRequired: false,
    maxPerBooking: 10,
  },
];

const initialState = {
  step: 1,
  title: '',
  exhibitionType: 'Art Gallery' as ExhibitionType,
  customExhibitionType: '',
  venueName: '',
  address: '',
  city: '',
  mapLink: '',
  isOngoing: false,
  startDate: '',
  endDate: '',
  description: '',
  highlights: [''],
  coverImage: '',
  galleryImages: [],
  facilities: ['Parking', 'Wheelchair Ramp', 'Restrooms'],

  tiers: DEFAULT_TIERS,
  weekendPricingEnabled: false,
  addons: [
    {
      id: 'addon-camera',
      name: 'DSLR / Camera Pass',
      price: 100,
      stockLimit: 0,
      stockMode: 'unlimited',
      deliveryMode: 'counter',
    },
  ] as ExhibitionAddon[],

  entryMode: 'time_slot' as EntryMode,
  openTime: '10:00',
  closeTime: '19:00',
  slotDurationMins: 120,
  maxCapacity: 100,
  weeklyOff: ['Mon'] as Weekday[],
  cutoffMins: 30,

  reEntryAllowed: false,
  ageLimit: 'All Ages',
  cancellationPolicy: 'moderate' as const,
  instantQrEnabled: true,
  gstPercent: 18,
  gstInclusive: false,
  rulesText: 'Please carry a valid ID for discounted student/senior tickets. Flash photography is prohibited.',
};

export const useExhibitionFormStore = create<ExhibitionFormState>((set) => ({
  ...initialState,
  setField: (key, value) => set((state) => ({ ...state, [key]: value })),
  setStep: (step) => set({ step }),
  resetForm: () => set({ ...initialState }),
  loadFromListing: (listing) => {
    if (!listing) return;
    const meta = listing.exhibitionMeta || {};
    set({
      step: 1,
      title: listing.name || '',
      exhibitionType: meta.exhibitionType || 'Art Gallery',
      customExhibitionType: meta.customExhibitionType || '',
      venueName: meta.venueName || '',
      address: meta.address || '',
      city: meta.city || '',
      mapLink: meta.mapLink || '',
      isOngoing: Boolean(meta.isOngoing),
      startDate: meta.startDate || '',
      endDate: meta.endDate || '',
      description: listing.description || '',
      highlights: Array.isArray(meta.highlights) && meta.highlights.length > 0 ? meta.highlights : [''],
      coverImage: listing.imageUrl || '',
      galleryImages: listing.galleryImages || [],
      facilities: meta.facilities || ['Parking', 'Wheelchair Ramp'],
      tiers: Array.isArray(meta.tiers) && meta.tiers.length > 0 ? meta.tiers : DEFAULT_TIERS,
      weekendPricingEnabled: Boolean(meta.weekendPricingEnabled),
      addons: Array.isArray(meta.addons) ? meta.addons : [],
      entryMode: meta.entryMode || 'time_slot',
      openTime: meta.openTime || '10:00',
      closeTime: meta.closeTime || '19:00',
      slotDurationMins: meta.slotDurationMins || 120,
      maxCapacity: meta.maxCapacity || 100,
      weeklyOff: Array.isArray(meta.weeklyOff) ? meta.weeklyOff : ['Mon'],
      cutoffMins: typeof meta.cutoffMins === 'number' ? meta.cutoffMins : 30,
      reEntryAllowed: Boolean(meta.reEntryAllowed),
      ageLimit: meta.ageLimit || 'All Ages',
      cancellationPolicy: meta.cancellationPolicy || 'moderate',
      instantQrEnabled: meta.instantQrEnabled !== false,
      gstPercent: typeof meta.gstPercent === 'number' ? meta.gstPercent : 18,
      gstInclusive: Boolean(meta.gstInclusive),
      rulesText: meta.rulesText || initialState.rulesText,
    });
  },
}));

