'use client';

import React from 'react';
import { FolderTree } from 'lucide-react';
import { formatInr, formatNumberIn, TopCategoriesResponse } from './dashboardTypes';

interface TopCategoriesProps {
  data: TopCategoriesResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export default function TopCategories({
  data,
  loading,
  error,
  onRetry,
}: TopCategoriesProps) {
  return (
    <section className="h-full rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#0A3161]">Top Categories</h2>
        {data && data.items.length > 0 && (
          <span className="text-[11px] font-medium text-slate-400">Top 5</span>
        )}
      </div>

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
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="flex flex-1 min-h-[120px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-6 px-4 text-center">
          <FolderTree className="h-5 w-5 text-[#0A3161]/30" />
          <p className="text-xs font-semibold text-[#0A3161]">No category bookings yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((cat) => (
            <div key={cat.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#0A3161] truncate">
                  {cat.rank}. {cat.name}
                </span>
                <span className="shrink-0 font-semibold text-[#0A3161]">
                  {formatNumberIn(cat.bookings)} ({cat.contributionPct}%) ·{' '}
                  <span className="text-[#FF6325]">{formatInr(cat.revenue)}</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#FF6325] transition-all duration-300"
                  style={{ width: `${Math.max(4, Math.min(100, cat.contributionPct))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
