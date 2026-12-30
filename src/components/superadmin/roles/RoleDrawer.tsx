'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { DepartmentItem } from '../departments/departmentTypes';
import { PlatformModuleSpec, roleApi, RoleDirectoryItem } from './roleTypes';

interface RoleDrawerProps {
  mode: 'create' | 'edit' | 'duplicate';
  initial?: RoleDirectoryItem | null;
  departments: DepartmentItem[];
  eligibleCopyRoles: RoleDirectoryItem[];
  modules: PlatformModuleSpec[];
  onClose: () => void;
  onSaved: (role: RoleDirectoryItem, msg: string) => void;
}

function toRoleCode(name: string) {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

export default function RoleDrawer({
  mode,
  initial,
  departments,
  eligibleCopyRoles,
  modules,
  onClose,
  onSaved,
}: RoleDrawerProps) {
  const activeDepts = useMemo(
    () => departments.filter((d) => d.status !== 'ARCHIVED'),
    [departments],
  );

  const [name, setName] = useState(
    mode === 'duplicate' && initial ? `${initial.name} Copy` : initial?.name || '',
  );
  const [code, setCode] = useState(
    mode === 'duplicate' && initial
      ? `${initial.code}_COPY`.slice(0, 40)
      : initial?.code || '',
  );
  const [codeTouched, setCodeTouched] = useState(mode === 'edit');
  const [departmentId, setDepartmentId] = useState(
    initial?.departmentId || (mode === 'create' && activeDepts[0]?.id) || '',
  );
  const [description, setDescription] = useState(initial?.description || '');
  const [isActive, setIsActive] = useState(initial ? initial.isActive : true);
  const [copyFromRoleId, setCopyFromRoleId] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode === 'create' && !codeTouched) {
      setCode(toRoleCode(name));
    }
  }, [name, mode, codeTouched]);

  const selectedDept = useMemo(
    () => activeDepts.find((d) => d.id === departmentId) || null,
    [activeDepts, departmentId],
  );

  const eligibleCopyOptions = useMemo(() => {
    if (!departmentId) return eligibleCopyRoles;
    return eligibleCopyRoles.filter((r) => !r.departmentId || r.departmentId === departmentId);
  }, [eligibleCopyRoles, departmentId]);

  const eligibleModules = useMemo(() => {
    if (!selectedDept) return modules.filter((m) => m.supported && !m.superAdminOnly);
    const allowed = new Set(selectedDept.allowedModules || []);
    return modules.filter((m) => m.supported && !m.superAdminOnly && allowed.has(m.key));
  }, [modules, selectedDept]);

  const togglePerm = (key: string) => {
    setSelectedPerms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Role name is required.');
      return;
    }
    if (mode !== 'edit' && !/^[A-Z0-9_]{3,40}$/.test(code.trim())) {
      setError('Role code must be 3-40 uppercase letters, numbers, or underscores.');
      return;
    }
    if (mode === 'create' && !departmentId) {
      setError('Please select a department for the custom role.');
      return;
    }

    setSaving(true);
    try {
      if (mode === 'create') {
        const created = await roleApi.create({
          name: name.trim(),
          code: code.trim(),
          departmentId,
          description: description.trim() || undefined,
          isActive,
          copyFromRoleId: copyFromRoleId || undefined,
          permissionKeys: copyFromRoleId ? undefined : selectedPerms,
        });
        onSaved(created, `Role "${created.name}" created.`);
      } else if (mode === 'edit' && initial) {
        const updated = await roleApi.update(initial.id, {
          name: name.trim(),
          description: description.trim() || undefined,
          departmentId: initial.isSystem ? undefined : departmentId || null,
          isActive: initial.code === 'SUPER_ADMIN' ? undefined : isActive,
          expectedVersion: initial.version,
          reason: reason.trim() || undefined,
        });
        onSaved(updated, `Role "${updated.name}" updated.`);
      } else if (mode === 'duplicate' && initial) {
        const duplicated = await roleApi.duplicate(initial.id, {
          name: name.trim(),
          code: code.trim(),
          departmentId: departmentId || undefined,
          description: description.trim() || undefined,
        });
        onSaved(duplicated, `Role "${duplicated.name}" duplicated.`);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save role.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-slate-200"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0A3161]">
              {mode === 'create'
                ? 'Create Custom Role'
                : mode === 'duplicate'
                  ? `Duplicate ${initial?.name}`
                  : `Edit ${initial?.name}`}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'create'
                ? 'Define a department-scoped role. New roles default to zero permissions.'
                : mode === 'duplicate'
                  ? 'Copies eligible permissions within department limits. Members are not copied.'
                  : 'Update role metadata, department scope, or active status.'}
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

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block font-semibold text-[#0A3161] mb-1">
              Role Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Support Shift Lead"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
            />
          </div>

          {mode !== 'edit' && (
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Role Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => {
                  setCodeTouched(true);
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ''));
                }}
                placeholder="SUPPORT_SHIFT_LEAD"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-[#0A3161] outline-none focus:border-[#FF6325]"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                3–40 uppercase letters, numbers, or underscores. Cannot be changed after creation.
              </p>
            </div>
          )}

          {(!initial?.isSystem || mode !== 'edit') && (
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Department {mode === 'create' && <span className="text-rose-500">*</span>}
              </label>
              <select
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  setSelectedPerms([]);
                }}
                required={mode === 'create'}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
              >
                {mode !== 'create' && <option value="">Global / Unassigned</option>}
                {activeDepts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.status})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block font-semibold text-[#0A3161] mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe responsibilities for this role..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
            />
          </div>

          {mode !== 'duplicate' && initial?.code !== 'SUPER_ADMIN' && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
              <div>
                <p className="font-semibold text-[#0A3161]">Active Status</p>
                <p className="text-[11px] text-slate-500">
                  Inactive roles grant no operational access.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 accent-[#FF6325] cursor-pointer"
              />
            </div>
          )}

          {mode === 'create' && (
            <>
              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">
                  Copy Permissions From (Optional)
                </label>
                <select
                  value={copyFromRoleId}
                  onChange={(e) => setCopyFromRoleId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
                >
                  <option value="">Start with zero permissions</option>
                  {eligibleCopyOptions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.permissionKeys.length} permissions)
                    </option>
                  ))}
                </select>
              </div>

              {!copyFromRoleId && eligibleModules.length > 0 && (
                <div className="space-y-2">
                  <label className="block font-semibold text-[#0A3161]">
                    Initial Permissions (Optional)
                  </label>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 p-3 space-y-2.5">
                    {eligibleModules.map((mod) => (
                      <div key={mod.key} className="space-y-1">
                        <p className="text-[11px] font-bold text-[#0A3161]">{mod.label}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {mod.actions
                            .filter((a) => a.supported && a.key)
                            .map((act) => {
                              const checked = selectedPerms.includes(act.key!);
                              return (
                                <button
                                  key={act.key}
                                  type="button"
                                  onClick={() => togglePerm(act.key!)}
                                  className={`rounded-lg border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                                    checked
                                      ? 'border-[#FF6325] bg-[#FFF5F0] text-[#FF6325]'
                                      : 'border-slate-200 bg-white text-slate-600'
                                  }`}
                                >
                                  {act.label}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {mode === 'edit' && (
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Change Reason (Optional)
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason recorded in audit history..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-[#0A3161] outline-none focus:border-[#FF6325]"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {mode === 'create'
                ? 'Create Role'
                : mode === 'duplicate'
                  ? 'Duplicate Role'
                  : 'Save Role'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

