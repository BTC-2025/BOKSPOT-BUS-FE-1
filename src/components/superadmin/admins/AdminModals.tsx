'use client';

import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Loader2, ShieldAlert, X } from 'lucide-react';
import { adminApi } from '@/lib/adminAuth';
import { DepartmentItem } from '../departments/departmentTypes';
import { RoleDirectoryItem } from '../roles/roleTypes';
import {
  adminAccountsApi,
  AdminDirectoryRow,
  formatReadableRole,
} from './adminAccountTypes';

/* ---------------- INVITE ADMIN MODAL ---------------- */
export function InviteAdminModal({
  departments,
  roles,
  onClose,
  onSuccess,
}: {
  departments: DepartmentItem[];
  roles: RoleDirectoryItem[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const activeDepts = useMemo(
    () => departments.filter((d) => d.status === 'ACTIVE'),
    [departments],
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [roleCode, setRoleCode] = useState('');
  const [categoryScopes, setCategoryScopes] = useState('');
  const [cityScopes, setCityScopes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const eligibleRoles = useMemo(
    () =>
      roles.filter((r) => {
        if (r.code === 'SUPER_ADMIN' || !r.isActive || r.archivedAt) return false;
        if (!departmentId) return !r.departmentId;
        return !r.departmentId || r.departmentId === departmentId;
      }),
    [roles, departmentId],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!roleCode) {
      setError('Please select an eligible role.');
      return;
    }
    setSaving(true);
    try {
      const res = await adminAccountsApi.invite({
        name: name.trim(),
        email: email.trim(),
        roleCode,
        departmentId: departmentId || undefined,
        categoryScopes: categoryScopes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        cityScopes: cityScopes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setCreatedToken(res.inviteToken);
      onSuccess(`Invitation sent to ${res.email}.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to send invitation.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-[#0A3161]">Invite Platform Admin</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdToken ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900 space-y-2">
              <p className="font-bold">One-Time Invitation Token Created</p>
              <p className="text-[11px] text-emerald-800">
                Share this token securely with the invited admin. It expires in 48 hours and can
                only be used once.
              </p>
              <p className="font-mono break-all rounded-lg border border-emerald-200 bg-white p-2 text-[11px]">
                {createdToken}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(createdToken);
                  setCopied(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3161] px-4 py-2 font-semibold text-white cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Token'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 font-medium">
                {error}
              </div>
            )}
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Raman"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Work Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@bokspot.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Department</label>
              <select
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setRoleCode('');
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              >
                <option value="">Global (No Department)</option>
                {activeDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Eligible Role *</label>
              <select
                required
                value={roleCode}
                onChange={(e) => setRoleCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              >
                <option value="">Select role...</option>
                {eligibleRoles.map((r) => (
                  <option key={r.id} value={r.code}>
                    {formatReadableRole(r.code, r.name)}
                    {r.department ? ` (${r.department.name})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">
                  Category Scopes
                </label>
                <input
                  type="text"
                  value={categoryScopes}
                  onChange={(e) => setCategoryScopes(e.target.value)}
                  placeholder="Optional (comma-sep)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">City Scopes</label>
                <input
                  type="text"
                  value={cityScopes}
                  onChange={(e) => setCityScopes(e.target.value)}
                  placeholder="Optional (comma-sep)"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Send Invite
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ---------------- EDIT ADMIN MODAL ---------------- */
export function EditAdminModal({
  admin,
  departments,
  roles,
  onClose,
  onSaved,
}: {
  admin: AdminDirectoryRow;
  departments: DepartmentItem[];
  roles: RoleDirectoryItem[];
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const isSuper = admin.role.code === 'SUPER_ADMIN';
  const activeDepts = useMemo(
    () => departments.filter((d) => d.status === 'ACTIVE'),
    [departments],
  );
  const [name, setName] = useState(admin.name);
  const [phone, setPhone] = useState(admin.phone || '');
  const [avatarUrl, setAvatarUrl] = useState(admin.avatarUrl || '');
  const [departmentId, setDepartmentId] = useState(admin.department?.id || '');
  const [roleId, setRoleId] = useState(admin.role.id);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eligibleRoles = useMemo(
    () =>
      roles.filter((r) => {
        if (isSuper) return r.code === 'SUPER_ADMIN';
        if (r.code === 'SUPER_ADMIN' || !r.isActive || r.archivedAt) return false;
        if (!departmentId) return !r.departmentId;
        return !r.departmentId || r.departmentId === departmentId;
      }),
    [roles, departmentId, isSuper],
  );

  const accessChanging =
    !isSuper && (departmentId !== (admin.department?.id || '') || roleId !== admin.role.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await adminAccountsApi.update(admin.id, {
        name: name.trim(),
        phone: phone.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        ...(isSuper
          ? {}
          : {
              departmentId: departmentId || null,
              roleId,
            }),
        reason: reason.trim() || undefined,
      });
      onSaved(`Updated profile for ${name.trim()}.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to update admin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3.5 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-[#0A3161]">Edit Admin Account</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block font-semibold text-[#0A3161] mb-1">Email (Read-Only)</label>
          <input
            type="email"
            disabled
            value={admin.email}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-500 cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block font-semibold text-[#0A3161] mb-1">Full Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-semibold text-[#0A3161] mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0A3161] mb-1">Profile Image URL</label>
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
            />
          </div>
        </div>

        {!isSuper && (
          <>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Department</label>
              <select
                value={departmentId}
                onChange={(e) => {
                  const nextDept = e.target.value;
                  setDepartmentId(nextDept);
                  const currentRole = roles.find((r) => r.id === roleId);
                  if (currentRole?.departmentId && currentRole.departmentId !== nextDept) {
                    setRoleId('');
                  }
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              >
                <option value="">Global (No Department)</option>
                {activeDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Compatible Role *</label>
              <select
                required
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              >
                <option value="">Select compatible role...</option>
                {eligibleRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {formatReadableRole(r.code, r.name)}
                    {r.department ? ` (${r.department.name})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        {accessChanging && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-amber-900">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              Changing department or role takes effect immediately and revokes active access tokens
              so updated permissions are enforced.
            </span>
          </div>
        )}

        <div>
          <label className="block font-semibold text-[#0A3161] mb-1">Reason (Optional)</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for audit log..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- SUSPEND / REACTIVATE MODAL ---------------- */
export function SuspendReactivateModal({
  mode,
  admin,
  onClose,
  onDone,
}: {
  mode: 'suspend' | 'reactivate';
  admin: AdminDirectoryRow;
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reason.trim().length < 3) {
      setError('Please enter a reason (minimum 3 characters).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (mode === 'suspend') {
        await adminApi.accounts.suspend(admin.id, reason.trim());
        onDone(`${admin.name} suspended and all active sessions revoked.`);
      } else {
        await adminApi.accounts.reactivate(admin.id, reason.trim());
        onDone(`${admin.name} reactivated.`);
      }
    } catch (err: any) {
      setError(err?.message || 'Action failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3.5 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-[#0A3161]">
            {mode === 'suspend' ? 'Suspend Admin Account' : 'Reactivate Admin Account'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 space-y-0.5">
          <p className="font-bold text-[#0A3161]">{admin.name}</p>
          <p className="text-slate-500">{admin.email}</p>
        </div>

        {mode === 'suspend' ? (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
            <span>
              Suspending this account immediately blocks login, revokes all active sessions, and
              preserves audit history.
            </span>
          </div>
        ) : (
          <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-blue-900">
            Reactivation revalidates the assigned role and department status before restoring
            access.
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block font-semibold text-[#0A3161] mb-1">
            Reason <span className="text-rose-500">*</span>
          </label>
          <textarea
            required
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              mode === 'suspend'
                ? 'Reason for suspending this admin...'
                : 'Reason for reactivating this admin...'
            }
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold text-white cursor-pointer ${
              mode === 'suspend'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {mode === 'suspend' ? 'Confirm Suspension' : 'Confirm Reactivation'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- MANAGE SCOPES MODAL ---------------- */
export function ManageScopesModal({
  admin,
  onClose,
  onSaved,
}: {
  admin: AdminDirectoryRow;
  onClose: () => void;
  onSaved: (msg: string) => void;
}) {
  const [cats, setCats] = useState(admin.categoryScopes.join(', '));
  const [cities, setCities] = useState(admin.cityScopes.join(', '));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await adminApi.accounts.updateScopes(
        admin.id,
        cats
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        cities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        'Updated via All Admins scope management',
      );
      onSaved(`Updated category & city scopes for ${admin.name}.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to update scopes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3.5 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-[#0A3161]">
            Category & City Scopes — {admin.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div>
          <label className="block font-semibold text-[#0A3161] mb-1">
            Category Scopes (leave empty for all)
          </label>
          <input
            type="text"
            value={cats}
            onChange={(e) => setCats(e.target.value)}
            placeholder="e.g. bus, hotel"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#0A3161] mb-1">
            City Scopes (leave empty for all)
          </label>
          <input
            type="text"
            value={cities}
            onChange={(e) => setCities(e.target.value)}
            placeholder="e.g. chennai, bengaluru"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] cursor-pointer"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save Scopes
          </button>
        </div>
      </form>
    </div>
  );
}

