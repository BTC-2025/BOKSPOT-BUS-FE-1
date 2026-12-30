'use client';

import { adminFetch } from '@/lib/adminAuth';

export type InvitationStatusType = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';
export type InvitationEmailStatusType = 'NOT_CONFIGURED' | 'SENT' | 'FAILED';

export interface InvitationStats {
  pending: number;
  accepted: number;
  expired: number;
  revoked: number;
}

export interface InvitationItem {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  departmentId?: string | null;
  department?: {
    id: string;
    name: string;
    code: string;
    status: string;
  } | null;
  roleId: string;
  role?: {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
  } | null;
  invitedBy?: {
    id: string;
    name: string;
    email: string;
  } | null;
  adminAccountId?: string | null;
  categoryScopes: string[];
  cityScopes: string[];
  personalMessage?: string | null;
  status: InvitationStatusType;
  validityHours: number;
  expiresAt: string;
  acceptedAt?: string | null;
  revokedAt?: string | null;
  revocationReason?: string | null;
  resendCount: number;
  lastResentAt?: string | null;
  emailDeliveryStatus: InvitationEmailStatusType;
  emailError?: string | null;
  createdAt: string;
}

export interface InvitationDetails extends InvitationItem {
  effectiveAccess: {
    effectivePermissionKeys: string[];
    effectivePermissions: Array<{ key: string; label: string }>;
    restrictedModules: string[];
  };
  timeline: Array<{
    event: string;
    label: string;
    timestamp: string;
    detail?: string;
  }>;
}

export interface InvitationCreateResult {
  invitation: InvitationItem;
  inviteToken: string;
  acceptUrl: string;
  smtpConfigured: boolean;
}

export const invitationApi = {
  stats: () => adminFetch<InvitationStats>('/admin/invitations/stats'),
  previewAccess: (roleId: string, departmentId?: string) => {
    const q = new URLSearchParams({ roleId });
    if (departmentId) q.set('departmentId', departmentId);
    return adminFetch<{
      effectivePermissionKeys: string[];
      effectivePermissions: Array<{ key: string; label: string }>;
      restrictedModules: string[];
    }>(`/admin/invitations/preview-access?${q.toString()}`);
  },
  directory: (params: {
    search?: string;
    departmentId?: string;
    roleId?: string;
    status?: string;
    invitedById?: string;
    dateFrom?: string;
    dateTo?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.departmentId && params.departmentId !== 'ALL') q.set('departmentId', params.departmentId);
    if (params.roleId && params.roleId !== 'ALL') q.set('roleId', params.roleId);
    if (params.status && params.status !== 'ALL') q.set('status', params.status);
    if (params.invitedById && params.invitedById !== 'ALL') q.set('invitedById', params.invitedById);
    if (params.dateFrom) q.set('dateFrom', params.dateFrom);
    if (params.dateTo) q.set('dateTo', params.dateTo);
    if (params.sortBy) q.set('sortBy', params.sortBy);
    if (params.sortOrder) q.set('sortOrder', params.sortOrder);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: InvitationItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/invitations/directory?${q.toString()}`);
  },
  details: (id: string) =>
    adminFetch<InvitationDetails>(`/admin/invitations/${encodeURIComponent(id)}`),
  create: (payload: {
    name: string;
    email: string;
    phone?: string;
    departmentId?: string;
    roleId: string;
    categoryScopes?: string[];
    cityScopes?: string[];
    validityHours?: number;
    personalMessage?: string;
  }) =>
    adminFetch<InvitationCreateResult>('/admin/invitations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resend: (id: string, validityHours?: number) =>
    adminFetch<InvitationCreateResult>(`/admin/invitations/${encodeURIComponent(id)}/resend`, {
      method: 'POST',
      body: JSON.stringify({ ...(validityHours ? { validityHours } : {}) }),
    }),
  revoke: (id: string, reason: string) =>
    adminFetch<{ revoked: boolean }>(`/admin/invitations/${encodeURIComponent(id)}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};

export function formatRelativeExpiry(expiresAt: string, status: InvitationStatusType) {
  if (status === 'ACCEPTED') return 'Accepted';
  if (status === 'REVOKED') return 'Revoked';
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0 || status === 'EXPIRED') return 'Expired';
  const totalMins = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMins / 60);
  const days = Math.floor(hours / 24);
  if (days >= 1) return `${days}d ${hours % 24}h left`;
  if (hours >= 1) return `${hours}h ${totalMins % 60}m left`;
  return `${Math.max(1, totalMins)}m left`;
}

