'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { z } from 'zod';
import {
  WEEKDAYS,
  Weekday,
  DarshanSession,
  WeeklyDayConfig,
  DarshanTier,
  DarshanTimeSlot,
  SpecialDateEntry,
  toMins,
} from './darshanSchedule';

export type {
  Weekday,
  DarshanSession,
  WeeklyDayConfig,
  DarshanTier,
  DarshanTimeSlot,
  SpecialDateEntry,
};

function validateSessionsList(
  sessions: DarshanSession[],
  openPastMidnight: boolean,
  ctx: z.RefinementCtx,
  path: (string | number)[],
  label: string
) {
  const names = new Set<string>();
  const sorted = [...sessions].sort((a, b) => toMins(a.start) - toMins(b.start));
  for (let i = 0; i < sorted.length; i++) {
    const s = sorted[i];
    const normName = s.name.trim().toLowerCase();
    if (!normName) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label}: session name required`, path });
      return;
    }
    if (names.has(normName)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label}: duplicate session name "${s.name}"`, path });
      return;
    }
    names.add(normName);

    const st = toMins(s.start);
    const en = toMins(s.end);
    if (st < 0 || en < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label}: invalid session time`, path });
      return;
    }
    if (!openPastMidnight && en <= st) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label}: end time must be after start time`, path });
      return;
    }
    if (i > 0 && st < toMins(sorted[i - 1].end)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label}: overlapping sessions`, path });
      return;
    }
  }
}

export const step1Schema = z
  .object({
    templeName: z.string().min(2, 'Temple name is required'),
    mainDeity: z.string().min(2, 'Main deity is required'),
    city: z.string().min(2, 'City is required'),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    fullAddress: z.string().min(5, 'Full address is required'),
    lat: z
      .string()
      .optional()
      .refine(
        (v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= -90 && Number(v) <= 90),
        'Latitude must be between -90 and 90'
      ),
    lng: z
      .string()
      .optional()
      .refine(
        (v) => !v || (!Number.isNaN(Number(v)) && Number(v) >= -180 && Number(v) <= 180),
        'Longitude must be between -180 and 180'
      ),
    sessions: z
      .array(
        z.object({
          id: z.string(),
          name: z.string().min(1, 'Session name is required'),
          start: z.string().min(1, 'Start time is required'),
          end: z.string().min(1, 'End time is required'),
        })
      )
      .min(1, 'Add at least 1 darshan session'),
    openPastMidnight: z.boolean(),
    weeklySchedule: z.record(z.string(), z.any()),
    helplineNumber: z
      .string()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    facilities: z.array(z.string()),
    customFacilities: z.array(z.string()),
    description: z.string().optional(),
    howToReach: z.string().optional(),
    coverPhoto: z.string().optional(),
    galleryPhotos: z.array(z.string()).max(3, 'Maximum 3 gallery photos'),
    trustRegNumber: z.string().optional(),
    templeProofName: z.string().optional(),
    templeProofSize: z.number().optional(),
    authLetterName: z.string().optional(),
    authLetterSize: z.number().optional(),
  })
  .superRefine((d, ctx) => {
    const hasTrust = Boolean(d.trustRegNumber && d.trustRegNumber.trim().length >= 3);
    const hasProof = Boolean(d.templeProofName && d.templeProofName.trim().length > 0);
    if (!hasTrust && !hasProof) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide either Trust Registration Number or Proof of temple',
        path: ['trustRegNumber'],
      });
    }
    validateSessionsList(d.sessions, d.openPastMidnight, ctx, ['sessions'], 'Darshan Sessions');
    for (const day of WEEKDAYS) {
      const cfg = d.weeklySchedule?.[day] as WeeklyDayConfig | undefined;
      if (cfg?.status === 'Modified') {
        if (!cfg.sessions || cfg.sessions.length === 0) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${day}: add at least 1 session for Modified hours`,
            path: ['weeklySchedule'],
          });
        } else {
          validateSessionsList(cfg.sessions, d.openPastMidnight, ctx, ['weeklySchedule'], `${day} sessions`);
        }
      }
    }
  });

