'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  KeyRound,
  Lock,
  Mail,
  Shield,
  Terminal,
  UserCheck,
  X,
} from 'lucide-react';
import { formatIST, formatReadableRole } from '../admins/adminAccountTypes';
import { activityApi, ActivityLogItem, AuditOutcome } from './activityTypes';

export function ResultBadge({ result }: { result: AuditOutcome }) {
  const map: Record<AuditOutcome, { cls: string; label: string }> = {
    SUCCESS: { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', label: 'Success' },
    FAILED: { cls: 'bg-rose-50 text-rose-700 border-rose-200', label: 'Failed' },
    DENIED: { cls: 'bg-orange-50 text-[#FF6325] border-orange-200', label: 'Denied' },
    UNKNOWN: { cls: 'bg-slate-100 text-slate-600 border-slate-200', label: 'Unknown' },
  };
  const s = map[result] || map.UNKNOWN;
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${s.cls}`}>
      {s.label}
    </span>
  );
}

export function ModuleIcon({ module }: { module: string }) {
  const cls = 'h-3.5 w-3.5';
  switch (module) {
    case 'AUTHENTICATION':
      return <Lock className={cls} />;
    case 'ADMIN_MANAGEMENT':
      return <UserCheck className={cls} />;
    case 'DEPARTMENTS':
      return <Building2 className={cls} />;
    case 'ROLES_PERMISSIONS':
      return <Shield className={cls} />;
    case 'INVITATIONS':
      return <Mail className={cls} />;
    case 'ACCESS_MANAGEMENT':
      return <KeyRound className={cls} />;
    default:
      return <Activity className={cls} />;
  }
}

export function ActivityDetailsContent({
  item,
  onSelectRelated,
}: {
  item: ActivityLogItem;
  onSelectRelated: (id: string) => void;
}) {
  const [techOpen, setTechOpen] = useState(false);
  const [related, setRelated] = useState<ActivityLogItem[]>([]);
  const [loadingRelated, setLoadingRelated] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    setTechOpen(false);
    setCopiedId(false);
    if (!item.targetId) {
      setRelated([]);
      return;
    }
    setLoadingRelated(true);
    activityApi
      .related(item.id)
      .then((res) => setRelated(res || []))
      .catch(() => setRelated([]))
      .finally(() => setLoadingRelated(false));
  }, [item.id, item.targetId]);

  return (
    <div className="space-y-5 text-xs">
      {/* Event ID Quick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-semibold text-slate-400">Event ID:</span>
          <span className="font-mono text-[11px] text-[#0A3161] truncate">{item.id}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(item.id);
            setCopiedId(true);
            setTimeout(() => setCopiedId(false), 1800);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
        >
          {copiedId ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
          {copiedId ? 'Copied' : 'Copy'}
        </button>
      </div>

      {/* SECTION A – Event Information */}
      <div className="space-y-2">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Event Information
        </h4>
        <div className="rounded-xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InfoItem
            label="Performed By"
            value={
              item.actorEmail ? `${item.actorName} (${item.actorEmail})` : item.actorName || 'System'
            }
          />
          <InfoItem
            label="Role at Event Time"
            value={item.actorRole ? formatReadableRole(item.actorRole) : 'Not recorded'}
          />
          <InfoItem
            label="Department at Event Time"
            value={item.actorDepartment || 'Not recorded'}
          />
          <InfoItem label="Module" value={item.moduleLabel} />
          <InfoItem label="Action" value={item.actionTitle} />
          <InfoItem label="Timestamp (IST)" value={formatIST(item.createdAt)} />
          <InfoItem
            label="Affected Resource"
            value={
              item.targetLabel
                ? `${item.targetType}: ${item.targetLabel}`
                : item.targetId
                  ? `${item.targetType} (${item.targetId.slice(0, 8)}...)`
                  : item.targetType
            }
          />
          <InfoItem label="Severity" value={item.severity} />
        </div>
      </div>

      {/* SECTION B – Before and After Changes */}
      <div className="space-y-2">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Before &amp; After Changes
        </h4>
        {item.diffItems && item.diffItems.length > 0 ? (
          <div className="space-y-2">
            {item.diffItems.map((diff, idx) => (
              <div
                key={`${diff.field}-${idx}`}
                className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0A3161]">{diff.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      diff.changeType === 'ADDED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : diff.changeType === 'REMOVED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-orange-50 text-[#FF6325]'
                    }`}
                  >
                    {diff.changeType}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  {diff.before && (
                    <span className="rounded-lg bg-rose-50 border border-rose-200 px-2 py-0.5 text-rose-800">
                      {diff.before}
                    </span>
                  )}
                  {diff.before && diff.after && (
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  )}
                  {diff.after && (
                    <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-emerald-800">
                      {diff.after}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : item.changes && Object.keys(item.changes).length > 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5">
            {Object.entries(item.changes).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 text-[11px] border-b border-slate-50 pb-1 last:border-0">
                <span className="text-slate-500 font-medium">{k}</span>
                <span className="font-semibold text-[#0A3161] text-right break-all">
                  {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-3.5 text-slate-500">
            No field-level changes recorded for this event.
          </div>
        )}
      </div>

      {/* SECTION C – Reason */}
      <div className="space-y-2">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Reason</h4>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-[#0A3161]">
          {item.reason || <span className="text-slate-400">Not recorded</span>}
        </div>
      </div>

      {/* SECTION D – Technical Information (Expandable) */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setTechOpen((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-2.5 text-left font-bold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-slate-500" />
            Technical Information
          </span>
          {techOpen ? (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
        </button>
        {techOpen && (
          <div className="border-t border-slate-100 p-4 grid grid-cols-2 gap-3 text-[11px]">
            <InfoItem label="IP Address" value={item.ipAddress || 'Not recorded'} />
            <InfoItem label="Device" value={item.techInfo.device} />
            <InfoItem label="Browser" value={item.techInfo.browser} />
            <InfoItem label="Operating System" value={item.techInfo.os} />
            <InfoItem label="Request ID" value={item.requestId || 'Not recorded'} />
            <InfoItem label="Resource ID" value={item.targetId || 'Not recorded'} />
          </div>
        )}
      </div>

      {/* SECTION E – Related Activity */}
      <div className="space-y-2">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Related Activity
        </h4>
        {loadingRelated ? (
          <p className="text-slate-400">Loading related events...</p>
        ) : related.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-3.5 text-slate-500">
            No other events recorded for this resource.
          </div>
        ) : (
          <div className="space-y-1.5">
            {related.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectRelated(rel.id)}
                className="w-full text-left rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2 hover:border-[#FF6325] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#0A3161] truncate">{rel.actionTitle}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {rel.actorName} • {formatIST(rel.createdAt)}
                  </p>
                </div>
                <ResultBadge result={rel.result} />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ActivityDetailsDrawer({
  item,
  onClose,
  onSelectRelated,
}: {
  item: ActivityLogItem;
  onClose: () => void;
  onSelectRelated: (id: string) => void;
}) {
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full sm:w-[600px] flex-col bg-[#F8FAFC] shadow-2xl border-l border-slate-200"
      >
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF5F0] text-[#FF6325]">
              <ModuleIcon module={item.module} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#0A3161] truncate">{item.actionTitle}</h2>
                <ResultBadge result={item.result} />
              </div>
              <p className="text-xs text-slate-500">{item.moduleLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <ActivityDetailsContent item={item} onSelectRelated={onSelectRelated} />
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400 font-medium">{label}</p>
      <p className="font-semibold text-[#0A3161] mt-0.5 break-words">{value}</p>
    </div>
  );
}

