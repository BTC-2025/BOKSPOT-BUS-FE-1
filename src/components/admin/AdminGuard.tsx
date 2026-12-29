'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, ShieldAlert } from 'lucide-react';
import {
  adminApi,
  AdminPrincipal,
  getStoredAdminToken,
  hasAdminPermission,
  setStoredAdminToken,
} from '@/lib/adminAuth';

interface AdminSessionContextValue {
  admin: AdminPrincipal;
  logout: () => void;
  refreshAdmin: () => Promise<void>;
}

const AdminSessionContext = createContext<AdminSessionContextValue | null>(null);

export function useAdminSession(): AdminSessionContextValue {
  const ctx = useContext(AdminSessionContext);
  if (!ctx) {
    throw new Error('useAdminSession must be used inside AdminGuard');
  }
  return ctx;
}

interface AdminGuardProps {
  children:
    | React.ReactNode
    | ((ctx: AdminSessionContextValue) => React.ReactNode);
  requireSuperAdmin?: boolean;
  requiredPermission?: string;
}

export default function AdminGuard({
  children,
  requireSuperAdmin = false,
  requiredPermission,
}: AdminGuardProps) {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminPrincipal | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifySession = useCallback(async () => {
    const token = getStoredAdminToken();
    if (!token) {
      setLoading(false);
      router.replace('/admin/login');
      return;
    }

    try {
      const profile = await adminApi.auth.me();
      setAdmin(profile);
      setAuthError(null);
      if (requireSuperAdmin && profile.roleCode !== 'SUPER_ADMIN') {
        router.replace('/admin');
        return;
      }
    } catch (err: any) {
      setStoredAdminToken(null);
      setAdmin(null);
      setAuthError(err?.message || 'Session expired');
      router.replace('/admin/login');
    } finally {
      setLoading(false);
    }
  }, [router, requireSuperAdmin]);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const logout = useCallback(() => {
    setStoredAdminToken(null);
    setAdmin(null);
    router.replace('/admin/login');
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-[#0A3161]">
        <Loader2 className="h-7 w-7 animate-spin text-[#FF5201]" />
        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Verifying Admin Session...
        </p>
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <p className="text-xs font-bold text-slate-500">{authError || 'Redirecting to Admin Login...'}</p>
      </div>
    );
  }

  if (requireSuperAdmin && admin.roleCode !== 'SUPER_ADMIN') {
    return null;
  }

  if (requiredPermission && !hasAdminPermission(admin, requiredPermission)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-base font-black text-[#0A3161]">Permission Restricted</h2>
          <p className="text-xs text-slate-600">
            Your role (<strong>{admin.roleName}</strong>) does not have the{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold">{requiredPermission}</code>{' '}
            permission.
          </p>
          <Link
            href={admin.roleCode === 'SUPER_ADMIN' ? '/superadmin' : '/admin'}
            className="inline-flex items-center rounded-xl bg-[#FF5201] px-4 py-2 text-xs font-black text-white hover:bg-[#e04800]"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const ctxValue: AdminSessionContextValue = { admin, logout, refreshAdmin: verifySession };

  return (
    <AdminSessionContext.Provider value={ctxValue}>
      {typeof children === 'function' ? children(ctxValue) : children}
    </AdminSessionContext.Provider>
  );
}
