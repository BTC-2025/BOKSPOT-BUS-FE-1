'use client';

import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieIcon } from 'lucide-react';
import { BookingStatusResponse, formatNumberIn } from './dashboardTypes';

interface BookingStatusChartProps {
  data: BookingStatusResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  COMPLETED: '#10B981',
  CONFIRMED: '#0A3161',
  PENDING: '#F59E0B',
  CANCELLED: '#EF4444',
  CHECKED_IN: '#0EA5E9',
  REFUNDED: '#8B5CF6',
  NO_SHOW: '#64748B',
};

function formatStatusLabel(status: string): string {
  return status
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function BookingStatusChart({
  data,
  loading,
  error,
  onRetry,
}: BookingStatusChartProps) {
  const nonZero = (data?.breakdown || []).filter((b) => b.count > 0);

  return (
    <section className="h-full rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between gap-3">
      <h2 className="text-sm font-bold text-[#0A3161]">Booking Status</h2>

      {error ? (
        <div className="flex flex-1 min-h-[140px] flex-col items-center justify-center gap-2 text-xs">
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
        <div className="flex-1 min-h-[140px] w-full rounded-xl bg-slate-100/80 animate-pulse" />
      ) : data.total === 0 ? (
        <div className="flex flex-1 min-h-[120px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-3 text-center">
          <PieIcon className="h-5 w-5 text-[#0A3161]/30" />
          <p className="text-xs font-semibold text-[#0A3161]">No bookings recorded</p>
        </div>
      ) : (
        <div className="relative h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={nonZero}
                dataKey="count"
                nameKey="status"
                innerRadius={44}
                outerRadius={66}
                paddingAngle={2}
              >
                {nonZero.map((entry) => (
                  <Cell
                    key={entry.status}
                    fill={STATUS_COLORS[entry.status] || '#94A3B8'}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(val, name) => [
                  formatNumberIn(Number(val || 0)),
                  formatStatusLabel(String(name)),
                ]}
                contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold text-[#0A3161]">
              {formatNumberIn(data.total)}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Total
            </span>
          </div>
        </div>
      )}

      {data && (
        <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
          {data.breakdown.map((item) => (
            <div key={item.status} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-[#0A3161]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: STATUS_COLORS[item.status] || '#94A3B8' }}
                />
                {formatStatusLabel(item.status)}
              </span>
              <span className="font-semibold text-[#0A3161]">
                {formatNumberIn(item.count)}{' '}
                <span className="text-slate-400 font-normal">({item.percentage}%)</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
