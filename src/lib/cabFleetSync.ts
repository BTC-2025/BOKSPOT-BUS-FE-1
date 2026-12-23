import { CAB_PLATFORM_GST_PERCENT, CAB_RATE_CARD_VERSION, PLATFORM_CAB_ADDONS, getPlatformTierTariff } from './cabPlatformRates';
import { CabVehicle } from './cabOpsStore';

export interface CabOwnerPreferences {
  enableRideNow: boolean;
  enableLocal: boolean;
  enableAirport: boolean;
  enableOneWay: boolean;
  enableRoundTrip: boolean;
  enabledAddons: Array<{
    id: string;
    name: string;
    price: number;
    pricingType: 'flat' | 'per_day';
    stockType: 'REUSABLE' | 'CONSUMABLE' | 'UNLIMITED';
    maxStock: number;
  }>;
}

const PREF_PREFIX = 'bokspot_cab_prefs_v1_';

export function loadCabPreferences(merchantId: string): CabOwnerPreferences {
  const defaults: CabOwnerPreferences = {
    enableRideNow: true,
    enableLocal: true,
    enableAirport: true,
    enableOneWay: true,
    enableRoundTrip: true,
    enabledAddons: PLATFORM_CAB_ADDONS.map((a) => ({
      id: a.id,
      name: a.name,
      price: a.price,
      pricingType: a.pricingType,
      stockType: a.stockType,
      maxStock: a.defaultMaxStock,
    })),
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(`${PREF_PREFIX}${merchantId || 'default'}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      enableRideNow: parsed.enableRideNow !== false,
      enableLocal: parsed.enableLocal !== false,
      enableAirport: parsed.enableAirport !== false,
      enableOneWay: parsed.enableOneWay !== false,
      enableRoundTrip: parsed.enableRoundTrip !== false,
      enabledAddons: Array.isArray(parsed.enabledAddons) ? parsed.enabledAddons : defaults.enabledAddons,
    };
  } catch {
    return defaults;
  }
}

export function saveCabPreferences(merchantId: string, prefs: CabOwnerPreferences) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${PREF_PREFIX}${merchantId || 'default'}`, JSON.stringify(prefs));
  } catch {}
}

/**
 * Automatically syncs registered Fleet Vehicles + Owner Preferences into the merchant's
 * Cab / Taxi Catalog Service listings so User App (`CabUnifiedPoolView`) stays live
 * without requiring any 4-step listing form.
 */
export function syncCabFleetToCatalogServices({
  merchantId,
  merchantCategory,
  vehicles,
  prefs,
  services,
  updateService,
}: {
  merchantId: string;
  merchantCategory?: string;
  vehicles: CabVehicle[];
  prefs: CabOwnerPreferences;
  services: any[];
  updateService: (updated: any) => void;
}) {
  const existingCabSvc = (services || []).find((s: any) => {
    const cat = String(s?.category || s?.name || '').toLowerCase();
    return /\b(cab|taxi|chauffeur)\b/.test(cat);
  });

  // Group active (non-maintenance) vehicles by Cab Tier
  const byTier = new Map<string, CabVehicle[]>();
  vehicles.forEach((v) => {
    if (v.status === 'MAINTENANCE') return;
    const tier = v.cabTier || 'Sedan';
    const arr = byTier.get(tier) || [];
    arr.push(v);
    byTier.set(tier, arr);
  });

  const existingListings: any[] = Array.isArray(existingCabSvc?.listings) ? existingCabSvc.listings : [];
  const nextListings: any[] = [];

  byTier.forEach((tierVehicles, tierName) => {
    const pt = getPlatformTierTariff(tierName);
    const prev = existingListings.find(
      (l: any) => String(l?.cabMeta?.cabTier || l?.name || '').toLowerCase() === tierName.toLowerCase()
    );
    const models = Array.from(new Set(tierVehicles.map((v) => v.model).filter(Boolean))).join(' / ') || tierName;
    const seats = Math.max(...tierVehicles.map((v) => Number(v.seats || pt.seats)));
    const fuelType = tierVehicles[0]?.fuelType || 'Diesel / CNG';
    const acEnabled = tierVehicles.some((v) => v.acEnabled !== false);
    const fleetCount = tierVehicles.length;

    nextListings.push({
      id: prev?.id || `cab_tier_${tierName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${merchantId.slice(0, 6)}`,
      name: `${tierName} (${models})`,
      description: `BOKSPOT verified ${tierName} fleet (${models}) with trained chauffeurs.`,
      basePrice: pt.rideNowMinFare,
      priceUnit: '/ trip',
      imageUrl: prev?.imageUrl || '',
      isAvailable: fleetCount > 0,
      maxQuantity: fleetCount,
      cabMeta: {
        rateCardVersion: CAB_RATE_CARD_VERSION,
        platformControlled: true,
        cabTier: tierName,
        vehicleModels: models,
        seats,
        luggageBags: pt.luggageBags,
        fuelType,
        acEnabled,
        fleetCount,
        enableRideNow: prefs.enableRideNow,
        rideNowBaseFare: pt.rideNowBaseFare,
        rideNowIncludedKm: pt.rideNowIncludedKm,
        rideNowPerKm: pt.rideNowExtraPerKm,
        rideNowMinFare: pt.rideNowMinFare,
        enableLocal: prefs.enableLocal,
        localPackages: pt.hourlyPackages.map((p) => ({ ...p, enabled: true })),
        enableAirport: prefs.enableAirport,
        airportFlatFare: pt.airportFlatFare,
        airportFreeWaitMins: pt.airportFreeWaitMins,
        waitingChargePerHr: pt.airportWaitPerHr,
        enableOneWay: prefs.enableOneWay,
        oneWayPerKm: pt.oneWayPerKm,
        oneWayMinKm: pt.oneWayMinKm,
        enableRoundTrip: prefs.enableRoundTrip,
        roundTripPerKm: pt.roundTripPerKm,
        roundTripMinKmPerDay: pt.roundTripMinKmPerDay,
        driverAllowancePerDay: pt.driverAllowancePerDay,
        extraKmRate: pt.extraKmRate,
        extraHrRate: pt.extraHrRate,
        nightAllowance: pt.nightAllowance,
        inclusions: ['Experienced Chauffeur', 'Fuel Included', 'AC & Sanitised Cab', '24x7 Trip Support'],
        exclusionsNote: 'Toll, State Permit & Parking payable on actuals unless All-Inclusive pack is selected.',
        addons: prefs.enabledAddons,
        pickupTimeSlots: ['05:00 AM', '06:00 AM', '08:00 AM', '10:00 AM', '12:00 PM', '02:00 PM', '04:00 PM', '06:00 PM', '08:00 PM', '10:00 PM'],
        cancellationPolicy: 'flexible',
        gstPercent: CAB_PLATFORM_GST_PERCENT,
        gstInclusive: false,
      },
    });
  });

  // If no vehicles in fleet yet, don't overwrite existing catalog listings
  if (nextListings.length === 0 && !existingCabSvc) return;

  const targetService = existingCabSvc || {
    id: `svc_cab_${merchantId || Date.now()}`,
    merchantId,
    name: merchantCategory || 'Cab / Taxi Booking',
    category: merchantCategory || 'Cab / Taxi Booking',
    description: 'Platform-standardized chauffeur-driven cab fleet',
    basePrice: 100,
    isActive: true,
    listings: [],
  };

  if (nextListings.length > 0) {
    updateService({
      ...targetService,
      listings: nextListings,
    });
  }
}