export const step2Schema = z.object({
  tiers: z
    .array(
      z
        .object({
          id: z.string(),
          name: z.string().min(2, 'Tier name is required'),
          price: z.number().min(0, 'Price must be >= 0'),
          maxDevotees: z.number().min(1, 'At least 1 devotee'),
          minAge: z.number().min(0).optional(),
          maxAge: z.number().min(0).optional(),
          requiredIdTypes: z.array(z.string()).optional(),
          eligibilityNote: z.string().optional(),
          entryGate: z.string().optional(),
        })
        .refine(
          (t) => t.minAge === undefined || t.maxAge === undefined || t.minAge <= t.maxAge,
          { message: 'Min age must be <= Max age', path: ['minAge'] }
        )
    )
    .min(1, 'Add at least one darshan tier'),
});

export interface DarshanAddon {
  id: string;
  name: string;
  price: number;
  stockLimit: number;
  stockMode?: 'reusable' | 'consumable' | 'unlimited';
  deliveryMode?: 'counter' | 'post';
}

export const step4Schema = z.object({
  mandatoryIdProof: z.boolean(),
  dressCodeMen: z.string().optional(),
  dressCodeWomen: z.string().optional(),
  dressCodeKids: z.string().optional(),
  prohibitedItems: z.string().optional(),
  addons: z.array(z.any()),
  cancellationPolicy: z.enum(['Refundable', 'Non-refundable', 'Partial']),
  nameChangeAllowed: z.boolean(),
  paymentMode: z.enum(['', 'full', 'advance_30', 'venue']).optional(),
});

export type DarshanBookingMode = 'slots' | 'walkin' | 'both';
export type DarshanTicketMode = 'special_tickets' | 'info_only';

export interface DarshanFormData {
  bookingMode: DarshanBookingMode;
  ticketMode: DarshanTicketMode;
  useTimeSlots: boolean;
  maxPeoplePerDay?: number;
  bookingClosesMinsBefore: number;
  cutoffMins: number;
  showTicketAt: string;
  templeName: string;
  mainDeity: string;
  city: string;
  pincode: string;
  fullAddress: string;
  lat: string;
  lng: string;
  sessions: DarshanSession[];
  openPastMidnight: boolean;
  weeklySchedule: Record<Weekday, WeeklyDayConfig>;
  helplineNumber: string;
  facilities: string[];
  customFacilities: string[];
  description: string;
  howToReach: string;
  coverPhoto: string;
  galleryPhotos: string[];
  trustRegNumber: string;
  templeProofName: string;
  templeProofSize?: number;
  authLetterName: string;
  authLetterSize?: number;
  tiers: DarshanTier[];
  customTierTypes: string[];
  customIdTypes: string[];
  slotMode: 'all' | 'custom';
  sharedSlots: DarshanTimeSlot[];
  weeklySlots: Record<string, DarshanTimeSlot[]>;
  slotLengthMins: number;
  peoplePerSlot: number;
  reportingBufferMins: number;
  entryGate: string;
  bookingWindowDays: number;
  cutoffHours: number;
  specialDates: SpecialDateEntry[];
  oneIdPerDay: boolean;
  mandatoryIdProof: boolean;
  dressCodeMen: string;
  dressCodeWomen: string;
  dressCodeKids: string;
  prohibitedItems: string;
  addons: DarshanAddon[];
  cancellationPolicy: 'Refundable' | 'Non-refundable' | 'Partial';
  nameChangeAllowed: boolean;
  paymentMode: '' | 'full' | 'advance_30' | 'venue';
}

function createDefaultWeeklySchedule(): Record<Weekday, WeeklyDayConfig> {
  return {
    Mon: { status: 'Regular', sessions: [] },
    Tue: { status: 'Regular', sessions: [] },
    Wed: { status: 'Regular', sessions: [] },
    Thu: { status: 'Regular', sessions: [] },
    Fri: { status: 'Regular', sessions: [] },
    Sat: { status: 'Regular', sessions: [] },
    Sun: { status: 'Regular', sessions: [] },
  };
}

