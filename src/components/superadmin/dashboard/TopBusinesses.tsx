'use client';

import React from 'react';
import { Building2, Star } from 'lucide-react';
import { formatInr, formatNumberIn, TopBusinessesResponse } from './dashboardTypes';

interface TopBusinessesProps {
  data: TopBusinessesResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

export default function TopBusinesses({
  data,
  loading,
  error,
  onRetry,
}: TopBusinessesProps) {
  return (
    <section className="h-full rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col gap-3">
      <h2 className="text-sm font-bold text-[#0A3161]">Top Performing Businesses</h2>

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
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="flex flex-1 min-h-[120px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-6 px-4 text-center">
          <Building2 className="h-5 w-5 text-[#0A3161]/30" />
          <p className="text-xs font-semibold text-[#0A3161]">No business booking activity</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-3">Business</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">City</th>
                <th className="py-2 pr-3 text-right">Bookings</th>
                <th className="py-2 pr-3 text-right">GMV</th>
                <th className="py-2 text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((b) => (
                <tr key={b.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2 pr-3 font-semibold text-[#0A3161] whitespace-nowrap">
                    {b.name}
                  </td>
                  <td className="py-2 pr-3 text-slate-600 whitespace-nowrap">{b.category}</td>
                  <td className="py-2 pr-3 text-slate-500 whitespace-nowrap">{b.city}</td>
                  <td className="py-2 pr-3 text-right font-semibold text-[#0A3161]">
                    {formatNumberIn(b.totalBookings)}
                  </td>
                  <td className="py-2 pr-3 text-right font-semibold text-[#FF6325]">
                    {formatInr(b.gmv)}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">
                    {b.rating !== null ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0A3161]">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {b.rating}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
