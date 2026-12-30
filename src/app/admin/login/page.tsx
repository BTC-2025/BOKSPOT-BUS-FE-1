'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  adminApi,
  getAdminLandingRoute,
  getStoredAdminToken,
  setStoredAdminToken,
} from '@/lib/adminAuth';

export default function UnifiedAdminLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'invite'>('login');

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [needsMfa, setNeedsMfa] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Accept invite state
  const [inviteToken, setInviteToken] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [invitePassword, setInvitePassword] = useState('');
  const [invitePreview, setInvitePreview] = useState<{
    email: string;
    name: string;
    roleCode: string;
    roleName: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tokenParam = params.get('invite');
      if (tokenParam) {
        setInviteToken(tokenParam);
        setMode('invite');
      }
    }

    const existingToken = getStoredAdminToken();
    if (!existingToken) {
      setCheckingSession(false);
      return;
    }

    adminApi.auth
      .me()
      .then((profile) => {
        router.replace(getAdminLandingRoute(profile.roleCode));
      })
      .catch(() => {
        setStoredAdminToken(null);
        setCheckingSession(false);
      });
  }, [router]);

  useEffect(() => {
    const clean = inviteToken.trim();
    if (mode !== 'invite' || clean.length < 10) {
      setInvitePreview(null);
      return;
    }

    let cancelled = false;
    adminApi.auth
      .previewInvite(clean)
      .then((info) => {
        if (cancelled) return;
        setInvitePreview(info);
        setEmail(info.email);
        if (!inviteName.trim() && info.name) {
          setInviteName(info.name);
        }
      })
      .catch(() => {
        if (!cancelled) setInvitePreview(null);
      });

    return () => {
      cancelled = true;
    };
  }, [inviteToken, mode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !password) {
      setError('Please enter your admin email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await adminApi.auth.login(email.trim(), password, needsMfa ? mfaCode.trim() : undefined);
      setStoredAdminToken(res.accessToken);
      setSuccess(`Signed in as ${res.admin.roleName}. Redirecting...`);
      router.replace(getAdminLandingRoute(res.admin.roleCode));
    } catch (err: any) {
      const msg = String(err?.message || 'Authentication failed');
      if (msg.toLowerCase().includes('mfa')) {
        setNeedsMfa(true);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!inviteToken.trim() || invitePassword.length < 10) {
      setError('Valid invite token and a password of at least 10 characters are required.');
      return;
    }

    setLoading(true);
    try {
      const activated = await adminApi.auth.acceptInvite(
        inviteToken.trim(),
        invitePassword,
        inviteName.trim() || undefined,
      );
      setEmail(activated.email);
      try {
        const loginRes = await adminApi.auth.login(activated.email, invitePassword);
        setStoredAdminToken(loginRes.accessToken);
        setSuccess(`Account activated! Signing in as ${loginRes.admin.roleName}...`);
        router.replace(getAdminLandingRoute(loginRes.admin.roleCode));
        return;
      } catch {
        setSuccess(`Account activated for ${activated.email}! Please sign in with your new password.`);
        setMode('login');
        setInviteToken('');
        setInvitePassword('');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to activate invite');
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-[#FF5201]" />
        <p className="text-xs font-bold text-slate-500">Checking existing admin session...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-[#0A3161] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A3161] text-white font-black text-lg shadow-md">
            B
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#0A3161]">
            BOKSPOT <span className="text-[#FF5201]">Admin Portal</span>
          </h1>
          <p className="text-xs font-semibold text-slate-500">
            Unified RBAC Sign-In for Super Admin &amp; Platform Admins
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 space-y-5">
          {/* Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`rounded-xl py-2 text-xs font-black transition-all cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#0A3161] shadow-xs' : 'text-slate-500 hover:text-[#0A3161]'
              }`}
            >
              Admin Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('invite');
                setError(null);
              }}
              className={`rounded-xl py-2 text-xs font-black transition-all cursor-pointer ${
                mode === 'invite' ? 'bg-white text-[#0A3161] shadow-xs' : 'text-slate-500 hover:text-[#0A3161]'
              }`}
            >
              Accept Invite
            </button>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Admin Email
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 focus-within:border-[#FF5201] focus-within:bg-white">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@bokspot.com"
                    required
                    className="w-full bg-transparent text-xs font-bold text-[#0A3161] outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Password
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 focus-within:border-[#FF5201] focus-within:bg-white">
                  <Lock className="h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                    className="w-full bg-transparent text-xs font-bold text-[#0A3161] outline-none placeholder:text-slate-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="text-slate-400 hover:text-[#0A3161] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {needsMfa && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-[#FF5201]">
                    6-Digit Authenticator Code (MFA)
                  </label>
                  <div className="flex items-center gap-2.5 rounded-2xl border border-orange-300 bg-orange-50/40 px-3.5 py-2.5 focus-within:border-[#FF5201] focus-within:bg-white">
                    <ShieldCheck className="h-4 w-4 text-[#FF5201]" />
                    <input
                      type="text"
                      maxLength={6}
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="123456"
                      required
                      className="w-full bg-transparent text-xs font-black tracking-widest text-[#0A3161] outline-none"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FF5201] py-3 text-xs font-black text-white shadow-lg shadow-[#FF5201]/25 transition-all hover:bg-[#e04800] disabled:opacity-60 cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                <span>{loading ? 'Signing In...' : 'Sign In to Admin Console'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleAcceptInvite} className="space-y-4">
              {invitePreview && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-[#0A3161]">
                  <div className="font-black">Activating: {invitePreview.email}</div>
                  <div className="text-[11px] font-semibold text-slate-600">
                    Assigned Role: <span className="font-bold text-[#0A3161]">{invitePreview.roleName}</span> ({invitePreview.roleCode})
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Invite Token
                </label>
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 focus-within:border-[#FF5201] focus-within:bg-white">
                  <KeyRound className="h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={inviteToken}
                    onChange={(e) => setInviteToken(e.target.value)}
                    placeholder="Paste invite token from Super Admin"
                    required
                    className="w-full bg-transparent text-xs font-bold text-[#0A3161] outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Display Name (Optional)
                </label>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-bold text-[#0A3161] outline-none focus:border-[#FF5201] focus:bg-white"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Set Password (min 10 chars)
                </label>
                <input
                  type="password"
                  value={invitePassword}
                  onChange={(e) => setInvitePassword(e.target.value)}
                  placeholder="Strong password"
                  required
                  minLength={10}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-bold text-[#0A3161] outline-none focus:border-[#FF5201] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0A3161] py-3 text-xs font-black text-white shadow-md transition-all hover:bg-[#FF5201] disabled:opacity-60 cursor-pointer"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                <span>{loading ? 'Activating...' : 'Activate Admin Account'}</span>
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-[11px] font-semibold text-slate-500">
          Merchant Business Console?{' '}
          <Link href="/" className="font-black text-[#FF5201] hover:underline">
            Sign in at Business Portal
          </Link>
        </p>
      </div>
    </div>
  );
}

