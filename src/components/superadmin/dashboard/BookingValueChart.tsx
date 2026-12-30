'use client';

import React from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import {
  BookingTrendsResponse,
  formatInr,
  formatIstShortDate,
} from './dashboardTypes';

interface BookingValueChartProps {
  data: BookingTrendsResponse | null;
  metric: 'gmv' | 'earnings' | 'refunds';
  loading: boolean;
  error: string | null;
  onMetricChange: (metric: 'gmv' | 'earnings' | 'refunds') => void;
  onRetry: () => void;
}

const EMPTY_MESSAGES: Record<'gmv' | 'earnings' | 'refunds', string> = {
  gmv: 'No booking value recorded for this period.',
  earnings: 'Platform earnings tracking is not configured.',
  refunds: 'No refunds processed for this period.',
};

export default function BookingValueChart({
  data,
  metric,
  loading,
  error,
  onMetricChange,
  onRetry,
}: BookingValueChartProps) {
  const hasValues = Boolean(
    data?.integrated && data?.points?.some((p) => p.current > 0 || p.previous > 0),
  );

  return (
    <section className="h-full rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#0A3161]">Booking Value Analytics</h2>

        <select
          aria-label="Select chart metric"
          value={metric}
          onChange={(e) => onMetricChange(e.target.value as 'gmv' | 'earnings' | 'refunds')}
          className="h-7 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-[11px] font-semibold text-[#0A3161] outline-none focus:border-[#FF6325] cursor-pointer"
        >
          <option value="gmv">Gross Booking Value</option>
          <option value="earnings">Platform Earnings</option>
          <option value="refunds">Refunds</option>
        </select>
      </div>

      {error ? (
        <div className="flex flex-1 min-h-[180px] flex-col items-center justify-center gap-2 text-xs">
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
        <div className="flex-1 min-h-[180px] w-full rounded-xl bg-slate-100/80 animate-pulse" />
      ) : !hasValues ? (
        <div className="flex flex-1 min-h-[180px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 text-center">
          <TrendingUp className="h-6 w-6 text-[#0A3161]/30" />
          <p className="text-xs font-semibold text-[#0A3161]">
            {EMPTY_MESSAGES[metric]}
          </p>
        </div>
      ) : (
        <>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.points} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="bokspotOrangeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF6325" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#FF6325" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={formatIstShortDate}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatInr(Number(v))}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                />
                <Tooltip
                  formatter={(val, name) => [
                    formatInr(Number(val || 0)),
                    name === 'current' ? 'Current Period' : 'Previous Period',
                  ]}
                  labelFormatter={(label) => formatIstShortDate(String(label))}
                  contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }}
                />
                <Area
                  type="monotone"
                  dataKey="current"
                  stroke="#FF6325"
                  strokeWidth={2.5}
                  fill="url(#bokspotOrangeFill)"
                />
                <Line
                  type="monotone"
                  dataKey="previous"
                  stroke="#0A3161"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center gap-4 border-t border-slate-100 pt-2 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 bg-[#FF6325]" /> Current Period
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-4 border-t-2 border-dashed border-[#0A3161]" /> Previous Period
            </span>
          </div>
        </>
      )}
    </section>
  );
}
