'use client';

import type { LucideIcon } from 'lucide-react';
import {
  Building2,
  Cog,
  Headphones,
  Layers,
  Megaphone,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { adminFetch } from '@/lib/adminAuth';

export type DepartmentStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface DepartmentManagerSummary {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  status: string;
  role: { code: string; name: string };
}

export interface DepartmentItem {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  icon: string;
  status: DepartmentStatus;
  allowedModules: string[];
  managerId?: string | null;
  manager?: DepartmentManagerSummary | null;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
}

export interface DepartmentStats {
  totalDepartments: number;
  activeDepartments: number;
  totalMembers: number;
  unassignedManagers: number;
}

export interface DepartmentModuleOption {
  key: string;
  label: string;
  permissions: string[];
}

export interface DepartmentMemberItem {
  membershipId: string;
  adminId: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  roleCode: string;
  roleName: string;
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED';
  lastLoginAt?: string | null;
  joinedAt: string;
  isManager: boolean;
  effectivePermissionsCount: number;
}

export interface DepartmentRoleSummary {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  departmentMemberCount: number;
  rolePermissions: Array<{ key: string; module: string }>;
  effectivePermissions: string[];
}

export interface DepartmentActivityItem {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  reason?: string | null;
  changes?: Record<string, any> | null;
  createdAt: string;
}

export const DEPARTMENT_ICON_OPTIONS: Array<{
  key: string;
  label: string;
  icon: LucideIcon;
  colorClass: string;
}> = [
  { key: 'headphones', label: 'Support', icon: Headphones, colorClass: 'bg-orange-50 text-[#FF6325]' },
  { key: 'wallet', label: 'Finance', icon: Wallet, colorClass: 'bg-sky-50 text-sky-600' },
  { key: 'cog', label: 'Operations', icon: Cog, colorClass: 'bg-purple-50 text-purple-600' },
  { key: 'shield', label: 'Verification', icon: ShieldCheck, colorClass: 'bg-emerald-50 text-emerald-600' },
  { key: 'megaphone', label: 'Marketing', icon: Megaphone, colorClass: 'bg-rose-50 text-rose-600' },
  { key: 'building', label: 'General', icon: Building2, colorClass: 'bg-slate-100 text-[#0A3161]' },
  { key: 'layers', label: 'Catalog', icon: Layers, colorClass: 'bg-indigo-50 text-indigo-600' },
  { key: 'users', label: 'People', icon: Users, colorClass: 'bg-amber-50 text-amber-600' },
];

export function getDepartmentIconMeta(iconKey?: string) {
  return (
    DEPARTMENT_ICON_OPTIONS.find((i) => i.key === iconKey) ||
    DEPARTMENT_ICON_OPTIONS.find((i) => i.key === 'building')!
  );
}

export const departmentApi = {
  stats: () => adminFetch<DepartmentStats>('/admin/departments/stats'),
  modules: () => adminFetch<DepartmentModuleOption[]>('/admin/departments/modules'),
  list: (params: { search?: string; status?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.status) q.set('status', params.status);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: DepartmentItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/departments?${q.toString()}`);
  },
  create: (payload: {
    name: string;
    code: string;
    description?: string;
    icon?: string;
    managerId?: string;
    allowedModules?: string[];
    status?: 'ACTIVE' | 'INACTIVE';
  }) =>
    adminFetch<DepartmentItem>('/admin/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    id: string,
    payload: {
      name?: string;
      code?: string;
      description?: string;
      icon?: string;
      status?: 'ACTIVE' | 'INACTIVE';
      allowedModules?: string[];
      reason?: string;
    },
  ) =>
    adminFetch<DepartmentItem>(`/admin/departments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  archive: (id: string, reason?: string) =>
    adminFetch<{ archived: boolean; affectedMembers: number }>(
      `/admin/departments/${encodeURIComponent(id)}/archive`,
      {
        method: 'POST',
        body: JSON.stringify({ ...(reason ? { reason } : {}) }),
      },
    ),
  assignManager: (id: string, managerId: string | null, reason?: string) =>
    adminFetch<DepartmentItem>(`/admin/departments/${encodeURIComponent(id)}/manager`, {
      method: 'PATCH',
      body: JSON.stringify({ managerId, ...(reason ? { reason } : {}) }),
    }),
  updateModules: (id: string, allowedModules: string[], reason?: string) =>
    adminFetch<DepartmentItem>(`/admin/departments/${encodeURIComponent(id)}/modules`, {
      method: 'PUT',
      body: JSON.stringify({ allowedModules, ...(reason ? { reason } : {}) }),
    }),
  members: (
    id: string,
    params: { search?: string; status?: string; roleCode?: string; page?: number; limit?: number },
  ) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.status) q.set('status', params.status);
    if (params.roleCode) q.set('roleCode', params.roleCode);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: DepartmentMemberItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/departments/${encodeURIComponent(id)}/members?${q.toString()}`);
  },
  addMember: (departmentId: string, adminId: string, reason?: string) =>
    adminFetch(`/admin/departments/${encodeURIComponent(departmentId)}/members`, {
      method: 'POST',
      body: JSON.stringify({ adminId, ...(reason ? { reason } : {}) }),
    }),
  updateMemberRole: (departmentId: string, adminId: string, roleCode: string, reason?: string) =>
    adminFetch(
      `/admin/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(adminId)}/role`,
      {
        method: 'PATCH',
        body: JSON.stringify({ roleCode, ...(reason ? { reason } : {}) }),
      },
    ),
  transferMember: (
    departmentId: string,
    adminId: string,
    targetDepartmentId: string,
    reason?: string,
  ) =>
    adminFetch(
      `/admin/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(adminId)}/transfer`,
      {
        method: 'POST',
        body: JSON.stringify({ targetDepartmentId, ...(reason ? { reason } : {}) }),
      },
    ),
  removeMember: (departmentId: string, adminId: string, reason?: string) =>
    adminFetch(
      `/admin/departments/${encodeURIComponent(departmentId)}/members/${encodeURIComponent(adminId)}${
        reason ? `?reason=${encodeURIComponent(reason)}` : ''
      }`,
      { method: 'DELETE' },
    ),
  roles: (id: string) =>
    adminFetch<{
      departmentId: string;
      departmentStatus: DepartmentStatus;
      allowedModules: string[];
      roles: DepartmentRoleSummary[];
    }>(`/admin/departments/${encodeURIComponent(id)}/roles`),
  activity: (id: string, params: { action?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams();
    if (params.action) q.set('action', params.action);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: DepartmentActivityItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/departments/${encodeURIComponent(id)}/activity?${q.toString()}`);
  },
};

