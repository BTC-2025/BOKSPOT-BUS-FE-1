'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  Activity,
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Monitor,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Ticket,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  adminApi,
  AdminNotificationItem,
  AdminPrincipal,
  AdminSearchResults,
  AdminSessionItem,
  AdminSystemHealth,
  hasAdminPermission,
  setStoredAdminToken,
} from '@/lib/adminAuth';
import { getInitials, SUPER_ADMIN_NAV_SECTIONS } from './superAdminNavConfig';

interface SuperAdminHeaderProps {
  admin: AdminPrincipal;
  onLogout: () => void;
  onRefreshAdmin?: () => Promise<void>;
  onToggleSidebar: () => void;
}

interface SearchableModule {
  id: string;
  section: string;
  parent?: string;
  label: string;
  href?: string;
  comingSoon?: boolean;
}

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  if (!pw) return { label: 'Empty', score: 0, color: 'bg-slate-200' };
  let score = 0;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', score: 1, color: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', score: 2, color: 'bg-amber-500' };
  if (score === 3) return { label: 'Good', score: 3, color: 'bg-sky-500' };
  return { label: 'Strong', score: 4, color: 'bg-emerald-500' };
}

function formatRelativeTime(iso?: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return d.toLocaleDateString();
}

export default function SuperAdminHeader({
  admin,
  onLogout,
  onRefreshAdmin,
  onToggleSidebar,
}: SuperAdminHeaderProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentTab = searchParams.get('tab');

  // Popovers & Modals
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'profile' | 'password' | 'security' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<AdminSearchResults | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Notifications State
  const [notifications, setNotifications] = useState<AdminNotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);

  // System Health State
  const [health, setHealth] = useState<AdminSystemHealth | null>(null);

  // My Profile State
  const [profileName, setProfileName] = useState(admin.name);
  const [profilePhone, setProfilePhone] = useState(admin.phone || '');
  const [profileAvatarUrl, setProfileAvatarUrl] = useState(admin.avatarUrl || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Change Password State
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showCurPw, setShowCurPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Security & MFA + Sessions State
  const [mfaSetupData, setMfaSetupData] = useState<{
    secret: string;
    otpauthUrl: string;
    qrCodeDataUrl: string;
  } | null>(null);
  const [mfaVerifyCode, setMfaVerifyCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [mfaActionPassword, setMfaActionPassword] = useState('');
  const [mfaActionCode, setMfaActionCode] = useState('');
  const [mfaMode, setMfaMode] = useState<'idle' | 'disable' | 'regen'>('idle');
  const [mfaBusy, setMfaBusy] = useState(false);
  const [mfaMsg, setMfaMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [sessions, setSessions] = useState<AdminSessionItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  // Sync profile fields when admin updates
  useEffect(() => {
    setProfileName(admin.name);
    setProfilePhone(admin.phone || '');
    setProfileAvatarUrl(admin.avatarUrl || '');
  }, [admin]);

  const fetchHealthAndNotifications = useCallback(async () => {
    try {
      const [h, n] = await Promise.all([
        adminApi.systemHealth().catch(() => null),
        adminApi.notifications.list(20).catch(() => null),
      ]);
      if (h) {
        setHealth(h);
      } else {
        setHealth({
          status: 'offline',
          database: 'down',
          dbLatencyMs: null,
          redis: 'down',
          uptimeSeconds: 0,
          timestamp: new Date().toISOString(),
        });
      }
      if (n) {
        setNotifications(n.items);
        setUnreadCount(n.unreadCount);
      }
    } catch {
      // Ignore transient poll failures
    }
  }, []);

  useEffect(() => {
    fetchHealthAndNotifications();
    const timer = setInterval(fetchHealthAndNotifications, 30000);
    return () => clearInterval(timer);
  }, [fetchHealthAndNotifications]);

  // Debounced Backend Global Search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!searchOpen || q.length < 2) {
      setSearchResults(null);
      setSearchError(null);
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    const t = setTimeout(() => {
      adminApi
        .search(q)
        .then((res) => {
          setSearchResults(res);
          setSearchLoading(false);
        })
        .catch((err: any) => {
          setSearchError(err?.message || 'Search failed');
          setSearchLoading(false);
        });
    }, 250);
    return () => clearTimeout(t);
  }, [searchQuery, searchOpen]);

  // Load sessions whenever Security modal opens
  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const list = await adminApi.auth.sessions();
      setSessions(list);
    } catch {
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeModal === 'security') {
      loadSessions();
      setMfaMsg(null);
      setMfaSetupData(null);
      setMfaVerifyCode('');
      setMfaMode('idle');
      setMfaActionPassword('');
      setMfaActionCode('');
    } else if (activeModal === 'profile') {
      setProfileMsg(null);
    } else if (activeModal === 'password') {
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      setPwMsg(null);
    }
  }, [activeModal, loadSessions]);

  // Searchable modules from centralized Super Admin config
  const searchableModules = useMemo<SearchableModule[]>(() => {
    const items: SearchableModule[] = [];
    for (const section of SUPER_ADMIN_NAV_SECTIONS) {
      for (const item of section.items) {
        if (item.permission && !hasAdminPermission(admin, item.permission)) continue;
        if (item.href) {
          items.push({
            id: item.id,
            section: section.title,
            label: item.label,
            href: item.href,
            comingSoon: item.comingSoon,
          });
        }
        if (item.children) {
          for (const child of item.children) {
            if (child.permission && !hasAdminPermission(admin, child.permission)) continue;
            items.push({
              id: child.id,
              section: section.title,
              parent: item.label,
              label: child.label,
              href: child.href,
              comingSoon: child.comingSoon,
            });
          }
        }
      }
    }
    return items;
  }, [admin]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchableModules.filter((m) => !m.comingSoon && m.href);
    return searchableModules.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        (m.parent && m.parent.toLowerCase().includes(q)) ||
        m.section.toLowerCase().includes(q),
    );
  }, [searchQuery, searchableModules]);

  // Dynamic breadcrumb from current /superadmin/* route & ?tab=
  const breadcrumbs = useMemo(() => {
    const crumbs: Array<{ label: string; href?: string }> = [
      { label: 'Super Admin', href: '/superadmin' },
    ];
    if (pathname === '/superadmin') {
      crumbs.push({ label: 'Dashboard' });
    } else if (pathname.startsWith('/superadmin/departments')) {
      crumbs.push({ label: 'Admins & Permissions', href: '/superadmin/admins?tab=accounts' });
      crumbs.push({ label: 'Departments' });
    } else if (pathname.startsWith('/superadmin/roles')) {
      crumbs.push({ label: 'Admins & Permissions', href: '/superadmin/admins' });
      crumbs.push({ label: 'Roles & Permissions' });
    } else if (pathname.startsWith('/superadmin/invitations')) {
      crumbs.push({ label: 'Admins & Permissions', href: '/superadmin/admins' });
      crumbs.push({ label: 'Invitations' });
    } else if (pathname.startsWith('/superadmin/access-management')) {
      crumbs.push({ label: 'Admins & Permissions', href: '/superadmin/admins' });
      crumbs.push({ label: 'Access Management' });
    } else if (pathname.startsWith('/superadmin/activity-logs')) {
      crumbs.push({ label: 'Admins & Permissions', href: '/superadmin/admins' });
      crumbs.push({ label: 'Activity Logs' });
    } else if (pathname.startsWith('/superadmin/admins')) {
      crumbs.push({ label: 'Administration' });
      const tabLabel =
        currentTab === 'roles'
          ? 'Roles & Permissions'
          : currentTab === 'invitations'
            ? 'Invitations'
            : currentTab === 'audit'
              ? 'Audit Logs'
              : 'All Admins';
      crumbs.push({ label: tabLabel });
    } else if (pathname.startsWith('/superadmin/users')) {
      crumbs.push({ label: 'Customer Management' });
      crumbs.push({ label: 'All Customers' });
    } else if (pathname.startsWith('/superadmin/tickets')) {
      crumbs.push({ label: 'Support & Disputes' });
      crumbs.push({ label: 'Support Tickets' });
    } else if (pathname.startsWith('/superadmin/settings')) {
      crumbs.push({ label: 'Platform Settings' });
      crumbs.push({ label: 'General Settings' });
    } else {
      crumbs.push({ label: 'Console' });
    }
    return crumbs;
  }, [pathname, currentTab]);

  // Ctrl+K / Cmd+K shortcut & Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 30);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen restriction
    }
  };

  const handleOpenNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    setProfileOpen(false);
    if (next) {
      setNotifLoading(true);
      try {
        const res = await adminApi.notifications.list(20);
        setNotifications(res.items);
        setUnreadCount(res.unreadCount);
      } catch {
        // Keep existing state
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const handleNotificationClick = async (item: AdminNotificationItem) => {
    if (!item.isRead) {
      try {
        await adminApi.notifications.markRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)),
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    setNotifOpen(false);
    if (item.link && item.link.startsWith('/superadmin')) {
      router.push(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await adminApi.notifications.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileName.trim().length < 2) {
      setProfileMsg({ type: 'err', text: 'Name must be at least 2 characters.' });
      return;
    }
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      await adminApi.auth.updateProfile({
        name: profileName.trim(),
        phone: profilePhone.trim() || undefined,
        avatarUrl: profileAvatarUrl.trim() || undefined,
      });
      await onRefreshAdmin?.();
      setProfileMsg({ type: 'ok', text: 'Profile updated in PostgreSQL.' });
    } catch (err: any) {
      setProfileMsg({ type: 'err', text: err?.message || 'Failed to update profile.' });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 10) {
      setPwMsg({ type: 'err', text: 'New password must be at least 10 characters.' });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ type: 'err', text: 'New password and confirmation do not match.' });
      return;
    }
    setPwSaving(true);
    setPwMsg(null);
    try {
      const res = await adminApi.auth.changePassword({
        currentPassword: curPw,
        newPassword: newPw,
      });
      setStoredAdminToken(res.accessToken);
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      setPwMsg({ type: 'ok', text: 'Password updated and all prior sessions revoked.' });
    } catch (err: any) {
      setPwMsg({ type: 'err', text: err?.message || 'Failed to change password.' });
    } finally {
      setPwSaving(false);
    }
  };

  const handleStartMfaSetup = async () => {
    setMfaBusy(true);
    setMfaMsg(null);
    try {
      const res = await adminApi.auth.setupMfa();
      setMfaSetupData(res);
    } catch (err: any) {
      setMfaMsg({ type: 'err', text: err?.message || 'Failed to initialize MFA setup.' });
    } finally {
      setMfaBusy(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaBusy(true);
    setMfaMsg(null);
    try {
      const res = await adminApi.auth.verifyMfa(mfaVerifyCode.trim());
      setMfaSetupData(null);
      setMfaVerifyCode('');
      if (res.recoveryCodes) setRecoveryCodes(res.recoveryCodes);
      await onRefreshAdmin?.();
      setMfaMsg({ type: 'ok', text: 'MFA enabled. Save your recovery codes securely.' });
    } catch (err: any) {
      setMfaMsg({ type: 'err', text: err?.message || 'Invalid 6-digit verification code.' });
    } finally {
      setMfaBusy(false);
    }
  };

  const handleMfaWithPasswordAction = async (e: React.FormEvent) => {
    e.preventDefault();
    setMfaBusy(true);
    setMfaMsg(null);
    try {
      if (mfaMode === 'disable') {
        await adminApi.auth.disableMfa(mfaActionPassword, mfaActionCode.trim());
        setRecoveryCodes(null);
        await onRefreshAdmin?.();
        setMfaMsg({ type: 'ok', text: 'MFA disabled on your account.' });
      } else if (mfaMode === 'regen') {
        const res = await adminApi.auth.regenerateRecoveryCodes(
          mfaActionPassword,
          mfaActionCode.trim(),
        );
        setRecoveryCodes(res.recoveryCodes);
        setMfaMsg({ type: 'ok', text: '8 new recovery codes generated.' });
      }
      setMfaMode('idle');
      setMfaActionPassword('');
      setMfaActionCode('');
    } catch (err: any) {
      setMfaMsg({ type: 'err', text: err?.message || 'Verification failed.' });
    } finally {
      setMfaBusy(false);
    }
  };

  const handleRevokeSession = async (sessionId: string, isCurrent: boolean) => {
    try {
      await adminApi.auth.revokeSession(sessionId);
      if (isCurrent) {
        onLogout();
        return;
      }
      await loadSessions();
    } catch (err: any) {
      setMfaMsg({ type: 'err', text: err?.message || 'Failed to revoke session.' });
    }
  };

  const handleRevokeOtherSessions = async () => {
    try {
      const res = await adminApi.auth.revokeOtherSessions();
      await loadSessions();
      setMfaMsg({ type: 'ok', text: `Revoked ${res.revokedCount} other active session(s).` });
    } catch (err: any) {
      setMfaMsg({ type: 'err', text: err?.message || 'Failed to revoke other sessions.' });
    }
  };

  const handleNavigate = (href?: string) => {
    if (!href) return;
    setSearchOpen(false);
    router.push(href);
  };

  const pwStrength = getPasswordStrength(newPw);

  const healthDotClass =
    health?.status === 'online'
      ? 'bg-emerald-300 ring-white/40'
      : health?.status === 'degraded'
        ? 'bg-amber-300 ring-white/40'
        : 'bg-rose-400 ring-white/60';
  const healthLabel =
    health?.status === 'online'
      ? `Online (DB ${health.dbLatencyMs ?? 0}ms · Redis UP)`
      : health?.status === 'degraded'
        ? `Degraded (DB UP · Redis DOWN)`
        : 'System Offline';

  const hasAnyBackendResults = Boolean(
    searchResults &&
    (searchResults.customers.length ||
      searchResults.businesses.length ||
      searchResults.bookings.length ||
      searchResults.tickets.length ||
      searchResults.admins.length),
  );

  return (
    <>
      <div className="sticky top-0 z-30 shrink-0">
        {/* PRIMARY HEADER — Solid BOKSPOT Orange (#ff6325) */}
        <header className="bokspot-superadmin-header flex h-14 sm:h-16 items-center justify-between gap-3 border-b border-white/20 px-3 sm:px-6 text-white">
          {/* Left: Sidebar Toggle & Console Label with Live System Health */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation sidebar"
              title="Toggle Sidebar"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white transition-all hover:scale-105 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Menu className="h-4 w-4 text-white" strokeWidth={2} />
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span
                title={healthLabel}
                aria-label={healthLabel}
                className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-2 ${healthDotClass}`}
              />
              <span className="truncate text-xs sm:text-sm font-black tracking-tight text-white">
                Super Admin Console
              </span>
              {health && (
                <span
                  title={healthLabel}
                  className="hidden xl:inline-flex items-center rounded-full border border-white/25 bg-black/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white"
                >
                  {health.status}
                </span>
              )}
            </div>
          </div>

          {/* Center: Global Search with Ctrl+K */}
          <div className="hidden md:flex flex-1 max-w-md justify-center">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex w-full items-center justify-between gap-3 rounded-full border border-white/25 bg-white/12 hover:bg-white/20 px-3.5 py-1.5 text-xs text-white/90 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0 text-white" strokeWidth={2} />
                <span className="truncate font-medium text-white/90">
                  Search modules, customers, tickets, admins...
                </span>
              </span>
              <kbd className="shrink-0 rounded-full border border-white/25 bg-black/15 px-2 py-0.5 text-[10px] font-bold text-white">
                Ctrl+K
              </kbd>
            </button>
          </div>

          {/* Right: Mobile Search, Notifications, Fullscreen, Profile Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search modules and records"
              title="Search (Ctrl+K)"
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
            >
              <Search className="h-4 w-4 text-white" strokeWidth={2} />
            </button>

            {/* Notifications Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={handleOpenNotifications}
                aria-label="Notifications"
                title="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white transition-all hover:scale-105 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <Bell className="h-4 w-4 text-white" strokeWidth={2} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0A3161] px-1 text-[9px] font-black text-white ring-2 ring-[#FF5201]">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 text-[#0A3161] shadow-xl z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-[#0A3161]">Notifications</span>
                      <span className="rounded-full bg-[#FFF5F0] px-2 py-0.5 text-[10px] font-bold text-[#FF5201]">
                        {unreadCount} unread
                      </span>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A3161] hover:text-[#FF5201] cursor-pointer"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Mark all read
                      </button>
                    )}
                  </div>

                  {notifLoading ? (
                    <div className="flex items-center justify-center py-6 gap-2 text-xs text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin text-[#FF5201]" /> Loading...
                    </div>
                  ) : notifications.length === 0 ? (
                    <p className="py-6 text-center text-xs font-medium text-slate-500">
                      No admin notifications yet.
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full text-left px-2.5 py-2.5 rounded-xl transition-colors hover:bg-[#FFF5F0] cursor-pointer ${!n.isRead ? 'bg-blue-50/50' : ''
                            }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold text-[#0A3161]">{n.title}</span>
                            <span className="shrink-0 text-[10px] font-medium text-slate-400">
                              {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white transition-all hover:scale-105 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-white" strokeWidth={2} />
              ) : (
                <Maximize2 className="h-4 w-4 text-white" strokeWidth={2} />
              )}
            </button>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 pl-1.5 pr-2.5 py-1 text-white transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {admin.avatarUrl ? (
                  <img
                    src={admin.avatarUrl}
                    alt={admin.name}
                    className="h-7 w-7 shrink-0 rounded-full object-cover border border-white/40"
                  />
                ) : (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0A3161] text-[11px] font-black text-white">
                    {getInitials(admin.name)}
                  </div>
                )}
                <span className="hidden sm:inline sm:max-w-[140px] lg:max-w-none truncate text-xs font-bold text-white">
                  {admin.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-white/90" strokeWidth={2} />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 text-[#0A3161] shadow-xl z-50"
                >
                  <div className="border-b border-slate-100 px-3 py-2 mb-1">
                    <p className="text-xs font-black text-[#0A3161]">{admin.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{admin.email}</p>
                    <span className="mt-1 inline-block rounded bg-[#0A3161] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                      {admin.roleName}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      setActiveModal('profile');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#0A3161] hover:bg-[#FFF5F0] hover:text-[#FF5201] cursor-pointer"
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>My Profile</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      setActiveModal('password');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#0A3161] hover:bg-[#FFF5F0] hover:text-[#FF5201] cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Change Password</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      setActiveModal('security');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#0A3161] hover:bg-[#FFF5F0] hover:text-[#FF5201] cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Security & MFA</span>
                  </button>

                  <Link
                    href="/superadmin/activity-logs"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#0A3161] hover:bg-[#FFF5F0] hover:text-[#FF5201]"
                  >
                    <Activity className="h-3.5 w-3.5" />
                    <span>Activity History</span>
                  </Link>

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* SECONDARY HEADER — Light Blue Strip matching Customer App */}
        <div className="bokspot-superadmin-subnav flex h-10 items-center justify-between gap-3 bg-[#EFF6FF] border-b border-blue-200/70 px-3 sm:px-6 text-xs">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#0A3161]/40" />}
                  {crumb.href && !isLast ? (
                    <Link
                      href={crumb.href}
                      className="truncate font-semibold text-[#0A3161]/75 hover:text-[#FF5201] transition-colors"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span
                      className={`truncate ${isLast ? 'font-bold text-[#FF5201]' : 'font-semibold text-[#0A3161]/75'
                        }`}
                    >
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {hasAdminPermission(admin, 'tickets.read') && (
              <Link
                href="/superadmin/tickets"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${pathname.startsWith('/superadmin/tickets')
                  ? 'border-[#FF5201] bg-[#FF5201] text-white'
                  : 'border-[#0A3161]/20 bg-white/80 text-[#0A3161] hover:border-[#FF5201] hover:text-[#FF5201]'
                  }`}
              >
                <Ticket className="h-3 w-3" />
                <span className="hidden sm:inline">Support Tickets</span>
              </Link>
            )}
            {hasAdminPermission(admin, 'settings.manage') && (
              <Link
                href="/superadmin/settings"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${pathname.startsWith('/superadmin/settings')
                  ? 'border-[#FF5201] bg-[#FF5201] text-white'
                  : 'border-[#0A3161]/20 bg-white/80 text-[#0A3161] hover:border-[#FF5201] hover:text-[#FF5201]'
                  }`}
              >
                <Settings className="h-3 w-3" />
                <span className="hidden sm:inline">Settings</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* GLOBAL SEARCH MODAL (Ctrl+K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/45 pt-16 px-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3">
              <Search className="h-4 w-4 text-[#FF5201]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const firstActive = filteredModules.find((m) => !m.comingSoon && m.href);
                    if (firstActive?.href) handleNavigate(firstActive.href);
                  }
                }}
                placeholder="Search modules, customers, businesses, bookings, tickets, admins..."
                className="w-full bg-transparent text-xs font-semibold text-[#0A3161] outline-none placeholder:text-slate-400"
              />
              {searchLoading && <Loader2 className="h-4 w-4 animate-spin text-[#FF5201]" />}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto p-2.5 space-y-3">
              {/* Navigation Modules */}
              <div>
                <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Modules
                </div>
                {filteredModules.length === 0 ? (
                  <p className="px-2 py-2 text-xs text-slate-400">No matching modules.</p>
                ) : (
                  <div className="space-y-0.5">
                    {filteredModules.slice(0, 8).map((mod) => (
                      <button
                        key={mod.id}
                        type="button"
                        disabled={Boolean(mod.comingSoon || !mod.href)}
                        onClick={() => handleNavigate(mod.href)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${mod.comingSoon || !mod.href
                          ? 'text-slate-400 cursor-not-allowed'
                          : 'font-semibold text-[#0A3161] hover:bg-[#FFF5F0] hover:text-[#FF5201] cursor-pointer'
                          }`}
                      >
                        <span>
                          {mod.label}
                          <span className="ml-2 text-[10px] font-medium text-slate-400">
                            {mod.parent ? `${mod.section} · ${mod.parent}` : mod.section}
                          </span>
                        </span>
                        {mod.comingSoon ? (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-400">
                            Soon
                          </span>
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Backend Search Results */}
              {searchQuery.trim().length >= 2 && (
                <div className="border-t border-slate-100 pt-2.5 space-y-2.5">
                  <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Database Records
                  </div>
                  {searchError ? (
                    <p className="px-2 text-xs text-rose-600 font-semibold">{searchError}</p>
                  ) : !searchLoading && !hasAnyBackendResults ? (
                    <p className="px-2 py-2 text-xs text-slate-500">
                      No matching customers, businesses, bookings, tickets, or admins found.
                    </p>
                  ) : searchResults ? (
                    <div className="space-y-2">
                      {searchResults.admins.map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => handleNavigate('/superadmin/admins?tab=accounts')}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[#FFF5F0] cursor-pointer"
                        >
                          <span className="font-semibold text-[#0A3161]">
                            {a.name} <span className="text-slate-400 font-normal">({a.email})</span>
                          </span>
                          <span className="rounded bg-[#0A3161] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            ADMIN · {a.role.code}
                          </span>
                        </button>
                      ))}
                      {searchResults.customers.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleNavigate('/superadmin/users')}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[#FFF5F0] cursor-pointer"
                        >
                          <span className="font-semibold text-[#0A3161]">
                            {c.name} <span className="text-slate-400 font-normal">({c.email})</span>
                          </span>
                          <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold text-[#0A3161]">
                            CUSTOMER
                          </span>
                        </button>
                      ))}
                      {searchResults.businesses.map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-[#0A3161] bg-slate-50/70"
                        >
                          <span className="font-semibold">
                            {b.name} <span className="text-slate-400 font-normal">({b.city})</span>
                          </span>
                          <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                            BUSINESS
                          </span>
                        </div>
                      ))}
                      {searchResults.tickets.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => handleNavigate('/superadmin/tickets')}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs hover:bg-[#FFF5F0] cursor-pointer"
                        >
                          <span className="font-semibold text-[#0A3161] truncate">
                            [{t.ticketCode}] {t.subject}
                          </span>
                          <span className="shrink-0 rounded bg-orange-100 px-1.5 py-0.5 text-[9px] font-bold text-[#FF5201]">
                            TICKET · {t.status}
                          </span>
                        </button>
                      ))}
                      {searchResults.bookings.map((bk) => (
                        <div
                          key={bk.id}
                          className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-[#0A3161] bg-slate-50/70"
                        >
                          <span className="font-semibold">
                            {bk.bookingReference} · {bk.currency} {bk.totalAmount}
                          </span>
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[9px] font-bold text-slate-700">
                            BOOKING · {bk.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MY PROFILE MODAL */}
      {activeModal === 'profile' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setActiveModal(null)}
        >
          <form
            onSubmit={handleSaveProfile}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-[#0A3161]">My Profile</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {profileMsg && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-bold ${profileMsg.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
              >
                {profileMsg.text}
              </div>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Email</span>
                <span className="font-bold text-[#0A3161]">{admin.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Role</span>
                <span className="font-bold text-[#FF5201]">
                  {admin.roleName} ({admin.roleCode})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="font-bold text-emerald-700">{admin.status || 'ACTIVE'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Last Login</span>
                <span className="font-semibold text-[#0A3161]">
                  {formatRelativeTime(admin.lastLoginAt)}
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#0A3161] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#0A3161] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
              </div>
              <div>
                <label className="block font-bold text-[#0A3161] mb-1">Profile Image URL</label>
                <input
                  type="url"
                  value={profileAvatarUrl}
                  onChange={(e) => setProfileAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5201] px-4 py-2 text-xs font-black text-white hover:bg-[#e04800] disabled:opacity-60 cursor-pointer"
              >
                {profileSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {activeModal === 'password' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setActiveModal(null)}
        >
          <form
            onSubmit={handleChangePassword}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-[#0A3161]">Change Password</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {pwMsg && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-bold ${pwMsg.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
              >
                {pwMsg.text}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-[#0A3161] mb-1">Current Password</label>
                <div className="flex items-center rounded-xl border border-slate-200 px-3 py-2 focus-within:border-[#FF5201]">
                  <input
                    type={showCurPw ? 'text' : 'password'}
                    required
                    value={curPw}
                    onChange={(e) => setCurPw(e.target.value)}
                    className="w-full bg-transparent font-semibold text-[#0A3161] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurPw((v) => !v)}
                    className="text-slate-400 hover:text-[#0A3161] cursor-pointer"
                  >
                    {showCurPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#0A3161] mb-1">
                  New Password (min 10 chars)
                </label>
                <div className="flex items-center rounded-xl border border-slate-200 px-3 py-2 focus-within:border-[#FF5201]">
                  <input
                    type={showNewPw ? 'text' : 'password'}
                    required
                    minLength={10}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    className="w-full bg-transparent font-semibold text-[#0A3161] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    className="text-slate-400 hover:text-[#0A3161] cursor-pointer"
                  >
                    {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {newPw && (
                  <div className="mt-1.5 space-y-1">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((idx) => (
                        <div
                          key={idx}
                          className={`h-1 rounded-full ${pwStrength.score >= idx ? pwStrength.color : 'bg-slate-200'
                            }`}
                        />
                      ))}
                    </div>
                    <p className="text-[10px] font-bold text-slate-500">
                      Strength: {pwStrength.label}
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-[#0A3161] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0A3161] outline-none focus:border-[#FF5201]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={pwSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5201] px-4 py-2 text-xs font-black text-white hover:bg-[#e04800] disabled:opacity-60 cursor-pointer"
              >
                {pwSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Update Password</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SECURITY & MFA + ACTIVE SESSIONS MODAL */}
      {activeModal === 'security' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-black text-[#0A3161]">Security, MFA & Active Sessions</h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {mfaMsg && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-bold ${mfaMsg.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
              >
                {mfaMsg.text}
              </div>
            )}

            {/* MFA Section */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-black text-[#0A3161]">Two-Factor Authentication (TOTP)</h4>
                  <p className="text-[11px] text-slate-500">
                    Protect your Super Admin account with an authenticator app.
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black ${admin.mfaEnabled
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                >
                  {admin.mfaEnabled ? 'ENABLED' : 'NOT ENABLED'}
                </span>
              </div>

              {!admin.mfaEnabled && !mfaSetupData && (
                <button
                  type="button"
                  disabled={mfaBusy}
                  onClick={handleStartMfaSetup}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3161] px-4 py-2 text-xs font-black text-white hover:bg-[#FF5201] cursor-pointer"
                >
                  {mfaBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Enable Two-Factor Authentication</span>
                </button>
              )}

              {mfaSetupData && (
                <form onSubmit={handleVerifyMfa} className="space-y-3 border-t border-slate-100 pt-3">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <img
                      src={mfaSetupData.qrCodeDataUrl}
                      alt="MFA QR Code"
                      className="h-36 w-36 rounded-xl border border-slate-200 p-1 bg-white"
                    />
                    <div className="space-y-2 text-xs flex-1">
                      <p className="font-semibold text-[#0A3161]">
                        Scan this QR code in Google Authenticator / Authy, or enter the secret key:
                      </p>
                      <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#0A3161]">
                        <span className="truncate">{mfaSetupData.secret}</span>
                        <button
                          type="button"
                          onClick={() => navigator.clipboard.writeText(mfaSetupData.secret)}
                          className="shrink-0 text-slate-500 hover:text-[#FF5201] cursor-pointer"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={6}
                          required
                          value={mfaVerifyCode}
                          onChange={(e) => setMfaVerifyCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="6-digit code"
                          className="w-36 rounded-xl border border-slate-200 px-3 py-1.5 font-mono font-bold text-[#0A3161] outline-none focus:border-[#FF5201]"
                        />
                        <button
                          type="submit"
                          disabled={mfaBusy}
                          className="rounded-xl bg-[#FF5201] px-4 py-1.5 text-xs font-black text-white hover:bg-[#e04800] cursor-pointer"
                        >
                          Verify & Enable
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              )}

              {admin.mfaEnabled && mfaMode === 'idle' && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setMfaMode('regen')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#0A3161] hover:border-[#FF5201] cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Regenerate Recovery Codes
                  </button>
                  <button
                    type="button"
                    onClick={() => setMfaMode('disable')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    Disable MFA
                  </button>
                </div>
              )}

              {mfaMode !== 'idle' && (
                <form
                  onSubmit={handleMfaWithPasswordAction}
                  className="space-y-2.5 border-t border-slate-100 pt-3 text-xs"
                >
                  <p className="font-bold text-[#0A3161]">
                    {mfaMode === 'disable'
                      ? 'Re-authenticate to disable MFA'
                      : 'Re-authenticate to regenerate recovery codes'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="password"
                      required
                      value={mfaActionPassword}
                      onChange={(e) => setMfaActionPassword(e.target.value)}
                      placeholder="Current password"
                      className="rounded-xl border border-slate-200 px-3 py-1.5 font-semibold outline-none focus:border-[#FF5201]"
                    />
                    <input
                      type="text"
                      required
                      value={mfaActionCode}
                      onChange={(e) => setMfaActionCode(e.target.value)}
                      placeholder={mfaMode === 'disable' ? 'TOTP or recovery code' : '6-digit TOTP code'}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 font-mono font-semibold outline-none focus:border-[#FF5201]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={mfaBusy}
                      className="rounded-xl bg-[#FF5201] px-3.5 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setMfaMode('idle')}
                      className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-600 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {recoveryCodes && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-900">
                      One-Time Recovery Codes (Shown Once)
                    </span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText(recoveryCodes.join('\n'))}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A3161] hover:text-[#FF5201] cursor-pointer"
                    >
                      <Copy className="h-3 w-3" /> Copy All
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-[11px] font-bold text-[#0A3161]">
                    {recoveryCodes.map((c) => (
                      <div key={c} className="rounded bg-white px-2 py-1 border border-amber-200 text-center">
                        {c}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Active Sessions Section */}
            <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-[#0A3161]">Active Sessions</h4>
                {sessions.length > 1 && (
                  <button
                    type="button"
                    onClick={handleRevokeOtherSessions}
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Revoke All Others
                  </button>
                )}
              </div>

              {sessionsLoading ? (
                <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#FF5201]" /> Loading sessions...
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-xs text-slate-500">No tracked active sessions.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {sessions.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <Monitor className="h-4 w-4 shrink-0 text-[#0A3161]/60 mt-0.5" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-[#0A3161] truncate">
                              {s.ipAddress || 'Unknown IP'}
                            </span>
                            {s.isCurrent && (
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-black text-emerald-700 border border-emerald-200">
                                CURRENT
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[10px] text-slate-500 max-w-[260px]">
                            {s.userAgent || 'Browser session'} · Active {formatRelativeTime(s.lastActiveAt)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRevokeSession(s.id, s.isCurrent)}
                        title="Revoke session"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" /> Revoke
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
