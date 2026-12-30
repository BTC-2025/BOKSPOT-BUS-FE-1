'use client';

export function getAdminApiBase(): string {
  const localDefault = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9000/api/v1';
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return localDefault;
    }
  }
  return process.env.NODE_ENV === 'production'
    ? 'https://bokspot-be.onrender.com/api/v1'
    : localDefault;
}

export const ADMIN_API_BASE = getAdminApiBase();

export const ADMIN_TOKEN_STORAGE_KEY = 'bokspot_admin_token';

export interface AdminPrincipal {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status?: string;
  lastLoginAt?: string | null;
  sessionId?: string | null;
  roleCode: string;
  roleName: string;
  permissions: string[];
  categoryScopes: string[];
  cityScopes: string[];
  mfaEnabled: boolean;
  tokenVersion?: number;
}

export interface AdminNotificationItem {
  id: string;
  recipientAdminId?: string | null;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface AdminSessionItem {
  id: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface AdminSearchResults {
  query: string;
  customers: Array<{ id: string; name: string; email: string; phone?: string | null; isActive: boolean }>;
  businesses: Array<{ id: string; name: string; city: string; isVerified: boolean; isActive: boolean }>;
  bookings: Array<{ id: string; bookingReference: string; status: string; totalAmount: number; currency: string }>;
  tickets: Array<{ id: string; ticketCode: string; subject: string; status: string; priority: string }>;
  admins: Array<{ id: string; name: string; email: string; status: string; role: { code: string } }>;
  unavailable: string[];
}

export interface AdminSystemHealth {
  status: 'online' | 'degraded' | 'offline';
  database: 'up' | 'down';
  dbLatencyMs: number | null;
  redis: 'up' | 'down';
  uptimeSeconds: number;
  timestamp: string;
}

export interface AdminAccountItem {
  id: string;
  email: string;
  name: string;
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  mfaEnabled: boolean;
  role: { id: string; code: string; name: string };
  categoryScopes: string[];
  cityScopes: string[];
  lastLoginAt?: string | null;
  suspendedAt?: string | null;
  suspendReason?: string | null;
  createdAt: string;
}

export interface AdminPermissionItem {
  id: string;
  key: string;
  module: string;
  description?: string | null;
}

export interface AdminRoleItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  isActive: boolean;
  rolePermissions: Array<{ permission: AdminPermissionItem }>;
  _count?: { accounts: number };
}

export interface AdminAuditItem {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  reason?: string | null;
  changes?: unknown;
  createdAt: string;
}

let memoryAdminToken: string | null = null;

export function getStoredAdminToken(): string | null {
  if (typeof window === 'undefined') return memoryAdminToken;
  try {
    const fromLocal = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (fromLocal) return fromLocal;
  } catch {
    // Ignore storage read errors
  }
  try {
    const fromSession = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    if (fromSession) return fromSession;
  } catch {
    // Ignore storage read errors
  }
  return memoryAdminToken;
}

export function setStoredAdminToken(token: string | null) {
  memoryAdminToken = token;
  if (typeof window === 'undefined') return;
  if (token) {
    try {
      localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
      return;
    } catch {
      // Fallback to sessionStorage when localStorage quota is full
    }
    try {
      sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } catch {
      // In-memory token remains set for current session
    }
  } else {
    try {
      localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore
    }
    try {
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export async function adminFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${getAdminApiBase()}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const msg =
      json?.message ||
      json?.error?.message ||
      (Array.isArray(json?.message) ? json.message.join(', ') : null) ||
      `Request failed (${res.status})`;
    const err = new Error(typeof msg === 'string' ? msg : JSON.stringify(msg)) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }

  // Unwrap TransformInterceptor { success: true, data }
  return (json && typeof json === 'object' && 'data' in json ? json.data : json) as T;
}

export const adminApi = {
  auth: {
    login: (email: string, password: string, mfaCode?: string) =>
      adminFetch<{ accessToken: string; admin: AdminPrincipal }>('/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, ...(mfaCode ? { mfaCode } : {}) }),
      }),
    previewInvite: (token: string) =>
      adminFetch<{ email: string; name: string; roleCode: string; roleName: string; expiresAt: string }>(
        `/admin/auth/invite-preview?token=${encodeURIComponent(token)}`,
      ),
    acceptInvite: (token: string, password: string, name?: string) =>
      adminFetch<{ id: string; email: string; name: string; status: string }>('/admin/auth/accept-invite', {
        method: 'POST',
        body: JSON.stringify({ token, password, ...(name ? { name } : {}) }),
      }),
    me: () => adminFetch<AdminPrincipal>('/admin/auth/me'),
    updateProfile: (payload: { name: string; phone?: string; avatarUrl?: string }) =>
      adminFetch<Partial<AdminPrincipal>>('/admin/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    changePassword: (payload: { currentPassword: string; newPassword: string }) =>
      adminFetch<{ accessToken: string; sessionId: string; message: string }>('/admin/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    setupMfa: () =>
      adminFetch<{ secret: string; otpauthUrl: string; qrCodeDataUrl: string }>('/admin/auth/mfa/setup', {
        method: 'POST',
      }),
    verifyMfa: (code: string) =>
      adminFetch<{ mfaEnabled: boolean; recoveryCodes?: string[] }>('/admin/auth/mfa/verify', {
        method: 'POST',
        body: JSON.stringify({ code }),
      }),
    disableMfa: (password: string, code: string) =>
      adminFetch<{ mfaEnabled: boolean }>('/admin/auth/mfa/disable', {
        method: 'POST',
        body: JSON.stringify({ password, code }),
      }),
    regenerateRecoveryCodes: (password: string, code: string) =>
      adminFetch<{ recoveryCodes: string[] }>('/admin/auth/mfa/recovery-codes/regenerate', {
        method: 'POST',
        body: JSON.stringify({ password, code }),
      }),
    sessions: () => adminFetch<AdminSessionItem[]>('/admin/auth/sessions'),
    revokeSession: (sessionId: string) =>
      adminFetch<{ revoked: boolean; sessionId: string }>(
        `/admin/auth/sessions/${encodeURIComponent(sessionId)}/revoke`,
        { method: 'POST' },
      ),
    revokeOtherSessions: () =>
      adminFetch<{ revokedCount: number }>('/admin/auth/sessions/revoke-others', { method: 'POST' }),
  },
  notifications: {
    list: (limit = 25) =>
      adminFetch<{ items: AdminNotificationItem[]; unreadCount: number }>(
        `/admin/notifications?limit=${limit}`,
      ),
    markRead: (id: string) =>
      adminFetch(`/admin/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
    markAllRead: () => adminFetch('/admin/notifications/read-all', { method: 'PATCH' }),
  },
  search: (q: string) => adminFetch<AdminSearchResults>(`/admin/search?q=${encodeURIComponent(q)}`),
  systemHealth: () => adminFetch<AdminSystemHealth>('/admin/system-health'),
  accounts: {
    list: () => adminFetch<AdminAccountItem[]>('/admin/accounts'),
    invite: (payload: {
      email: string;
      name: string;
      roleCode: string;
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
    updateRole: (id: string, roleCode: string, reason?: string) =>
      adminFetch(`/admin/accounts/${encodeURIComponent(id)}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ roleCode, ...(reason ? { reason } : {}) }),
      }),
    updateScopes: (id: string, categoryScopes: string[], cityScopes: string[], reason?: string) =>
      adminFetch(`/admin/accounts/${encodeURIComponent(id)}/scopes`, {
        method: 'PUT',
        body: JSON.stringify({ categoryScopes, cityScopes, ...(reason ? { reason } : {}) }),
      }),
    suspend: (id: string, reason: string) =>
      adminFetch(`/admin/accounts/${encodeURIComponent(id)}/suspend`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      }),
    reactivate: (id: string, reason: string) =>
      adminFetch(`/admin/accounts/${encodeURIComponent(id)}/reactivate`, {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      }),
    revokeSessions: (id: string, reason: string) =>
      adminFetch(`/admin/accounts/${encodeURIComponent(id)}/revoke-sessions`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
  },
  roles: {
    list: () => adminFetch<AdminRoleItem[]>('/admin/roles'),
    listPermissions: () => adminFetch<AdminPermissionItem[]>('/admin/permissions'),
    create: (payload: { code: string; name: string; description?: string; permissionKeys?: string[] }) =>
      adminFetch<AdminRoleItem>('/admin/roles', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    assignPermissions: (roleId: string, permissionKeys: string[], reason?: string) =>
      adminFetch<AdminRoleItem>(`/admin/roles/${encodeURIComponent(roleId)}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissionKeys, ...(reason ? { reason } : {}) }),
      }),
  },
  audit: {
    list: (limit = 50) => adminFetch<AdminAuditItem[]>(`/admin/audit-logs?limit=${limit}`),
  },
  analytics: {
    global: () => adminFetch<any>('/analytics/global'),
  },
  tickets: {
    list: () => adminFetch<any[]>('/tickets'),
  },
  merchants: {
    list: (limit = 50) => adminFetch<any>(`/merchants?limit=${limit}`),
  },
};

export function hasAdminPermission(admin: AdminPrincipal | null, perm: string): boolean {
  if (!admin) return false;
  if (admin.roleCode === 'SUPER_ADMIN') return true;
  return admin.permissions.includes(perm);
}

export function getAdminLandingRoute(roleCode: string): string {
  return roleCode === 'SUPER_ADMIN' ? '/superadmin' : '/admin';
}

