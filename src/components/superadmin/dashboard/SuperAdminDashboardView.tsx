'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import BookingStatusChart from './BookingStatusChart';
import BookingValueChart from './BookingValueChart';
import DashboardFilters from './DashboardFilters';
import DashboardKpiCards from './DashboardKpiCards';
import PendingActions from './PendingActions';
import RecentActivity from './RecentActivity';
import RecentBookings from './RecentBookings';
import SystemAlerts from './SystemAlerts';
import TopBusinesses from './TopBusinesses';
import TopCategories from './TopCategories';
import {
  ActivityResponse,
  AlertsResponse,
  BookingStatusResponse,
  BookingTrendsResponse,
  dashboardApi,
  DashboardDatePreset,
  DashboardFilterOptions,
  DashboardFilterState,
  DashboardOverviewResponse,
  PendingActionsResponse,
  RecentBookingsResponse,
  TopBusinessesResponse,
  TopCategoriesResponse,
} from './dashboardTypes';

const VALID_PRESETS = new Set<DashboardDatePreset>([
  'today',
  'yesterday',
  'last_7_days',
  'last_30_days',
  'this_month',
  'last_month',
  'this_year',
  'custom',
]);

export default function SuperAdminDashboardView() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialPresetParam = searchParams.get('preset') as DashboardDatePreset | null;
  const [filters, setFilters] = useState<DashboardFilterState>({
    city: searchParams.get('city') || '',
    category: searchParams.get('category') || '',
    preset:
      initialPresetParam && VALID_PRESETS.has(initialPresetParam)
        ? initialPresetParam
        : 'last_30_days',
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
  });

  const [trendMetric, setTrendMetric] = useState<'gmv' | 'earnings' | 'refunds'>('gmv');
  const [filterOptions, setFilterOptions] = useState<DashboardFilterOptions>({
    cities: [],
    categories: [],
  });
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [overview, setOverview] = useState<DashboardOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [trends, setTrends] = useState<BookingTrendsResponse | null>(null);
  const [trendsLoading, setTrendsLoading] = useState(true);
  const [trendsError, setTrendsError] = useState<string | null>(null);

  const [statusData, setStatusData] = useState<BookingStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  const [pendingData, setPendingData] = useState<PendingActionsResponse | null>(null);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [pendingError, setPendingError] = useState<string | null>(null);

  const [recentBookings, setRecentBookings] = useState<RecentBookingsResponse | null>(null);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentError, setRecentError] = useState<string | null>(null);

  const [topCategories, setTopCategories] = useState<TopCategoriesResponse | null>(null);
  const [catLoading, setCatLoading] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);

  const [topBusinesses, setTopBusinesses] = useState<TopBusinessesResponse | null>(null);
  const [bizLoading, setBizLoading] = useState(true);
  const [bizError, setBizError] = useState<string | null>(null);

  const [activity, setActivity] = useState<ActivityResponse | null>(null);
  const [activityLoading, setActivityLoading] = useState(true);
  const [activityError, setActivityError] = useState<string | null>(null);

  const [alerts, setAlerts] = useState<AlertsResponse | null>(null);
  const [alertsLoading, setAlertsLoading] = useState(true);
  const [alertsError, setAlertsError] = useState<string | null>(null);

  const inFlightRef = useRef(false);

  const syncUrlParams = useCallback(
    (next: DashboardFilterState) => {
      const p = new URLSearchParams();
      if (next.city) p.set('city', next.city);
      if (next.category) p.set('category', next.category);
      if (next.preset && next.preset !== 'last_30_days') p.set('preset', next.preset);
      if (next.preset === 'custom') {
        if (next.startDate) p.set('startDate', next.startDate);
        if (next.endDate) p.set('endDate', next.endDate);
      }
      const qs = p.toString();
      router.replace(qs ? `/superadmin?${qs}` : '/superadmin', { scroll: false });
    },
    [router],
  );

  const handleFilterChange = (next: DashboardFilterState) => {
    setFilters(next);
    syncUrlParams(next);
  };

  useEffect(() => {
    dashboardApi
      .filters()
      .then((res) => setFilterOptions(res))
      .catch(() => {});
  }, []);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      setOverview(await dashboardApi.overview(filters));
    } catch (err: any) {
      setOverviewError(err?.message || 'Failed to load KPI overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, [filters]);

  const loadTrends = useCallback(async () => {
    setTrendsLoading(true);
    setTrendsError(null);
    try {
      setTrends(await dashboardApi.bookingTrends(filters, trendMetric));
    } catch (err: any) {
      setTrendsError(err?.message || 'Failed to load booking trends.');
    } finally {
      setTrendsLoading(false);
    }
  }, [filters, trendMetric]);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      setStatusData(await dashboardApi.bookingStatus(filters));
    } catch (err: any) {
      setStatusError(err?.message || 'Failed to load booking status.');
    } finally {
      setStatusLoading(false);
    }
  }, [filters]);

  const loadPending = useCallback(async () => {
    setPendingLoading(true);
    setPendingError(null);
    try {
      setPendingData(await dashboardApi.pendingActions(filters));
    } catch (err: any) {
      setPendingError(err?.message || 'Failed to load pending actions.');
    } finally {
      setPendingLoading(false);
    }
  }, [filters]);

  const loadRecentBookings = useCallback(async () => {
    setRecentLoading(true);
    setRecentError(null);
    try {
      setRecentBookings(await dashboardApi.recentBookings(filters));
    } catch (err: any) {
      setRecentError(err?.message || 'Failed to load recent bookings.');
    } finally {
      setRecentLoading(false);
    }
  }, [filters]);

  const loadTopCategories = useCallback(async () => {
    setCatLoading(true);
    setCatError(null);
    try {
      setTopCategories(await dashboardApi.topCategories(filters));
    } catch (err: any) {
      setCatError(err?.message || 'Failed to load top categories.');
    } finally {
      setCatLoading(false);
    }
  }, [filters]);

  const loadTopBusinesses = useCallback(async () => {
    setBizLoading(true);
    setBizError(null);
    try {
      setTopBusinesses(await dashboardApi.topBusinesses(filters));
    } catch (err: any) {
      setBizError(err?.message || 'Failed to load top businesses.');
    } finally {
      setBizLoading(false);
    }
  }, [filters]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    setActivityError(null);
    try {
      setActivity(await dashboardApi.activity());
    } catch (err: any) {
      setActivityError(err?.message || 'Failed to load platform activity.');
    } finally {
      setActivityLoading(false);
    }
  }, []);

  const loadAlerts = useCallback(async () => {
    setAlertsLoading(true);
    setAlertsError(null);
    try {
      setAlerts(await dashboardApi.alerts());
    } catch (err: any) {
      setAlertsError(err?.message || 'Failed to load system alerts.');
    } finally {
      setAlertsLoading(false);
    }
  }, []);

  const loadAll = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setRefreshing(true);
    try {
      await Promise.all([
        loadOverview(),
        loadTrends(),
        loadStatus(),
        loadPending(),
        loadRecentBookings(),
        loadTopCategories(),
        loadTopBusinesses(),
        loadActivity(),
        loadAlerts(),
      ]);
      setLastUpdated(new Date().toISOString());
    } finally {
      setRefreshing(false);
      inFlightRef.current = false;
    }
  }, [
    loadOverview,
    loadTrends,
    loadStatus,
    loadPending,
    loadRecentBookings,
    loadTopCategories,
    loadTopBusinesses,
    loadActivity,
    loadAlerts,
  ]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        loadAll();
      }
    }, 60_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadAll();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loadAll]);

  return (
    <div className="space-y-4 bg-[#F8FAFC]">
      {/* Row 1: Compact Platform Overview Header & Filters */}
      <DashboardFilters
        filters={filters}
        options={filterOptions}
        lastUpdated={lastUpdated}
        refreshing={refreshing}
        onChange={handleFilterChange}
        onRefresh={loadAll}
      />

      {/* Row 2: Six Equal KPI Cards */}
      <DashboardKpiCards
        data={overview}
        loading={overviewLoading}
        error={overviewError}
        onRetry={loadOverview}
      />

      {/* Row 3: Booking Value Analytics (45%) + Booking Status (27%) + Pending Actions (28%) */}
      <div className="grid grid-cols-1 lg:grid-cols-[45fr_27fr_28fr] gap-4 items-stretch">
        <BookingValueChart
          data={trends}
          metric={trendMetric}
          loading={trendsLoading}
          error={trendsError}
          onMetricChange={setTrendMetric}
          onRetry={loadTrends}
        />
        <BookingStatusChart
          data={statusData}
          loading={statusLoading}
          error={statusError}
          onRetry={loadStatus}
        />
        <PendingActions
          data={pendingData}
          loading={pendingLoading}
          error={pendingError}
          onRetry={loadPending}
        />
      </div>

      {/* Row 4: Recent Bookings (65%) + Top Categories (35%) */}
      <div className="grid grid-cols-1 lg:grid-cols-[65fr_35fr] gap-4 items-stretch">
        <RecentBookings
          data={recentBookings}
          loading={recentLoading}
          error={recentError}
          onRetry={loadRecentBookings}
        />
        <TopCategories
          data={topCategories}
          loading={catLoading}
          error={catError}
          onRetry={loadTopCategories}
        />
      </div>

      {/* Row 5: Top Performing Businesses (50%) + Recent Platform Activity (50%) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <TopBusinesses
          data={topBusinesses}
          loading={bizLoading}
          error={bizError}
          onRetry={loadTopBusinesses}
        />
        <RecentActivity
          data={activity}
          loading={activityLoading}
          error={activityError}
          onRetry={loadActivity}
        />
      </div>

      {/* Row 6: Full-Width Compact System Alerts */}
      <SystemAlerts
        data={alerts}
        loading={alertsLoading}
        error={alertsError}
        onRetry={loadAlerts}
      />
    </div>
  );
}
