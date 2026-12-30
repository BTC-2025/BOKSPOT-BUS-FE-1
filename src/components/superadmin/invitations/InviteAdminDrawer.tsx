'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Info,
  Loader2,
  Lock,
  Mail,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { formatReadableRole } from '../admins/adminAccountTypes';
import { DepartmentItem } from '../departments/departmentTypes';
import { RoleDirectoryItem } from '../roles/roleTypes';
import { invitationApi, InvitationCreateResult } from './invitationTypes';

interface InviteAdminDrawerProps {
  departments: DepartmentItem[];
  roles: RoleDirectoryItem[];
  defaultDepartmentId?: string;
  prefill?: {
    name?: string;
    email?: string;
    phone?: string;
    departmentId?: string;
    roleId?: string;
  };
  onClose: () => void;
  onCreated: (result: InvitationCreateResult) => void;
}

export default function InviteAdminDrawer({
  departments,
  roles,
  defaultDepartmentId = '',
  prefill,
  onClose,
  onCreated,
}: InviteAdminDrawerProps) {
  const activeDepts = useMemo(
    () => departments.filter((d) => d.status === 'ACTIVE'),
    [departments],
  );

  const [name, setName] = useState(prefill?.name || '');
  const [email, setEmail] = useState(prefill?.email || '');
  const [phone, setPhone] = useState(prefill?.phone || '');
  const [departmentId, setDepartmentId] = useState(
    prefill?.departmentId ?? defaultDepartmentId,
  );
  const [roleId, setRoleId] = useState(prefill?.roleId || '');
  const [categoryScopes, setCategoryScopes] = useState('');
  const [cityScopes, setCityScopes] = useState('');
  const [validityHours, setValidityHours] = useState<number>(24);
  const [personalMessage, setPersonalMessage] = useState('');

  const [preview, setPreview] = useState<{
    effectivePermissions: Array<{ key: string; label: string }>;
    restrictedModules: string[];
  } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const [confirmStep, setConfirmStep] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InvitationCreateResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const eligibleRoles = useMemo(
    () =>
      roles.filter((r) => {
        if (r.code === 'SUPER_ADMIN' || !r.isActive || r.archivedAt) return false;
        if (!departmentId) return !r.departmentId;
        return !r.departmentId || r.departmentId === departmentId;
      }),
    [roles, departmentId],
  );

  useEffect(() => {
    if (!roleId) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setLoadingPreview(true);
    invitationApi
      .previewAccess(roleId, departmentId || undefined)
      .then((res) => {
        if (!cancelled) setPreview(res);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingPreview(false);
      });
    return () => {
      cancelled = true;
    };
  }, [roleId, departmentId]);

  const selectedDept = activeDepts.find((d) => d.id === departmentId) || null;
  const selectedRole = eligibleRoles.find((r) => r.id === roleId) || null;

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim()) {
      setError('Full name and email address are required.');
      return;
    }
    if (!roleId) {
      setError('Please select a compatible role.');
      return;
    }
    setConfirmStep(true);
  };

  const handleSend = async () => {
    setSending(true);
    setError(null);
    try {
      const res = await invitationApi.create({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        departmentId: departmentId || undefined,
        roleId,
        categoryScopes: categoryScopes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        cityScopes: cityScopes
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        validityHours,
        personalMessage: personalMessage.trim() || undefined,
      });
      setResult(res);
      onCreated(res);
    } catch (err: any) {
      setConfirmStep(false);
      setError(err?.message || 'Failed to create invitation.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full sm:w-[560px] flex-col bg-white shadow-2xl border-l border-slate-200"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-[#0A3161]">Invite Platform Admin</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Send a single-use, time-limited invitation with department and role scoping.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 text-xs space-y-4">
          {result ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900 space-y-1">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Invitation Created for {result.invitation.name}
                </div>
                <p className="text-[11px] text-emerald-800">
                  {result.invitation.emailDeliveryStatus === 'SENT'
                    ? `Invitation email delivered to ${result.invitation.email}.`
                    : result.invitation.emailDeliveryStatus === 'FAILED'
                      ? `SMTP delivery failed (${result.invitation.emailError || 'Unknown error'}). Share the secure one-time link below manually.`
                      : 'SMTP email is not configured in this environment. Copy and share the one-time invitation link below.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <p className="font-bold text-[#0A3161]">One-Time Acceptance Link</p>
                <p className="text-[11px] text-slate-500">
                  This link is shown once for security and expires in {result.invitation.validityHours}{' '}
                  hours.
                </p>
                <p className="font-mono break-all rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-[#0A3161]">
                  {result.acceptUrl}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(result.acceptUrl);
                    setCopiedLink(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3161] px-4 py-2 font-semibold text-white cursor-pointer"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedLink ? 'Link Copied' : 'Copy Invitation Link'}
                </button>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#FF6325] px-5 py-2 font-semibold text-white hover:bg-[#e5551c] cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : confirmStep ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Confirm Invitation Details</p>
                  <p className="mt-0.5 text-[11px]">
                    Verify the department, role, and effective permissions before issuing this
                    single-use token.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[11px] text-slate-400">Invitee</p>
                  <p className="font-bold text-[#0A3161]">{name}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Email</p>
                  <p className="font-bold text-[#0A3161]">{email}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Department</p>
                  <p className="font-bold text-[#0A3161]">
                    {selectedDept ? selectedDept.name : 'Global Platform'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Assigned Role</p>
                  <p className="font-bold text-[#0A3161]">
                    {selectedRole ? formatReadableRole(selectedRole.code, selectedRole.name) : ''}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Validity</p>
                  <p className="font-bold text-[#0A3161]">{validityHours} hours</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Effective Permissions</p>
                  <p className="font-bold text-[#0A3161]">
                    {preview?.effectivePermissions.length ?? 0} active
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={sending}
                  onClick={() => setConfirmStep(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={sending}
                  onClick={handleSend}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-5 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
                >
                  {sending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  Confirm & Send Invitation
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleReview} className="space-y-3.5">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-700 font-medium">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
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
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Work Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya@bokspot.com"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Invitation Validity
                  </label>
                  <select
                    value={validityHours}
                    onChange={(e) => setValidityHours(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-[#FF6325]"
                  >
                    <option value={24}>24 hours (Default)</option>
                    <option value={48}>48 hours</option>
                    <option value={72}>72 hours</option>
                    <option value={168}>7 days</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">Department</label>
                  <select
                    value={departmentId}
                    onChange={(e) => {
                      setDepartmentId(e.target.value);
                      setRoleId('');
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-[#FF6325]"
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
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Compatible Role <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={roleId}
                    onChange={(e) => setRoleId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-[#FF6325]"
                  >
                    <option value="">Select role...</option>
                    {eligibleRoles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {formatReadableRole(r.code, r.name)}
                        {r.department ? ` (${r.department.name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Allowed Categories
                  </label>
                  <input
                    type="text"
                    value={categoryScopes}
                    onChange={(e) => setCategoryScopes(e.target.value)}
                    placeholder="All (or e.g. bus, hotel)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">Allowed Cities</label>
                  <input
                    type="text"
                    value={cityScopes}
                    onChange={(e) => setCityScopes(e.target.value)}
                    placeholder="All (or e.g. chennai)"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">
                  Personal Message (Optional)
                </label>
                <textarea
                  rows={2}
                  value={personalMessage}
                  onChange={(e) => setPersonalMessage(e.target.value)}
                  placeholder="Optional welcome note included in the invitation..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                />
              </div>

              {/* Read-Only Effective Access Preview */}
              <div className="rounded-xl border border-blue-200/80 bg-[#EFF6FF] p-3.5 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#0A3161]">
                  <Lock className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  Effective Access Preview
                </div>
                {!roleId ? (
                  <p className="text-[11px] text-slate-500">
                    Select a department and role to preview effective permissions.
                  </p>
                ) : loadingPreview ? (
                  <p className="text-[11px] text-slate-500">Calculating permissions...</p>
                ) : preview && preview.effectivePermissions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {preview.effectivePermissions.map((p) => (
                      <span
                        key={p.key}
                        className="rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0A3161]"
                      >
                        {p.label}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    No active permissions for this role/department combination.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] cursor-pointer"
                >
                  <Mail className="h-3.5 w-3.5" />
                  Review & Send
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

