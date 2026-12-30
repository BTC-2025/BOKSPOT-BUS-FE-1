'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, ShieldAlert } from 'lucide-react';
import { AlertsResponse } from './dashboardTypes';

interface SystemAlertsProps {
  data: AlertsResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getConciseMessage(alertId: string, fallback: string): string {
  if (alertId === 'redis-down') {
    return 'Background job queues and distributed slot locking are currently unavailable.';
  }
  if (alertId === 'db-down') {
    return 'Primary database connectivity check failed.';
  }
  return fallback;
}

export default function SystemAlerts({
  data,
  loading,
  error,
  onRetry,
}: SystemAlertsProps) {
  const [showTech, setShowTech] = useState(false);

  return (
    <section className="rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-bold text-[#0A3161]">System Alerts</h2>
          {data && (
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                data.health.status === 'online'
                  ? 'bg-emerald-50 text-emerald-700'
                  : data.health.status === 'degraded'
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-rose-50 text-rose-700'
              }`}
            >
              {data.health.status}
            </span>
          )}
        </div>

        {data && (
          <button
            type="button"
            onClick={() => setShowTech((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#0A3161] cursor-pointer"
          >
            <span>Technical details</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showTech ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {error ? (
        <div className="flex items-center justify-between gap-3 py-2 text-xs">
          <span className="font-semibold text-rose-600">{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-[#0A3161] px-3 py-1 font-semibold text-white cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : loading || !data ? (
        <div className="h-12 rounded-xl bg-slate-100 animate-pulse" />
      ) : data.alerts.length === 0 ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/40 px-3.5 py-2.5 text-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span className="font-semibold text-[#0A3161]">
            All core services are operational with zero failed payments in the last 24 hours.
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.alerts.map((alert) => {
            const isCrit = alert.severity === 'critical';
            return (
              <div
                key={alert.id}
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 ${
                  isCrit
                    ? 'border-rose-200 bg-rose-50/60'
                    : 'border-amber-200 bg-amber-50/60'
                }`}
              >
                {isCrit ? (
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0A3161]">{alert.title}</span>
                    <span className="rounded bg-white/80 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500 border border-slate-200">
                      {alert.source}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {getConciseMessage(alert.id, alert.message)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showTech && data && (
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-[11px] text-slate-600 flex flex-wrap gap-x-6 gap-y-1">
          <span>
            <strong className="text-[#0A3161]">Database:</strong> {data.health.database.toUpperCase()}
            {data.health.dbLatencyMs !== null ? ` (${data.health.dbLatencyMs}ms)` : ''}
          </span>
          <span>
            <strong className="text-[#0A3161]">Redis:</strong> {data.health.redis.toUpperCase()} (127.0.0.1:6379)
          </span>
          <span>
            <strong className="text-[#0A3161]">Failed Payments (24h):</strong> {data.failedPayments24h}
          </span>
          <span>
            <strong className="text-[#0A3161]">Uptime:</strong> {data.health.uptimeSeconds}s
          </span>
        </div>
      )}
    </section>
  );
}
