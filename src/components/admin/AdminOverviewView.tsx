'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  Ticket,
  UserCog,
  Users,
} from 'lucide-react';
import {
  AdminAccountItem,
  adminApi,
  AdminAuditItem,
  AdminPrincipal,
  hasAdminPermission,
} from '@/lib/adminAuth';

interface AdminOverviewViewProps {
  mode: 'superadmin' | 'admin';
  admin: AdminPrincipal;
}

export default function AdminOverviewView({ mode, admin }: AdminOverviewViewProps) {
  const [loading, setLoading] = useState(true);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [globalStats, setGlobalStats] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [merchantsCount, setMerchantsCount] = useState<number>(0);
  const [admins, setAdmins] = useState<AdminAccountItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditItem[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const notices: string[] = [];

    const tasks: Promise<void>[] = [];

    if (hasAdminPermission(admin, 'analytics.global.read')) {
      tasks.push(
        adminApi.analytics
          .global()
          .then((data) => setGlobalStats(data))
          .catch((e) => {
            notices.push(`Analytics API: ${e.message}`);
          }),
      );
    }

    if (hasAdminPermission(admin, 'tickets.read')) {
      tasks.push(
        adminApi.tickets
          .list()
          .then((list) => setTickets(Array.isArray(list) ? list : []))
          .catch((e) => {
            notices.push(`Tickets API: ${e.message}`);
          }),
      );
    }

    tasks.push(
      adminApi.merchants
        .list(100)
        .then((res) => {
          const total = res?.meta?.total ?? (Array.isArray(res?.data) ? res.data.length : Array.isArray(res) ? res.length : 0);
          setMerchantsCount(total);
        })
        .catch(() => {}),
    );

    if (hasAdminPermission(admin, 'admin.accounts.read')) {
      tasks.push(
        adminApi.accounts
          .list()
          .then((list) => setAdmins(Array.isArray(list) ? list : []))
          .catch((e) => {
            notices.push(`Admin Accounts API: ${e.message}`);
          }),
      );
    }

    if (hasAdminPermission(admin, 'admin.audit.read')) {
      tasks.push(
        adminApi.audit
          .list(8)
          .then((list) => setAuditLogs(Array.isArray(list) ? list : []))
          .catch(() => {}),
      );
    }

    await Promise.all(tasks);
    setApiNotice(notices.length > 0 ? notices.join(' • ') : null);
    setLoading(false);
  }, [admin]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const openTickets = tickets.filter((t) => String(t.status || '').toUpperCase() === 'OPEN').length;
  const activeAdmins = admins.filter((a) => a.status === 'ACTIVE').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-black text-[#0A3161]">
              {mode === 'superadmin' ? 'Platform Governance Overview' : 'Operations Control Center'}
            </h1>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black text-emerald-700 border border-emerald-200">
              {admin.roleName}
            </span>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Authenticated as <strong>{admin.email}</strong>
            {admin.categoryScopes.length > 0 ? ` • Categories: ${admin.categoryScopes.join(', ')}` : ''}
            {admin.cityScopes.length > 0 ? ` • Cities: ${admin.cityScopes.join(', ')}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-black text-[#0A3161] hover:border-[#FF5201] hover:text-[#FF5201] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {mode === 'superadmin' && (
            <Link
              href="/superadmin/admins"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5201] px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-[#e04800]"
            >
              <UserCog className="h-3.5 w-3.5" />
              <span>Manage Admins &amp; RBAC</span>
            </Link>
          )}
        </div>
      </div>

      {apiNotice && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>Backend sync notice: {apiNotice}</span>
        </div>
      )}

      {/* KPI Grid (Real Backend Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Platform Users</span>
            <Users className="h-4 w-4 text-[#FF5201]" />
          </div>
          <p className="text-2xl font-black text-[#0A3161]">
            {globalStats?.totalUsers ?? '—'}
          </p>
          <p className="text-[11px] text-slate-500">
            {hasAdminPermission(admin, 'analytics.global.read')
              ? 'Live from /analytics/global'
              : 'Requires analytics.global.read'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Bookings &amp; GMV</span>
            <IndianRupee className="h-4 w-4 text-[#FF5201]" />
          </div>
          <p className="text-2xl font-black text-[#0A3161]">
            {globalStats?.totalBookings ?? '—'}
          </p>
          <p className="text-[11px] text-slate-500">
            Revenue: ₹{Number(globalStats?.totalRevenue || 0).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">Support Tickets</span>
            <Ticket className="h-4 w-4 text-[#FF5201]" />
          </div>
          <p className="text-2xl font-black text-[#0A3161]">{tickets.length}</p>
          <p className="text-[11px] text-amber-700 font-bold">{openTickets} Open requiring attention</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider">
              {mode === 'superadmin' ? 'Active Admins' : 'Verified Merchants'}
            </span>
            {mode === 'superadmin' ? (
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            ) : (
              <Building2 className="h-4 w-4 text-[#0A3161]" />
            )}
          </div>
          <p className="text-2xl font-black text-[#0A3161]">
            {mode === 'superadmin' ? activeAdmins : merchantsCount}
          </p>
          <p className="text-[11px] text-slate-500">
            {mode === 'superadmin'
              ? `${admins.length} total accounts • ${merchantsCount} merchants`
              : 'Live from /merchants'}
          </p>
        </div>
      </div>

      {/* Two-Column Operational Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Support Tickets */}
        <div className="lg:col-span-6 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-[#0A3161]">Recent Support Tickets</h2>
            {hasAdminPermission(admin, 'tickets.read') && (
              <Link
                href={mode === 'superadmin' ? '/superadmin/tickets' : '/admin/tickets'}
                className="text-xs font-black text-[#FF5201] hover:underline"
              >
                Open Queue →
              </Link>
            )}
          </div>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">No persisted support tickets found in your scope.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {tickets.slice(0, 5).map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-[#0A3161]">{t.subject}</p>
                    <p className="text-[11px] text-slate-500">
                      {t.id} • {t.targetType} {t.city ? `• ${t.city}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black text-[#0A3161]">
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Permissions & Audit Snapshot */}
        <div className="lg:col-span-6 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-[#0A3161]">
              {hasAdminPermission(admin, 'admin.audit.read') ? 'Recent Audit Activity' : 'Your Active Permissions'}
            </h2>
            <Activity className="h-4 w-4 text-[#FF5201]" />
          </div>

          {hasAdminPermission(admin, 'admin.audit.read') && auditLogs.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-black text-[#0A3161]">
                      {log.actorEmail || 'System'} • <span className="text-[#FF5201]">{log.action}</span>
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {log.targetType} {log.targetId ? `(${log.targetId})` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] font-semibold text-slate-400">
                    {new Date(log.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {admin.permissions.map((perm) => (
                <span
                  key={perm}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200"
                >
                  <CheckCircle2 className="h-3 w-3" /> {perm}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
