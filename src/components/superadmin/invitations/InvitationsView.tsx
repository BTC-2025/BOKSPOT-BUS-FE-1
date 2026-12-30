'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Mail,
  MoreVertical,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { AdminAccountItem, adminApi } from '@/lib/adminAuth';
import { formatIST, formatReadableRole } from '../admins/adminAccountTypes';
import { departmentApi, DepartmentItem } from '../departments/departmentTypes';
import { roleApi, RoleDirectoryItem } from '../roles/roleTypes';
import InvitationDetailsDrawer, { InvitationStatusBadge } from './InvitationDetailsDrawer';
import InviteAdminDrawer from './InviteAdminDrawer';
import {
  formatRelativeExpiry,
  invitationApi,
  InvitationCreateResult,
  InvitationItem,
  InvitationStats,
} from './invitationTypes';

export default function InvitationsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [stats, setStats] = useState<InvitationStats | null>(null);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [roles, setRoles] = useState<RoleDirectoryItem[]>([]);
  const [admins, setAdmins] = useState<AdminAccountItem[]>([]);

  // Filters synced to URL
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [departmentId, setDepartmentId] = useState(searchParams.get('departmentId') || 'ALL');
  const [roleId, setRoleId] = useState(searchParams.get('roleId') || 'ALL');
  const [status, setStatus] = useState(searchParams.get('status') || 'ALL');
  const [invitedById, setInvitedById] = useState(searchParams.get('invitedById') || 'ALL');
  const [dateFrom, setDateFrom] = useState(searchParams.get('dateFrom') || '');
  const [dateTo, setDateTo] = useState(searchParams.get('dateTo') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [limit, setLimit] = useState(Number(searchParams.get('limit') || 10));

  const [rows, setRows] = useState<InvitationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [inviteDrawer, setInviteDrawer] = useState<{
    open: boolean;
    prefill?: { name?: string; email?: string; phone?: string; departmentId?: string; roleId?: string };
  }>({ open: false });

  // Revoke & Resend modals
  const [revokeTarget, setRevokeTarget] = useState<InvitationItem | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);

  const [resendResult, setResendResult] = useState<InvitationCreateResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    const q = new URLSearchParams();
    if (search.trim()) q.set('search', search.trim());
    if (departmentId !== 'ALL') q.set('departmentId', departmentId);
    if (roleId !== 'ALL') q.set('roleId', roleId);
    if (status !== 'ALL') q.set('status', status);
    if (invitedById !== 'ALL') q.set('invitedById', invitedById);
    if (dateFrom) q.set('dateFrom', dateFrom);
    if (dateTo) q.set('dateTo', dateTo);
    if (sortBy !== 'createdAt') q.set('sortBy', sortBy);
    if (sortOrder !== 'desc') q.set('sortOrder', sortOrder);
    if (page > 1) q.set('page', String(page));
    if (limit !== 10) q.set('limit', String(limit));
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    search,
    departmentId,
    roleId,
    status,
    invitedById,
    dateFrom,
    dateTo,
    sortBy,
    sortOrder,
    page,
    limit,
    pathname,
    router,
  ]);

  const loadMetadata = useCallback(async () => {
    try {
      const [statsRes, deptRes, roleRes, adminRes] = await Promise.all([
        invitationApi.stats(),
        departmentApi.list({ status: 'ALL', limit: 50 }),
        roleApi.directory({ status: 'ALL', limit: 50 }),
        adminApi.accounts.list(),
      ]);
      setStats(statsRes);
      setDepartments(deptRes.items || []);
      setRoles(roleRes.items || []);
      setAdmins(adminRes || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await invitationApi.directory({
        search: search.trim() || undefined,
        departmentId,
        roleId,
        status,
        invitedById,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setRows(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err: any) {
      setError(err?.message || 'Failed to load invitations.');
    } finally {
      setLoading(false);
    }
  }, [
    search,
    departmentId,
    roleId,
    status,
    invitedById,
    dateFrom,
    dateTo,
    sortBy,
    sortOrder,
    page,
    limit,
  ]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadDirectory();
    }, 180);
    return () => clearTimeout(t);
  }, [loadDirectory]);

  const refreshAll = async () => {
    await Promise.all([loadMetadata(), loadDirectory()]);
  };

  const clearFilters = () => {
    setSearch('');
    setDepartmentId('ALL');
    setRoleId('ALL');
    setStatus('ALL');
    setInvitedById('ALL');
    setDateFrom('');
    setDateTo('');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
    setMoreFiltersOpen(false);
  };

  const moreFilterCount =
    (invitedById !== 'ALL' ? 1 : 0) +
    (dateFrom || dateTo ? 1 : 0) +
    (sortBy !== 'createdAt' || sortOrder !== 'desc' ? 1 : 0);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    departmentId !== 'ALL' ||
    roleId !== 'ALL' ||
    status !== 'ALL' ||
    moreFilterCount > 0;

  const handleResend = async (inv: InvitationItem) => {
    if (!window.confirm(`Resend invitation to ${inv.email}? Previous tokens will be invalidated.`)) {
      return;
    }
    try {
      const res = await invitationApi.resend(inv.id);
      setCopiedLink(false);
      setResendResult(res);
      showToast('success', `Invitation resent to ${inv.email}.`);
      await refreshAll();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to resend invitation.');
    }
  };

  const handleRevokeConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeTarget) return;
    if (revokeReason.trim().length < 3) {
      showToast('error', 'Please enter a revocation reason (min 3 characters).');
      return;
    }
    setRevoking(true);
    try {
      await invitationApi.revoke(revokeTarget.id, revokeReason.trim());
      setRevokeTarget(null);
      setRevokeReason('');
      setDetailsId(null);
      showToast('success', 'Invitation revoked.');
      await refreshAll();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to revoke invitation.');
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A3161]">Invitations</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage administrator invitations and track their status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setInviteDrawer({ open: true })}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#e5551c] cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          Invite Admin
        </button>
      </div>

      {/* 4 Clickable Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          label="Pending"
          value={stats?.pending ?? 0}
          active={status === 'PENDING'}
          onClick={() => {
            setStatus(status === 'PENDING' ? 'ALL' : 'PENDING');
            setPage(1);
          }}
          icon={Clock}
          iconBg="bg-amber-50 text-amber-600"
        />
        <SummaryCard
          label="Accepted"
          value={stats?.accepted ?? 0}
          active={status === 'ACCEPTED'}
          onClick={() => {
            setStatus(status === 'ACCEPTED' ? 'ALL' : 'ACCEPTED');
            setPage(1);
          }}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <SummaryCard
          label="Expired"
          value={stats?.expired ?? 0}
          active={status === 'EXPIRED'}
          onClick={() => {
            setStatus(status === 'EXPIRED' ? 'ALL' : 'EXPIRED');
            setPage(1);
          }}
          icon={XCircle}
          iconBg="bg-rose-50 text-rose-600"
        />
        <SummaryCard
          label="Revoked"
          value={stats?.revoked ?? 0}
          active={status === 'REVOKED'}
          onClick={() => {
            setStatus(status === 'REVOKED' ? 'ALL' : 'REVOKED');
            setPage(1);
          }}
          icon={Mail}
          iconBg="bg-slate-100 text-slate-600"
        />
      </div>

      {/* Unified Filter & Table Card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 p-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[210px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by invitee name or email..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-[#0A3161] outline-none focus:border-[#FF6325] focus:bg-white"
              />
            </div>

            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
            >
              <option value="ALL">All Departments</option>
              <option value="GLOBAL">Global Platform</option>
              {departments
                .filter((d) => d.status !== 'ARCHIVED')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>

            <select
              value={roleId}
              onChange={(e) => {
                setRoleId(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
            >
              <option value="ALL">All Roles</option>
              {roles
                .filter((r) => r.code !== 'SUPER_ADMIN')
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {formatReadableRole(r.code, r.name)}
                  </option>
                ))}
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="ACCEPTED">Accepted</option>
              <option value="EXPIRED">Expired</option>
              <option value="REVOKED">Revoked</option>
            </select>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreFiltersOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-semibold cursor-pointer ${
                  moreFilterCount > 0
                    ? 'border-[#FF6325] bg-[#FFF5F0] text-[#FF6325]'
                    : 'border-slate-200 bg-white text-[#0A3161] hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                More Filters
                {moreFilterCount > 0 && (
                  <span className="rounded-full bg-[#FF6325] px-1.5 text-[10px] text-white">
                    {moreFilterCount}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {moreFiltersOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl z-30 space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Invited By
                    </label>
                    <select
                      value={invitedById}
                      onChange={(e) => {
                        setInvitedById(e.target.value);
                        setPage(1);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[#0A3161]"
                    >
                      <option value="ALL">Anyone</option>
                      {admins.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        From Date
                      </label>
                      <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => {
                          setDateFrom(e.target.value);
                          setPage(1);
                        }}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        To Date
                      </label>
                      <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => {
                          setDateTo(e.target.value);
                          setPage(1);
                        }}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Sort By
                    </label>
                    <select
                      value={`${sortBy}:${sortOrder}`}
                      onChange={(e) => {
                        const [sb, so] = e.target.value.split(':');
                        setSortBy(sb);
                        setSortOrder(so);
                        setPage(1);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[#0A3161]"
                    >
                      <option value="createdAt:desc">Newest First</option>
                      <option value="createdAt:asc">Oldest First</option>
                      <option value="expiresAt:asc">Expiring Soonest</option>
                      <option value="name:asc">Invitee Name (A–Z)</option>
                      <option value="status:asc">Status</option>
                    </select>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setMoreFiltersOpen(false)}
                      className="rounded-lg bg-[#0A3161] px-3 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear
              </button>
            )}

            <button
              type="button"
              onClick={refreshAll}
              title="Refresh invitations"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-rose-600 space-y-2">
            <p className="font-semibold">{error}</p>
            <button
              type="button"
              onClick={loadDirectory}
              className="rounded-xl border border-rose-200 px-3 py-1.5 font-semibold hover:bg-rose-50 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No invitations found matching the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invitee</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Assigned Role</th>
                  <th className="px-4 py-3">Invited By</th>
                  <th className="px-4 py-3">Invited Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Expiry</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setDetailsId(row.id)}
                    className="hover:bg-[#FFF5F0]/55 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-[#0A3161] shrink-0">
                          {row.name
                            .split(' ')
                            .map((s) => s[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-[#0A3161] truncate">{row.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">{row.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 font-medium">
                      {row.department ? row.department.name : 'Global Platform'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0A3161]">
                      {row.role ? formatReadableRole(row.role.code, row.role.name) : '—'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {row.invitedBy?.name || row.invitedBy?.email || 'Super Admin'}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatIST(row.createdAt)}</td>
                    <td className="px-4 py-3">
                      <InvitationStatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-600" title={`${formatIST(row.expiresAt)} IST`}>
                      {formatRelativeExpiry(row.expiresAt, row.status)}
                    </td>
                    <td
                      className="px-4 py-3 text-right relative"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenMenuId((prev) => (prev === row.id ? null : row.id))}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </button>

                      {openMenuId === row.id && (
                        <div className="absolute right-4 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-xl z-30 text-left text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuId(null);
                              setDetailsId(row.id);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                          >
                            View Details
                          </button>
                          {row.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleResend(row);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                              >
                                <Send className="h-3.5 w-3.5" /> Resend Invitation
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setRevokeTarget(row);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Revoke Invitation
                              </button>
                            </>
                          )}
                          {row.status === 'EXPIRED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                handleResend(row);
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[#FF6325] hover:bg-orange-50 cursor-pointer"
                            >
                              <RefreshCw className="h-3.5 w-3.5" /> Reinvite
                            </button>
                          )}
                          {row.status === 'ACCEPTED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                router.push(
                                  `/superadmin/admins?search=${encodeURIComponent(row.email)}`,
                                );
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                            >
                              View Admin Profile
                            </button>
                          )}
                          {row.status === 'REVOKED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setInviteDrawer({
                                  open: true,
                                  prefill: {
                                    name: row.name,
                                    email: row.email,
                                    phone: row.phone || '',
                                    departmentId: row.departmentId || '',
                                    roleId: row.roleId,
                                  },
                                });
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[#FF6325] hover:bg-orange-50 cursor-pointer"
                            >
                              Create New Invitation
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Showing <strong className="text-[#0A3161]">{rows.length}</strong> of{' '}
              <strong className="text-[#0A3161]">{total}</strong> invitations
            </span>
            <div className="flex items-center gap-1.5">
              <span>Rows per page:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[#0A3161] outline-none"
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span>
              Page <strong className="text-[#0A3161]">{page}</strong> of{' '}
              <strong className="text-[#0A3161]">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-200 bg-white p-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Invite Admin Drawer */}
      {inviteDrawer.open && (
        <InviteAdminDrawer
          departments={departments}
          roles={roles}
          prefill={inviteDrawer.prefill}
          onClose={() => setInviteDrawer({ open: false })}
          onCreated={async () => {
            await refreshAll();
          }}
        />
      )}

      {/* Details Drawer */}
      {detailsId && (
        <InvitationDetailsDrawer
          invitationId={detailsId}
          onClose={() => setDetailsId(null)}
          onResend={(inv) => handleResend(inv)}
          onRevoke={(inv) => setRevokeTarget(inv)}
          onCreateNew={(inv) => {
            setDetailsId(null);
            setInviteDrawer({
              open: true,
              prefill: {
                name: inv.name,
                email: inv.email,
                phone: inv.phone || '',
                departmentId: inv.departmentId || '',
                roleId: inv.roleId,
              },
            });
          }}
          onToast={showToast}
        />
      )}

      {/* Revoke Reason Modal */}
      {revokeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setRevokeTarget(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleRevokeConfirm}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3.5 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              Revoke Invitation for {revokeTarget.name}
            </h3>
            <p className="text-slate-600">
              Revoking this invitation immediately invalidates the single-use acceptance link for{' '}
              <strong>{revokeTarget.email}</strong>.
            </p>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Revocation Reason <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={2}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="Reason recorded in audit logs..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={revoking}
                className="rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                {revoking ? 'Revoking...' : 'Confirm Revoke'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Resend Token Modal */}
      {resendResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setResendResult(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              Fresh Invitation Link ({resendResult.invitation.email})
            </h3>
            <p className="text-slate-600">
              {resendResult.smtpConfigured && resendResult.invitation.emailDeliveryStatus === 'SENT'
                ? 'A fresh invitation email has been delivered. Previous links are now invalid.'
                : 'SMTP is not configured. Copy and share this single-use acceptance link securely. Previous links are now invalid.'}
            </p>
            <p className="font-mono break-all rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-[#0A3161]">
              {resendResult.acceptUrl}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(resendResult.acceptUrl);
                  setCopiedLink(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3161] px-4 py-2 font-semibold text-white cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" /> {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => setResendResult(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  active,
  onClick,
  icon: Icon,
  iconBg,
}: {
  label: string;
  value: number;
  active: boolean;
  onClick: () => void;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left rounded-2xl border bg-white p-4 flex items-center gap-3.5 transition-all cursor-pointer ${
        active
          ? 'border-[#FF6325] ring-2 ring-[#FF6325]/15'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xl font-bold text-[#0A3161] leading-tight">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </button>
  );
}