export const DEFAULT_FORM_DATA: DarshanFormData = {
  bookingMode: 'slots',
  ticketMode: 'special_tickets',
  useTimeSlots: false,
  maxPeoplePerDay: undefined,
  bookingClosesMinsBefore: 30,
  cutoffMins: 120,
  showTicketAt: '',
  templeName: '',
  mainDeity: '',
  city: '',
  pincode: '',
  fullAddress: '',
  lat: '',
  lng: '',
  sessions: [{ id: 'ses-1', name: 'Morning Darshan', start: '06:00', end: '12:00' }],
  openPastMidnight: false,
  weeklySchedule: createDefaultWeeklySchedule(),
  helplineNumber: '',
  facilities: [],
  customFacilities: [],
  description: '',
  howToReach: '',
  coverPhoto: '',
  galleryPhotos: [],
  trustRegNumber: '',
  templeProofName: '',
  templeProofSize: undefined,
  authLetterName: '',
  authLetterSize: undefined,
  tiers: [
    {
      id: 'tier-special',
      name: 'Special Darshan Ticket',
      price: 100,
      maxDevotees: 6,
      requiredIdTypes: ['Aadhaar'],
      eligibilityNote: '',
    },
  ],
  customTierTypes: [],
  customIdTypes: [],
  slotMode: 'all',
  slotLengthMins: 60,
  peoplePerSlot: 50,
  sharedSlots: [],
  weeklySlots: {},
  reportingBufferMins: 30,
  entryGate: '',
  bookingWindowDays: 30,
  cutoffHours: 2,
  specialDates: [],
  oneIdPerDay: false,
  mandatoryIdProof: false,
  dressCodeMen: 'Modest / Traditional attire',
  dressCodeWomen: '',
  dressCodeKids: '',
  prohibitedItems: '',
  addons: [],
  cancellationPolicy: 'Partial',
  nameChangeAllowed: false,
  paymentMode: '',
};

interface ServiceFormEntry {
  step: number;
  data: DarshanFormData;
  submittedStatus: 'idle' | 'pending_approval';
}

interface DarshanFormStore {
  byService: Record<string, ServiceFormEntry>;
  getEntry: (serviceId: string) => ServiceFormEntry;
  setStep: (serviceId: string, step: number) => void;
  updateData: (serviceId: string, patch: Partial<DarshanFormData>) => void;
  deleteTier: (serviceId: string, tierId: string) => void;
  submitForm: (serviceId: string) => void;
  resetForm: (serviceId: string) => void;
}

