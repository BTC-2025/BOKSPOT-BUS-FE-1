'use client';

import React from 'react';
import Link from 'next/link';
import { Activity } from 'lucide-react';
import { ActivityResponse } from './dashboardTypes';

interface RecentActivityProps {
  data: ActivityResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getActorInitials(description: string): string {
  const actor = description.split(' ')[0] || 'SA';
  const clean = actor.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
  return (clean.slice(0, 2) || 'SA').toUpperCase();
}

function formatRelative(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export default function RecentActivity({
  data,
  loading,
  error,
  onRetry,
}: RecentActivityProps) {
  const visibleItems = (data?.items || []).slice(0, 5);

  return (
    <section className="h-full rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-[#0A3161]">Recent Platform Activity</h2>
        <Link
          href="/superadmin/activity-logs"
          className="text-xs font-semibold text-[#FF6325] hover:underline"
        >
          View Audit Logs
        </Link>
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
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-9 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="flex flex-1 min-h-[120px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-6 px-4 text-center">
          <Activity className="h-5 w-5 text-[#0A3161]/30" />
          <p className="text-xs font-semibold text-[#0A3161]">No platform activity recorded</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {visibleItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0A3161] text-[10px] font-bold text-white">
                  {getActorInitials(item.description)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[#0A3161]">
                    {item.description}
                  </p>
                  {item.actorRole && (
                    <span className="text-[10px] font-semibold text-slate-400">
                      {item.actorRole}
                    </span>
                  )}
                </div>
              </div>
              <span className="shrink-0 text-[10px] font-semibold text-slate-400 whitespace-nowrap">
                {formatRelative(item.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
