'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  MoreVertical,
  Phone,
  Shield,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AdminAccountActivityItem,
  AdminAccountSession,
  adminAccountsApi,
  AdminDirectoryRow,
  AdminProfileDetails,
  formatIST,
  formatReadableRole,
} from './adminAccountTypes';

function parseUserAgent(ua?: string | null) {
  if (!ua) return { device: 'Unknown Device', browser: 'Unknown Browser', os: 'Unknown OS' };
  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac OS')
      ? 'macOS'
      : ua.includes('Android')
        ? 'Android'
        : ua.includes('iPhone') || ua.includes('iPad')
          ? 'iOS'
          : ua.includes('Linux')
            ? 'Linux'
            : 'Other OS';
  const browser = ua.includes('Edg/')
    ? 'Microsoft Edge'
    : ua.includes('Chrome/')
      ? 'Chrome'
      : ua.includes('Firefox/')
        ? 'Firefox'
        : ua.includes('Safari/')
          ? 'Safari'
          : 'Browser / API';
  const device =
    ua.includes('Mobile') || ua.includes('Android') || ua.includes('iPhone')
      ? 'Mobile'
      : 'Desktop';
  return { device, browser, os };
}

function formatAuditAction(action: string) {
  const map: Record<string, string> = {
    ADMIN_LOGIN_SUCCESS: 'Signed in',
    ADMIN_INVITED: 'Invitation sent',
    ADMIN_INVITE_ACCEPTED: 'Invitation accepted',
    ADMIN_INVITE_RESENT: 'Invitation resent',
    ADMIN_INVITE_REVOKED: 'Invitation revoked',
    ADMIN_ACCOUNT_UPDATED: 'Profile / access updated',
    ADMIN_ROLE_UPDATED: 'Role changed',
    ADMIN_SCOPES_UPDATED: 'City / category scopes updated',
    ADMIN_SUSPENDED: 'Account suspended',
    ADMIN_REACTIVATED: 'Account reactivated',
    ADMIN_SESSIONS_REVOKED: 'All sessions signed out',
    ADMIN_SESSION_REVOKED: 'Session revoked',
    ADMIN_PASSWORD_CHANGED: 'Password changed',
    ADMIN_MFA_ENABLED: 'MFA enabled',
    ADMIN_MFA_DISABLED: 'MFA disabled',
  };
  return map[action] || action.replace(/_/g, ' ').toLowerCase();
}

