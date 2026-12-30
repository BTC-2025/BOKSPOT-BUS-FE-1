'use client';

import React from 'react';
import { Calendar, Filter, MapPin, RefreshCw } from 'lucide-react';
import {
  DashboardDatePreset,
  DashboardFilterOptions,
  DashboardFilterState,
  formatIstDateTime,
} from './dashboardTypes';

interface DashboardFiltersProps {
  filters: DashboardFilterState;
  options: DashboardFilterOptions;
  lastUpdated: string | null;
  refreshing: boolean;
  onChange: (next: DashboardFilterState) => void;
  onRefresh: () => void;
}

const DATE_PRESETS: Array<{ value: DashboardDatePreset; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'custom', label: 'Custom Date Range' },
];

export default function DashboardFilters({
  filters,
  options,
  lastUpdated,
  refreshing,
  onChange,
  onRefresh,
}: DashboardFiltersProps) {
  return (
    <section className="space-y-2.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-lg font-bold tracking-tight text-[#0A3161]">
            Platform Overview
          </h1>
          {lastUpdated && (
            <span className="text-[11px] font-medium text-slate-500">
              Updated {formatIstDateTime(lastUpdated)} IST
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <MapPin className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#0A3161]/60" />
            <select
              aria-label="Filter by city"
              value={filters.city}
              onChange={(e) => onChange({ ...filters, city: e.target.value })}
              className="h-8 rounded-xl border border-slate-200 bg-white pl-7 pr-6 text-xs font-semibold text-[#0A3161] outline-none focus:border-[#FF6325] cursor-pointer shadow-2xs"
            >
              <option value="">All Cities</option>
              {options.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#0A3161]/60" />
            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => onChange({ ...filters, category: e.target.value })}
              className="h-8 max-w-[175px] rounded-xl border border-slate-200 bg-white pl-7 pr-6 text-xs font-semibold text-[#0A3161] outline-none focus:border-[#FF6325] cursor-pointer shadow-2xs"
            >
              <option value="">All Categories</option>
              {options.categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#FF6325]" />
            <select
              aria-label="Select date range"
              value={filters.preset}
              onChange={(e) =>
                onChange({ ...filters, preset: e.target.value as DashboardDatePreset })
              }
              className="h-8 rounded-xl border border-slate-200 bg-white pl-7 pr-6 text-xs font-semibold text-[#0A3161] outline-none focus:border-[#FF6325] cursor-pointer shadow-2xs"
            >
              {DATE_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0A3161] hover:border-[#FF6325] hover:text-[#FF6325] transition-colors disabled:opacity-60 cursor-pointer shadow-2xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-[#FF6325]' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {filters.preset === 'custom' && (
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="font-semibold text-slate-500">Custom Range:</span>
          <input
            type="date"
            aria-label="Start date"
            value={filters.startDate}
            onChange={(e) => onChange({ ...filters, startDate: e.target.value })}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#0A3161] outline-none focus:border-[#FF6325]"
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            aria-label="End date"
            value={filters.endDate}
            onChange={(e) => onChange({ ...filters, endDate: e.target.value })}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#0A3161] outline-none focus:border-[#FF6325]"
          />
        </div>
      )}
    </section>
  );
}
