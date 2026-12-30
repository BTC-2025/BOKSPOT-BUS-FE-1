'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Mail,
  MoreVertical,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { adminApi } from '@/lib/adminAuth';
import { departmentApi, DepartmentItem } from '../departments/departmentTypes';
import { roleApi, RoleDirectoryItem } from '../roles/roleTypes';
import InviteAdminDrawer from '../invitations/InviteAdminDrawer';
import {
  EditAdminModal,
  ManageScopesModal,
  SuspendReactivateModal,
} from './AdminModals';
import AdminProfileDrawer, { StatusBadge } from './AdminProfileDrawer';
import {
  adminAccountsApi,
  AdminDirectoryRow,
  AdminDirectoryStats,
  formatIST,
  formatReadableRole,
} from './adminAccountTypes';

const AVATAR_TONES = [
  'bg-blue-100 text-[#0A3161]',
  'bg-orange-100 text-[#FF6325]',
  'bg-emerald-100 text-emerald-700',
  'bg-purple-100 text-purple-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
];

function getAvatarTone(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export default function AllAdminsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [stats, setStats] = useState<AdminDirectoryStats | null>(null);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [roles, setRoles] = useState<RoleDirectoryItem[]>([]);

  // Filters synced with URL
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [departmentId, setDepartmentId] = useState(searchParams.get('departmentId') || 'ALL');
  const [roleCode, setRoleCode] = useState(searchParams.get('roleCode') || 'ALL');
  const [status, setStatus] = useState(searchParams.get('status') || 'ALL');
  const [mfa, setMfa] = useState(searchParams.get('mfa') || 'ALL');
  const [lastLogin, setLastLogin] = useState(searchParams.get('lastLogin') || 'ALL');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');
  const [page, setPage] = useState(Number(searchParams.get('page') || 1));
  const [limit, setLimit] = useState(Number(searchParams.get('limit') || 10));

  const [rows, setRows] = useState<AdminDirectoryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [drawerState, setDrawerState] = useState<{
    adminId: string;
    tab: 'overview' | 'access' | 'sessions' | 'activity';
  } | null>(null);
  const savedScrollY = useRef(0);

  // Modals
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminDirectoryRow | null>(null);
  const [scopesTarget, setScopesTarget] = useState<AdminDirectoryRow | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<{
    mode: 'suspend' | 'reactivate';
    admin: AdminDirectoryRow;
  } | null>(null);
  const [resentInviteToken, setResentInviteToken] = useState<{
    email: string;
    token: string;
  } | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  // Sync URL query params
  useEffect(() => {
    const q = new URLSearchParams();
    if (search.trim()) q.set('search', search.trim());
    if (departmentId !== 'ALL') q.set('departmentId', departmentId);
    if (roleCode !== 'ALL') q.set('roleCode', roleCode);
    if (status !== 'ALL') q.set('status', status);
    if (mfa !== 'ALL') q.set('mfa', mfa);
    if (lastLogin !== 'ALL') q.set('lastLogin', lastLogin);
    if (sortBy !== 'createdAt') q.set('sortBy', sortBy);
    if (sortOrder !== 'desc') q.set('sortOrder', sortOrder);
    if (page > 1) q.set('page', String(page));
    if (limit !== 10) q.set('limit', String(limit));
    const qs = q.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [
    search,
    departmentId,
    roleCode,
    status,
    mfa,
    lastLogin,
    sortBy,
    sortOrder,
    page,
    limit,
    pathname,
    router,
  ]);

  const loadMetadata = useCallback(async () => {
    try {
      const [statsRes, deptRes, roleRes] = await Promise.all([
        adminAccountsApi.stats(),
        departmentApi.list({ status: 'ALL', limit: 50 }),
        roleApi.directory({ status: 'ALL', limit: 50 }),
      ]);
      setStats(statsRes);
      setDepartments(deptRes.items || []);
      setRoles(roleRes.items || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminAccountsApi.directory({
        search: search.trim() || undefined,
        departmentId,
        roleCode,
        status,
        mfa,
        lastLogin,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setRows(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err: any) {
      setError(err?.message || 'Failed to load administrators.');
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, roleCode, status, mfa, lastLogin, sortBy, sortOrder, page, limit]);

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

  const openDrawer = (
    adminId: string,
    tab: 'overview' | 'access' | 'sessions' | 'activity' = 'overview',
  ) => {
    savedScrollY.current = window.scrollY;
    setDrawerState({ adminId, tab });
  };

  const closeDrawer = () => {
    setDrawerState(null);
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollY.current, behavior: 'instant' as ScrollBehavior });
    });
  };

  const clearFilters = () => {
    setSearch('');
    setDepartmentId('ALL');
    setRoleCode('ALL');
    setStatus('ALL');
    setMfa('ALL');
    setLastLogin('ALL');
    setSortBy('createdAt');
    setSortOrder('desc');
    setPage(1);
    setMoreFiltersOpen(false);
  };

  const moreFilterCount =
    (mfa !== 'ALL' ? 1 : 0) +
    (lastLogin !== 'ALL' ? 1 : 0) +
    (sortBy !== 'createdAt' || sortOrder !== 'desc' ? 1 : 0);

  const hasActiveFilters =
    Boolean(search.trim()) ||
    departmentId !== 'ALL' ||
    roleCode !== 'ALL' ||
    status !== 'ALL' ||
    moreFilterCount > 0;

  const handleSignOutAll = async (row: AdminDirectoryRow) => {
    if (!window.confirm(`Sign out all active devices for ${row.name}?`)) return;
    try {
      await adminApi.accounts.revokeSessions(row.id, 'Revoked via All Admins directory');
      showToast('success', `All active sessions revoked for ${row.name}.`);
      await refreshAll();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to revoke sessions.');
    }
  };

  const handleResendInvite = async (row: AdminDirectoryRow) => {
    try {
      const res = await adminAccountsApi.resendInvite(row.id);
      setResentInviteToken({ email: res.email, token: res.inviteToken });
      showToast('success', `Invitation regenerated for ${res.email}.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to resend invitation.');
    }
  };

  const handleRevokeInvite = async (row: AdminDirectoryRow) => {
    if (!window.confirm(`Revoke pending invitation for ${row.email}?`)) return;
    try {
      await adminAccountsApi.revokeInvite(row.id, 'Revoked via All Admins directory');
      showToast('success', `Invitation revoked for ${row.email}.`);
      await refreshAll();
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to revoke invitation.');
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

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A3161]">All Admins</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage platform administrators, department assignments, roles, and active sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setInviteOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#e5551c] cursor-pointer"
        >
          <UserPlus className="h-4 w-4" />
          Invite Admin
        </button>
      </div>

      {/* Clickable Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          label="Total Admins"
          value={stats?.totalAdmins ?? 0}
          active={status === 'ALL'}
          onClick={() => {
            setStatus('ALL');
            setPage(1);
          }}
          icon={Users}
          iconBg="bg-blue-50 text-[#0A3161]"
        />
        <SummaryCard
          label="Active Admins"
          value={stats?.activeAdmins ?? 0}
          active={status === 'ACTIVE'}
          onClick={() => {
            setStatus('ACTIVE');
            setPage(1);
          }}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <SummaryCard
          label="Invited Admins"
          value={stats?.invitedAdmins ?? 0}
          active={status === 'INVITED'}
          onClick={() => {
            setStatus('INVITED');
            setPage(1);
          }}
          icon={Mail}
          iconBg="bg-amber-50 text-amber-600"
        />
        <SummaryCard
          label="Suspended Admins"
          value={stats?.suspendedAdmins ?? 0}
          active={status === 'SUSPENDED'}
          onClick={() => {
            setStatus('SUSPENDED');
            setPage(1);
          }}
          icon={ShieldOff}
          iconBg="bg-rose-50 text-rose-600"
        />
      </div>

      {/* Unified Filters + Directory Table Card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Filter Bar */}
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
                placeholder="Search by name, email, or phone..."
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
              <option value="GLOBAL">Global / No Department</option>
              {departments
                .filter((d) => d.status !== 'ARCHIVED')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>

            <select
              value={roleCode}
              onChange={(e) => {
                setRoleCode(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
            >
              <option value="ALL">All Roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.code}>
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
              <option value="ACTIVE">Active</option>
              <option value="INVITED">Invited</option>
              <option value="SUSPENDED">Suspended</option>
            </select>

            {/* More Filters Popover */}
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
                  <span className="rounded-full bg-[#FF6325] px-1.5 py-0.2 text-[10px] text-white">
                    {moreFilterCount}
                  </span>
                )}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {moreFiltersOpen && (
                <div className="absolute right-0 mt-1.5 w-64 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl z-30 space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      MFA Status
                    </label>
                    <select
                      value={mfa}
                      onChange={(e) => {
                        setMfa(e.target.value);
                        setPage(1);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[#0A3161] outline-none focus:border-[#FF6325]"
                    >
                      <option value="ALL">All MFA States</option>
                      <option value="ENABLED">MFA Enabled</option>
                      <option value="DISABLED">MFA Disabled</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Last Login
                    </label>
                    <select
                      value={lastLogin}
                      onChange={(e) => {
                        setLastLogin(e.target.value);
                        setPage(1);
                      }}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[#0A3161] outline-none focus:border-[#FF6325]"
                    >
                      <option value="ALL">Any Time</option>
                      <option value="7D">Last 7 Days</option>
                      <option value="30D">Last 30 Days</option>
                      <option value="NEVER">Never Logged In</option>
                    </select>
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
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[#0A3161] outline-none focus:border-[#FF6325]"
                    >
                      <option value="createdAt:desc">Newest First</option>
                      <option value="createdAt:asc">Oldest First</option>
                      <option value="name:asc">Name (A–Z)</option>
                      <option value="name:desc">Name (Z–A)</option>
                      <option value="lastLoginAt:desc">Recent Login</option>
                      <option value="status:asc">Status</option>
                    </select>
                  </div>

                  <div className="flex justify-end pt-1">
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
              title="Refresh directory"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Table Body */}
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
            No administrators match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Account Status</th>
                  <th className="px-4 py-3">MFA Status</th>
                  <th className="px-4 py-3">Last Login</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const isSuper = row.role.code === 'SUPER_ADMIN';
                  const avatarTone = getAvatarTone(row.id || row.name);
                  return (
                    <tr
                      key={row.id}
                      onClick={() => openDrawer(row.id, 'overview')}
                      className="hover:bg-[#FFF5F0]/55 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {row.avatarUrl ? (
                            <img
                              src={row.avatarUrl}
                              alt={row.name}
                              className="h-9 w-9 rounded-full object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div
                              className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold shrink-0 ${avatarTone}`}
                            >
                              {row.name
                                .split(' ')
                                .map((s) => s[0])
                                .join('')
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[#0A3161] truncate">{row.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">{row.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 font-medium">
                        {row.department ? row.department.name : 'Global Platform'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-[#0A3161]">
                          {formatReadableRole(row.role.code, row.role.name)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            row.mfaEnabled
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {row.mfaEnabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {formatIST(row.lastLoginAt, 'Never logged in')}
                      </td>
                      <td
                        className="px-4 py-3 text-right relative"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {isSuper && (
                            <span
                              title="Protected Default Super Admin"
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2 py-1 text-[10px] font-semibold text-amber-800"
                            >
                              <Lock className="h-3 w-3" /> Protected
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId((prev) => (prev === row.id ? null : row.id))
                            }
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                            aria-label={`Actions for ${row.name}`}
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {openMenuId === row.id && (
                          <div className="absolute right-4 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-xl z-30 text-left text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                openDrawer(row.id, 'overview');
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                            >
                              <Users className="h-3.5 w-3.5" /> View Details
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setEditTarget(row);
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" /> Edit Admin
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                openDrawer(row.id, 'sessions');
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                            >
                              <Laptop className="h-3.5 w-3.5" /> View Active Sessions
                            </button>

                            {!isSuper && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    router.push(`/superadmin/access-management?tab=manage&adminId=${encodeURIComponent(row.id)}`);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                                >
                                  <KeyRound className="h-3.5 w-3.5" /> Manage Access
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    handleSignOutAll(row);
                                  }}
                                  className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                                >
                                  <LogOut className="h-3.5 w-3.5" /> Sign Out All Devices
                                </button>
                                {row.status === 'INVITED' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        handleResendInvite(row);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                                    >
                                      <Mail className="h-3.5 w-3.5" /> Resend Invitation
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        handleRevokeInvite(row);
                                      }}
                                      className="flex w-full items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                      <X className="h-3.5 w-3.5" /> Revoke Invitation
                                    </button>
                                  </>
                                )}
                                {row.status === 'ACTIVE' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setSuspendTarget({ mode: 'suspend', admin: row });
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <ShieldOff className="h-3.5 w-3.5" /> Suspend Account
                                  </button>
                                )}
                                {row.status === 'SUSPENDED' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setSuspendTarget({ mode: 'reactivate', admin: row });
                                    }}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" /> Reactivate Account
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Showing <strong className="text-[#0A3161]">{rows.length}</strong> of{' '}
              <strong className="text-[#0A3161]">{total}</strong> administrators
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

      {/* Right-Side Profile Drawer */}
      {drawerState && (
        <AdminProfileDrawer
          adminId={drawerState.adminId}
          initialTab={drawerState.tab}
          onClose={closeDrawer}
          onEdit={(row) => setEditTarget(row)}
          onManageScopes={(row) => setScopesTarget(row)}
          onSuspend={(row) => setSuspendTarget({ mode: 'suspend', admin: row })}
          onReactivate={(row) => setSuspendTarget({ mode: 'reactivate', admin: row })}
          onResendInvite={handleResendInvite}
          onRevokeInvite={handleRevokeInvite}
          onSignOutAll={handleSignOutAll}
          onToast={showToast}
        />
      )}

      {/* Modals */}
      {inviteOpen && (
        <InviteAdminDrawer
          departments={departments}
          roles={roles}
          onClose={() => setInviteOpen(false)}
          onCreated={async (res) => {
            showToast('success', `Invitation created for ${res.invitation.email}.`);
            await refreshAll();
          }}
        />
      )}

      {editTarget && (
        <EditAdminModal
          admin={editTarget}
          departments={departments}
          roles={roles}
          onClose={() => setEditTarget(null)}
          onSaved={async (msg) => {
            setEditTarget(null);
            showToast('success', msg);
            await refreshAll();
          }}
        />
      )}

      {scopesTarget && (
        <ManageScopesModal
          admin={scopesTarget}
          onClose={() => setScopesTarget(null)}
          onSaved={async (msg) => {
            setScopesTarget(null);
            showToast('success', msg);
            await refreshAll();
          }}
        />
      )}

      {suspendTarget && (
        <SuspendReactivateModal
          mode={suspendTarget.mode}
          admin={suspendTarget.admin}
          onClose={() => setSuspendTarget(null)}
          onDone={async (msg) => {
            setSuspendTarget(null);
            showToast('success', msg);
            await refreshAll();
          }}
        />
      )}

      {resentInviteToken && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setResentInviteToken(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              Regenerated Invitation Token ({resentInviteToken.email})
            </h3>
            <p className="font-mono break-all rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-900">
              {resentInviteToken.token}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(resentInviteToken.token);
                  showToast('success', 'Invite token copied.');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#0A3161] px-4 py-2 font-semibold text-white cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Token
              </button>
              <button
                type="button"
                onClick={() => setResentInviteToken(null)}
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
