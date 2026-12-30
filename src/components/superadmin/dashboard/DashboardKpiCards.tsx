'use client';

import React from 'react';
import Link from 'next/link';
import {
  Building2,
  CalendarCheck,
  IndianRupee,
  LifeBuoy,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { DashboardOverviewResponse, formatInr, formatNumberIn } from './dashboardTypes';

interface DashboardKpiCardsProps {
  data: DashboardOverviewResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export default function DashboardKpiCards({
  data,
  loading,
  error,
  onRetry,
}: DashboardKpiCardsProps) {
  if (error) {
    return (
      <div className="rounded-[14px] border border-rose-200 bg-white p-3.5 text-xs flex items-center justify-between gap-3">
        <span className="font-semibold text-rose-700">{error}</span>
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg bg-[#0A3161] px-3 py-1.5 font-semibold text-white hover:bg-[#FF6325] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="min-h-[124px] rounded-[14px] border border-slate-200/90 bg-white p-3.5 shadow-xs animate-pulse space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-20 rounded bg-slate-200" />
              <div className="h-8 w-8 rounded-xl bg-slate-100" />
            </div>
            <div className="h-7 w-20 rounded bg-slate-200" />
            <div className="h-3 w-24 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  const { kpis } = data;

  const cards = [
    {
      id: 'customers',
      label: 'Total Customers',
      value: formatNumberIn(kpis.totalCustomers.value),
      isUnavailable: false,
      subtext: `+${formatNumberIn(kpis.totalCustomers.periodCount)} in period`,
      growthPct: kpis.totalCustomers.growthPct,
      icon: Users,
      iconClass: 'bg-sky-50 text-[#0A3161]',
      href: '/superadmin/users',
    },
    {
      id: 'businesses',
      label: 'Total Businesses',
      value: formatNumberIn(kpis.totalBusinesses.value),
      isUnavailable: false,
      subtext: `+${formatNumberIn(kpis.totalBusinesses.periodCount)} in period`,
      growthPct: kpis.totalBusinesses.growthPct,
      icon: Building2,
      iconClass: 'bg-indigo-50 text-indigo-700',
      href: null,
    },
    {
      id: 'bookings',
      label: 'Total Bookings',
      value: formatNumberIn(kpis.totalBookings.value),
      isUnavailable: false,
      subtext: `Prev: ${formatNumberIn(kpis.totalBookings.previousValue)}`,
      growthPct: kpis.totalBookings.growthPct,
      icon: CalendarCheck,
      iconClass: 'bg-[#FFF5F0] text-[#FF6325]',
      href: null,
    },
    {
      id: 'gmv',
      label: 'Gross Booking Value',
      value: formatInr(kpis.gmv.value),
      isUnavailable: false,
      subtext: `Prev: ${formatInr(kpis.gmv.previousValue)}`,
      growthPct: kpis.gmv.growthPct,
      icon: IndianRupee,
      iconClass: 'bg-emerald-50 text-emerald-700',
      href: null,
    },
    {
      id: 'earnings',
      label: 'Platform Earnings',
      value: kpis.platformEarnings.integrated
        ? formatInr(kpis.platformEarnings.value)
        : 'Not configured',
      isUnavailable: !kpis.platformEarnings.integrated,
      subtext: kpis.platformEarnings.integrated
        ? `Prev: ${formatInr(kpis.platformEarnings.previousValue)}`
        : 'Unavailable',
      growthPct: kpis.platformEarnings.growthPct,
      icon: Wallet,
      iconClass: 'bg-amber-50 text-amber-700',
      href: null,
    },
    {
      id: 'tickets',
      label: 'Open Support Tickets',
      value: formatNumberIn(kpis.openTickets.value),
      isUnavailable: false,
      subtext: `${formatNumberIn(kpis.openTickets.periodCount)} created in period`,
      growthPct: kpis.openTickets.growthPct,
      icon: LifeBuoy,
      iconClass: 'bg-rose-50 text-rose-600',
      href: '/superadmin/tickets',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const hasGrowth = card.growthPct !== null && card.growthPct !== undefined;
        const isPositive = (card.growthPct || 0) >= 0;

        const inner = (
          <div className="min-h-[124px] h-full rounded-[14px] border border-slate-200/90 bg-white p-3.5 shadow-xs transition-all hover:border-[#FF6325]/40 flex flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500 leading-tight">
                {card.label}
              </span>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.iconClass}`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.85} />
              </span>
            </div>

            <div
              className={
                card.isUnavailable
                  ? 'text-sm font-bold text-slate-500'
                  : 'text-2xl font-bold tracking-tight text-[#0A3161]'
              }
            >
              {card.value}
            </div>

            <div className="flex items-center justify-between gap-1.5 text-[11px]">
              <span className="truncate text-slate-500">{card.subtext}</span>
              {hasGrowth && (
                <span
                  className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isPositive
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {isPositive ? (
                    <TrendingUp className="h-2.5 w-2.5" />
                  ) : (
                    <TrendingDown className="h-2.5 w-2.5" />
                  )}
                  {isPositive ? '+' : ''}
                  {card.growthPct}%
                </span>
              )}
            </div>
          </div>
        );

        return card.href ? (
          <Link
            key={card.id}
            href={card.href}
            className="block rounded-[14px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6325]"
          >
            {inner}
          </Link>
        ) : (
          <div key={card.id}>{inner}</div>
        );
      })}
    </div>
  );
}
