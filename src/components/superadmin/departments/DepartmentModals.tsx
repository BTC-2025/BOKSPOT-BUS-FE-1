'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, Loader2, UserPlus, X } from 'lucide-react';
import { AdminAccountItem, adminApi, AdminRoleItem } from '@/lib/adminAuth';
import {
  DEPARTMENT_ICON_OPTIONS,
  departmentApi,
  DepartmentItem,
  DepartmentMemberItem,
  DepartmentModuleOption,
} from './departmentTypes';

export function DepartmentFormModal({
  mode,
  initial,
  modules,
  eligibleManagers,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  initial?: DepartmentItem | null;
  modules: DepartmentModuleOption[];
  eligibleManagers: AdminAccountItem[];
  onClose: () => void;
  onSaved: (dept: DepartmentItem, msg: string) => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [code, setCode] = useState(initial?.code || '');
  const [codeTouched, setCodeTouched] = useState(mode === 'edit');
  const [description, setDescription] = useState(initial?.description || '');
  const [icon, setIcon] = useState(initial?.icon || 'building');
  const [managerId, setManagerId] = useState(initial?.managerId || '');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>(
    initial?.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
  );
  const [allowedModules, setAllowedModules] = useState<string[]>(initial?.allowedModules || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!codeTouched && mode === 'create') {
      const auto = name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 30);
      setCode(auto);
    }
  }, [name, codeTouched, mode]);

  const toggleModule = (key: string) => {
    setAllowedModules((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Department name must be at least 2 characters.');
      return;
    }
    if (!/^[A-Z0-9_]{2,30}$/.test(code.trim().toUpperCase())) {
      setError('Code must be 2–30 uppercase letters, numbers, or underscores.');
      return;
    }

    setSaving(true);
    try {
      if (mode === 'create') {
        const created = await departmentApi.create({
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim() || undefined,
          icon,
          managerId: managerId || undefined,
          allowedModules,
          status,
        });
        onSaved(created, `Department "${created.name}" created.`);
      } else if (initial) {
        const updated = await departmentApi.update(initial.id, {
          name: name.trim(),
          code: code.trim().toUpperCase(),
          description: description.trim(),
          icon,
          status,
          allowedModules,
        });
        onSaved(updated, `Department "${updated.name}" updated.`);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save department.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/45"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-slate-200"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-[#0A3161]">
              {mode === 'create' ? 'Create Department' : `Edit ${initial?.name}`}
            </h3>
            <p className="text-xs text-slate-500">
              Configure department metadata, manager, and module boundaries.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-[#0A3161] mb-1">
                Department Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Support"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF6325]"
              />
            </div>

            <div>
              <label className="block font-bold text-[#0A3161] mb-1">
                Department Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => {
                  setCodeTouched(true);
                  setCode(e.target.value.toUpperCase());
                }}
                placeholder="SUPPORT"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono font-bold text-[#0A3161] outline-none focus:border-[#FF6325]"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#0A3161] mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Customer tickets, complaints and escalations"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-medium text-[#0A3161] outline-none focus:border-[#FF6325]"
            />
          </div>

          <div>
            <label className="block font-bold text-[#0A3161] mb-1.5">Department Icon</label>
            <div className="grid grid-cols-4 gap-2">
              {DEPARTMENT_ICON_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = icon === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIcon(opt.key)}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FF6325] bg-[#FFF5F0] text-[#FF6325]'
                        : 'border-slate-200 bg-white text-[#0A3161] hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate text-[11px]">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mode === 'create' && (
              <div>
                <label className="block font-bold text-[#0A3161] mb-1">
                  Department Manager (Optional)
                </label>
                <select
                  value={managerId}
                  onChange={(e) => setManagerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF6325]"
                >
                  <option value="">Unassigned</option>
                  {eligibleManagers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block font-bold text-[#0A3161] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF6325]"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-[#0A3161] mb-1.5">
              Allowed Modules (Intersection with Role Permissions)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {modules.map((mod) => {
                const checked = allowedModules.includes(mod.key);
                return (
                  <label
                    key={mod.key}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#FF6325]/50 bg-[#FFF5F0]/70 text-[#0A3161]'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <span className="font-semibold truncate">{mod.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleModule(mod.key)}
                      className="accent-[#FF6325]"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 text-xs font-bold text-white hover:brightness-95 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{mode === 'create' ? 'Create Department' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export function ManagerModal({
  department,
  eligibleManagers,
  onClose,
  onSaved,
}: {
  department: DepartmentItem;
  eligibleManagers: AdminAccountItem[];
  onClose: () => void;
  onSaved: (dept: DepartmentItem, msg: string) => void;
}) {
  const [selectedId, setSelectedId] = useState(department.managerId || '');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await departmentApi.assignManager(
        department.id,
        selectedId || null,
        reason.trim() || undefined,
      );
      onSaved(
        updated,
        selectedId ? 'Department manager updated.' : 'Department manager removed.',
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to update department manager.');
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
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-[#0A3161]">
            {department.manager ? 'Change Department Manager' : 'Assign Department Manager'}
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
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="block font-bold text-[#0A3161] mb-1">
            Eligible Active Admin Account
          </label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF6325]"
          >
            <option value="">Unassigned (No Manager)</option>
            {eligibleManagers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.email} ({m.role.code})
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-slate-500">
            Only active accounts can be assigned. Manager designation does not grant extra permissions.
          </p>
        </div>

        <div>
          <label className="block font-bold text-[#0A3161] mb-1">Reason (Optional)</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Team restructuring or handover"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 font-medium text-[#0A3161] outline-none focus:border-[#FF6325]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-bold text-white cursor-pointer"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Save Manager</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export function AddMemberModal({
  department,
  availableAdmins,
  roles,
  onClose,
  onAdded,
}: {
  department: DepartmentItem;
  availableAdmins: AdminAccountItem[];
  roles: AdminRoleItem[];
  onClose: () => void;
  onAdded: (msg: string) => void;
}) {
  const [mode, setMode] = useState<'existing' | 'invite'>('existing');
  const [selectedAdminId, setSelectedAdminId] = useState(availableAdmins[0]?.id || '');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState(
    roles.find((r) => r.code !== 'SUPER_ADMIN')?.code || 'SUPPORT_ADMIN',
  );
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdminId) {
      setError('Please select an admin account.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await departmentApi.addMember(department.id, selectedAdminId);
      onAdded('Admin added to department.');
    } catch (err: any) {
      setError(err?.message || 'Failed to add member.');
    } finally {
      setSaving(false);
    }
  };

  const handleInviteAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const invited = await adminApi.accounts.invite({
        email: inviteEmail.trim(),
        name: inviteName.trim(),
        roleCode: inviteRole,
      });
      await departmentApi.addMember(department.id, invited.id, 'Added via department invitation');
      setInviteToken(invited.inviteToken);
    } catch (err: any) {
      setError(err?.message || 'Failed to invite and add admin.');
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
          <h3 className="text-sm font-bold text-[#0A3161]">
            Add Member to {department.name}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('existing');
              setError(null);
            }}
            className={`rounded-lg py-1.5 font-bold cursor-pointer ${
              mode === 'existing' ? 'bg-white text-[#0A3161] shadow-2xs' : 'text-slate-500'
            }`}
          >
            Add Existing Admin
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('invite');
              setError(null);
            }}
            className={`rounded-lg py-1.5 font-bold cursor-pointer ${
              mode === 'invite' ? 'bg-white text-[#0A3161] shadow-2xs' : 'text-slate-500'
            }`}
          >
            Invite New Admin
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
            {error}
          </div>
        )}

        {inviteToken ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-800 font-semibold">
              Invitation created and assigned to {department.name}. Share this one-time link:
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] break-all">
              <span className="flex-1">
                {typeof window !== 'undefined' ? window.location.origin : ''}/admin/login?invite=
                {inviteToken}
              </span>
              <button
                type="button"
                onClick={() => {
                  const link = `${window.location.origin}/admin/login?invite=${inviteToken}`;
                  navigator.clipboard.writeText(link);
                  setCopied(true);
                }}
                className="shrink-0 text-[#FF6325] cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onAdded('New admin invited and added to department.')}
                className="rounded-xl bg-[#0A3161] px-4 py-2 font-bold text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : mode === 'existing' ? (
          <form onSubmit={handleAddExisting} className="space-y-3">
            <div>
              <label className="block font-bold text-[#0A3161] mb-1">Select Admin Account</label>
              <select
                value={selectedAdminId}
                onChange={(e) => setSelectedAdminId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF6325]"
              >
                {availableAdmins.length === 0 ? (
                  <option value="">No unassigned admins available</option>
                ) : (
                  availableAdmins.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.email} · {a.role.code})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !selectedAdminId}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Add Member</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleInviteAndAdd} className="space-y-3">
            <div>
              <label className="block font-bold text-[#0A3161] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={inviteName}
                onChange={(e) => setInviteName(e.target.value)}
                placeholder="Priya Raman"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold outline-none focus:border-[#FF6325]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#0A3161] mb-1">Email</label>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="priya@bokspot.com"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold outline-none focus:border-[#FF6325]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#0A3161] mb-1">Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold outline-none focus:border-[#FF6325]"
              >
                {roles
                  .filter((r) => r.code !== 'SUPER_ADMIN')
                  .map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.name} ({r.code})
                    </option>
                  ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-bold text-white cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UserPlus className="h-3.5 w-3.5" />
                )}
                <span>Invite &amp; Add</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function MemberActionModal({
  action,
  member,
  department,
  allDepartments,
  roles,
  onClose,
  onDone,
}: {
  action: 'details' | 'role' | 'transfer' | 'remove';
  member: DepartmentMemberItem;
  department: DepartmentItem;
  allDepartments: DepartmentItem[];
  roles: AdminRoleItem[];
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [roleCode, setRoleCode] = useState(member.roleCode);
  const [targetDeptId, setTargetDeptId] = useState(
    allDepartments.find((d) => d.id !== department.id && d.status !== 'ARCHIVED')?.id || '',
  );
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (action === 'role') {
        await departmentApi.updateMemberRole(department.id, member.adminId, roleCode, reason || undefined);
        onDone(`Updated role for ${member.name}.`);
      } else if (action === 'transfer') {
        await departmentApi.transferMember(department.id, member.adminId, targetDeptId, reason || undefined);
        onDone(`Transferred ${member.name}.`);
      } else if (action === 'remove') {
        await departmentApi.removeMember(department.id, member.adminId, reason || undefined);
        onDone(`Removed ${member.name} from ${department.name} (admin account preserved).`);
      }
    } catch (err: any) {
      setError(err?.message || 'Operation failed.');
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
        onSubmit={handleConfirm}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-[#0A3161]">
            {action === 'details'
              ? 'Member Details'
              : action === 'role'
                ? 'Change Member Role'
                : action === 'transfer'
                  ? 'Transfer Member'
                  : 'Remove from Department'}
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
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
          <p className="font-bold text-[#0A3161]">{member.name}</p>
          <p className="text-slate-500">{member.email}</p>
          <p className="text-[11px] text-slate-500">
            Role: <strong className="text-[#0A3161]">{member.roleName}</strong> · Status:{' '}
            <strong>{member.status}</strong> · Effective Permissions:{' '}
            <strong>{member.effectivePermissionsCount}</strong>
          </p>
        </div>

        {action === 'role' && (
          <div>
            <label className="block font-bold text-[#0A3161] mb-1">Assign Role</label>
            <select
              value={roleCode}
              onChange={(e) => setRoleCode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold outline-none focus:border-[#FF6325]"
            >
              {roles
                .filter((r) => r.code !== 'SUPER_ADMIN')
                .map((r) => (
                  <option key={r.id} value={r.code}>
                    {r.name} ({r.code})
                  </option>
                ))}
            </select>
          </div>
        )}

        {action === 'transfer' && (
          <div>
            <label className="block font-bold text-[#0A3161] mb-1">Target Department</label>
            <select
              value={targetDeptId}
              onChange={(e) => setTargetDeptId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold outline-none focus:border-[#FF6325]"
            >
              {allDepartments
                .filter((d) => d.id !== department.id && d.status !== 'ARCHIVED')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
            </select>
          </div>
        )}

        {action === 'remove' && (
          <p className="text-slate-600">
            Removing <strong>{member.name}</strong> from <strong>{department.name}</strong> will
            revoke their department membership without deleting their Admin account.
          </p>
        )}

        {action !== 'details' && (
          <div>
            <label className="block font-bold text-[#0A3161] mb-1">Reason (Optional)</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Audit reason"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
          >
            {action === 'details' ? 'Close' : 'Cancel'}
          </button>
          {action !== 'details' && (
            <button
              type="submit"
              disabled={saving || (action === 'transfer' && !targetDeptId)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold text-white cursor-pointer ${
                action === 'remove' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#FF6325]'
              }`}
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Confirm</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

