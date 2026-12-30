'use client';

import { adminFetch } from '@/lib/adminAuth';

export type ScopeMode = 'ALL' | 'SELECTED' | 'NONE';
export type ValidityType = 'NO_EXPIRY' | 'TEMPORARY' | 'CUSTOM';
export type AccessStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'REVOKED';

export interface AccessDirectoryEmployee {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  status: string;
  role: { id: string; code: string; name: string };
  department?: { id: string; name: string } | null;
}

export interface EligibleCityOption {
  value: string;
  label: string;
}

export interface EligibleCategoryGroup {
  id: string;
  slug: string;
  name: string;
  subcategories: Array<{ id: string; slug: string; name: string }>;
}

export interface EligibleBusinessItem {
  id: string;
  name: string;
  city: string;
  isVerified: boolean;
  bookingType?: { slug: string; name: string } | null;
}

export interface EmployeeAccessDetails {
  admin: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string | null;
    status: string;
    role: { id: string; code: string; name: string; isActive: boolean };
    department?: {
      id: string;
      name: string;
      code: string;
      status: string;
      allowedModules: string[];
    } | null;
  };
  isProtectedSuperAdmin: boolean;
  config: {
    cityMode: ScopeMode;
    cities: string[];
    categoryMode: ScopeMode;
    categories: string[];
    businessMode: ScopeMode;
    businessIds: string[];
    selectedBusinesses: Array<{
      id: string;
      name: string;
      city: string;
      bookingType?: { slug: string; name: string } | null;
    }>;
    validityType: ValidityType;
    validFrom?: string | null;
    validUntil?: string | null;
    isRevoked: boolean;
    accessStatus: AccessStatus;
    isOperational: boolean;
    version: number;
    updatedAt?: string | null;
    updatedByEmail?: string | null;
  };
  effectivePermissions: Array<{ key: string; label: string }>;
  summarySentence: string;
}

export interface AccessOverviewStats {
  totalWithAccess: number;
  unrestrictedLocation: number;
  restrictedAccess: number;
  temporaryAccess: number;
  expiringSoon: number;
}

export interface AccessOverviewRow {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  accountStatus: string;
  role: { id: string; code: string; name: string };
  department?: { id: string; name: string } | null;
  cityMode: ScopeMode;
  categoryMode: ScopeMode;
  businessMode: ScopeMode;
  cityScopes: string[];
  categoryScopes: string[];
  businessScopes: string[];
  validityType: ValidityType;
  validFrom?: string | null;
  validUntil?: string | null;
  isRevoked: boolean;
  accessStatus: AccessStatus;
  isOperational: boolean;
}

export interface AccessHistoryItem {
  id: string;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  reason?: string | null;
  changes?: Record<string, any> | null;
  createdAt: string;
}

export const accessApi = {
  directory: (params: {
    search?: string;
    departmentId?: string;
    roleId?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.departmentId && params.departmentId !== 'ALL') q.set('departmentId', params.departmentId);
    if (params.roleId && params.roleId !== 'ALL') q.set('roleId', params.roleId);
    if (params.status && params.status !== 'ALL') q.set('status', params.status);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: AccessDirectoryEmployee[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/access/directory?${q.toString()}`);
  },
  cities: () => adminFetch<EligibleCityOption[]>('/admin/access/cities'),
  categories: () => adminFetch<{ groups: EligibleCategoryGroup[] }>('/admin/access/categories'),
  businesses: (params: {
    search?: string;
    cities?: string[];
    categories?: string[];
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.cities && params.cities.length > 0) q.set('cities', params.cities.join(','));
    if (params.categories && params.categories.length > 0) q.set('categories', params.categories.join(','));
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      items: EligibleBusinessItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/access/businesses?${q.toString()}`);
  },
  employee: (adminId: string) =>
    adminFetch<EmployeeAccessDetails>(`/admin/access/employees/${encodeURIComponent(adminId)}`),
  updateEmployee: (
    adminId: string,
    payload: {
      cityMode: ScopeMode;
      cities: string[];
      categoryMode: ScopeMode;
      categories: string[];
      businessMode: ScopeMode;
      businessIds: string[];
      validityType: ValidityType;
      validFrom?: string | null;
      validUntil?: string | null;
      expectedVersion?: number;
      reason?: string;
    },
  ) =>
    adminFetch<EmployeeAccessDetails>(`/admin/access/employees/${encodeURIComponent(adminId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  extend: (adminId: string, validUntil: string, reason?: string) =>
    adminFetch<EmployeeAccessDetails>(
      `/admin/access/employees/${encodeURIComponent(adminId)}/extend`,
      {
        method: 'POST',
        body: JSON.stringify({ validUntil, ...(reason ? { reason } : {}) }),
      },
    ),
  revoke: (adminId: string, reason: string) =>
    adminFetch<{ revoked: boolean }>(
      `/admin/access/employees/${encodeURIComponent(adminId)}/revoke`,
      {
        method: 'POST',
        body: JSON.stringify({ reason }),
      },
    ),
  history: (adminId: string, page = 1, limit = 15) =>
    adminFetch<{
      items: AccessHistoryItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/access/employees/${encodeURIComponent(adminId)}/history?page=${page}&limit=${limit}`),
  overview: (params: {
    city?: string;
    category?: string;
    businessId?: string;
    departmentId?: string;
    roleId?: string;
    status?: string;
    validity?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const q = new URLSearchParams();
    if (params.city && params.city !== 'ALL') q.set('city', params.city);
    if (params.category && params.category !== 'ALL') q.set('category', params.category);
    if (params.businessId && params.businessId !== 'ALL') q.set('businessId', params.businessId);
    if (params.departmentId && params.departmentId !== 'ALL') q.set('departmentId', params.departmentId);
    if (params.roleId && params.roleId !== 'ALL') q.set('roleId', params.roleId);
    if (params.status && params.status !== 'ALL') q.set('status', params.status);
    if (params.validity && params.validity !== 'ALL') q.set('validity', params.validity);
    if (params.search) q.set('search', params.search);
    if (params.page) q.set('page', String(params.page));
    if (params.limit) q.set('limit', String(params.limit));
    return adminFetch<{
      stats: AccessOverviewStats;
      items: AccessOverviewRow[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/access/overview?${q.toString()}`);
  },
};

