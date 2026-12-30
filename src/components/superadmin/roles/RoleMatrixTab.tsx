'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Info,
  Lock,
  Minus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
} from 'lucide-react';
import RoleSaveConfirmModal from './RoleSaveConfirmModal';
import {
  ModulePermissionSpec,
  PlatformModuleSpec,
  roleApi,
  RoleDirectoryItem,
} from './roleTypes';

interface RoleMatrixTabProps {
  role: RoleDirectoryItem;
  modules: PlatformModuleSpec[];
  onSaved: (updated: RoleDirectoryItem, message: string) => void;
  onError: (message: string) => void;
  onDirtyChange?: (dirty: boolean) => void;
}

export default function RoleMatrixTab({
  role,
  modules,
  onSaved,
  onError,
  onDirtyChange,
}: RoleMatrixTabProps) {
  const [draftKeys, setDraftKeys] = useState<string[]>(role.permissionKeys || []);
  const [search, setSearch] = useState('');
  const [collapsedModules, setCollapsedModules] = useState<Set<string>>(new Set());
  const [depNotice, setDepNotice] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraftKeys(role.permissionKeys || []);
    setDepNotice(null);
  }, [role.id, role.version, role.permissionKeys]);

  const originalSet = useMemo(() => new Set(role.permissionKeys || []), [role.permissionKeys]);
  const draftSet = useMemo(() => new Set(draftKeys), [draftKeys]);

  const addedKeys = useMemo(
    () => draftKeys.filter((k) => !originalSet.has(k)),
    [draftKeys, originalSet],
  );
  const removedKeys = useMemo(
    () => (role.permissionKeys || []).filter((k) => !draftSet.has(k)),
    [role.permissionKeys, draftSet],
  );
  const isDirty = addedKeys.length > 0 || removedKeys.length > 0;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const isSuperAdminRole = role.code === 'SUPER_ADMIN';
  const isArchived = Boolean(role.archivedAt);
  const readOnly = isSuperAdminRole || isArchived;

  const deptAllowed = useMemo(() => {
    if (!role.department) return null;
    return new Set(role.department.allowedModules || []);
  }, [role.department]);

  const actionMetaByKey = useMemo(() => {
    const map = new Map<
      string,
      { mod: PlatformModuleSpec; act: ModulePermissionSpec; eligible: boolean }
    >();
    for (const mod of modules) {
      const modAllowedByDept = !deptAllowed || deptAllowed.has(mod.key);
      const modAllowedByRole = !mod.superAdminOnly || isSuperAdminRole;
      for (const act of mod.actions) {
        if (act.key) {
          const eligible =
            !readOnly && mod.supported && act.supported && modAllowedByDept && modAllowedByRole;
          map.set(act.key, { mod, act, eligible });
        }
      }
    }
    return map;
  }, [modules, deptAllowed, isSuperAdminRole, readOnly]);

  const toggleAction = (act: ModulePermissionSpec) => {
    if (!act.key || readOnly) return;
    const meta = actionMetaByKey.get(act.key);
    if (!meta?.eligible) return;

    const next = new Set(draftSet);
    setDepNotice(null);

    if (next.has(act.key)) {
      next.delete(act.key);
      const cascadeLabels: string[] = [];
      for (const [k, m] of actionMetaByKey.entries()) {
        if (next.has(k) && m.act.dependsOn?.includes(act.key)) {
          next.delete(k);
          cascadeLabels.push(`${m.mod.label}: ${m.act.label}`);
        }
      }
      if (cascadeLabels.length > 0) {
        setDepNotice(
          `Removing "${meta.mod.label}: ${act.label}" also removed dependent permission${cascadeLabels.length > 1 ? 's' : ''}: ${cascadeLabels.join(', ')}.`,
        );
      }
    } else {
      next.add(act.key);
      const addedDeps: string[] = [];
      for (const depKey of act.dependsOn || []) {
        const depMeta = actionMetaByKey.get(depKey);
        if (depMeta?.eligible && !next.has(depKey)) {
          next.add(depKey);
          addedDeps.push(`${depMeta.mod.label}: ${depMeta.act.label}`);
        }
      }
      if (addedDeps.length > 0) {
        setDepNotice(
          `Enabling "${meta.mod.label}: ${act.label}" also enabled required access: ${addedDeps.join(', ')}.`,
        );
      }
    }

    setDraftKeys(Array.from(next));
  };

  const toggleModuleAll = (mod: PlatformModuleSpec, selectAll: boolean) => {
    if (readOnly) return;
    const next = new Set(draftSet);
    setDepNotice(null);
    for (const act of mod.actions) {
      if (!act.key) continue;
      const meta = actionMetaByKey.get(act.key);
      if (!meta?.eligible) continue;
      if (selectAll) {
        next.add(act.key);
      } else {
        next.delete(act.key);
      }
    }
    setDraftKeys(Array.from(next));
  };

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return modules;
    return modules
      .map((mod) => {
        const modMatches = mod.label.toLowerCase().includes(q);
        if (modMatches) return mod;
        const matchingActions = mod.actions.filter((a) => a.label.toLowerCase().includes(q));
        if (matchingActions.length === 0) return null;
        return { ...mod, actions: matchingActions };
      })
      .filter(Boolean) as PlatformModuleSpec[];
  }, [modules, search]);

  const handleConfirmSave = async (reason?: string) => {
    setSaving(true);
    try {
      const updated = await roleApi.updatePermissions(role.id, {
        permissionKeys: draftKeys,
        expectedVersion: role.version,
        reason,
      });
      setConfirmOpen(false);
      setDepNotice(null);
      onSaved(updated, `Permissions updated for "${updated.name}".`);
    } catch (err: any) {
      onError(err?.message || 'Failed to update permissions.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 pb-16">
      {isSuperAdminRole && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <Lock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Protected System Role</p>
            <p className="mt-0.5 text-amber-800">
              The default Super Admin role retains unrestricted platform access and its permissions
              cannot be modified or downgraded.
            </p>
          </div>
        </div>
      )}

      {isArchived && (
        <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
          <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Archived Role (Read-Only)</p>
            <p className="mt-0.5">Archived roles provide no operational access and cannot be edited.</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search modules or permissions..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-[#0A3161] outline-none focus:border-[#FF6325]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => setCollapsedModules(new Set())}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setCollapsedModules(new Set(filteredModules.map((m) => m.key)))}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Collapse All
          </button>
          <span>
            Selected: <strong className="text-[#0A3161]">{draftKeys.length}</strong>
          </span>
          {role.department && (
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#0A3161]">
              Scoped to {role.department.name}
            </span>
          )}
        </div>
      </div>

      {depNotice && (
        <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
          <AlertCircle className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
          <p>{depNotice}</p>
        </div>
      )}

      <div className="space-y-2.5">
        {filteredModules.map((mod) => {
          const isCollapsed = collapsedModules.has(mod.key);
          const toggleCollapse = () => {
            setCollapsedModules((prev) => {
              const next = new Set(prev);
              if (next.has(mod.key)) next.delete(mod.key);
              else next.add(mod.key);
              return next;
            });
          };
          const modAllowedByDept = !deptAllowed || deptAllowed.has(mod.key);
          const eligibleActions = mod.actions.filter(
            (a) => a.key && actionMetaByKey.get(a.key)?.eligible,
          );
          const selectedEligibleCount = eligibleActions.filter(
            (a) => a.key && draftSet.has(a.key),
          ).length;
          const allSelected =
            eligibleActions.length > 0 && selectedEligibleCount === eligibleActions.length;
          const indeterminate =
            selectedEligibleCount > 0 && selectedEligibleCount < eligibleActions.length;

          return (
            <div
              key={mod.key}
              className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleCollapse}
                    aria-label={isCollapsed ? `Expand ${mod.label}` : `Collapse ${mod.label}`}
                    className="rounded p-0.5 text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {!readOnly && eligibleActions.length > 0 && (
                    <ModuleCheckbox
                      checked={allSelected}
                      indeterminate={indeterminate}
                      onChange={() => toggleModuleAll(mod, !allSelected)}
                      label={`Toggle all ${mod.label} permissions`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={toggleCollapse}
                    className="text-xs font-bold text-[#0A3161] text-left cursor-pointer"
                  >
                    {mod.label}
                  </button>
                  {!mod.supported && (
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Coming Soon
                    </span>
                  )}
                  {mod.supported && !modAllowedByDept && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Not in Department Scope
                    </span>
                  )}
                  {mod.supported && mod.superAdminOnly && !isSuperAdminRole && (
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      Super Admin Only
                    </span>
                  )}
                </div>

                {!readOnly && eligibleActions.length > 0 && (
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => toggleModuleAll(mod, true)}
                      className="font-semibold text-[#0A3161] hover:text-[#FF6325] cursor-pointer"
                    >
                      Select All
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => toggleModuleAll(mod, false)}
                      className="font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              {!isCollapsed && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 p-2.5">
                  {mod.actions.map((act, idx) => {
                    const key = act.key;
                    const eligible = Boolean(key && actionMetaByKey.get(key)?.eligible);
                    const checked = Boolean(
                      (key && draftSet.has(key)) || (isSuperAdminRole && mod.supported && act.supported),
                    );
                    const disabled = !eligible;

                    return (
                      <label
                        key={`${mod.key}-${act.label}-${idx}`}
                        className={`flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors ${
                          checked
                            ? 'border-[#FF6325]/40 bg-[#FFF5F0]/70 text-[#0A3161]'
                            : 'border-slate-200 bg-white text-slate-700'
                        } ${disabled ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer hover:border-slate-300'}`}
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => toggleAction(act)}
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-[#FF6325] cursor-pointer disabled:cursor-not-allowed"
                          />
                          <span className="font-medium leading-snug break-words">{act.label}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 mt-0.5">
                          {act.sensitive && (
                            <span
                              title="Sensitive permission"
                              className="inline-flex items-center text-amber-600"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                            </span>
                          )}
                          {!act.supported && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              Soon
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isDirty && !readOnly && (
        <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#FF6325]/30 bg-white px-4 py-3 shadow-lg">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-block h-2 w-2 rounded-full bg-[#FF6325]" />
            <span className="font-semibold text-[#0A3161]">Unsaved permission changes</span>
            <span className="text-slate-500">
              (+{addedKeys.length} added, -{removedKeys.length} removed)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftKeys(role.permissionKeys || []);
                setDepNotice(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#e5551c] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              Save Changes
            </button>
          </div>
        </div>
      )}

      {confirmOpen && (
        <RoleSaveConfirmModal
          role={role}
          modules={modules}
          addedKeys={addedKeys}
          removedKeys={removedKeys}
          saving={saving}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={handleConfirmSave}
        />
      )}
    </div>
  );
}

function ModuleCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: () => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <button
      type="button"
      onClick={onChange}
      aria-label={label}
      className={`flex h-4 w-4 items-center justify-center rounded border text-white cursor-pointer ${
        checked || indeterminate
          ? 'border-[#FF6325] bg-[#FF6325]'
          : 'border-slate-300 bg-white'
      }`}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {checked && <Check className="h-3 w-3 stroke-[3]" />}
      {!checked && indeterminate && <Minus className="h-3 w-3 stroke-[3]" />}
    </button>
  );
}

