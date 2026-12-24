import { CAB_PLATFORM_GST_PERCENT, CAB_RATE_CARD_VERSION, PLATFORM_CAB_ADDONS, getPlatformTierTariff } from './cabPlatformRates';
import { CabDriver, CabVehicle } from './cabOpsStore';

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

export function getDefaultCabPreferences(): CabOwnerPreferences {
  return {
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
}

const getApiBase = () => {
  if (typeof window !== 'undefined' && window.location.hostname !== 'localhost') {
    return process.env.NEXT_PUBLIC_API_URL || 'https://bokspot-be.onrender.com/api/v1';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api/v1';
};

export function loadCabPreferences(_merchantId: string): CabOwnerPreferences {
  return getDefaultCabPreferences();
}

export async function fetchCabPreferencesFromBackend(merchantId: string): Promise<CabOwnerPreferences> {
  const defaults = getDefaultCabPreferences();
  if (!merchantId || merchantId === 'default') return defaults;
  try {
    const res = await fetch(`${getApiBase()}/merchants/${merchantId}/cab-ops?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const json = await res.json();
      const data = json?.data ?? json;
      const p = data?.preferences;
      if (p) {
        return {
          enableRideNow: p.enableRideNow !== false,
          enableLocal: p.enableLocal !== false,
          enableAirport: p.enableAirport !== false,
          enableOneWay: p.enableOneWay !== false,
          enableRoundTrip: p.enableRoundTrip !== false,
          enabledAddons: Array.isArray(p.enabledAddons) ? p.enabledAddons : defaults.enabledAddons,
        };
      }
    }
  } catch {}
  return defaults;
}

export function saveCabPreferences(merchantId: string, prefs: CabOwnerPreferences) {
  if (!merchantId || merchantId === 'default') return;
  void fetch(`${getApiBase()}/merchants/${merchantId}/cab-ops`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preferences: prefs }),
  }).catch(() => {});
}

/**
 * Automatically syncs registered Fleet Vehicles + Owner Preferences into the merchant's
 * Cab / Taxi Catalog Service listings so User App (`CabUnifiedPoolView`) stays live
 * without requiring any 4-step listing form.
 */
export function syncCabFleetToCatalogServices({
  merchantId,
  merchantName,
  merchantCity,
  merchantCategory,
  vehicles,
  drivers,
  prefs,
  services,
  updateService,
}: {
  merchantId: string;
  merchantName?: string;
  merchantCity?: string;
  merchantCategory?: string;
  vehicles: CabVehicle[];
  drivers?: CabDriver[];
  prefs: CabOwnerPreferences;
  services: any[];
  updateService: (updated: any) => void;
}) {
  const existingCabSvc = (services || []).find((s: any) => {
    const sMid = String(s?.merchantId || s?.merchant?.id || '').trim();
    if (merchantId && merchantId !== 'default' && sMid && sMid !== merchantId) return false;
    const catStr = [
      typeof s?.category === 'string' ? s.category : s?.category?.name || s?.category?.slug || '',
      s?.metadata?.originalCategory || '',
      s?.name || '',
    ]
      .join(' ')
      .toLowerCase();
    return /\b(cab|taxi|chauffeur)\b/.test(catStr);
  });

  // Rule 5: Exclude maintenance vehicles; if drivers are registered, cap by online drivers
  const hasRegisteredDrivers = Array.isArray(drivers) && drivers.length > 0;
  const onlineDriversCount = hasRegisteredDrivers
    ? drivers.filter((d) => d.dutyStatus !== 'OFFLINE').length
    : Infinity;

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
    const fleetCount = hasRegisteredDrivers
      ? Math.min(tierVehicles.length, onlineDriversCount)
      : tierVehicles.length;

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

  if (nextListings.length === 0 && !existingCabSvc) return;

  const targetService = existingCabSvc || {
    id: `svc_cab_${merchantId || Date.now()}`,
    merchantId,
    merchant: merchantName || 'GoCity Cabs',
    city: merchantCity || 'Chennai',
    name: merchantCategory || 'Cab / Taxi Booking',
    category: merchantCategory || 'Cab / Taxi Booking',
    description: 'Platform-standardized chauffeur-driven cab fleet',
    basePrice: 100,
    isActive: true,
    listings: [],
  };

  updateService({
    ...targetService,
    city: targetService.city || merchantCity || 'Chennai',
    merchant: targetService.merchant || merchantName || 'GoCity Cabs',
    listings: nextListings,
    metadata: {
      ...(targetService.metadata || {}),
      city: targetService.city || merchantCity || 'Chennai',
      listings: nextListings,
    },
  });
}