export default function AdminProfileDrawer({
  adminId,
  initialTab = 'overview',
  onClose,
  onEdit,
  onManageScopes,
  onSuspend,
  onReactivate,
  onResendInvite,
  onRevokeInvite,
  onSignOutAll,
  onToast,
}: {
  adminId: string;
  initialTab?: 'overview' | 'access' | 'sessions' | 'activity';
  onClose: () => void;
  onEdit: (row: AdminDirectoryRow) => void;
  onManageScopes: (row: AdminDirectoryRow) => void;
  onSuspend: (row: AdminDirectoryRow) => void;
  onReactivate: (row: AdminDirectoryRow) => void;
  onResendInvite: (row: AdminDirectoryRow) => void;
  onRevokeInvite: (row: AdminDirectoryRow) => void;
  onSignOutAll: (row: AdminDirectoryRow) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const [tab, setTab] = useState<'overview' | 'access' | 'sessions' | 'activity'>(initialTab);
  const [profile, setProfile] = useState<AdminProfileDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [moreOpen, setMoreOpen] = useState(false);

  const [sessions, setSessions] = useState<AdminAccountSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const [activities, setActivities] = useState<AdminAccountActivityItem[]>([]);
  const [activityPage, setActivityPage] = useState(1);
  const [activityTotalPages, setActivityTotalPages] = useState(1);
  const [activityFilter, setActivityFilter] = useState('ALL');
  const [loadingActivity, setLoadingActivity] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, adminId]);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAccountsApi.details(adminId);
      setProfile(res);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to load admin profile.');
    } finally {
      setLoading(false);
    }
  }, [adminId, onToast]);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const res = await adminAccountsApi.sessions(adminId);
      setSessions(res || []);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to load sessions.');
    } finally {
      setLoadingSessions(false);
    }
  }, [adminId, onToast]);

  const loadActivity = useCallback(async () => {
    setLoadingActivity(true);
    try {
      const res = await adminAccountsApi.activity(adminId, {
        action: activityFilter,
        page: activityPage,
        limit: 10,
      });
      setActivities(res.items || []);
      setActivityTotalPages(res.totalPages || 1);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to load activity.');
    } finally {
      setLoadingActivity(false);
    }
  }, [adminId, activityFilter, activityPage, onToast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (tab === 'sessions') loadSessions();
  }, [tab, loadSessions]);

  useEffect(() => {
    if (tab === 'activity') loadActivity();
  }, [tab, loadActivity]);

  const asRow = (p: AdminProfileDetails): AdminDirectoryRow => ({
    id: p.id,
    email: p.email,
    name: p.name,
    phone: p.phone,
    avatarUrl: p.avatarUrl,
    status: p.status,
    mfaEnabled: p.mfaEnabled,
    role: p.role,
    department: p.department
      ? {
          id: p.department.id,
          name: p.department.name,
          code: p.department.code,
          status: p.department.status,
        }
      : null,
    categoryScopes: p.categoryScopes,
    cityScopes: p.cityScopes,
    lastLoginAt: p.lastLoginAt,
    suspendedAt: p.suspendedAt,
    suspendReason: p.suspendReason,
    createdAt: p.createdAt,
  });

  const handleRevokeOne = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      await adminAccountsApi.revokeSession(adminId, sessionId);
      onToast('success', 'Session revoked.');
      await Promise.all([loadSessions(), loadProfile()]);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to revoke session.');
    } finally {
      setRevokingId(null);
    }
  };

  const isSuper = profile?.role.code === 'SUPER_ADMIN';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full sm:w-[560px] flex-col bg-[#F8FAFC] shadow-2xl border-l border-slate-200"
      >
        {/* Sticky Drawer Header & Tabs */}
        <div className="sticky top-0 z-20 border-b border-slate-200 bg-white px-5 pt-4">
          {loading || !profile ? (
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading admin profile...
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.name}
                      className="h-14 w-14 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0A3161] text-base font-bold text-white shrink-0">
                      {profile.name
                        .split(' ')
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-[#0A3161] leading-tight truncate">
                        {profile.name}
                      </h2>
                      <StatusBadge status={profile.status} />
                      {isSuper && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                          <Lock className="h-2.5 w-2.5" /> Protected
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate">{profile.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 relative">
                  <button
                    type="button"
                    onClick={() => onEdit(asRow(profile))}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  {!isSuper && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setMoreOpen((v) => !v)}
                        className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        aria-label="More actions"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>
                      {moreOpen && (
                        <div className="absolute right-0 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1 shadow-lg z-30 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setMoreOpen(false);
                              onManageScopes(asRow(profile));
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5" /> Category & City Scopes
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMoreOpen(false);
                              onSignOutAll(asRow(profile));
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                          >
                            <LogOut className="h-3.5 w-3.5" /> Sign Out All Devices
                          </button>
                          {profile.status === 'INVITED' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setMoreOpen(false);
                                  onResendInvite(asRow(profile));
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                              >
                                Resend Invitation
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setMoreOpen(false);
                                  onRevokeInvite(asRow(profile));
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                Revoke Invitation
                              </button>
                            </>
                          )}
                          {profile.status === 'ACTIVE' && (
                            <button
                              type="button"
                              onClick={() => {
                                setMoreOpen(false);
                                onSuspend(asRow(profile));
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <ShieldOff className="h-3.5 w-3.5" /> Suspend Account
                            </button>
                          )}
                          {profile.status === 'SUSPENDED' && (
                            <button
                              type="button"
                              onClick={() => {
                                setMoreOpen(false);
                                onReactivate(asRow(profile));
                              }}
                              className="flex w-full items-center gap-2 px-3 py-2 text-left text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Reactivate Account
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Sticky Tabs */}
              <div className="flex items-center gap-5 text-xs font-semibold">
                {(
                  [
                    ['overview', 'Overview'],
                    ['access', 'Access & Permissions'],
                    ['sessions', 'Active Sessions'],
                    ['activity', 'Activity History'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                      tab === key
                        ? 'border-[#FF6325] text-[#FF6325]'
                        : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Drawer Body */}
        {!loading && profile && (
          <div className="flex-1 overflow-y-auto p-5 text-xs space-y-5">
            {tab === 'overview' && (
              <>
                {profile.status === 'SUSPENDED' && profile.suspendReason && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900">
                    <p className="font-bold">Suspension Reason</p>
                    <p className="mt-0.5">{profile.suspendReason}</p>
                  </div>
                )}

                {/* SECTION A – Assignment Details */}
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Assignment Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <IconCard
                      icon={Building2}
                      iconBg="bg-blue-50 text-[#0A3161]"
                      label="Department"
                      value={profile.department ? profile.department.name : 'Global Platform'}
                    />
                    <IconCard
                      icon={Shield}
                      iconBg="bg-orange-50 text-[#FF6325]"
                      label="Assigned Role"
                      value={formatReadableRole(profile.role.code, profile.role.name)}
                    />
                    <IconCard
                      icon={UserCheck}
                      iconBg="bg-purple-50 text-purple-600"
                      label="Assigned Manager"
                      value={
                        profile.department?.manager
                          ? profile.department.manager.name
                          : 'Not assigned'
                      }
                    />
                    <IconCard
                      icon={Phone}
                      iconBg="bg-emerald-50 text-emerald-600"
                      label="Phone Number"
                      value={profile.phone || 'Not provided'}
                    />
                  </div>
                </div>

                {/* SECTION B – Effective Access */}
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Effective Access
                  </h3>
                  <div className="rounded-2xl border border-blue-200/80 bg-[#F0F6FF] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A3161] text-white">
                          <Lock className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-[#0A3161]">
                            {profile.effectiveAccess.effectivePermissions.length} Active
                            Permissions
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {profile.effectiveAccess.accountActive &&
                            profile.effectiveAccess.roleActive &&
                            profile.effectiveAccess.departmentActive
                              ? 'Enforced across department and role scope'
                              : 'Access currently blocked by status'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('access')}
                        className="inline-flex items-center gap-1 font-semibold text-[#FF6325] hover:underline cursor-pointer shrink-0"
                      >
                        View all permissions <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {profile.effectiveAccess.effectivePermissions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {profile.effectiveAccess.effectivePermissions.slice(0, 6).map((p) => (
                          <span
                            key={p.key}
                            className="rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0A3161]"
                          >
                            {p.label}
                          </span>
                        ))}
                        {profile.effectiveAccess.effectivePermissions.length > 6 && (
                          <button
                            type="button"
                            onClick={() => setTab('access')}
                            className="rounded-lg border border-blue-200 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#FF6325] cursor-pointer"
                          >
                            +{profile.effectiveAccess.effectivePermissions.length - 6} more
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-4 border-t border-blue-200/70 pt-2.5 text-[11px] text-slate-600">
                      <span>
                        Categories:{' '}
                        <strong className="text-[#0A3161]">
                          {profile.categoryScopes.length > 0
                            ? profile.categoryScopes.join(', ')
                            : 'All'}
                        </strong>
                      </span>
                      <span>
                        Cities:{' '}
                        <strong className="text-[#0A3161]">
                          {profile.cityScopes.length > 0 ? profile.cityScopes.join(', ') : 'All'}
                        </strong>
                      </span>
                    </div>
                  </div>
                </div>

                {/* SECTION C – Security */}
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Security
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <IconCard
                      icon={ShieldCheck}
                      iconBg={
                        profile.mfaEnabled
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-slate-100 text-slate-500'
                      }
                      label="MFA Status"
                      value={profile.mfaEnabled ? 'Enabled' : 'Disabled'}
                    />
                    <button
                      type="button"
                      onClick={() => setTab('sessions')}
                      className="text-left cursor-pointer"
                    >
                      <IconCard
                        icon={Laptop}
                        iconBg="bg-blue-50 text-[#0A3161]"
                        label="Active Sessions"
                        value={`${profile.activeSessionCount} active`}
                      />
                    </button>
                    <IconCard
                      icon={Clock}
                      iconBg="bg-amber-50 text-amber-600"
                      label="Last Login"
                      value={formatIST(profile.lastLoginAt, 'Never logged in')}
                    />
                  </div>
                </div>

                {/* SECTION D – Account Information */}
                <div className="space-y-2.5">
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Account Information
                  </h3>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InfoField
                      label="Created By"
                      value={
                        profile.createdBy
                          ? `${profile.createdBy.name} (${profile.createdBy.email})`
                          : 'System Provisioned'
                      }
                    />
                    <InfoField label="Created Date" value={formatIST(profile.createdAt)} />
                  </div>
                </div>
              </>
            )}

            {tab === 'access' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0A3161]">Effective Access Summary</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        profile.effectiveAccess.accountActive &&
                        profile.effectiveAccess.roleActive &&
                        profile.effectiveAccess.departmentActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {profile.effectiveAccess.accountActive &&
                      profile.effectiveAccess.roleActive &&
                      profile.effectiveAccess.departmentActive
                        ? 'Operational Access Active'
                        : 'Operational Access Blocked'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500">Department:</span>{' '}
                      <strong className="text-[#0A3161]">
                        {profile.department?.name || 'Global'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Role:</span>{' '}
                      <strong className="text-[#0A3161]">
                        {formatReadableRole(profile.role.code, profile.role.name)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <p className="font-bold text-[#0A3161]">
                    Effective Permissions ({profile.effectiveAccess.effectivePermissions.length})
                  </p>
                  {profile.effectiveAccess.effectivePermissions.length === 0 ? (
                    <p className="text-slate-500">No effective permissions currently active.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {profile.effectiveAccess.effectivePermissions.map((p) => (
                        <span
                          key={p.key}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-[#0A3161]"
                        >
                          {p.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-1.5">
                    <p className="font-bold text-[#0A3161]">Category Restrictions</p>
                    <p className="text-slate-600">
                      {profile.categoryScopes.length > 0
                        ? profile.categoryScopes.join(', ')
                        : 'All Categories'}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-1.5">
                    <p className="font-bold text-[#0A3161]">City Restrictions</p>
                    <p className="text-slate-600">
                      {profile.cityScopes.length > 0
                        ? profile.cityScopes.join(', ')
                        : 'All Cities'}
                    </p>
                  </div>
                </div>

                {profile.effectiveAccess.restrictedModules.length > 0 && (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 space-y-1">
                    <p className="font-bold text-amber-900">Modules Restricted by Department</p>
                    <p className="text-amber-800">
                      {profile.effectiveAccess.restrictedModules.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            )}

            {tab === 'sessions' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-[#0A3161]">Recorded Sessions</p>
                  {!isSuper && sessions.some((s) => !s.revokedAt) && (
                    <button
                      type="button"
                      onClick={() => onSignOutAll(asRow(profile))}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out All Devices
                    </button>
                  )}
                </div>

                {loadingSessions ? (
                  <div className="flex items-center justify-center py-8 text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading sessions...
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
                    No recorded sessions found for this account.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {sessions.map((s) => {
                      const ua = parseUserAgent(s.userAgent);
                      const isRevoked = Boolean(s.revokedAt);
                      return (
                        <div
                          key={s.id}
                          className="rounded-xl border border-slate-200 bg-white p-3 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="rounded-lg bg-slate-100 p-2 text-[#0A3161]">
                              <Laptop className="h-4 w-4" />
                            </div>
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-[#0A3161]">
                                  {ua.device} • {ua.browser} ({ua.os})
                                </span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    isRevoked
                                      ? 'bg-slate-100 text-slate-500'
                                      : 'bg-emerald-50 text-emerald-700'
                                  }`}
                                >
                                  {isRevoked ? 'Revoked' : 'Active'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500">
                                Login: {formatIST(s.createdAt)} • Last active:{' '}
                                {formatIST(s.lastActiveAt)}
                              </p>
                              {s.ipAddress && (
                                <p className="text-[11px] text-slate-400">IP: {s.ipAddress}</p>
                              )}
                            </div>
                          </div>
                          {!isRevoked && !isSuper && (
                            <button
                              type="button"
                              disabled={revokingId === s.id}
                              onClick={() => handleRevokeOne(s.id)}
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                            >
                              {revokingId === s.id ? 'Revoking...' : 'Revoke'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'activity' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <select
                    value={activityFilter}
                    onChange={(e) => {
                      setActivityFilter(e.target.value);
                      setActivityPage(1);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[#0A3161] outline-none focus:border-[#FF6325]"
                  >
                    <option value="ALL">All Events</option>
                    <option value="ADMIN_LOGIN_SUCCESS">Logins</option>
                    <option value="ADMIN_ACCOUNT_UPDATED">Account Updates</option>
                    <option value="ADMIN_ROLE_UPDATED">Role Changes</option>
                    <option value="ADMIN_SUSPENDED">Suspensions</option>
                    <option value="ADMIN_REACTIVATED">Reactivations</option>
                    <option value="ADMIN_SESSIONS_REVOKED">Session Revocations</option>
                  </select>
                </div>

                {loadingActivity ? (
                  <div className="flex items-center justify-center py-8 text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading activity...
                  </div>
                ) : activities.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-slate-500">
                    No audit activity recorded for this admin yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {activities.map((a) => (
                      <div
                        key={a.id}
                        className="rounded-xl border border-slate-200 bg-white p-3 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="rounded-lg bg-slate-100 p-1.5 text-[#0A3161]">
                            <Activity className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0 space-y-0.5">
                            <p className="font-semibold text-[#0A3161]">
                              {formatAuditAction(a.action)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              By <strong className="text-slate-700">{a.actorEmail || 'System'}</strong>
                              {a.reason ? ` • Reason: ${a.reason}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatIST(a.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activityTotalPages > 1 && (
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      Page {activityPage} of {activityTotalPages}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={activityPage <= 1}
                        onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                        className="rounded-lg border border-slate-200 bg-white p-1 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={activityPage >= activityTotalPages}
                        onClick={() => setActivityPage((p) => Math.min(activityTotalPages, p + 1))}
                        className="rounded-lg border border-slate-200 bg-white p-1 disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function IconCard({
  icon: Icon,
  iconBg,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 flex items-center gap-3 hover:border-slate-300 transition-colors">
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] text-slate-400 font-medium">{label}</p>
        <p className="font-semibold text-[#0A3161] truncate">{value}</p>
      </div>
    </div>
  );
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-400 font-medium">{label}</p>
      <p className="font-semibold text-[#0A3161] mt-0.5 break-words">{value}</p>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles =
    status === 'ACTIVE'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === 'INVITED'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : status === 'SUSPENDED'
          ? 'bg-rose-50 text-rose-700 border-rose-200'
          : 'bg-slate-100 text-slate-600 border-slate-200';
  const label =
    status === 'ACTIVE'
      ? 'Active'
      : status === 'INVITED'
        ? 'Invited'
        : status === 'SUSPENDED'
          ? 'Suspended'
          : 'Inactive';
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${styles}`}
    >
      {label}
    </span>
  );
}
