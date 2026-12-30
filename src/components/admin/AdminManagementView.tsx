'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  UserPlus,
  X,
} from 'lucide-react';
import {
  AdminAccountItem,
  adminApi,
  AdminAuditItem,
  AdminPermissionItem,
  AdminRoleItem,
} from '@/lib/adminAuth';

type ManagementTab = 'accounts' | 'invitations' | 'audit';
const VALID_TABS = new Set<ManagementTab>(['accounts', 'invitations', 'audit']);

export default function AdminManagementView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlTab = searchParams.get('tab');
  const initialTab: ManagementTab =
    urlTab && VALID_TABS.has(urlTab as ManagementTab) ? (urlTab as ManagementTab) : 'accounts';

  const [tab, setTab] = useState<ManagementTab>(initialTab);

  useEffect(() => {
    if (urlTab === 'roles') {
      router.replace('/superadmin/roles');
      return;
    }
    const next: ManagementTab =
      urlTab && VALID_TABS.has(urlTab as ManagementTab) ? (urlTab as ManagementTab) : 'accounts';
    setTab(next);
  }, [urlTab, router]);

  const handleSelectTab = (nextTab: ManagementTab) => {
    setTab(nextTab);
    router.replace(`/superadmin/admins?tab=${nextTab}`, { scroll: false });
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [admins, setAdmins] = useState<AdminAccountItem[]>([]);
  const [roles, setRoles] = useState<AdminRoleItem[]>([]);
  const [permissions, setPermissions] = useState<AdminPermissionItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditItem[]>([]);

  // Invite Modal State
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRoleCode, setInviteRoleCode] = useState('SUPPORT_ADMIN');
  const [inviteCategories, setInviteCategories] = useState('');
  const [inviteCities, setInviteCities] = useState('');
  const [createdInviteToken, setCreatedInviteToken] = useState<string | null>(null);

  // Scopes Modal State
  const [scopeTarget, setScopeTarget] = useState<AdminAccountItem | null>(null);
  const [scopeCategoriesInput, setScopeCategoriesInput] = useState('');
  const [scopeCitiesInput, setScopeCitiesInput] = useState('');

  // Custom Role Modal State
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [newRoleCode, setNewRoleCode] = useState('');
  const [newRoleName, setNewRoleName] = useState('');
  const [newRolePerms, setNewRolePerms] = useState<string[]>([]);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [acctList, roleList, permList, auditList] = await Promise.all([
        adminApi.accounts.list(),
        adminApi.roles.list(),
        adminApi.roles.listPermissions(),
        adminApi.audit.list(50),
      ]);
      setAdmins(acctList || []);
      setRoles(roleList || []);
      setPermissions(permList || []);
      setAuditLogs(auditList || []);
    } catch (err: any) {
      setError(err?.message || 'Failed to load RBAC management data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const categoryScopes = inviteCategories
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const cityScopes = inviteCities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await adminApi.accounts.invite({
        email: inviteEmail.trim(),
        name: inviteName.trim(),
        roleCode: inviteRoleCode,
        categoryScopes,
        cityScopes,
      });
      setCreatedInviteToken(res.inviteToken);
      showToastMsg(`Invite created for ${res.email}`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to invite admin');
    }
  };

  const handleRoleChange = async (adminId: string, roleCode: string) => {
    try {
      await adminApi.accounts.updateRole(adminId, roleCode, 'Updated from Super Admin RBAC console');
      showToastMsg(`Role updated to ${roleCode}`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update role');
    }
  };

  const handleSaveScopes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scopeTarget) return;
    try {
      const cats = scopeCategoriesInput.split(',').map((s) => s.trim()).filter(Boolean);
      const cities = scopeCitiesInput.split(',').map((s) => s.trim()).filter(Boolean);
      await adminApi.accounts.updateScopes(scopeTarget.id, cats, cities, 'Updated scopes via Super Admin');
      setScopeTarget(null);
      showToastMsg('Category & city scopes updated');
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update scopes');
    }
  };

  const handleSuspendOrReactivate = async (item: AdminAccountItem) => {
    const reason = window.prompt(
      `${item.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'} ${item.email} — enter audit reason:`,
      item.status === 'ACTIVE' ? 'Administrative suspension' : 'Administrative reactivation',
    );
    if (!reason || reason.trim().length < 3) return;
    try {
      if (item.status === 'ACTIVE') {
        await adminApi.accounts.suspend(item.id, reason.trim());
        showToastMsg(`Suspended ${item.email}`);
      } else {
        await adminApi.accounts.reactivate(item.id, reason.trim());
        showToastMsg(`Reactivated ${item.email}`);
      }
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Action failed');
    }
  };

  const handleRevokeSessions = async (item: AdminAccountItem) => {
    try {
      await adminApi.accounts.revokeSessions(item.id, 'Manual session revocation by Super Admin');
      showToastMsg(`All sessions revoked for ${item.email}`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to revoke sessions');
    }
  };

  const handleToggleRolePermission = async (role: AdminRoleItem, permKey: string) => {
    if (role.code === 'SUPER_ADMIN') return;
    const current = role.rolePermissions.map((rp) => rp.permission.key);
    const next = current.includes(permKey)
      ? current.filter((k) => k !== permKey)
      : [...current, permKey];
    try {
      await adminApi.roles.assignPermissions(role.id, next, 'Updated via Super Admin permission matrix');
      showToastMsg(`Permissions updated for ${role.code}`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update permissions');
    }
  };

  const handleCreateCustomRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.roles.create({
        code: newRoleCode.trim().toUpperCase(),
        name: newRoleName.trim(),
        permissionKeys: newRolePerms,
      });
      setShowRoleModal(false);
      setNewRoleCode('');
      setNewRoleName('');
      setNewRolePerms([]);
      showToastMsg('Custom role created');
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to create role');
    }
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-2xl bg-[#0A3161] px-4 py-2.5 text-xs font-black text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs">
        <div>
          <h1 className="text-lg font-black text-[#0A3161]">Admin Accounts, Roles &amp; Permissions</h1>
          <p className="text-xs font-medium text-slate-500">
            Super Admin governance: invite admins, assign roles, scopes &amp; revoke sessions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-[#0A3161] hover:border-[#FF5201] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCreatedInviteToken(null);
              setShowInviteModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5201] px-4 py-2 text-xs font-black text-white shadow-sm hover:bg-[#e04800] cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Invite Admin</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {error}
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="inline-flex flex-wrap rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
        {(
          [
            { id: 'accounts', label: `Admin Accounts (${admins.length})` },
            {
              id: 'invitations',
              label: `Invitations (${admins.filter((a) => a.status === 'INVITED').length})`,
            },
            { id: 'audit', label: `Audit Logs (${auditLogs.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => handleSelectTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-black transition-all cursor-pointer ${
              tab === t.id ? 'bg-[#0A3161] text-white' : 'text-slate-600 hover:text-[#0A3161]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-14 text-xs font-bold text-slate-500 gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[#FF5201]" /> Loading RBAC directory...
        </div>
      ) : tab === 'accounts' ? (
        <div className="rounded-3xl border border-slate-200/90 bg-white shadow-xs overflow-hidden divide-y divide-slate-100">
          {admins.map((item) => (
            <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-black text-[#0A3161]">{item.name}</span>
                  <span className="text-xs font-semibold text-slate-500">{item.email}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      item.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : item.status === 'INVITED'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {item.status}
                  </span>
                  {item.mfaEnabled && (
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 border border-sky-200">
                      MFA ON
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                  <span>Scopes:</span>
                  {item.categoryScopes.length === 0 && item.cityScopes.length === 0 ? (
                    <span className="font-bold text-slate-400">Global (Unrestricted)</span>
                  ) : (
                    <>
                      {item.categoryScopes.map((c) => (
                        <span key={c} className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-[#FF5201]">
                          cat:{c}
                        </span>
                      ))}
                      {item.cityScopes.map((c) => (
                        <span key={c} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#0A3161]">
                          city:{c}
                        </span>
                      ))}
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={item.role.code}
                  onChange={(e) => handleRoleChange(item.id, e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-[#0A3161] outline-none"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.code}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setScopeTarget(item);
                    setScopeCategoriesInput(item.categoryScopes.join(', '));
                    setScopeCitiesInput(item.cityScopes.join(', '));
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0A3161] hover:border-[#FF5201] cursor-pointer"
                >
                  Scopes
                </button>

                <button
                  type="button"
                  onClick={() => handleRevokeSessions(item)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-[#0A3161] cursor-pointer"
                >
                  Revoke JWT
                </button>

                <button
                  type="button"
                  onClick={() => handleSuspendOrReactivate(item)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    item.status === 'ACTIVE'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }`}
                >
                  {item.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : tab === 'invitations' ? (
        <div className="rounded-3xl border border-slate-200/90 bg-white shadow-xs overflow-hidden divide-y divide-slate-100">
          {admins.filter((a) => a.status === 'INVITED').length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs font-bold text-slate-500">
                No pending admin invitations right now.
              </p>
              <button
                type="button"
                onClick={() => setShowInviteModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5201] px-4 py-2 text-xs font-black text-white hover:bg-[#e04800] cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" /> Invite New Admin
              </button>
            </div>
          ) : (
            admins
              .filter((a) => a.status === 'INVITED')
              .map((item) => (
                <div key={item.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-[#0A3161]">{item.name}</span>
                      <span className="rounded-full bg-[#0A3161] px-2.5 py-0.5 text-[10px] font-black text-white">
                        {item.role.code}
                      </span>
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                        INVITED
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{item.email}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setScopeTarget(item);
                        setScopeCategoriesInput(item.categoryScopes.join(', '));
                        setScopeCitiesInput(item.cityScopes.join(', '));
                      }}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-[#0A3161] hover:border-[#FF5201] cursor-pointer"
                    >
                      Edit Scopes
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSuspendOrReactivate(item)}
                      className="rounded-xl bg-rose-50 px-3 py-1.5 text-[11px] font-black text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      Revoke Invite
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200/90 bg-white shadow-xs overflow-hidden divide-y divide-slate-100">
          {auditLogs.map((log) => (
            <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-black text-[#0A3161]">
                  {log.actorEmail || 'System'} ({log.actorRole || 'SYSTEM'}){' '}
                  <span className="text-[#FF5201]">{log.action}</span> → {log.targetType}{' '}
                  {log.targetId ? `(${log.targetId})` : ''}
                </p>
                {log.reason && <p className="text-[11px] text-slate-500 mt-0.5">Reason: {log.reason}</p>}
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                {new Date(log.createdAt).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* INVITE ADMIN MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#0A3161]">Invite Platform Admin</h3>
              <button type="button" onClick={() => setShowInviteModal(false)} className="p-1 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>

            {createdInviteToken ? (
              <div className="space-y-3">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800 space-y-2">
                  <p className="font-black">Invitation Created (Share Securely Once)</p>
                  <p className="font-mono break-all text-[11px] bg-white p-2 rounded-xl border border-emerald-200">
                    {createdInviteToken}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(createdInviteToken);
                    showToastMsg('Invite token copied');
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0A3161] py-2.5 text-xs font-black text-white cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy Invite Token
                </button>
              </div>
            ) : (
              <form onSubmit={handleInviteSubmit} className="space-y-3">
                <input
                  type="text"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
                <select
                  value={inviteRoleCode}
                  onChange={(e) => setInviteRoleCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161] outline-none"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={inviteCategories}
                  onChange={(e) => setInviteCategories(e.target.value)}
                  placeholder="Category scopes (comma-separated, optional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
                <input
                  type="text"
                  value={inviteCities}
                  onChange={(e) => setInviteCities(e.target.value)}
                  placeholder="City scopes (comma-separated, optional)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#FF5201] py-2.5 text-xs font-black text-white hover:bg-[#e04800] cursor-pointer"
                >
                  Generate Invite Token
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SCOPES MODAL */}
      {scopeTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveScopes}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3"
          >
            <h3 className="text-sm font-black text-[#0A3161]">Edit Scopes: {scopeTarget.email}</h3>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Category Slugs (empty = all)
              </label>
              <input
                type="text"
                value={scopeCategoriesInput}
                onChange={(e) => setScopeCategoriesInput(e.target.value)}
                placeholder="hotels, dining, sports"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Cities (empty = all)
              </label>
              <input
                type="text"
                value={scopeCitiesInput}
                onChange={(e) => setScopeCitiesInput(e.target.value)}
                placeholder="chennai, bengaluru"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setScopeTarget(null)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#FF5201] px-4 py-2 text-xs font-black text-white cursor-pointer"
              >
                Save Scopes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CUSTOM ROLE MODAL */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreateCustomRole}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3"
          >
            <h3 className="text-sm font-black text-[#0A3161]">Create Custom Role</h3>
            <input
              type="text"
              required
              value={newRoleCode}
              onChange={(e) => setNewRoleCode(e.target.value.toUpperCase())}
              placeholder="ROLE_CODE (e.g. REGIONAL_OPS)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161]"
            />
            <input
              type="text"
              required
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              placeholder="Display Name"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-[#0A3161]"
            />
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
              {permissions.map((p) => {
                const picked = newRolePerms.includes(p.key);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setNewRolePerms((prev) =>
                        prev.includes(p.key) ? prev.filter((k) => k !== p.key) : [...prev, p.key],
                      )
                    }
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold border cursor-pointer ${
                      picked ? 'border-[#FF5201] bg-orange-50 text-[#0A3161]' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    {p.key}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRoleModal(false)}
                className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#0A3161] px-4 py-2 text-xs font-black text-white cursor-pointer"
              >
                Create Role
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

