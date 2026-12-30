'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { adminFetch } from '@/lib/adminAuth';

interface InvitePreviewData {
  email: string;
  name: string;
  roleCode: string;
  roleName: string;
  departmentName?: string;
  expiresAt: string;
  personalMessage?: string | null;
}

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 2) return { label: 'Weak', color: 'bg-rose-500', pct: 33 };
  if (score <= 4) return { label: 'Medium', color: 'bg-amber-500', pct: 66 };
  return { label: 'Strong', color: 'bg-emerald-500', pct: 100 };
}

function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [preview, setPreview] = useState<InvitePreviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (!token.trim()) {
      setLoadError('Missing invitation token. Please use the full invitation link.');
      setLoading(false);
      return;
    }
    setLoading(true);
    adminFetch<InvitePreviewData>(
      `/admin/auth/invite-preview?token=${encodeURIComponent(token.trim())}`,
    )
      .then((res) => {
        setPreview(res);
      })
      .catch((err: any) => {
        setLoadError(err?.message || 'This invitation link is invalid or has expired.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (password.length < 10) {
      setSubmitError('Password must be at least 10 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await adminFetch('/admin/auth/accept-invite', {
        method: 'POST',
        body: JSON.stringify({
          token: token.trim(),
          password,
        }),
      });
      setAccepted(true);
      setTimeout(() => {
        router.push('/admin/login');
      }, 2200);
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to accept invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="bg-[#FF5201] px-6 py-5 text-white">
          <div className="flex items-center gap-2 font-bold text-lg">
            <ShieldCheck className="h-5 w-5" />
            BOKSPOT Admin Console
          </div>
          <p className="text-xs text-white/90 mt-0.5">Administrator Invitation Activation</p>
        </div>

        <div className="p-6 text-xs space-y-4">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 text-slate-500 gap-2">
              <Loader2 className="h-6 w-6 animate-spin text-[#FF6325]" />
              <span>Validating your invitation...</span>
            </div>
          ) : loadError ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex items-start gap-2.5 text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <div>
                  <p className="font-bold">Invitation Unavailable</p>
                  <p className="mt-1">{loadError}</p>
                </div>
              </div>
              <Link
                href="/admin/login"
                className="block w-full text-center rounded-xl bg-[#0A3161] py-2.5 font-semibold text-white hover:bg-[#08264c]"
              >
                Go to Admin Sign In
              </Link>
            </div>
          ) : accepted ? (
            <div className="space-y-4 text-center py-4">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <div>
                <h2 className="text-base font-bold text-[#0A3161]">Account Activated</h2>
                <p className="text-slate-600 mt-1">
                  Your password has been set. Redirecting to Admin Sign In...
                </p>
              </div>
              <Link
                href="/admin/login"
                className="inline-block rounded-xl bg-[#FF6325] px-5 py-2.5 font-semibold text-white"
              >
                Sign In Now
              </Link>
            </div>
          ) : (
            preview && (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Invitee</span>
                    <strong className="text-[#0A3161]">{preview.name}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Email</span>
                    <strong className="text-[#0A3161]">{preview.email}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Department</span>
                    <strong className="text-[#0A3161]">
                      {preview.departmentName || 'Global Platform'}
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Assigned Role</span>
                    <strong className="text-[#0A3161]">{preview.roleName}</strong>
                  </div>
                </div>

                {preview.personalMessage && (
                  <div className="rounded-xl border-l-4 border-[#FF6325] bg-[#FFF5F0] p-3 text-[#0A3161]">
                    {preview.personalMessage}
                  </div>
                )}

                {submitError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 font-medium">
                    {submitError}
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    New Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={10}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 10 characters"
                      className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-9 outline-none focus:border-[#FF6325]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-1.5 space-y-1">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full transition-all ${strength.color}`}
                          style={{ width: `${strength.pct}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Password strength: <strong className="text-[#0A3161]">{strength.label}</strong>
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Confirm Password <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF6325] py-2.5 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Accept Invitation & Activate Account
                </button>
              </form>
            )
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminAcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-xs text-slate-500">
          Loading invitation...
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}

