'use client';

import { adminFetch, getAdminApiBase, getStoredAdminToken } from '@/lib/adminAuth';

export type AuditOutcome = 'SUCCESS' | 'FAILED' | 'DENIED' | 'UNKNOWN';

export interface ActivityDiffItem {
  field: string;
  label: string;
  before: string | null;
  after: string | null;
  changeType: 'ADDED' | 'REMOVED' | 'MODIFIED';
}

export interface ActivityLogItem {
  id: string;
  actorId?: string | null;
  actorEmail?: string | null;
  actorName: string;
  actorRole?: string | null;
  actorDepartment?: string | null;
  action: string;
  actionTitle: string;
  module: string;
  moduleLabel: string;
  result: AuditOutcome;
  severity: string;
  targetType: string;
  targetId?: string | null;
  targetLabel?: string | null;
  reason?: string | null;
  changes?: Record<string, any> | null;
  diffItems: ActivityDiffItem[];
  ipAddress?: string | null;
  userAgent?: string | null;
  techInfo: { device: string; browser: string; os: string };
  requestId?: string | null;
  createdAt: string;
}

export interface ActivityStats {
  totalEvents: number;
  failedSignIns: number;
  permissionChanges: number;
  accessUpdates: number;
  previous?: {
    totalEvents: number;
    failedSignIns: number;
    permissionChanges: number;
    accessUpdates: number;
  } | null;
}

export interface ActivityFilterOptions {
  admins: Array<{ id: string; name: string; email: string }>;
  departments: Array<{ id: string; name: string }>;
  roles: Array<{ code: string; name: string }>;
  modules: Array<{ key: string; label: string }>;
  actions: Array<{ code: string; title: string; module: string }>;
}

function buildQuery(params: Record<string, any>) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
      q.set(k, String(v));
    }
  });
  return q.toString();
}

export const activityApi = {
  stats: (params: { datePreset?: string; dateFrom?: string; dateTo?: string }) => {
    const qs = buildQuery(params);
    return adminFetch<ActivityStats>(`/admin/activity-logs/stats${qs ? `?${qs}` : ''}`);
  },
  filters: () => adminFetch<ActivityFilterOptions>('/admin/activity-logs/filters'),
  list: (params: Record<string, any>) => {
    const qs = buildQuery(params);
    return adminFetch<{
      items: ActivityLogItem[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/admin/activity-logs${qs ? `?${qs}` : ''}`);
  },
  details: (id: string) =>
    adminFetch<ActivityLogItem>(`/admin/activity-logs/${encodeURIComponent(id)}`),
  related: (id: string) =>
    adminFetch<ActivityLogItem[]>(`/admin/activity-logs/${encodeURIComponent(id)}/related`),
  exportCsv: async (params: Record<string, any>) => {
    const qs = buildQuery(params);
    const token = getStoredAdminToken();
    const res = await fetch(
      `${getAdminApiBase()}/admin/activity-logs/export${qs ? `?${qs}` : ''}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    );
    if (!res.ok) {
      throw new Error(`Export failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bokspot-activity-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

