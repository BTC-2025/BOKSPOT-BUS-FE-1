'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Calendar,
  Clock,
  Eye,
  Loader2,
  Lock,
  Mail,
  MapPin,
  RefreshCw,
  Send,
  Shield,
  Tag,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { formatIST, formatReadableRole } from '../admins/adminAccountTypes';
import {
  formatRelativeExpiry,
  invitationApi,
  InvitationDetails,
  InvitationStatusType,
} from './invitationTypes';

export function InvitationStatusBadge({ status }: { status: InvitationStatusType }) {
  const map: Record<InvitationStatusType, { cls: string; dot: string; label: string }> = {
    PENDING: {
      cls: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      label: 'Pending',
    },
    ACCEPTED: {
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'Accepted',
    },
    EXPIRED: {
      cls: 'bg-rose-50 text-rose-700 border-rose-200',
      dot: 'bg-rose-500',
      label: 'Expired',
    },
    REVOKED: {
      cls: 'bg-slate-100 text-slate-600 border-slate-200',
      dot: 'bg-slate-400',
      label: 'Revoked',
    },
  };
  const s = map[status] || map.PENDING;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${s.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export default function InvitationDetailsDrawer({
  invitationId,
  onClose,
  onResend,
  onRevoke,
  onCreateNew,
  onToast,
}: {
  invitationId: string;
  onClose: () => void;
  onResend: (inv: InvitationDetails) => void;
  onRevoke: (inv: InvitationDetails) => void;
  onCreateNew: (inv: InvitationDetails) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const router = useRouter();
  const [details, setDetails] = useState<InvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await invitationApi.details(invitationId);
      setDetails(res);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to load invitation details.');
    } finally {
      setLoading(false);
    }
  }, [invitationId, onToast]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full sm:w-[580px] flex-col bg-white shadow-2xl border-l border-slate-200"
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-20 border-b border-slate-200 bg-white px-6 py-4">
          {loading || !details ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading invitation...
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0A3161] text-base font-bold text-white shrink-0">
                  {details.name
                    .split(' ')
                    .map((s) => s[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-[#0A3161] truncate">{details.name}</h2>
                    <InvitationStatusBadge status={details.status} />
                  </div>
                  <p className="inline-flex items-center gap-1.5 text-xs text-slate-500 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    {details.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        {!loading && details && (
          <div className="flex-1 overflow-y-auto p-6 text-xs space-y-5">
            {/* Status-based Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {details.status === 'PENDING' && (
                <>
                  <button
                    type="button"
                    onClick={() => onResend(details)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3161] px-3.5 py-2 font-semibold text-white hover:bg-[#08264c] cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" /> Resend Invitation
                  </button>
                  <button
                    type="button"
                    onClick={() => onRevoke(details)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Revoke Invitation
                  </button>
                </>
              )}
              {details.status === 'EXPIRED' && (
                <button
                  type="button"
                  onClick={() => onResend(details)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-3.5 py-2 font-semibold text-white hover:bg-[#e5551c] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reinvite with Fresh Token
                </button>
              )}
              {details.status === 'ACCEPTED' && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    router.push(`/superadmin/admins?search=${encodeURIComponent(details.email)}`);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3161] px-3.5 py-2 font-semibold text-white hover:bg-[#08264c] cursor-pointer"
                >
                  View Admin Profile <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {details.status === 'REVOKED' && (
                <button
                  type="button"
                  onClick={() => onCreateNew(details)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-3.5 py-2 font-semibold text-white hover:bg-[#e5551c] cursor-pointer"
                >
                  Create New Invitation
                </button>
              )}
            </div>

            {/* 2x2 Assignment & Scope Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <DetailCard
                icon={Building2}
                label="Department"
                value={details.department ? details.department.name : 'Global Platform'}
              />
              <DetailCard
                icon={Shield}
                label="Assigned Role"
                value={
                  details.role
                    ? formatReadableRole(details.role.code, details.role.name)
                    : 'Unknown'
                }
              />
              <DetailCard
                icon={Tag}
                label="Category Restrictions"
                value={
                  details.categoryScopes.length > 0 ? details.categoryScopes.join(', ') : 'All Categories'
                }
              />
              <DetailCard
                icon={MapPin}
                label="City Restrictions"
                value={details.cityScopes.length > 0 ? details.cityScopes.join(', ') : 'All Cities'}
              />
            </div>

            {/* Effective Permission Preview */}
            <div className="rounded-xl border border-blue-200/80 bg-[#EFF6FF] p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 font-bold text-[#0A3161]">
                <Lock className="h-4 w-4 text-[#1D4ED8]" />
                Effective Permission Preview ({details.effectiveAccess.effectivePermissions.length})
              </div>
              {details.effectiveAccess.effectivePermissions.length === 0 ? (
                <p className="text-[11px] text-slate-500">No active permissions.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {details.effectiveAccess.effectivePermissions.map((p) => (
                    <span
                      key={p.key}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0A3161]"
                    >
                      <Eye className="h-3 w-3 text-slate-400" />
                      {p.label}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Metadata Grid */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] text-slate-400">Invited By</p>
                <p className="font-semibold text-[#0A3161]">
                  {details.invitedBy?.name || details.invitedBy?.email || 'Super Admin'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Created Date</p>
                <p className="font-semibold text-[#0A3161]">{formatIST(details.createdAt)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Expiration Date</p>
                <p className="font-semibold text-[#0A3161]">{formatIST(details.expiresAt)}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Remaining Validity</p>
                <p className="font-semibold text-[#0A3161]">
                  {formatRelativeExpiry(details.expiresAt, details.status)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Resend Count</p>
                <p className="font-semibold text-[#0A3161]">{details.resendCount}</p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Email Delivery</p>
                <p className="font-semibold text-[#0A3161]">
                  {details.emailDeliveryStatus === 'SENT'
                    ? 'Delivered'
                    : details.emailDeliveryStatus === 'FAILED'
                      ? 'Delivery Failed'
                      : 'SMTP Not Configured'}
                </p>
              </div>
            </div>

            {/* Real Event Timeline */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Invitation Timeline
              </h3>
              <div className="space-y-2">
                {details.timeline.map((ev, idx) => (
                  <div
                    key={`${ev.event}-${idx}`}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 rounded-lg bg-slate-100 p-1.5 text-[#0A3161]">
                        <Clock className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <p className="font-semibold text-[#0A3161]">{ev.label}</p>
                        {ev.detail && <p className="text-[11px] text-slate-500">{ev.detail}</p>}
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatIST(ev.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 flex items-center gap-3">
      <Icon className="h-4 w-4 text-slate-500 shrink-0" />
      <div className="min-w-0">
        <p className="text-[11px] text-slate-500">{label}</p>
        <p className="text-xs font-bold text-[#0A3161] truncate">{value}</p>
      </div>
    </div>
  );
}

