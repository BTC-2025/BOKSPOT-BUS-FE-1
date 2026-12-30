'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  LayoutList,
  ListTree,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { formatIST, formatReadableRole } from '../admins/adminAccountTypes';
import {
  ActivityDetailsContent,
  ActivityDetailsDrawer,
  ModuleIcon,
  ResultBadge,
} from './ActivityDetailsPanel';
import {
  activityApi,
  ActivityFilterOptions,
  ActivityLogItem,
  ActivityStats,
} from './activityTypes';

function getIstDateLabel(iso: string) {
  const d = new Date(iso);
  const dateStr = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const now = new Date();
  const todayStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const yestStr = new Date(now.getTime() - 86400000).toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  });
  if (dateStr === todayStr) return 'Today';
  if (dateStr === yestStr) return 'Yesterday';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function ActivityLogsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [view, setView] = useState<'table' | 'timeline'>(
    searchParams.get('view') === 'timeline' ? 'timeline' : 'table',
  );
  const [datePreset, setDatePreset] = useState(searchParams.get('datePreset') || '30D');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [department, setDepartment] = useState(searchParams.get('department') || 'ALL');
  const [moduleFilter, setModuleFilter] = useState(searchParams.get('module') || 'ALL');
  const [actionFilter, setActionFilter] = useState(searchParams.get('action') || 'ALL');
  const [resultFilter, setResultFilter] = useState(searchParams.get('result') || 'ALL');
  const [roleFilter, setRoleFilter] = useState(searchParams.get('role') || 'ALL');
  const [adminIdFilter, setAdminIdFilter] = useState(searchParams.get('adminId') || 'ALL');
  const [severityFilter, setSeverityFilter] = useState(searchParams.get('severity') || 'ALL');
  const [ipFilter, setIpFilter] = useState(searchParams.get('ipAddress') || '');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '');
  const [quickFilter, setQuickFilter] = useState(searchParams.get('quickFilter') || 'ALL');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [limit, setLimit] = useState(Number(searchParams.get('limit') || 25));

  const [stats, setStats] = useState<ActivityStats | null>(null);
  const [options, setOptions] = useState<ActivityFilterOptions | null>(null);
  const [rows, setRows] = useState<ActivityLogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');

  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [drawerItem, setDrawerItem] = useState<ActivityLogItem | null>(null);
  const [selectedTimelineItem, setSelectedTimelineItem] = useState<ActivityLogItem | null>(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  // 300ms debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Sync URL query params
  useEffect(() => {
    const q = new URLSearchParams();
    if (view !== 'table') q.set('view', view);
    if (datePreset !== '30D') q.set('datePreset', datePreset);
    if (debouncedSearch.trim()) q.set('search', debouncedSearch.trim());
    if (department !== 'ALL') q.set('department', department);
    if (moduleFilter !== 'ALL') q.set('module', moduleFilter);
    if (actionFilter !== 'ALL') q.set('action', actionFilter);
    if (resultFilter !== 'ALL') q.set('result', resultFilter);
    if (roleFilter !== 'ALL') q.set('role', roleFilter);
    if (adminIdFilter !== 'ALL') q.set('adminId', adminIdFilter);
    if (severityFilter !== 'ALL') q.set('severity', severityFilter);
    if (ipFilter.trim()) q.set('ipAddress', ipFilter.trim());
    if (dateFrom) q.set('dateFrom', dateFrom);
    if (dateTo) q.set('dateTo', dateTo);
    if (quickFilter !== 'ALL') q.set('quickFilter', quickFilter);
    if (page > 1) q.set('page', String(page));
    if (limit !== 25) q.set('limit', String(limit));
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    view,
    datePreset,
    debouncedSearch,
    department,
    moduleFilter,
    actionFilter,
    resultFilter,
    roleFilter,
    adminIdFilter,
    severityFilter,
    ipFilter,
    dateFrom,
    dateTo,
    quickFilter,
    page,
    limit,
    pathname,
    router,
  ]);

  useEffect(() => {
    activityApi
      .filters()
      .then((res) => setOptions(res))
      .catch(() => {});
  }, []);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch.trim() || undefined,
      department,
      module: moduleFilter,
      action: actionFilter,
      result: resultFilter,
      role: roleFilter,
      adminId: adminIdFilter,
      severity: severityFilter,
      ipAddress: ipFilter.trim() || undefined,
      datePreset: dateFrom || dateTo ? undefined : datePreset,
      dateFrom: dateFrom ? new Date(`${dateFrom}:00+05:30`).toISOString() : undefined,
      dateTo: dateTo ? new Date(`${dateTo}:00+05:30`).toISOString() : undefined,
      quickFilter,
      page,
      limit,
    }),
    [
      debouncedSearch,
      department,
      moduleFilter,
      actionFilter,
      resultFilter,
      roleFilter,
      adminIdFilter,
      severityFilter,
      ipFilter,
      datePreset,
      dateFrom,
      dateTo,
      quickFilter,
      page,
      limit,
    ],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, listRes] = await Promise.all([
        activityApi.stats({
          datePreset: dateFrom || dateTo ? undefined : datePreset,
          dateFrom: queryParams.dateFrom,
          dateTo: queryParams.dateTo,
        }),
        activityApi.list(queryParams),
      ]);
      setStats(statsRes);
      setRows(listRes.items || []);
      setTotal(listRes.total || 0);
      setTotalPages(listRes.totalPages || 1);
      setSelectedTimelineItem((prev) => {
        if (!listRes.items?.length) return null;
        if (prev) {
          const found = listRes.items.find((x) => x.id === prev.id);
          if (found) return found;
        }
        return listRes.items[0];
      });
      setLastUpdated(
        new Date().toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to load activity logs.');
    } finally {
      setLoading(false);
    }
  }, [datePreset, dateFrom, dateTo, queryParams]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setDepartment('ALL');
    setModuleFilter('ALL');
    setActionFilter('ALL');
    setResultFilter('ALL');
    setRoleFilter('ALL');
    setAdminIdFilter('ALL');
    setSeverityFilter('ALL');
    setIpFilter('');
    setDateFrom('');
    setDateTo('');
    setQuickFilter('ALL');
    setDatePreset('30D');
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await activityApi.exportCsv(queryParams);
      showToast('success', 'Activity logs exported as CSV.');
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to export activity logs.');
    } finally {
      setExporting(false);
    }
  };

  const handleSelectRelated = async (id: string) => {
    try {
      const item = await activityApi.details(id);
      if (drawerItem) setDrawerItem(item);
      if (view === 'timeline') setSelectedTimelineItem(item);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load related event.');
    }
  };

  const groupedTimeline = useMemo(() => {
    const groups: Array<{ label: string; items: ActivityLogItem[] }> = [];
    for (const item of rows) {
      const label = getIstDateLabel(item.createdAt);
      const last = groups[groups.length - 1];
      if (!last || last.label !== label) {
        groups.push({ label, items: [item] });
      } else {
        last.items.push(item);
      }
    }
    return groups;
  }, [rows]);

  const moreFilterCount =
    (roleFilter !== 'ALL' ? 1 : 0) +
    (adminIdFilter !== 'ALL' ? 1 : 0) +
    (severityFilter !== 'ALL' ? 1 : 0) +
    (ipFilter.trim() ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0);

  const startIndex = total === 0 ? 0 : (page - 1) * limit + 1;
  const endIndex = Math.min(total, page * limit);

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A3161]">Activity Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor administrative actions, access changes, security events and platform operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {lastUpdated && (
            <span className="text-[11px] text-slate-400 mr-1">
              Updated {lastUpdated} IST
            </span>
          )}
          <select
            value={datePreset}
            onChange={(e) => {
              setDatePreset(e.target.value);
              setDateFrom('');
              setDateTo('');
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0A3161]"
          >
            <option value="TODAY">Today</option>
            <option value="YESTERDAY">Yesterday</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
            <option value="ALL">All Time</option>
          </select>

          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {exporting ? 'Exporting...' : 'Export Logs'}
          </button>
        </div>
      </div>

      {/* 4 KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Total Events"
          value={stats?.totalEvents ?? 0}
          prev={stats?.previous?.totalEvents}
          active={quickFilter === 'ALL'}
          onClick={() => {
            setQuickFilter('ALL');
            setPage(1);
          }}
          icon={Activity}
          iconBg="bg-blue-50 text-[#0A3161]"
        />
        <KpiCard
          label="Failed Sign-ins"
          value={stats?.failedSignIns ?? 0}
          prev={stats?.previous?.failedSignIns}
          active={quickFilter === 'FAILED_SIGNINS'}
          onClick={() => {
            setQuickFilter(quickFilter === 'FAILED_SIGNINS' ? 'ALL' : 'FAILED_SIGNINS');
            setPage(1);
          }}
          icon={ShieldAlert}
          iconBg="bg-rose-50 text-rose-600"
        />
        <KpiCard
          label="Permission Changes"
          value={stats?.permissionChanges ?? 0}
          prev={stats?.previous?.permissionChanges}
          active={quickFilter === 'PERMISSION_CHANGES'}
          onClick={() => {
            setQuickFilter(quickFilter === 'PERMISSION_CHANGES' ? 'ALL' : 'PERMISSION_CHANGES');
            setPage(1);
          }}
          icon={ShieldCheck}
          iconBg="bg-orange-50 text-[#FF6325]"
        />
        <KpiCard
          label="Access Updates"
          value={stats?.accessUpdates ?? 0}
          prev={stats?.previous?.accessUpdates}
          active={quickFilter === 'ACCESS_UPDATES'}
          onClick={() => {
            setQuickFilter(quickFilter === 'ACCESS_UPDATES' ? 'ALL' : 'ACCESS_UPDATES');
            setPage(1);
          }}
          icon={KeyRound}
          iconBg="bg-purple-50 text-purple-600"
        />
      </div>

      {/* UNIFIED FILTER + RESULTS CARD */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Filter Bar & View Switcher */}
        <div className="border-b border-slate-100 p-3.5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search admin, email, action, target, or event ID..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-[#0A3161] outline-none focus:border-[#FF6325] focus:bg-white"
                />
              </div>

              <select
                value={department}
                onChange={(e) => {
                  setDepartment(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161]"
              >
                <option value="ALL">All Departments</option>
                {options?.departments.map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>

              <select
                value={moduleFilter}
                onChange={(e) => {
                  setModuleFilter(e.target.value);
                  setActionFilter('ALL');
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161]"
              >
                <option value="ALL">All Modules</option>
                {options?.modules.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161]"
              >
                <option value="ALL">All Actions</option>
                {options?.actions
                  .filter((a) => moduleFilter === 'ALL' || a.module === moduleFilter)
                  .map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.title}
                    </option>
                  ))}
              </select>

              <select
                value={resultFilter}
                onChange={(e) => {
                  setResultFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161]"
              >
                <option value="ALL">All Results</option>
                <option value="SUCCESS">Success</option>
                <option value="FAILED">Failed</option>
                <option value="DENIED">Denied</option>
                <option value="UNKNOWN">Unknown</option>
              </select>

              <button
                type="button"
                onClick={() => setMoreFiltersOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-semibold cursor-pointer ${
                  moreFilterCount > 0
                    ? 'border-[#FF6325] bg-[#FFF5F0] text-[#FF6325]'
                    : 'border-slate-200 bg-white text-[#0A3161] hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                More Filters
                {moreFilterCount > 0 && (
                  <span className="rounded-full bg-[#FF6325] px-1.5 text-[10px] text-white">
                    {moreFilterCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear
              </button>
            </div>

            {/* View Switcher */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 font-semibold">
              <button
                type="button"
                onClick={() => setView('table')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 cursor-pointer ${
                  view === 'table'
                    ? 'bg-white text-[#0A3161] shadow-2xs'
                    : 'text-slate-500 hover:text-[#0A3161]'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" /> Table
              </button>
              <button
                type="button"
                onClick={() => setView('timeline')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 cursor-pointer ${
                  view === 'timeline'
                    ? 'bg-white text-[#0A3161] shadow-2xs'
                    : 'text-slate-500 hover:text-[#0A3161]'
                }`}
              >
                <ListTree className="h-3.5 w-3.5" /> Timeline
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-10 text-center text-xs text-rose-600 space-y-2">
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-xl border border-rose-200 px-3 py-1.5 font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No activity logs match your selected filters.
          </div>
        ) : view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time (IST)</th>
                  <th className="px-4 py-3">Performed By</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Module</th>
                  <th className="px-4 py-3">Affected Resource</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setDrawerItem(row)}
                    className="hover:bg-[#FFF5F0]/50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {formatIST(row.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-[#0A3161]">
                          {row.actorName
                            .split(' ')
                            .map((s) => s[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#0A3161] truncate">{row.actorName}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {row.actorRole ? formatReadableRole(row.actorRole) : 'System'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A3161]">{row.actionTitle}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-slate-600">
                        <ModuleIcon module={row.module} />
                        {row.moduleLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.targetLabel ||
                        (row.targetId ? `${row.targetType} (${row.targetId.slice(0, 8)})` : row.targetType)}
                    </td>
                    <td className="px-4 py-3">
                      <ResultBadge result={row.result} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <ChevronRight className="inline h-4 w-4 text-slate-400" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* TIMELINE VIEW */
          <div className="grid grid-cols-1 lg:grid-cols-[42fr_58fr] divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-4 max-h-[640px] overflow-y-auto space-y-5">
              {groupedTimeline.map((grp) => (
                <div key={grp.label} className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {grp.label}
                  </h3>
                  <div className="relative pl-5 space-y-2.5 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
                    {grp.items.map((item) => {
                      const active = selectedTimelineItem?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSelectedTimelineItem(item);
                            if (window.innerWidth < 1024) {
                              setDrawerItem(item);
                            }
                          }}
                          className={`relative w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                            active
                              ? 'border-[#FF6325] bg-[#FFF5F0]'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`absolute -left-[17px] top-4 h-2.5 w-2.5 rounded-full border-2 border-white ${
                              active ? 'bg-[#FF6325]' : 'bg-[#0A3161]'
                            }`}
                          />
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#0A3161]">{item.actionTitle}</p>
                            <ResultBadge result={item.result} />
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {item.actorName} • {item.targetLabel || item.targetType}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {formatIST(item.createdAt)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden lg:block p-5 max-h-[640px] overflow-y-auto bg-[#F8FAFC]">
              {selectedTimelineItem ? (
                <ActivityDetailsContent
                  item={selectedTimelineItem}
                  onSelectRelated={handleSelectRelated}
                />
              ) : (
                <p className="text-xs text-slate-500 text-center py-12">
                  Select an event from the timeline to view details.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-[#0A3161]">{startIndex}–{endIndex}</strong> of{' '}
              <strong className="text-[#0A3161]">{total}</strong> events
            </span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[#0A3161]"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span>
              Page <strong className="text-[#0A3161]">{page}</strong> of{' '}
              <strong className="text-[#0A3161]">{totalPages}</strong>
            </span>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* More Filters Drawer */}
      {moreFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/35"
          onClick={() => setMoreFiltersOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full sm:w-[400px] flex-col bg-white shadow-2xl border-l border-slate-200 p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#0A3161]">More Filters</h3>
              <button
                type="button"
                onClick={() => setMoreFiltersOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3.5">
              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">Admin Role</label>
                <select
                  value={roleFilter}
                  onChange={(e) => {
                    setRoleFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="ALL">All Roles</option>
                  {options?.roles.map((r) => (
                    <option key={r.code} value={r.code}>
                      {formatReadableRole(r.code, r.name)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">Specific Admin</label>
                <select
                  value={adminIdFilter}
                  onChange={(e) => {
                    setAdminIdFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="ALL">All Admins</option>
                  {options?.admins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">Severity</label>
                <select
                  value={severityFilter}
                  onChange={(e) => {
                    setSeverityFilter(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="ALL">All Severities</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">IP Address</label>
                <input
                  type="text"
                  value={ipFilter}
                  onChange={(e) => {
                    setIpFilter(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 127.0.0.1"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">
                  Custom Start (IST)
                </label>
                <input
                  type="datetime-local"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">
                  Custom End (IST)
                </label>
                <input
                  type="datetime-local"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMoreFiltersOpen(false)}
                className="rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Drawer */}
      {drawerItem && (
        <ActivityDetailsDrawer
          item={drawerItem}
          onClose={() => setDrawerItem(null)}
          onSelectRelated={handleSelectRelated}
        />
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  prev,
  active,
  onClick,
  icon: Icon,
  iconBg,
}: {
  label: string;
  value: number;
  prev?: number;
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-2xl border bg-white p-4 flex items-center justify-between gap-3 transition-all cursor-pointer ${
        active
          ? 'border-[#FF6325] ring-2 ring-[#FF6325]/15'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xl font-bold text-[#0A3161] leading-tight">{value}</p>
          <p className="text-xs text-slate-500">{label}</p>
        </div>
      </div>
      {prev !== undefined && (
        <span className="text-[11px] font-medium text-slate-400">prev: {prev}</span>
      )}
    </button>
  );
}

