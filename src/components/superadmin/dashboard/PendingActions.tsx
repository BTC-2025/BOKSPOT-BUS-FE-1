'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Building2,
  ChevronRight,
  ClipboardCheck,
  MessageSquareWarning,
  RotateCcw,
  Scale,
} from 'lucide-react';
import { formatNumberIn, PendingActionsResponse } from './dashboardTypes';

interface PendingActionsProps {
  data: PendingActionsResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const ACTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'business-verification': Building2,
  'listing-reviews': ClipboardCheck,
  'refund-requests': RotateCcw,
  'customer-complaints': MessageSquareWarning,
  disputes: Scale,
};

export default function PendingActions({
  data,
  loading,
  error,
  onRetry,
}: PendingActionsProps) {
  return (
    <section className="h-full rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col gap-3">
      <h2 className="text-sm font-bold text-[#0A3161]">Pending Actions</h2>

      {error ? (
        <div className="flex flex-1 flex-col items-center justify-center py-6 gap-2 text-xs">
          <p className="font-semibold text-rose-600">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-[#0A3161] px-3 py-1.5 font-semibold text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : loading || !data ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-10 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {data.items.map((item) => {
            const Icon = ACTION_ICONS[item.id] || AlertTriangle;
            const badge =
              item.available && item.count !== null ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    item.count > 0
                      ? 'bg-[#FFF5F0] text-[#FF6325]'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {formatNumberIn(item.count)}
                </span>
              ) : (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                  Coming Soon
                </span>
              );

            const content = (
              <div className="flex items-center justify-between gap-2.5 py-2 px-1.5 rounded-xl transition-colors hover:bg-[#F8FAFC]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F8FAFC] text-[#0A3161] border border-slate-200/70">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate text-xs font-semibold text-[#0A3161]">
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {badge}
                  {item.href && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
                </div>
              </div>
            );

            return item.href ? (
              <Link
                key={item.id}
                href={item.href}
                className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6325] rounded-xl"
              >
                {content}
              </Link>
            ) : (
              <div key={item.id}>{content}</div>
            );
          })}
        </div>
      )}
    </section>
  );
}
