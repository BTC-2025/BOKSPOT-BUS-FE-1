// Pure UI API Client for Shuttle / Van & Intercity Carpool (Sort Team Micro-Transit Integration)

export function isShuttleCategory(category?: string | null): boolean {
  const s = String(category || '').toLowerCase();
  return s.includes('shuttle') || s.includes('carpool') || s.includes('van booking');
}

export interface ShuttleStopDto {
  id: string;
  name: string;
  landmark?: string;
  time: string;
  fareFromOrigin?: number;
  lat?: number;
  lng?: number;
}

export interface ShuttleRouteDto {
  id: string;
  routeName: string;
  transitMode: 'shuttle' | 'carpool' | 'airport';
  origin: string;
  destination: string;
  vehicleName: string;
  acEnabled: boolean;
  totalSeats: number;
  pricePerSeat: number;
  luggageAllowance: string;
  vehiclePhotos?: { exterior?: string; interior?: string };
  freeCancellation?: boolean;
  negotiable?: boolean;
  departures: string[];
  operatingDays: string[];
  stops: ShuttleStopDto[];
  isActive: boolean;
}

export interface ShuttleTripDto {
  tripId: string;
  routeId?: string;
  routeName: string;
  transitMode: 'shuttle' | 'carpool' | 'airport';
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  durationLabel: string;
  travelDate: string;
  vehicleName: string;
  vehicleNumber?: string;
  driverName?: string;
  driverPhone?: string;
  acEnabled: boolean;
  totalSeats: number;
  availableSeats: number;
  pricePerSeat: number;
  status: 'SCHEDULED' | 'BOARDING' | 'ON_ROUTE' | 'COMPLETED' | 'CANCELLED';
  currentStopIndex?: number;
  stops: ShuttleStopDto[];
  passengers?: ShuttlePassengerDto[];
}

export interface ShuttlePassengerDto {
  bookingId: string;
  bookingRef: string;
  passengerName: string;
  passengerPhone?: string;
  boardingStop: string;
  dropStop: string;
  seatCount: number;
  seatNumbers?: string[];
  boardingOtp?: string;
  checkedIn?: boolean;
  fareAmount: number;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api/v1';
const SHUTTLE_API_BASE = process.env.NEXT_PUBLIC_SHUTTLE_API_URL || `${API_BASE}/shuttle`;

export async function fetchShuttleTrips(merchantId: string, date: string): Promise<ShuttleTripDto[]> {
  try {
    const res = await fetch(`${SHUTTLE_API_BASE}/trips?merchantId=${encodeURIComponent(merchantId)}&date=${encodeURIComponent(date)}`);
    if (!res.ok) return [];
    const json = await res.json();
    const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : Array.isArray(json?.trips) ? json.trips : [];
    return rows;
  } catch {
    return [];
  }
}

export async function fetchShuttleRoutes(merchantId: string): Promise<ShuttleRouteDto[]> {
  try {
    const res = await fetch(`${SHUTTLE_API_BASE}/routes?merchantId=${encodeURIComponent(merchantId)}`);
    if (!res.ok) return [];
    const json = await res.json();
    const rows = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : Array.isArray(json?.routes) ? json.routes : [];
    return rows;
  } catch {
    return [];
  }
}

export async function saveShuttleRoute(merchantId: string, route: Omit<ShuttleRouteDto, 'id'>): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${SHUTTLE_API_BASE}/routes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchantId, ...route }),
    });
    if (!res.ok) return { ok: false, error: `API returned ${res.status}` };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Micro-transit API unreachable' };
  }
}

export async function updateShuttleTripStatus(
  tripId: string,
  status: ShuttleTripDto['status'],
  currentStopIndex?: number
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${SHUTTLE_API_BASE}/trips/${encodeURIComponent(tripId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, currentStopIndex }),
    });
    if (!res.ok) return { ok: false, error: `API returned ${res.status}` };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Micro-transit API unreachable' };
  }
}

export async function verifyShuttlePassengerOtp(
  tripId: string,
  bookingId: string,
  otp: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${SHUTTLE_API_BASE}/trips/${encodeURIComponent(tripId)}/checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId, otp }),
    });
    if (!res.ok) return { ok: false, error: `API returned ${res.status}` };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Micro-transit API unreachable' };
  }
}

export async function toggleShuttleRouteStatus(
  routeId: string,
  isActive: boolean
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${SHUTTLE_API_BASE}/routes/${encodeURIComponent(routeId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    });
    if (!res.ok) return { ok: false, error: `API returned ${res.status}` };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Micro-transit API unreachable' };
  }
}

export async function createShuttleWalkinBooking(
  tripId: string,
  payload: {
    passengerName: string;
    passengerPhone?: string;
    boardingStop: string;
    dropStop: string;
    seatCount: number;
    paymentMode?: 'CASH' | 'UPI';
  }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${SHUTTLE_API_BASE}/trips/${encodeURIComponent(tripId)}/walkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return { ok: false, error: `API returned ${res.status}` };
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Micro-transit API unreachable' };
  }
}

