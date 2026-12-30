'use client';

import React, { useState } from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';
import { PlatformModuleSpec, RoleDirectoryItem } from './roleTypes';

interface RoleSaveConfirmModalProps {
  role: RoleDirectoryItem;
  modules: PlatformModuleSpec[];
  addedKeys: string[];
  removedKeys: string[];
  saving: boolean;
  onCancel: () => void;
  onConfirm: (reason?: string) => void;
}

export default function RoleSaveConfirmModal({
  role,
  modules,
  addedKeys,
  removedKeys,
  saving,
  onCancel,
  onConfirm,
}: RoleSaveConfirmModalProps) {
  const [reason, setReason] = useState('');

  const labelMap = new Map<string, { label: string; sensitive?: boolean }>();
  for (const mod of modules) {
    for (const act of mod.actions) {
      if (act.key) {
        labelMap.set(act.key, {
          label: `${mod.label}: ${act.label}`,
          sensitive: act.sensitive,
        });
      }
    }
  }

  const hasSensitive = addedKeys.some((k) => labelMap.get(k)?.sensitive);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-[#0A3161]">Confirm Permission Changes</h3>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">Role</span>
            <span className="font-bold text-[#0A3161]">{role.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Department</span>
            <span className="font-semibold text-[#0A3161]">
              {role.department ? role.department.name : 'Global (Unrestricted)'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Affected Employees</span>
            <span className="font-bold text-[#FF6325]">{role.memberCount}</span>
          </div>
        </div>

        {hasSensitive && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span className="font-semibold">
              This update grants sensitive administrative or financial permissions. Verify all
              affected employees should hold this access.
            </span>
          </div>
        )}

        <div className="max-h-52 overflow-y-auto space-y-3">
          {addedKeys.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-emerald-700 mb-1">
                Permissions Being Added ({addedKeys.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {addedKeys.map((k) => (
                  <span
                    key={k}
                    className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-800"
                  >
                    + {labelMap.get(k)?.label || k}
                  </span>
                ))}
              </div>
            </div>
          )}

          {removedKeys.length > 0 && (
            <div>
              <div className="text-[11px] font-bold text-rose-700 mb-1">
                Permissions Being Removed ({removedKeys.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {removedKeys.map((k) => (
                  <span
                    key={k}
                    className="rounded-lg bg-rose-50 border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-800"
                  >
                    - {labelMap.get(k)?.label || k}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block font-bold text-[#0A3161] mb-1">Change Reason (Optional)</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Support team quarterly access review"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 font-medium outline-none focus:border-[#FF6325]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => onConfirm(reason.trim() || undefined)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-bold text-white cursor-pointer disabled:opacity-60"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Confirm Changes</span>
          </button>
        </div>
      </div>
    </div>
  );
}

