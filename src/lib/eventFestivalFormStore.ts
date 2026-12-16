'use client';

import { create } from 'zustand';
import { z } from 'zod';

export type EventFestivalType =
  | 'Music Festival'
  | 'Cultural Fest'
  | 'Carnival / Mela'
  | 'Food & Flea Market'
  | 'Stand-up Comedy'
  | 'DJ / Club Night'
  | 'Festive Party'
  | 'Custom';

export type EventScheduleMode = 'single_day' | 'multi_day';

export interface EventPassTier {
  id: string;
  name: string;
  price: number;
  description: string;
  maxPerBooking: number;
}

export interface EventAddon {
  id: string;
  name: string;
  price: number;
  stockLimit: number;
  stockMode?: 'reusable' | 'consumable' | 'unlimited';
  deliveryMode?: 'counter' | 'post';
}

export const step1Schema = z.object({
  title: z.string().trim().min(3, 'Event title must be at least 3 characters'),
  eventType: z.string().min(1, 'Select an event type'),
  ageLimit: z.string().min(1, 'Select age limit'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
});

export const step2Schema = z.object({
  tiers: z
    .array(
      z.object({
        id: z.string(),
        name: z.string().trim().min(1, 'Pass name is required'),
        price: z.number().min(0, 'Price cannot be negative'),
        description: z.string(),
        maxPerBooking: z.number().min(1),
      })
    )
    .min(1, 'Add at least one pass tier'),
});

export const step3Schema = z
  .object({
    scheduleMode: z.enum(['single_day', 'multi_day']),
    eventDate: z.string().min(1, 'Event start date is required'),
    endDate: z.string(),
    gatesOpenTime: z.string().min(1, 'Gates open time is required'),
    startTime: z.string().min(1, 'Start time is required'),
    endTime: z.string().min(1, 'End time is required'),
    totalCapacity: z.number().min(1, 'Total capacity must be at least 1'),
  })
  .superRefine((data, ctx) => {
    if (data.scheduleMode === 'multi_day') {
      if (!data.endDate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'End date is required', path: ['endDate'] });
      } else if (data.endDate < data.eventDate) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'End date must be on or after start date', path: ['endDate'] });
      }
    }
  });

export const step4Schema = z.object({
  cancellationPolicy: z.enum(['flexible', 'moderate', 'non_refundable']),
  gstPercent: z.number().min(0).max(28),
});

export interface EventFestivalFormState {
  step: number;
  title: string;
  eventType: EventFestivalType;
  customEventType: string;
  lineup: string[];
  ageLimit: string;
  dressCode: string;
  description: string;
  coverImage: string;
  facilities: string[];

  tiers: EventPassTier[];
  addons: EventAddon[];

  scheduleMode: EventScheduleMode;
  eventDate: string;
  endDate: string;
  gatesOpenTime: string;
  startTime: string;
  endTime: string;
  totalCapacity: number;

  reEntryAllowed: boolean;
  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  instantQrEnabled: boolean;
  gstPercent: number;
  gstInclusive: boolean;
  rulesText: string;

  setField: <K extends keyof EventFestivalFormState>(key: K, value: EventFestivalFormState[K]) => void;
  setStep: (step: number) => void;
  resetForm: () => void;
  loadFromListing: (listing: any) => void;
}

const DEFAULT_TIERS: EventPassTier[] = [
  { id: 'tier-ga', name: 'General Admission', price: 499, description: 'Full festival grounds & main stage access', maxPerBooking: 10 },
  { id: 'tier-vip', name: 'VIP Lounge Pass', price: 1499, description: 'Elevated deck, fast-track entry & 2 drinks', maxPerBooking: 6 },
];

const initialState = {
  step: 1,
  title: '',
  eventType: 'Music Festival' as EventFestivalType,
  customEventType: '',
  lineup: ['Live Band', 'DJ Night', '25+ Food Stalls'],
  ageLimit: 'All Ages',
  dressCode: 'Smart Casual / Festive',
  description: '',
  coverImage: '',
  facilities: ['Parking', 'Food Court', 'Restrooms', 'First Aid'],

  tiers: DEFAULT_TIERS,
  addons: [
    { id: 'addon-fb', name: 'F&B Coupon (₹500)', price: 450, stockLimit: 200, stockMode: 'consumable', deliveryMode: 'counter' },
  ] as EventAddon[],

  scheduleMode: 'single_day' as EventScheduleMode,
  eventDate: '',
  endDate: '',
  gatesOpenTime: '16:00',
  startTime: '17:00',
  endTime: '23:00',
  totalCapacity: 500,

  reEntryAllowed: false,
  cancellationPolicy: 'non_refundable' as const,
  instantQrEnabled: true,
  gstPercent: 18,
  gstInclusive: false,
  rulesText: 'Carry a valid Govt ID. Outside food, drinks, and professional cameras are prohibited.',
};

export const useEventFestivalFormStore = create<EventFestivalFormState>((set) => ({
  ...initialState,
  setField: (key, value) => set((state) => ({ ...state, [key]: value })),
  setStep: (step) => set({ step }),
  resetForm: () => set({ ...initialState }),
  loadFromListing: (listing) => {
    if (!listing) return;
    const meta = listing.eventMeta || {};
    set({
      step: 1,
      title: listing.name || '',
      eventType: meta.eventType || 'Music Festival',
      customEventType: meta.customEventType || '',
      lineup: Array.isArray(meta.lineup) ? meta.lineup : initialState.lineup,
      ageLimit: meta.ageLimit || 'All Ages',
      dressCode: meta.dressCode || 'Smart Casual / Festive',
      description: listing.description || '',
      coverImage: listing.imageUrl || '',
      facilities: Array.isArray(meta.facilities) ? meta.facilities : initialState.facilities,
      tiers: Array.isArray(meta.tiers) && meta.tiers.length > 0 ? meta.tiers : DEFAULT_TIERS,
      addons: Array.isArray(meta.addons) ? meta.addons : initialState.addons,
      scheduleMode: meta.scheduleMode || 'single_day',
      eventDate: meta.eventDate || '',
      endDate: meta.endDate || '',
      gatesOpenTime: meta.gatesOpenTime || '16:00',
      startTime: meta.startTime || '17:00',
      endTime: meta.endTime || '23:00',
      totalCapacity: meta.totalCapacity || 500,
      reEntryAllowed: Boolean(meta.reEntryAllowed),
      cancellationPolicy: meta.cancellationPolicy || 'non_refundable',
      instantQrEnabled: meta.instantQrEnabled !== false,
      gstPercent: typeof meta.gstPercent === 'number' ? meta.gstPercent : 18,
      gstInclusive: Boolean(meta.gstInclusive),
      rulesText: meta.rulesText || initialState.rulesText,
    });
  },
}));

