'use client';

import { create } from 'zustand';
import { z } from 'zod';

export type RentalKind =
  | 'cycle'
  | 'sports-bike'
  | 'bike-rental'
  | 'car-rental'
  | 'camera'
  | 'sound-system'
  | 'event-equip'
  | 'vehicle';

export interface RentalSpecItem {
  label: string;
  value: string;
}

export interface CycleVariantRow {
  cycleType: string;
  frameSize: string;
  gearCount: string;
}

export interface RentalAddon {
  id: string;
  name: string;
  price: number;
  pricingType: 'per_day' | 'flat';
  stockType?: 'REUSABLE' | 'CONSUMABLE' | 'UNLIMITED';
  maxStock?: number;
  currentStock?: number;
}

export const step1Schema = z.object({
  title: z.string().trim().min(3, 'Gear / item title must be at least 3 characters'),
  brandModel: z.string().trim().min(2, 'Brand / model is required'),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  stockUnits: z.number().min(1, 'Available stock must be at least 1'),
  minOrderQty: z.number().min(1, 'Minimum quantity must be at least 1'),
});

export const step2Schema = z.object({
  dailyRate: z.number().min(1, 'Daily / per-event rate must be greater than 0'),
  hourlyRate: z.number().min(0, 'Hourly rate cannot be negative'),
  securityDeposit: z.number().min(0, 'Security deposit cannot be negative'),
});

export const step3Schema = z.object({
  includedKit: z.array(z.string()),
});

export const step4Schema = z.object({
  handoverModes: z.array(z.enum(['hub_pickup', 'delivery'])).min(1, 'Select at least one handover mode'),
  gstPercent: z.number().min(0).max(28),
});

export interface RentalPresetConfig {
  kind: RentalKind;
  badge: string;
  headerTitle: string;
  headerSubtitle: string;
  titlePlaceholder: string;
  brandPlaceholder: string;
  defaultTitle: string;
  defaultBrand: string;
  defaultDescription: string;
  defaultStock: number;
  defaultMinOrderQty: number;
  defaultHourlyRate: number;
  defaultDailyRate: number;
  defaultDeposit: number;
  defaultKyc: 'driving_license' | 'govt_id' | 'govt_id_or_student';
  defaultHandover: ('hub_pickup' | 'delivery')[];
  defaultOperatorAvailable: boolean;
  defaultOperatorFee: number;
  defaultKit: string[];
  defaultAddons: RentalAddon[];
}

