'use client';

import { adminFetch } from '@/lib/adminAuth';

export interface ModulePermissionSpec {
  key: string | null;
  label: string;
  supported: boolean;
  sensitive?: boolean;
  dependsOn?: string[];
}

export interface PlatformModuleSpec {
  key: string;
  label: string;
  supported: boolean;
  superAdminOnly?: boolean;
  actions: ModulePermissionSpec[];
}

export interface RoleDirectoryItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  departmentId?: string | null;
  department?: {
    id: string;
    name: string;
    code: string;
    status: string;
    allowedModules: string[];
  } | null;
  isSystem: boolean;
  isActive: boolean;
  version: number;
  archivedAt?: string | null;
  memberCount: number;
  permissionKeys: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RoleStats {
  totalRoles: number;
  activeRoles: number;
  customRoles: number;
  assignedAdmins: number;
}

export interface RoleMemberItem {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  status: string;
  lastLoginAt?: string | null;
  createdAt: string;
  department?: {
    id: string;
    name: string;
    code: string;
    status: string;
  } | null;
}

export interface RoleActivityItem {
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

export const roleApi = {
  stats: () => adminFetch<RoleStats>('/admin/roles/stats'),
  catalogue: () =>
    adminFetch<{ modules: PlatformModuleSpec[]; dbPermissions: any[] }>('/admin/roles/catalogue'),
  directory: (params: {
    departmentId?: string;
    search?: string;
    type?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.departmentId) q.set('departmentId', params.departmentId);
    if (params.search) q.set('search', params.search);
    if (params.type) q.set('type', params.type);
    if (params.status) q.set('status', params.status);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: RoleDirectoryItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/roles/directory?${q.toString()}`);
  },
  create: (payload: {
    name: string;
    code: string;
    departmentId?: string;
    description?: string;
    isActive?: boolean;
    copyFromRoleId?: string;
    permissionKeys?: string[];
  }) =>
    adminFetch<RoleDirectoryItem>('/admin/roles/v2', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    id: string,
    payload: {
      name?: string;
      description?: string;
      departmentId?: string | null;
      isActive?: boolean;
      expectedVersion?: number;
      reason?: string;
    },
  ) =>
    adminFetch<RoleDirectoryItem>(`/admin/roles/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  duplicate: (
    id: string,
    payload: { name: string; code: string; departmentId?: string; description?: string },
  ) =>
    adminFetch<RoleDirectoryItem>(`/admin/roles/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  archive: (id: string, reason?: string) =>
    adminFetch<{ archived: boolean; affectedMembers: number }>(
      `/admin/roles/${encodeURIComponent(id)}/archive`,
      {
        method: 'POST',
        body: JSON.stringify({ ...(reason ? { reason } : {}) }),
      },
    ),
  updatePermissions: (
    id: string,
    payload: { permissionKeys: string[]; expectedVersion?: number; reason?: string },
  ) =>
    adminFetch<RoleDirectoryItem>(`/admin/roles/${encodeURIComponent(id)}/permissions-matrix`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  members: (id: string, params: { search?: string; status?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.status) q.set('status', params.status);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: RoleMemberItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/roles/${encodeURIComponent(id)}/members?${q.toString()}`);
  },
  assignMember: (roleId: string, adminId: string, reason?: string) =>
    adminFetch(`/admin/roles/${encodeURIComponent(roleId)}/members`, {
      method: 'POST',
      body: JSON.stringify({ adminId, ...(reason ? { reason } : {}) }),
    }),
  activity: (id: string, params: { action?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params.action) q.set('action', params.action);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: RoleActivityItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/roles/${encodeURIComponent(id)}/activity?${q.toString()}`);
  },
};

