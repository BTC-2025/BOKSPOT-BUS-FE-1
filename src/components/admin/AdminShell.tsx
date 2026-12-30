'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  ChevronRight,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Ticket,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { adminFetch, AdminPrincipal, hasAdminPermission } from '@/lib/adminAuth';
import SuperAdminHeader from './SuperAdminHeader';
import SuperAdminSidebar from './SuperAdminSidebar';

interface AdminShellProps {
  mode: 'superadmin' | 'admin';
  admin: AdminPrincipal;
  onLogout: () => void;
  onRefreshAdmin?: () => Promise<void>;
  children: React.ReactNode;
}

export default function AdminShell({
  mode,
  admin,
  onLogout,
  onRefreshAdmin,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openTicketCount, setOpenTicketCount] = useState<number | undefined>(undefined);
  const [saCollapsed, setSaCollapsed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setSaCollapsed(localStorage.getItem('bokspot_sa_sidebar_collapsed') === 'true');
    } catch {
      // Ignore
    }
  }, []);

  const handleToggleSaSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileOpen((prev) => !prev);
      return;
    }
    setSaCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('bokspot_sa_sidebar_collapsed', String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  useEffect(() => {
    if (mode !== 'superadmin' || !hasAdminPermission(admin, 'tickets.read')) {
      setOpenTicketCount(undefined);
      return;
    }
    let cancelled = false;
    adminFetch<Array<{ status?: string }>>('/tickets')
      .then((list) => {
        if (cancelled || !Array.isArray(list)) return;
        const open = list.filter((t) => t.status === 'OPEN').length;
        setOpenTicketCount(open > 0 ? open : undefined);
      })
      .catch(() => {
        if (!cancelled) setOpenTicketCount(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, admin]);

  const superAdminNav = [
    { href: '/superadmin', label: 'Super Admin Overview', icon: Activity, perm: null },
    { href: '/superadmin/admins', label: 'Admins & Permissions', icon: UserCog, perm: 'admin.accounts.manage' },
    { href: '/admin/tickets', label: 'Support Tickets', icon: Ticket, perm: 'tickets.read' },
    { href: '/admin/users', label: 'User Directory', icon: Users, perm: 'users.read' },
    { href: '/admin/settings', label: 'Platform Settings', icon: Settings, perm: 'settings.manage' },
  ];

  const adminNav = [
    { href: '/admin', label: 'Admin Overview', icon: Activity, perm: null },
    { href: '/admin/tickets', label: 'Support Tickets', icon: Ticket, perm: 'tickets.read' },
    { href: '/admin/users', label: 'Manage Users', icon: Users, perm: 'users.read' },
    { href: '/admin/settings', label: 'Platform Settings', icon: Settings, perm: 'settings.manage' },
  ];

  const rawItems = mode === 'superadmin' ? superAdminNav : adminNav;
  const navItems = rawItems.filter((item) => !item.perm || hasAdminPermission(admin, item.perm));

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200/90">
      <div className="space-y-6 p-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <Link
            href={mode === 'superadmin' ? '/superadmin' : '/admin'}
            className="flex items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0A3161] text-white font-black text-sm shadow-sm">
              B
            </div>
            <div>
              <p className="text-sm font-black tracking-tight text-[#0A3161]">
                BOKSPOT <span className="text-[#FF5201]">{mode === 'superadmin' ? 'Super' : 'Admin'}</span>
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {mode === 'superadmin' ? 'Platform Governance' : 'Operations Desk'}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== '/admin' && item.href !== '/superadmin' && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-extrabold transition-all ${
                  active
                    ? 'bg-[#FF5201] text-white shadow-sm shadow-[#FF5201]/25'
                    : 'text-[#0A3161]/80 hover:bg-slate-100 hover:text-[#0A3161]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-[#0A3161]/60'}`} />
                  <span>{item.label}</span>
                </span>
                {active && <ChevronRight className="h-3.5 w-3.5" />}
              </Link>
            );
          })}

          {mode === 'admin' && admin.roleCode === 'SUPER_ADMIN' && (
            <Link
              href="/superadmin"
              className="mt-3 flex items-center justify-between rounded-xl border border-[#0A3161]/15 bg-slate-50 px-3 py-2 text-xs font-black text-[#0A3161] hover:border-[#FF5201] hover:text-[#FF5201]"
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#FF5201]" />
                <span>Switch to Super Admin</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </nav>
      </div>

      {/* Admin Identity & Scope Summary */}
      <div className="border-t border-slate-100 p-4 space-y-3">
        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-black text-[#0A3161]">{admin.name}</span>
            <span className="shrink-0 rounded-full bg-[#0A3161] px-2 py-0.5 text-[9px] font-black text-white">
              {admin.roleCode}
            </span>
          </div>
          <p className="truncate text-[11px] font-medium text-slate-500">{admin.email}</p>
          {(admin.categoryScopes.length > 0 || admin.cityScopes.length > 0) && (
            <div className="pt-1 flex flex-wrap gap-1">
              {admin.categoryScopes.map((c) => (
                <span key={c} className="rounded bg-orange-50 px-1.5 py-0.5 text-[9px] font-bold text-[#FF5201] border border-orange-200">
                  cat: {c}
                </span>
              ))}
              {admin.cityScopes.map((c) => (
                <span key={c} className="rounded bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold text-[#0A3161] border border-sky-200">
                  city: {c}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-[#0A3161] flex">
      {mode === 'superadmin' ? (
        <Suspense fallback={null}>
          <SuperAdminSidebar
            admin={admin}
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
            badgeCounts={openTicketCount !== undefined ? { openTickets: openTicketCount } : undefined}
            collapsed={saCollapsed}
          />
        </Suspense>
      ) : (
        <>
          {/* Desktop Sidebar (Admin Mode Preserved) */}
          <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
            {SidebarContent}
          </aside>

          {/* Mobile Drawer (Admin Mode Preserved) */}
          {mobileOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div className="fixed inset-0 bg-slate-950/40" onClick={() => setMobileOpen(false)} />
              <div className="relative z-10 w-64 h-full">{SidebarContent}</div>
            </div>
          )}
        </>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {mode === 'superadmin' ? (
          <Suspense fallback={null}>
            <SuperAdminHeader
              admin={admin}
              onLogout={onLogout}
              onRefreshAdmin={onRefreshAdmin}
              onToggleSidebar={handleToggleSaSidebar}
            />
          </Suspense>
        ) : (
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between vendor-navbar px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-xl border border-white/30 bg-white/15 p-1.5 text-white hover:bg-white/25 transition-colors cursor-pointer"
              >
                <Menu className="h-4 w-4 text-white" />
              </button>
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-300 ring-2 ring-white/40" />
                <span className="text-sm font-black tracking-tight text-white">
                  BOKSPOT Admin Console
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/15 px-3 py-1 text-[11px] font-bold text-white">
                {admin.permissions.length} Permissions Active
              </span>
            </div>
          </header>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}