export const RENTAL_PRESETS: Record<RentalKind, RentalPresetConfig> = {
  cycle: {
    kind: 'cycle',
    badge: 'CYCLE RENTAL',
    headerTitle: 'Create Cycle Listing',
    headerSubtitle: 'MTB, road, hybrid & e-bikes • hourly/daily passes & safety gear',
    titlePlaceholder: 'e.g. Trek Marlin 7 MTB (21-Speed)',
    brandPlaceholder: 'e.g. Trek • 2025 Hybrid',
    defaultTitle: 'Trek Marlin 7 MTB',
    defaultBrand: 'Trek • Hydraulic Disc',
    defaultDescription: 'Lightweight aluminum frame mountain bike tuned for city trails and weekend rides.',
    defaultStock: 10,
    defaultMinOrderQty: 1,
    defaultHourlyRate: 99,
    defaultDailyRate: 399,
    defaultDeposit: 500,
    defaultKyc: 'govt_id_or_student',
    defaultHandover: ['hub_pickup'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 0,
    defaultKit: ['Safety Helmet', 'Cable Lock & Key', 'Bottle Holder', 'Front/Rear LED'],
    defaultAddons: [
      { id: 'addon-extra-helmet', name: 'Extra Helmet', price: 49, pricingType: 'per_day' },
      { id: 'addon-phone-mount', name: 'Handlebar Phone Mount', price: 39, pricingType: 'per_day' },
    ],
  } as RentalPresetConfig,
  'sports-bike': {
    kind: 'sports-bike',
    badge: 'SPORTS BIKE RENTAL',
    headerTitle: 'Create Sports Bike Listing',
    headerSubtitle: 'Superbikes & tourers • KM limits, fuel policy, DL check & deposit',
    titlePlaceholder: 'e.g. Royal Enfield Interceptor 650 Twin',
    brandPlaceholder: 'e.g. Royal Enfield • 648cc BS6',
    defaultTitle: 'Interceptor 650 Twin',
    defaultBrand: 'Royal Enfield • 648cc ABS',
    defaultDescription: 'Well-maintained twin-cylinder touring motorcycle with dual-channel ABS and touring seat.',
    defaultStock: 4,
    defaultMinOrderQty: 1,
    defaultHourlyRate: 349,
    defaultDailyRate: 1899,
    defaultDeposit: 3000,
    defaultKyc: 'driving_license',
    defaultHandover: ['hub_pickup', 'delivery'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 0,
    defaultKit: ['1 ISI Certified Helmet', 'Disc Lock', 'Original RC & Insurance Copy'],
    defaultAddons: [
      { id: 'addon-pillion-helmet', name: 'Pillion Helmet', price: 99, pricingType: 'per_day' },
      { id: 'addon-riding-jacket', name: 'Armored Riding Jacket', price: 249, pricingType: 'per_day' },
      { id: 'addon-saddle-bags', name: 'Touring Saddle Bags', price: 199, pricingType: 'per_day' },
    ],
  },
  camera: {
    kind: 'camera',
    badge: 'CAMERA RENTAL',
    headerTitle: 'Create Camera & Lens Listing',
    headerSubtitle: 'DSLRs, mirrorless bodies, cinema rigs & accessory kits',
    titlePlaceholder: 'e.g. Sony A7 IV + 24-70mm f/2.8 GM II',
    brandPlaceholder: 'e.g. Sony Alpha • E-Mount Full Frame',
    defaultTitle: 'Sony A7 IV Mirrorless Kit',
    defaultBrand: 'Sony • Full Frame E-Mount',
    defaultDescription: '33MP 4K60p mirrorless camera body with pro kit, clean sensor, and dual memory slots.',
    defaultStock: 3,
    defaultMinOrderQty: 1,
    defaultHourlyRate: 0,
    defaultDailyRate: 1799,
    defaultDeposit: 5000,
    defaultKyc: 'govt_id',
    defaultHandover: ['hub_pickup', 'delivery'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 0,
    defaultKit: ['2 NP-FZ100 Batteries', 'Dual Fast Charger', '64GB UHS-II SD Card', 'Padded Hard Case'],
    defaultAddons: [
      { id: 'addon-gimbal', name: 'DJI RS3 Pro Gimbal', price: 699, pricingType: 'per_day' },
      { id: 'addon-50mm', name: '50mm f/1.4 GM Prime Lens', price: 599, pricingType: 'per_day' },
      { id: 'addon-rode-mic', name: 'Rode Wireless Go II Mic', price: 399, pricingType: 'per_day' },
    ],
  },
  'sound-system': {
    kind: 'sound-system',
    badge: 'SOUND SYSTEM RENTAL',
    headerTitle: 'Create Sound System Listing',
    headerSubtitle: 'PA speakers, DJ consoles, wireless mics & technician setup',
    titlePlaceholder: 'e.g. JBL EON 2000W Party PA + Dual Wireless Mics',
    brandPlaceholder: 'e.g. JBL Pro • 2000W Active PA',
    defaultTitle: 'JBL 2000W Live PA Package',
    defaultBrand: 'JBL Pro • 2 Tops + 1 Sub',
    defaultDescription: 'High-clarity active PA speaker rig ideal for house parties, sangeet, corporate talks & gigs.',
    defaultStock: 4,
    defaultMinOrderQty: 1,
    defaultHourlyRate: 0,
    defaultDailyRate: 3499,
    defaultDeposit: 2500,
    defaultKyc: 'govt_id',
    defaultHandover: ['hub_pickup', 'delivery'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 1200,
    defaultKit: ['2 Active PA Speakers', '8-Channel Mixer', '2 Wireless Handheld Mics', 'Speaker Stands & XLR Cables'],
    defaultAddons: [
      { id: 'addon-subwoofer', name: 'Extra 18" Powered Subwoofer', price: 1499, pricingType: 'per_day' },
      { id: 'addon-par-lights', name: '4x LED DMX Party Lights', price: 799, pricingType: 'per_day' },
    ],
  },
  'event-equip': {
    kind: 'event-equip',
    badge: 'EVENT EQUIPMENT RENTAL',
    headerTitle: 'Create Event Equipment Listing',
    headerSubtitle: 'Bulk chairs, tables, canopies, staging & venue teardown',
    titlePlaceholder: 'e.g. Cushioned Banquet Chairs / 10x10 Canopy Tent',
    brandPlaceholder: 'e.g. EventPro • Heavy-Duty Steel',
    defaultTitle: 'Premium Banquet Seating & Canopy',
    defaultBrand: 'EventPro • Commercial Grade',
    defaultDescription: 'Clean, event-ready furniture and weatherproof canopy gear with venue delivery and teardown.',
    defaultStock: 200,
    defaultMinOrderQty: 10,
    defaultHourlyRate: 0,
    defaultDailyRate: 85,
    defaultDeposit: 1500,
    defaultKyc: 'govt_id',
    defaultHandover: ['delivery', 'hub_pickup'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 1500,
    defaultKit: ['Cleaned & Sanitized Units', 'Protective Covers', 'Tie-Down Weights'],
    defaultAddons: [
      { id: 'addon-linen', name: 'White Stretch Chair Covers', price: 25, pricingType: 'per_day' },
      { id: 'addon-setup-crew', name: 'On-Site Setup & Teardown Crew', price: 1500, pricingType: 'flat' },
    ],
  },
  'bike-rental': {
    kind: 'bike-rental',
    badge: 'BIKE & SCOOTER RENTAL',
    headerTitle: 'Create Bike / Scooter Listing',
    headerSubtitle: 'Gearless scooters, commuter bikes & city two-wheelers with helmet & KYC',
    titlePlaceholder: 'e.g. Honda Activa 6G / Royal Enfield Classic 350',
    brandPlaceholder: 'e.g. Honda • 110cc BS6 Gearless',
    defaultTitle: 'Honda Activa 6G / Commuter Scooter',
    defaultBrand: 'Honda • 110cc BS6',
    defaultDescription: 'Well-serviced commuter scooter/bike with 1 ISI helmet, original RC & insurance copy.',
    defaultStock: 8,
    defaultMinOrderQty: 1,
    defaultHourlyRate: 79,
    defaultDailyRate: 499,
    defaultDeposit: 1000,
    defaultKyc: 'driving_license',
    defaultHandover: ['hub_pickup', 'delivery'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 0,
    defaultKit: ['1 ISI Certified Helmet', 'Original RC & Insurance Copy', 'First-Aid & Tool Kit'],
    defaultAddons: [
      { id: 'addon-pillion-helmet', name: 'Extra Pillion Helmet', price: 49, pricingType: 'per_day' },
      { id: 'addon-phone-mount', name: 'Mobile Mount & USB Charger', price: 49, pricingType: 'per_day' },
      { id: 'addon-rain-poncho', name: 'Waterproof Rain Poncho', price: 39, pricingType: 'flat' },
    ],
  },
  'car-rental': {
    kind: 'car-rental',
    badge: 'SELF-DRIVE CAR RENTAL',
    headerTitle: 'Create Self-Drive Car Listing',
    headerSubtitle: 'Hatchbacks, sedans, SUVs & EVs with FASTag, KM limits & 4W DL verification',
    titlePlaceholder: 'e.g. Hyundai Creta SX Automatic / Maruti Swift',
    brandPlaceholder: 'e.g. Hyundai • 2025 Petrol Automatic',
    defaultTitle: 'Hyundai Creta SX Automatic',
    defaultBrand: 'Hyundai • 5-Seater SUV',
    defaultDescription: 'Sanitized self-drive car with active FASTag, chilled AC, comprehensive insurance & 24x7 RSA.',
    defaultStock: 3,
    defaultMinOrderQty: 1,
    defaultHourlyRate: 299,
    defaultDailyRate: 2499,
    defaultDeposit: 3000,
    defaultKyc: 'driving_license',
    defaultHandover: ['hub_pickup', 'delivery'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 1200,
    defaultKit: ['Active FASTag', 'Original RC & Insurance', 'Spare Tyre & Jack', '24x7 Roadside Assistance'],
    defaultAddons: [
      { id: 'addon-child-seat', name: 'ISOFIX Child Baby Seat', price: 249, pricingType: 'per_day' },
      { id: 'addon-unlimited-km', name: 'Unlimited KM Upgrade', price: 599, pricingType: 'per_day' },
      { id: 'addon-roof-carrier', name: 'Roof Luggage Carrier', price: 299, pricingType: 'per_day' },
    ],
  },
  vehicle: {
    kind: 'vehicle',
    badge: 'VEHICLE RENTAL',
    headerTitle: 'Create Rental Listing',
    headerSubtitle: 'Self-drive vehicles, KM limits, security deposit & KYC',
    titlePlaceholder: 'e.g. Mahindra Thar 4x4 Automatic',
    brandPlaceholder: 'e.g. Mahindra • 2025 Diesel AT',
    defaultTitle: 'Mahindra Thar 4x4 AT',
    defaultBrand: 'Mahindra • Automatic',
    defaultDescription: 'Well-maintained self-drive vehicle with FASTag, AC, and comprehensive rental insurance.',
    defaultStock: 3,
    defaultMinOrderQty: 1,
    defaultHourlyRate: 499,
    defaultDailyRate: 3499,
    defaultDeposit: 5000,
    defaultKyc: 'driving_license',
    defaultHandover: ['hub_pickup', 'delivery'],
    defaultOperatorAvailable: false,
    defaultOperatorFee: 0,
    defaultKit: ['FASTag Enabled', 'Spare Tyre & Tool Kit', 'Original RC & Insurance'],
    defaultAddons: [
      { id: 'addon-gps', name: 'Dashcam & GPS Tracker', price: 199, pricingType: 'per_day' },
    ],
  },
};

export function detectRentalKind(rawText: string): RentalKind {
  const s = (rawText || '').toLowerCase();
  if (s.includes('cycle') || s.includes('bicycle') || s.includes('city wheels') || s.includes('mtb')) return 'cycle';
  if (s.includes('sports bike') || s.includes('sports-bike') || s.includes('superbike')) return 'sports-bike';
  if (s.includes('car-rental') || s.includes('car rental') || s.includes('self-drive') || s.includes('self drive')) return 'car-rental';
  if (s.includes('bike-rental') || s.includes('bike rental') || s.includes('scooter') || s.includes('two wheeler') || s.includes('bike')) return 'bike-rental';
  if (s.includes('camera') || s.includes('lens') || s.includes('dslr')) return 'camera';
  if (s.includes('sound') || s.includes('audio') || s.includes('speaker') || s.includes('dj')) return 'sound-system';
  if (s.includes('event') || s.includes('equip') || s.includes('chair') || s.includes('tent')) return 'event-equip';
  return 'car-rental';
}

export interface RentalFormState {
  step: number;
  rentalKind: RentalKind;
  title: string;
  brandModel: string;
  description: string;
  coverImage: string;
  stockUnits: number;
  minOrderQty: number;

  // Dynamic category specs
  cycleType: string;
  frameSize: string;
  gearCount: string;
  engineCc: string;
  bikeType: string;
  carBodyType: string;
  transmission: string;
  fuelType: string;
  seatingCapacity: string;
  fastagIncluded: boolean;
  kmLimitPerDay: number;
  extraKmRate: number;
  fuelPolicy: string;
  cameraMount: string;
  sensorFormat: string;
  audioWattage: string;
  micCount: string;
  eventUnitLabel: string;
  dimensions: string;
  customSpecs: RentalSpecItem[];
  cycleVariants: CycleVariantRow[];

  // Pricing & Deposit
  billingMode: 'hourly_and_daily' | 'daily_only';
  hourlyRate: number;
  dailyRate: number;
  weekendRate: number;
  securityDeposit: number;
  depositMode: 'per_unit' | 'per_booking';
  minDurationDays: number;
  maxDurationDays: number;
  lateFeePerHour: number;

  // Kit & Add-ons
  includedKit: string[];
  addons: RentalAddon[];

  // Handover, KYC & Tax
  handoverModes: ('hub_pickup' | 'delivery')[];
  pickupTimeSlots: string[];
  deliveryFee: number;
  operatorAvailable: boolean;
  operatorFee: number;
  kycRequirement: 'driving_license' | 'govt_id' | 'govt_id_or_student' | 'custom';
  customKycText: string;
  damageWaiverAvailable: boolean;
  damageWaiverFee: number;
  cancellationPolicy: 'flexible' | 'moderate' | 'non_refundable';
  gstPercent: number;
  gstInclusive: boolean;

  setField: <K extends keyof RentalFormState>(key: K, value: RentalFormState[K]) => void;
  setStep: (step: number) => void;
  initForKind: (kind: RentalKind) => void;
  hydrate: (data: Partial<RentalFormState>) => void;
}

export const useRentalFormStore = create<RentalFormState>((set) => ({
  step: 1,
  rentalKind: 'camera',
  title: '',
  brandModel: '',
  description: '',
  coverImage: '',
  stockUnits: 5,
  minOrderQty: 1,

  cycleType: 'MTB',
  frameSize: 'M (17")',
  gearCount: '21-Speed',
  engineCc: '648cc',
  bikeType: 'Gearless Scooter',
  carBodyType: 'SUV',
  transmission: 'Automatic',
  fuelType: 'Petrol',
  seatingCapacity: '5-Seater',
  fastagIncluded: true,
  kmLimitPerDay: 150,
  extraKmRate: 8,
  fuelPolicy: 'Full-to-Full',
  cameraMount: 'Sony E-Mount',
  sensorFormat: 'Full Frame',
  audioWattage: '2000W Active PA',
  micCount: '2 Wireless Mics',
  eventUnitLabel: 'Per Unit',
  dimensions: 'Standard Event Grade',
  customSpecs: [],
  cycleVariants: [{ cycleType: 'MTB', frameSize: 'M (17")', gearCount: '21-Speed' }],

  billingMode: 'daily_only',
  hourlyRate: 0,
  dailyRate: 1499,
  weekendRate: 0,
  securityDeposit: 2000,
  depositMode: 'per_unit',
  minDurationDays: 1,
  maxDurationDays: 14,
  lateFeePerHour: 150,

  includedKit: [],
  addons: [],

  handoverModes: ['hub_pickup', 'delivery'],
  pickupTimeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM'],
  deliveryFee: 250,
  operatorAvailable: false,
  operatorFee: 1200,
  kycRequirement: 'govt_id',
  customKycText: '',
  damageWaiverAvailable: true,
  damageWaiverFee: 199,
  cancellationPolicy: 'flexible',
  gstPercent: 18,
  gstInclusive: false,

  setField: (key, value) => set({ [key]: value } as Partial<RentalFormState>),
  setStep: (step) => set({ step }),
  initForKind: (kind) => {
    const p = RENTAL_PRESETS[kind] || RENTAL_PRESETS.camera;
    set({
      step: 1,
      rentalKind: kind,
      title: '',
      brandModel: '',
      description: '',
      coverImage: '',
      stockUnits: p.defaultStock,
      minOrderQty: p.defaultMinOrderQty,
      billingMode: p.defaultHourlyRate > 0 ? 'hourly_and_daily' : 'daily_only',
      customSpecs: [],
      cycleVariants: [{ cycleType: 'MTB', frameSize: 'M (17")', gearCount: '21-Speed' }],
      hourlyRate: p.defaultHourlyRate,
      dailyRate: p.defaultDailyRate,
      weekendRate: 0,
      securityDeposit: p.defaultDeposit,
      depositMode: kind === 'sound-system' || kind === 'event-equip' ? 'per_booking' : 'per_unit',
      minDurationDays: 1,
      maxDurationDays: 14,
      lateFeePerHour: Math.max(50, Math.round(p.defaultDailyRate * 0.1)),
      includedKit: [...p.defaultKit],
      addons: p.defaultAddons.map((a) => ({ ...a })),
      handoverModes: [...p.defaultHandover],
      pickupTimeSlots: ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM'],
      deliveryFee: kind === 'event-equip' || kind === 'sound-system' || kind === 'car-rental' ? 499 : 199,
      kmLimitPerDay: kind === 'car-rental' ? 250 : 150,
      extraKmRate: kind === 'car-rental' ? 12 : 5,
      fuelPolicy: kind === 'car-rental' ? 'Level-to-Level' : 'Full-to-Full',
      engineCc: kind === 'bike-rental' ? '110cc' : '648cc',
      operatorAvailable: p.defaultOperatorAvailable,
      operatorFee: p.defaultOperatorFee,
      kycRequirement: p.defaultKyc,
      customKycText: '',
      damageWaiverAvailable: kind === 'camera' || kind === 'sports-bike',
      damageWaiverFee: kind === 'camera' ? 249 : 199,
      cancellationPolicy: 'flexible',
      gstPercent: 18,
      gstInclusive: false,
    });
  },
  hydrate: (data) => set((state) => ({ ...state, ...data })),
}));
