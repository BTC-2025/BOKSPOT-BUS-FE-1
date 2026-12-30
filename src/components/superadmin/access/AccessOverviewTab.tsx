'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { formatIST, formatReadableRole } from '../admins/adminAccountTypes';
import { DepartmentItem } from '../departments/departmentTypes';
import { RoleDirectoryItem } from '../roles/roleTypes';
import {
  accessApi,
  AccessOverviewRow,
  AccessOverviewStats,
  EligibleCategoryGroup,
  EligibleCityOption,
} from './accessTypes';

export default function AccessOverviewTab({
  departments,
  roles,
  onEditAccess,
  onViewHistory,
  onToast,
}: {
  departments: DepartmentItem[];
  roles: RoleDirectoryItem[];
  onEditAccess: (adminId: string) => void;
  onViewHistory: (adminId: string) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const [cityOptions, setCityOptions] = useState<EligibleCityOption[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<EligibleCategoryGroup[]>([]);

  const [city, setCity] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [departmentId, setDepartmentId] = useState('ALL');
  const [roleId, setRoleId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [validity, setValidity] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [stats, setStats] = useState<AccessOverviewStats | null>(null);
  const [rows, setRows] = useState<AccessOverviewRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [extendTarget, setExtendTarget] = useState<AccessOverviewRow | null>(null);
  const [extendDate, setExtendDate] = useState('');
  const [extendReason, setExtendReason] = useState('');
  const [acting, setActing] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState<AccessOverviewRow | null>(null);
  const [revokeReason, setRevokeReason] = useState('');

  useEffect(() => {
    Promise.all([accessApi.cities(), accessApi.categories()])
      .then(([c, cat]) => {
        setCityOptions(c || []);
        setCategoryGroups(cat.groups || []);
      })
      .catch(() => {});
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await accessApi.overview({
        city,
        category,
        departmentId,
        roleId,
        status,
        validity,
        search: search.trim() || undefined,
        page,
        limit,
      });
      setStats(res.stats);
      setRows(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to load access overview.');
    } finally {
      setLoading(false);
    }
  }, [city, category, departmentId, roleId, status, validity, search, page, limit, onToast]);

  useEffect(() => {
    const t = setTimeout(loadOverview, 160);
    return () => clearTimeout(t);
  }, [loadOverview]);

  const clearFilters = () => {
    setCity('ALL');
    setCategory('ALL');
    setDepartmentId('ALL');
    setRoleId('ALL');
    setStatus('ALL');
    setValidity('ALL');
    setSearch('');
    setPage(1);
  };

  const handleExtend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendTarget || !extendDate) return;
    setActing(true);
    try {
      const utcIso = new Date(`${extendDate}:00+05:30`).toISOString();
      await accessApi.extend(extendTarget.id, utcIso, extendReason.trim() || undefined);
      setExtendTarget(null);
      setExtendDate('');
      setExtendReason('');
      onToast('success', `Extended temporary access for ${extendTarget.name}.`);
      await loadOverview();
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to extend access.');
    } finally {
      setActing(false);
    }
  };

  const handleRevoke = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revokeTarget) return;
    setActing(true);
    try {
      await accessApi.revoke(revokeTarget.id, revokeReason.trim());
      setRevokeTarget(null);
      setRevokeReason('');
      onToast('success', `Operational access revoked for ${revokeTarget.name}.`);
      await loadOverview();
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to revoke access.');
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search employee..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 outline-none focus:border-[#FF6325] focus:bg-white"
            />
          </div>

          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0A3161]"
          >
            <option value="ALL">All Cities</option>
            {cityOptions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0A3161]"
          >
            <option value="ALL">All Categories</option>
            {categoryGroups.map((g) => (
              <option key={g.id} value={g.slug}>
                {g.name}
              </option>
            ))}
          </select>

          <select
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0A3161]"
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0A3161]"
          >
            <option value="ALL">All Roles</option>
            {roles.map((r) => (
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
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0A3161]"
          >
            <option value="ALL">All Account Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INVITED">Invited</option>
            <option value="SUSPENDED">Suspended</option>
          </select>

          <select
            value={validity}
            onChange={(e) => {
              setValidity(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[#0A3161]"
          >
            <option value="ALL">All Access Validity</option>
            <option value="ACTIVE">Active Access</option>
            <option value="TEMPORARY">Temporary Access</option>
            <option value="EXPIRING_SOON">Expiring Soon (72h)</option>
            <option value="EXPIRED">Expired</option>
            <option value="REVOKED">Revoked</option>
          </select>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Clear
            </button>
            <button
              type="button"
              onClick={loadOverview}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* 5 Summary Cards (Navy bar matching reference + light metrics) */}
      <div className="rounded-2xl bg-[#0A3161] p-4 text-white grid grid-cols-2 sm:grid-cols-5 gap-3">
        <StatPill icon={Users} label="Admins with access" value={stats?.totalWithAccess ?? 0} />
        <StatPill icon={Globe} label="Unrestricted location" value={stats?.unrestrictedLocation ?? 0} />
        <StatPill icon={Lock} label="Restricted access" value={stats?.restrictedAccess ?? 0} />
        <StatPill icon={Clock} label="Temporary access" value={stats?.temporaryAccess ?? 0} />
        <StatPill icon={ShieldAlert} label="Expiring soon" value={stats?.expiringSoon ?? 0} />
      </div>

      {/* Access Directory Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-10 flex justify-center text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading access overview...
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No administrators match the selected access filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Cities</th>
                  <th className="px-4 py-3">Categories</th>
                  <th className="px-4 py-3">Businesses</th>
                  <th className="px-4 py-3">Validity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => {
                  const isSuper = r.role.code === 'SUPER_ADMIN';
                  return (
                    <tr key={r.id} className="hover:bg-[#FFF5F0]/45">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0A3161]">{r.name}</p>
                        <p className="text-[11px] text-slate-500">{r.email}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {r.department?.name || 'Global'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0A3161]">
                        {formatReadableRole(r.role.code, r.role.name)}
                      </td>
                      <td className="px-4 py-3">
                        {r.cityMode === 'ALL'
                          ? 'All cities'
                          : r.cityMode === 'NONE'
                            ? 'None'
                            : r.cityScopes.join(', ') || '0 selected'}
                      </td>
                      <td className="px-4 py-3">
                        {r.categoryMode === 'ALL'
                          ? 'All categories'
                          : r.categoryMode === 'NONE'
                            ? 'None'
                            : r.categoryScopes.join(', ') || '0 selected'}
                      </td>
                      <td className="px-4 py-3">
                        {r.businessMode === 'ALL'
                          ? 'All eligible'
                          : r.businessMode === 'NONE'
                            ? 'None'
                            : `${r.businessScopes.length} selected`}
                      </td>
                      <td className="px-4 py-3 text-slate-500">
                        {r.validityType === 'NO_EXPIRY'
                          ? 'No expiry'
                          : r.validUntil
                            ? formatIST(r.validUntil)
                            : 'Temporary'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            r.isOperational
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {r.isOperational ? 'Active' : r.accessStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditAccess(r.id)}
                          className="rounded-lg border border-[#FF6325] px-2.5 py-1 text-[11px] font-semibold text-[#FF6325] hover:bg-[#FFF5F0] cursor-pointer"
                        >
                          {isSuper ? 'View' : 'Edit scope'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onViewHistory(r.id)}
                          className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                        >
                          History
                        </button>
                        {!isSuper && (
                          <>
                            <button
                              type="button"
                              onClick={() => setExtendTarget(r)}
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                            >
                              Extend
                            </button>
                            {!r.isRevoked && (
                              <button
                                type="button"
                                onClick={() => setRevokeTarget(r)}
                                className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                Revoke
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-[#0A3161]">{rows.length}</strong> of{' '}
              <strong className="text-[#0A3161]">{total}</strong>
            </span>
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[#0A3161]"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white p-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 bg-white p-1 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Extend Modal */}
      {extendTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setExtendTarget(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleExtend}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              Extend Temporary Access — {extendTarget.name}
            </h3>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                New Expiration (IST) *
              </label>
              <input
                type="datetime-local"
                required
                value={extendDate}
                onChange={(e) => setExtendDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Reason (Optional)</label>
              <input
                type="text"
                value={extendReason}
                onChange={(e) => setExtendReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExtendTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={acting}
                className="rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white cursor-pointer"
              >
                {acting ? 'Saving...' : 'Extend Access'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Revoke Modal */}
      {revokeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setRevokeTarget(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleRevoke}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              Revoke Operational Access — {revokeTarget.name}
            </h3>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Reason *</label>
              <textarea
                required
                minLength={3}
                rows={2}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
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
                disabled={acting}
                className="rounded-xl bg-rose-600 px-4 py-2 font-semibold text-white cursor-pointer"
              >
                {acting ? 'Revoking...' : 'Confirm Revoke'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function StatPill({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <Icon className="h-4 w-4 text-orange-300 shrink-0" />
      <div>
        <p className="text-sm font-bold leading-tight">{value}</p>
        <p className="text-[11px] text-white/80">{label}</p>
      </div>
    </div>
  );
}

