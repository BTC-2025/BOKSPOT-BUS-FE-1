'use client';

import { adminFetch } from '@/lib/adminAuth';

export type DashboardDatePreset =
  | 'today'
  | 'yesterday'
  | 'last_7_days'
  | 'last_30_days'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

export interface DashboardFilterState {
  city: string;
  category: string;
  preset: DashboardDatePreset;
  startDate: string;
  endDate: string;
}

export interface DashboardFilterOptions {
  cities: string[];
  categories: Array<{ id: string; name: string; slug: string }>;
}

export interface DashboardOverviewResponse {
  range: { start: string; end: string; preset: DashboardDatePreset; timezone: string };
  kpis: {
    totalCustomers: {
      value: number;
      periodCount: number;
      previousPeriodCount: number;
      growthPct: number | null;
    };
    totalBusinesses: {
      value: number;
      periodCount: number;
      previousPeriodCount: number;
      growthPct: number | null;
    };
    totalBookings: {
      value: number;
      previousValue: number;
      growthPct: number | null;
    };
    gmv: {
      value: number;
      previousValue: number;
      growthPct: number | null;
      currency: string;
    };
    platformEarnings: {
      value: number;
      previousValue: number;
      growthPct: number | null;
      currency: string;
      integrated: boolean;
      note?: string;
    };
    openTickets: {
      value: number;
      periodCount: number;
      previousPeriodCount: number;
      growthPct: number | null;
    };
  };
}

export interface BookingTrendsResponse {
  metric: 'gmv' | 'earnings' | 'refunds';
  integrated: boolean;
  note?: string;
  points: Array<{ date: string; current: number; previous: number }>;
}

export interface BookingStatusResponse {
  total: number;
  breakdown: Array<{ status: string; count: number; percentage: number }>;
}

export interface PendingActionsResponse {
  items: Array<{
    id: string;
    label: string;
    count: number | null;
    available: boolean;
    href: string | null;
    note: string | null;
  }>;
}

export interface RecentBookingsResponse {
  items: Array<{
    id: string;
    bookingReference: string;
    customerName: string;
    businessName: string;
    city: string | null;
    categoryName: string;
    bookingDate: string;
    amount: number;
    currency: string;
    status: string;
  }>;
}

export interface TopCategoriesResponse {
  totalBookings: number;
  totalRevenue: number;
  items: Array<{
    rank: number;
    id: string;
    name: string;
    slug: string;
    bookings: number;
    revenue: number;
    contributionPct: number;
  }>;
}

export interface TopBusinessesResponse {
  items: Array<{
    id: string;
    name: string;
    city: string;
    category: string;
    isVerified: boolean;
    totalBookings: number;
    gmv: number;
    rating: number | null;
    reviewCount: number;
  }>;
}

export interface ActivityResponse {
  items: Array<{
    id: string;
    action: string;
    description: string;
    actorRole: string | null;
    createdAt: string;
  }>;
}

export interface AlertsResponse {
  health: {
    status: 'online' | 'degraded' | 'offline';
    database: 'up' | 'down';
    dbLatencyMs: number | null;
    redis: 'up' | 'down';
    uptimeSeconds: number;
    timestamp: string;
  };
  failedPayments24h: number;
  alerts: Array<{
    id: string;
    severity: 'critical' | 'warning' | 'info';
    title: string;
    message: string;
    source: string;
  }>;
}

export function buildDashboardQuery(
  filters: DashboardFilterState,
  extra?: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();
  if (filters.city) params.set('city', filters.city);
  if (filters.category) params.set('category', filters.category);
  if (filters.preset) params.set('preset', filters.preset);
  if (filters.preset === 'custom') {
    if (filters.startDate) params.set('startDate', filters.startDate);
    if (filters.endDate) params.set('endDate', filters.endDate);
  }
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== '') params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export const dashboardApi = {
  filters: () => adminFetch<DashboardFilterOptions>('/admin/dashboard/filters'),
  overview: (filters: DashboardFilterState) =>
    adminFetch<DashboardOverviewResponse>(`/admin/dashboard/overview${buildDashboardQuery(filters)}`),
  bookingTrends: (filters: DashboardFilterState, metric: 'gmv' | 'earnings' | 'refunds') =>
    adminFetch<BookingTrendsResponse>(
      `/admin/dashboard/booking-trends${buildDashboardQuery(filters, { metric })}`,
    ),
  bookingStatus: (filters: DashboardFilterState) =>
    adminFetch<BookingStatusResponse>(
      `/admin/dashboard/booking-status${buildDashboardQuery(filters)}`,
    ),
  pendingActions: (filters: DashboardFilterState) =>
    adminFetch<PendingActionsResponse>(
      `/admin/dashboard/pending-actions${buildDashboardQuery(filters)}`,
    ),
  recentBookings: (filters: DashboardFilterState) =>
    adminFetch<RecentBookingsResponse>(
      `/admin/dashboard/recent-bookings${buildDashboardQuery(filters, { limit: 5 })}`,
    ),
  topCategories: (filters: DashboardFilterState) =>
    adminFetch<TopCategoriesResponse>(
      `/admin/dashboard/top-categories${buildDashboardQuery(filters, { limit: 5 })}`,
    ),
  topBusinesses: (filters: DashboardFilterState) =>
    adminFetch<TopBusinessesResponse>(
      `/admin/dashboard/top-businesses${buildDashboardQuery(filters, { limit: 5 })}`,
    ),
  activity: () => adminFetch<ActivityResponse>('/admin/dashboard/activity?limit=10'),
  alerts: () => adminFetch<AlertsResponse>('/admin/dashboard/alerts'),
};

export function formatInr(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export function formatNumberIn(value: number): string {
  return new Intl.NumberFormat('en-IN').format(Number(value || 0));
}

export function formatIstDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatIstShortDate(yyyyMmDd: string): string {
  const d = new Date(`${yyyyMmDd}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return yyyyMmDd;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
  }).format(d);
}

