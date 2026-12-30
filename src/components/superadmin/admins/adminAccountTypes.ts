'use client';

import { adminFetch } from '@/lib/adminAuth';

export interface AdminDirectoryStats {
  totalAdmins: number;
  activeAdmins: number;
  invitedAdmins: number;
  suspendedAdmins: number;
}

export interface AdminDirectoryRow {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  mfaEnabled: boolean;
  role: {
    id: string;
    code: string;
    name: string;
    isSystem?: boolean;
    isActive?: boolean;
  };
  department?: {
    id: string;
    name: string;
    code: string;
    status: string;
  } | null;
  categoryScopes: string[];
  cityScopes: string[];
  lastLoginAt?: string | null;
  suspendedAt?: string | null;
  suspendReason?: string | null;
  createdAt: string;
}

export interface AdminProfileDetails {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  mfaEnabled: boolean;
  lastLoginAt?: string | null;
  suspendedAt?: string | null;
  suspendReason?: string | null;
  createdAt: string;
  createdBy?: { id: string; name: string; email: string } | null;
  department?: {
    id: string;
    name: string;
    code: string;
    status: string;
    allowedModules: string[];
    manager?: { id: string; name: string; email: string } | null;
  } | null;
  role: {
    id: string;
    code: string;
    name: string;
    isSystem: boolean;
    isActive: boolean;
  };
  categoryScopes: string[];
  cityScopes: string[];
  activeSessionCount: number;
  effectiveAccess: {
    isProtectedSuperAdmin: boolean;
    accountActive: boolean;
    roleActive: boolean;
    departmentActive: boolean;
    departmentAllowedModules: string[];
    restrictedModules: string[];
    effectivePermissionKeys: string[];
    effectivePermissions: Array<{ key: string; label: string }>;
  };
}

export interface AdminAccountSession {
  id: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  lastActiveAt: string;
  revokedAt?: string | null;
  createdAt: string;
}

export interface AdminAccountActivityItem {
  id: string;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  reason?: string | null;
  changes?: Record<string, any> | null;
  createdAt: string;
}

export const adminAccountsApi = {
  stats: () => adminFetch<AdminDirectoryStats>('/admin/accounts/stats'),
  directory: (params: {
    search?: string;
    departmentId?: string;
    roleCode?: string;
    status?: string;
    mfa?: string;
    lastLogin?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.departmentId && params.departmentId !== 'ALL') q.set('departmentId', params.departmentId);
    if (params.roleCode && params.roleCode !== 'ALL') q.set('roleCode', params.roleCode);
    if (params.status && params.status !== 'ALL') q.set('status', params.status);
    if (params.mfa && params.mfa !== 'ALL') q.set('mfa', params.mfa);
    if (params.lastLogin && params.lastLogin !== 'ALL') q.set('lastLogin', params.lastLogin);
    if (params.sortBy) q.set('sortBy', params.sortBy);
    if (params.sortOrder) q.set('sortOrder', params.sortOrder);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: AdminDirectoryRow[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/accounts/directory?${q.toString()}`);
  },
  details: (id: string) => adminFetch<AdminProfileDetails>(`/admin/accounts/${encodeURIComponent(id)}`),
  update: (
    id: string,
    payload: {
      name?: string;
      phone?: string | null;
      avatarUrl?: string | null;
      departmentId?: string | null;
      roleId?: string;
      reason?: string;
    },
  ) =>
    adminFetch<AdminProfileDetails>(`/admin/accounts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  sessions: (id: string) =>
    adminFetch<AdminAccountSession[]>(`/admin/accounts/${encodeURIComponent(id)}/sessions`),
  revokeSession: (adminId: string, sessionId: string) =>
    adminFetch<{ revoked: boolean; sessionId: string }>(
      `/admin/accounts/${encodeURIComponent(adminId)}/sessions/${encodeURIComponent(sessionId)}/revoke`,
      { method: 'POST' },
    ),
  activity: (id: string, params: { action?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params.action && params.action !== 'ALL') q.set('action', params.action);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: AdminAccountActivityItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/accounts/${encodeURIComponent(id)}/activity?${q.toString()}`);
  },
  invite: (payload: {
    email: string;
    name: string;
    roleCode: string;
    departmentId?: string;
    categoryScopes?: string[];
    cityScopes?: string[];
  }) =>
    adminFetch<{
      id: string;
      email: string;
      name: string;
      roleCode: string;
      status: string;
      inviteExpiresAt: string;
      inviteToken: string;
    }>('/admin/accounts/invite', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resendInvite: (id: string) =>
    adminFetch<{ id: string; email: string; inviteExpiresAt: string; inviteToken: string }>(
      `/admin/accounts/${encodeURIComponent(id)}/resend-invite`,
      { method: 'POST' },
    ),
  revokeInvite: (id: string, reason?: string) =>
    adminFetch<{ revoked: boolean }>(`/admin/accounts/${encodeURIComponent(id)}/revoke-invite`, {
      method: 'POST',
      body: JSON.stringify({ ...(reason ? { reason } : {}) }),
    }),
};

export function formatReadableRole(code: string, name?: string) {
  if (name && !name.includes('_')) return name;
  return code
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function formatIST(dateStr?: string | null, emptyText = 'Never') {
  if (!dateStr) return emptyText;
  try {
    return new Date(dateStr).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

