'use client';

import React from 'react';
import { CalendarCheck } from 'lucide-react';
import {
  formatInr,
  formatIstDateTime,
  RecentBookingsResponse,
} from './dashboardTypes';

interface RecentBookingsProps {
  data: RecentBookingsResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const STATUS_BADGE: Record<string, string> = {
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONFIRMED: 'bg-sky-50 text-[#0A3161] border-sky-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  REFUNDED: 'bg-purple-50 text-purple-700 border-purple-200',
  CHECKED_IN: 'bg-teal-50 text-teal-700 border-teal-200',
};

export default function RecentBookings({
  data,
  loading,
  error,
  onRetry,
}: RecentBookingsProps) {
  return (
    <section className="h-full rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#0A3161]">Recent Bookings</h2>
        {data && data.items.length > 0 && (
          <span className="text-[11px] font-medium text-slate-400">Latest 5</span>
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
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-9 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <div className="flex flex-1 min-h-[120px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-6 px-4 text-center">
          <CalendarCheck className="h-5 w-5 text-[#0A3161]/30" />
          <p className="text-xs font-semibold text-[#0A3161]">No bookings in selected period</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-2 pr-3">Booking ID</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Business</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3 text-right">Amount</th>
                <th className="py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2 pr-3 font-mono font-semibold text-[#0A3161] whitespace-nowrap">
                    {row.bookingReference}
                  </td>
                  <td className="py-2 pr-3 font-medium text-[#0A3161] whitespace-nowrap">
                    {row.customerName}
                  </td>
                  <td className="py-2 pr-3 text-slate-600 whitespace-nowrap">
                    {row.businessName}
                  </td>
                  <td className="py-2 pr-3 text-slate-500 whitespace-nowrap">
                    {row.categoryName}
                  </td>
                  <td className="py-2 pr-3 text-slate-500 whitespace-nowrap">
                    {formatIstDateTime(row.bookingDate)}
                  </td>
                  <td className="py-2 pr-3 text-right font-semibold text-[#0A3161] whitespace-nowrap">
                    {formatInr(row.amount)}
                  </td>
                  <td className="py-2 text-right whitespace-nowrap">
                    <span
                      className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        STATUS_BADGE[row.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {row.status}
                    </span>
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