export const useDarshanFormStore = create<DarshanFormStore>()(
  persist(
    (set, get) => ({
      byService: {},
      getEntry: (serviceId) => {
        const raw = get().byService[serviceId];
        if (!raw) {
          return { step: 1, data: DEFAULT_FORM_DATA, submittedStatus: 'idle' };
        }
        return {
          ...raw,
          data: {
            ...DEFAULT_FORM_DATA,
            ...raw.data,
            sessions: raw.data?.sessions ?? DEFAULT_FORM_DATA.sessions,
            weeklySchedule: raw.data?.weeklySchedule ?? createDefaultWeeklySchedule(),
            customFacilities: raw.data?.customFacilities ?? [],
            customTierTypes: raw.data?.customTierTypes ?? [],
            customIdTypes: raw.data?.customIdTypes ?? [],
            sharedSlots: raw.data?.sharedSlots ?? [],
            weeklySlots: raw.data?.weeklySlots ?? {},
            specialDates: raw.data?.specialDates ?? [],
          },
        };
      },
      setStep: (serviceId, step) =>
        set((state) => {
          const cur = get().getEntry(serviceId);
          return { byService: { ...state.byService, [serviceId]: { ...cur, step } } };
        }),
      updateData: (serviceId, patch) =>
        set((state) => {
          const cur = get().getEntry(serviceId);
          return {
            byService: {
              ...state.byService,
              [serviceId]: { ...cur, data: { ...cur.data, ...patch } },
            },
          };
        }),
      deleteTier: (serviceId, tierId) =>
        set((state) => {
          const cur = get().getEntry(serviceId);
          const cleanSlots = (slots: DarshanTimeSlot[]) =>
            slots.map((s) => {
              const nextQuota = { ...s.quotaByTier };
              delete nextQuota[tierId];
              return {
                ...s,
                quotaByTier: nextQuota,
                disabledTiers: (s.disabledTiers || []).filter((id) => id !== tierId),
              };
            });
          const nextWeeklySlots: Record<string, DarshanTimeSlot[]> = {};
          for (const [day, slots] of Object.entries(cur.data.weeklySlots)) {
            nextWeeklySlots[day] = cleanSlots(slots);
          }
          const nextSpecials = cur.data.specialDates.map((sd) => ({
            ...sd,
            customSlots: sd.customSlots ? cleanSlots(sd.customSlots) : undefined,
            selectedTierIds: sd.selectedTierIds?.filter((id) => id !== tierId),
          }));
          return {
            byService: {
              ...state.byService,
              [serviceId]: {
                ...cur,
                data: {
                  ...cur.data,
                  tiers: cur.data.tiers.filter((t) => t.id !== tierId),
                  sharedSlots: cleanSlots(cur.data.sharedSlots),
                  weeklySlots: nextWeeklySlots,
                  specialDates: nextSpecials,
                },
              },
            },
          };
        }),
      submitForm: (serviceId) =>
        set((state) => {
          const cur = get().getEntry(serviceId);
          return {
            byService: {
              ...state.byService,
              [serviceId]: { ...cur, submittedStatus: 'pending_approval' },
            },
          };
        }),
      resetForm: (serviceId) =>
        set((state) => ({
          byService: {
            ...state.byService,
            [serviceId]: { step: 1, data: DEFAULT_FORM_DATA, submittedStatus: 'idle' },
          },
        })),
    }),
    {
      name: 'darshan-form-storage',
      version: 5,
      migrate: (persistedState: any, version: number) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return { byService: {} };
        }
        if (version < 3 && persistedState.byService && typeof persistedState.byService === 'object') {
          const nextByService: Record<string, ServiceFormEntry> = {};
          for (const [sid, entry] of Object.entries<any>(persistedState.byService)) {
            const d = entry?.data || {};
            const cleanedSpecials = Array.isArray(d.specialDates)
              ? d.specialDates.filter((sd: any) => sd && sd.type && (sd.dateFrom || sd.name))
              : [];
            nextByService[sid] = {
              step: typeof entry?.step === 'number' ? entry.step : 1,
              submittedStatus: entry?.submittedStatus === 'pending_approval' ? 'pending_approval' : 'idle',
              data: {
                ...DEFAULT_FORM_DATA,
                ...d,
                sessions: Array.isArray(d.sessions) && d.sessions.length > 0 ? d.sessions.slice(0, 2) : DEFAULT_FORM_DATA.sessions,
                weeklySchedule: d.weeklySchedule && typeof d.weeklySchedule === 'object' ? d.weeklySchedule : createDefaultWeeklySchedule(),
                tiers: Array.isArray(d.tiers) && d.tiers.length > 0 ? d.tiers : DEFAULT_FORM_DATA.tiers,
                maxPeoplePerDay: typeof d.maxPeoplePerDay === 'number' ? d.maxPeoplePerDay : d.maxTicketsPerDay,
                cutoffMins: typeof d.cutoffMins === 'number' ? d.cutoffMins : 120,
                peoplePerSlot: typeof d.peoplePerSlot === 'number' ? d.peoplePerSlot : 50,
                reportingBufferMins: typeof d.reportingBufferMins === 'number' ? d.reportingBufferMins : 30,
                bookingWindowDays: typeof d.bookingWindowDays === 'number' ? d.bookingWindowDays : 30,
                cutoffHours: typeof d.cutoffHours === 'number' ? d.cutoffHours : 2,
                sharedSlots: Array.isArray(d.sharedSlots) ? d.sharedSlots : [],
                weeklySlots: d.weeklySlots && typeof d.weeklySlots === 'object' ? d.weeklySlots : {},
                specialDates: cleanedSpecials,
              },
            };
          }
          return { ...persistedState, byService: nextByService };
        }
        return persistedState;
      },
    }
  )
);
