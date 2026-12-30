'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Archive,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  KeyRound,
  Loader2,
  MoreVertical,
  Plus,
  Power,
  Search,
  Shield,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AdminAccountItem, adminApi } from '@/lib/adminAuth';
import { departmentApi, DepartmentItem } from '../departments/departmentTypes';
import RoleDrawer from './RoleDrawer';
import RoleMatrixTab from './RoleMatrixTab';
import {
  PlatformModuleSpec,
  RoleActivityItem,
  roleApi,
  RoleDirectoryItem,
  RoleMemberItem,
  RoleStats,
} from './roleTypes';

function formatIST(dateStr?: string | null) {
  if (!dateStr) return 'Never';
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

function formatActivityAction(action: string) {
  const map: Record<string, string> = {
    ROLE_CREATED: 'Role created',
    ROLE_UPDATED: 'Role updated',
    ROLE_DUPLICATED: 'Role duplicated',
    ROLE_PERMISSIONS_UPDATED: 'Permissions updated',
    ROLE_ARCHIVED: 'Role archived',
    ROLE_MEMBER_ASSIGNED: 'Member assigned to role',
    ADMIN_ROLE_UPDATED: 'Member role changed',
    ROLE_PERMISSIONS_ASSIGNED: 'Permissions updated',
  };
  return map[action] || action.replace(/_/g, ' ').toLowerCase();
}

export default function RolesView() {
  const [stats, setStats] = useState<RoleStats | null>(null);
  const [modules, setModules] = useState<PlatformModuleSpec[]>([]);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [allAdmins, setAllAdmins] = useState<AdminAccountItem[]>([]);

  // Left directory filters & pagination
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SYSTEM' | 'CUSTOM'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'>('ALL');
  const [page, setPage] = useState(1);
  const [roles, setRoles] = useState<RoleDirectoryItem[]>([]);
  const [totalRoles, setTotalRoles] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingDir, setLoadingDir] = useState(true);

  const [selectedRole, setSelectedRole] = useState<RoleDirectoryItem | null>(null);
  const [activeTab, setActiveTab] = useState<'permissions' | 'members' | 'activity'>('permissions');
  const [matrixDirty, setMatrixDirty] = useState(false);

  // Notifications
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Drawers & Modals
  const [drawerState, setDrawerState] = useState<{
    mode: 'create' | 'edit' | 'duplicate';
    role?: RoleDirectoryItem | null;
  } | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [statusConfirm, setStatusConfirm] = useState<{
    action: 'activate' | 'deactivate' | 'archive';
    role: RoleDirectoryItem;
  } | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [statusSaving, setStatusSaving] = useState(false);

  // Assigned Members tab state
  const [members, setMembers] = useState<RoleMemberItem[]>([]);
  const [membersTotal, setMembersTotal] = useState(0);
  const [membersPage, setMembersPage] = useState(1);
  const [membersTotalPages, setMembersTotalPages] = useState(1);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatus, setMemberStatus] = useState('ALL');
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [assignReason, setAssignReason] = useState('');
  const [assignSaving, setAssignSaving] = useState(false);
  const [viewMember, setViewMember] = useState<RoleMemberItem | null>(null);
  const [reassignMember, setReassignMember] = useState<RoleMemberItem | null>(null);
  const [targetRoleId, setTargetRoleId] = useState('');
  const [reassignSaving, setReassignSaving] = useState(false);

  // Activity tab state
  const [activities, setActivities] = useState<RoleActivityItem[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityPage, setActivityPage] = useState(1);
  const [activityTotalPages, setActivityTotalPages] = useState(1);
  const [activityActionFilter, setActivityActionFilter] = useState('ALL');
  const [loadingActivity, setLoadingActivity] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      const [statsRes, catRes, deptRes, adminsRes] = await Promise.all([
        roleApi.stats(),
        roleApi.catalogue(),
        departmentApi.list({ status: 'ALL', limit: 50 }),
        adminApi.accounts.list(),
      ]);
      setStats(statsRes);
      setModules(catRes.modules || []);
      setDepartments(deptRes.items || []);
      setAllAdmins(adminsRes || []);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load Roles & Permissions metadata.');
    }
  }, [showToast]);

  const loadDirectory = useCallback(async () => {
    setLoadingDir(true);
    try {
      const res = await roleApi.directory({
        departmentId: departmentFilter !== 'ALL' ? departmentFilter : undefined,
        search: search.trim() || undefined,
        type: typeFilter !== 'ALL' ? typeFilter : undefined,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        page,
        limit: 8,
      });
      setRoles(res.items || []);
      setTotalRoles(res.total || 0);
      setTotalPages(res.totalPages || 1);
      setSelectedRole((prev) => {
        if (!res.items?.length) return null;
        if (prev) {
          const updated = res.items.find((r) => r.id === prev.id);
          if (updated) return updated;
        }
        return res.items[0];
      });
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load roles directory.');
    } finally {
      setLoadingDir(false);
    }
  }, [departmentFilter, search, typeFilter, statusFilter, page, showToast]);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadDirectory();
    }, 180);
    return () => clearTimeout(t);
  }, [loadDirectory]);

  const loadMembers = useCallback(async () => {
    if (!selectedRole) return;
    setLoadingMembers(true);
    try {
      const res = await roleApi.members(selectedRole.id, {
        search: memberSearch.trim() || undefined,
        status: memberStatus !== 'ALL' ? memberStatus : undefined,
        page: membersPage,
        limit: 6,
      });
      setMembers(res.items || []);
      setMembersTotal(res.total || 0);
      setMembersTotalPages(res.totalPages || 1);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load assigned members.');
    } finally {
      setLoadingMembers(false);
    }
  }, [selectedRole, memberSearch, memberStatus, membersPage, showToast]);

  const loadActivity = useCallback(async () => {
    if (!selectedRole) return;
    setLoadingActivity(true);
    try {
      const res = await roleApi.activity(selectedRole.id, {
        action: activityActionFilter !== 'ALL' ? activityActionFilter : undefined,
        page: activityPage,
        limit: 8,
      });
      setActivities(res.items || []);
      setActivityTotal(res.total || 0);
      setActivityTotalPages(res.totalPages || 1);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load role activity.');
    } finally {
      setLoadingActivity(false);
    }
  }, [selectedRole, activityActionFilter, activityPage, showToast]);

  useEffect(() => {
    if (activeTab === 'members') loadMembers();
  }, [activeTab, loadMembers]);

  useEffect(() => {
    if (activeTab === 'activity') loadActivity();
  }, [activeTab, loadActivity]);

  const confirmLeaveDirtyMatrix = () => {
    if (!matrixDirty) return true;
    return window.confirm('You have unsaved permission changes. Discard them and continue?');
  };

  const handleSelectRole = (role: RoleDirectoryItem) => {
    if (selectedRole?.id === role.id) return;
    if (!confirmLeaveDirtyMatrix()) return;
    setMatrixDirty(false);
    setSelectedRole(role);
    setMembersPage(1);
    setActivityPage(1);
    setMoreOpen(false);
  };

  const handleTabChange = (tab: 'permissions' | 'members' | 'activity') => {
    if (tab === activeTab) return;
    if (activeTab === 'permissions' && !confirmLeaveDirtyMatrix()) return;
    setMatrixDirty(false);
    setActiveTab(tab);
  };

  const eligibleCopyRoles = useMemo(
    () => roles.filter((r) => r.code !== 'SUPER_ADMIN' && !r.archivedAt),
    [roles],
  );

  // Eligible admins for Assign Member modal
  const eligibleAdminsForRole = useMemo(() => {
    if (!selectedRole) return [];
    const currentIds = new Set(members.map((m) => m.id));
    return allAdmins.filter((a) => {
      if (a.status !== 'ACTIVE') return false;
      if (a.role?.code === 'SUPER_ADMIN') return false;
      if (currentIds.has(a.id)) return false;
      const deptId = (a as { department?: { id: string } | null }).department?.id;
      if (selectedRole.departmentId && deptId && deptId !== selectedRole.departmentId) {
        return false;
      }
      return true;
    });
  }, [allAdmins, members, selectedRole]);

  // Compatible roles for Reassign Member modal
  const compatibleRolesForReassign = useMemo(() => {
    if (!reassignMember) return [];
    return roles.filter((r) => {
      if (r.id === selectedRole?.id) return false;
      if (r.code === 'SUPER_ADMIN' || !r.isActive || r.archivedAt) return false;
      if (r.departmentId && reassignMember.department?.id && r.departmentId !== reassignMember.department.id) {
        return false;
      }
      return true;
    });
  }, [roles, reassignMember, selectedRole]);

  const handleStatusConfirm = async () => {
    if (!statusConfirm) return;
    setStatusSaving(true);
    try {
      const { action, role } = statusConfirm;
      if (action === 'archive') {
        await roleApi.archive(role.id, statusReason.trim() || undefined);
        showToast('success', `Role "${role.name}" archived.`);
      } else {
        const updated = await roleApi.update(role.id, {
          isActive: action === 'activate',
          expectedVersion: role.version,
          reason: statusReason.trim() || undefined,
        });
        setSelectedRole(updated);
        showToast(
          'success',
          `Role "${role.name}" ${action === 'activate' ? 'activated' : 'deactivated'}.`,
        );
      }
      setStatusConfirm(null);
      setStatusReason('');
      await Promise.all([loadBootstrap(), loadDirectory()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Role status update failed.');
    } finally {
      setStatusSaving(false);
    }
  };

  const handleAssignMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole || !selectedAdminId) return;
    setAssignSaving(true);
    try {
      await roleApi.assignMember(selectedRole.id, selectedAdminId, assignReason.trim() || undefined);
      setAssignModalOpen(false);
      setSelectedAdminId('');
      setAssignReason('');
      showToast('success', 'Admin assigned to role.');
      await Promise.all([loadBootstrap(), loadDirectory(), loadMembers()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to assign admin.');
    } finally {
      setAssignSaving(false);
    }
  };

  const handleReassignMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignMember || !targetRoleId) return;
    setReassignSaving(true);
    try {
      await roleApi.assignMember(targetRoleId, reassignMember.id, 'Reassigned from Roles & Permissions');
      setReassignMember(null);
      setTargetRoleId('');
      showToast('success', 'Member reassigned to new role.');
      await Promise.all([loadBootstrap(), loadDirectory(), loadMembers()]);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to reassign member.');
    } finally {
      setReassignSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
            toast.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Top Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A3161]">Roles & Permissions</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure department-scoped roles, granular permissions, and member assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerState({ mode: 'create' })}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#e5551c] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Create Role
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          label="Total Roles"
          value={stats?.totalRoles ?? 0}
          icon={Shield}
          iconBg="bg-blue-50 text-[#0A3161]"
        />
        <SummaryCard
          label="Active Roles"
          value={stats?.activeRoles ?? 0}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <SummaryCard
          label="Custom Roles"
          value={stats?.customRoles ?? 0}
          icon={KeyRound}
          iconBg="bg-orange-50 text-[#FF6325]"
        />
        <SummaryCard
          label="Assigned Admins"
          value={stats?.assignedAdmins ?? 0}
          icon={Users}
          iconBg="bg-purple-50 text-purple-600"
        />
      </div>

      {/* Main Split Layout 30% / 70% */}
      <div className="grid grid-cols-1 lg:grid-cols-[30fr_70fr] gap-4 items-start">
        {/* Left Directory Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 lg:sticky lg:top-[118px] lg:max-h-[calc(100vh-136px)] lg:overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0A3161]">All Roles</h2>
            <span className="text-[11px] font-medium text-slate-400">{totalRoles} total</span>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search roles..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-[#0A3161] outline-none focus:border-[#FF6325] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0A3161] outline-none focus:border-[#FF6325]"
            >
              <option value="ALL">All Departments</option>
              <option value="GLOBAL">Global / Unassigned</option>
              {departments
                .filter((d) => d.status !== 'ARCHIVED')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as any);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0A3161] outline-none focus:border-[#FF6325]"
              >
                <option value="ALL">System & Custom</option>
                <option value="SYSTEM">System Roles</option>
                <option value="CUSTOM">Custom Roles</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-[#0A3161] outline-none focus:border-[#FF6325]"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            {loadingDir ? (
              <div className="flex items-center justify-center py-10 text-xs text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading roles...
              </div>
            ) : roles.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No roles match the selected filters.
              </div>
            ) : (
              roles.map((r) => {
                const isSelected = selectedRole?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleSelectRole(r)}
                    className={`w-full text-left rounded-xl border px-3 py-2.5 transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#FF6325] bg-[#FFF5F0]'
                        : 'border-slate-100 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0A3161] truncate">{r.name}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {r.department ? r.department.name : 'Global Platform'} • {r.memberCount}{' '}
                          member{r.memberCount === 1 ? '' : 's'}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {r.isSystem && (
                          <span className="rounded-full bg-[#0A3161]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0A3161]">
                            System
                          </span>
                        )}
                        {!r.isActive && !r.archivedAt && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            Inactive
                          </span>
                        )}
                        {r.archivedAt && (
                          <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                            Archived
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Detail Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          {!selectedRole ? (
            <div className="py-16 text-center text-xs text-slate-500">
              Select a role from the left directory or create a new custom role.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Role Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#0A3161]">{selectedRole.name}</h2>
                    {selectedRole.archivedAt ? (
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                        Archived
                      </span>
                    ) : selectedRole.isActive ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Active
                      </span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                        Inactive
                      </span>
                    )}
                    {selectedRole.isSystem && (
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0A3161]">
                        System Role
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedRole.description || 'No description provided.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {selectedRole.department ? selectedRole.department.name : 'Global Platform'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {selectedRole.memberCount} assigned admin
                      {selectedRole.memberCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 relative">
                  {!selectedRole.archivedAt && (
                    <button
                      type="button"
                      onClick={() => setDrawerState({ mode: 'edit', role: selectedRole })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit Role
                    </button>
                  )}

                  {selectedRole.code !== 'SUPER_ADMIN' && !selectedRole.archivedAt && (
                    <button
                      type="button"
                      onClick={() => setDrawerState({ mode: 'duplicate', role: selectedRole })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Duplicate Role
                    </button>
                  )}

                  {!selectedRole.isSystem && !selectedRole.archivedAt && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setMoreOpen((v) => !v)}
                        className="rounded-xl border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        aria-label="More actions"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>
                      {moreOpen && (
                        <div className="absolute right-0 mt-1 w-44 rounded-xl border border-slate-200 bg-white py-1 shadow-lg z-20 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setMoreOpen(false);
                              setStatusConfirm({
                                action: selectedRole.isActive ? 'deactivate' : 'activate',
                                role: selectedRole,
                              });
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#0A3161] hover:bg-slate-50 cursor-pointer"
                          >
                            <Power className="h-3.5 w-3.5" />
                            {selectedRole.isActive ? 'Deactivate Role' : 'Activate Role'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMoreOpen(false);
                              setStatusConfirm({ action: 'archive', role: selectedRole });
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Archive className="h-3.5 w-3.5" />
                            Archive Role
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-6 border-b border-slate-100 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => handleTabChange('permissions')}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'permissions'
                      ? 'border-[#FF6325] text-[#FF6325]'
                      : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                  }`}
                >
                  Permissions
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('members')}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'members'
                      ? 'border-[#FF6325] text-[#FF6325]'
                      : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                  }`}
                >
                  Assigned Members ({selectedRole.memberCount})
                </button>
                <button
                  type="button"
                  onClick={() => handleTabChange('activity')}
                  className={`pb-2.5 border-b-2 transition-colors cursor-pointer ${
                    activeTab === 'activity'
                      ? 'border-[#FF6325] text-[#FF6325]'
                      : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                  }`}
                >
                  Activity
                </button>
              </div>

              {/* Tab Content */}
              {activeTab === 'permissions' && (
                <RoleMatrixTab
                  role={selectedRole}
                  modules={modules}
                  onDirtyChange={setMatrixDirty}
                  onSaved={async (updated, msg) => {
                    setMatrixDirty(false);
                    setSelectedRole(updated);
                    showToast('success', msg);
                    await Promise.all([loadBootstrap(), loadDirectory()]);
                  }}
                  onError={(msg) => showToast('error', msg)}
                />
              )}

              {activeTab === 'members' && (
                <div className="space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <div className="relative min-w-[200px] flex-1 max-w-xs">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={memberSearch}
                          onChange={(e) => {
                            setMemberSearch(e.target.value);
                            setMembersPage(1);
                          }}
                          placeholder="Search assigned admins..."
                          className="w-full rounded-xl border border-slate-200 py-1.5 pl-9 pr-3 outline-none focus:border-[#FF6325]"
                        />
                      </div>
                      <select
                        value={memberStatus}
                        onChange={(e) => {
                          setMemberStatus(e.target.value);
                          setMembersPage(1);
                        }}
                        className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-[#0A3161] outline-none focus:border-[#FF6325]"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="SUSPENDED">Suspended</option>
                        <option value="INVITED">Invited</option>
                      </select>
                    </div>

                    {selectedRole.code !== 'SUPER_ADMIN' &&
                      selectedRole.isActive &&
                      !selectedRole.archivedAt && (
                        <button
                          type="button"
                          onClick={() => setAssignModalOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A3161] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#08264c] cursor-pointer"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Assign Admin
                        </button>
                      )}
                  </div>

                  {loadingMembers ? (
                    <div className="flex items-center justify-center py-10 text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading members...
                    </div>
                  ) : members.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
                      No admins are currently assigned to this role.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500">
                          <tr>
                            <th className="px-3 py-2.5">Admin</th>
                            <th className="px-3 py-2.5">Department</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="px-3 py-2.5">Last Login</th>
                            <th className="px-3 py-2.5">Assigned</th>
                            <th className="px-3 py-2.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {members.map((m) => (
                            <tr key={m.id} className="hover:bg-slate-50/60">
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-2.5">
                                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A3161] text-[11px] font-bold text-white shrink-0">
                                    {m.name
                                      .split(' ')
                                      .map((p) => p[0])
                                      .join('')
                                      .slice(0, 2)
                                      .toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[#0A3161] truncate">{m.name}</p>
                                    <p className="text-[11px] text-slate-500 truncate">{m.email}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">
                                {m.department?.name || 'Global'}
                              </td>
                              <td className="px-3 py-2.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    m.status === 'ACTIVE'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : m.status === 'SUSPENDED'
                                        ? 'bg-rose-50 text-rose-700'
                                        : 'bg-amber-50 text-amber-700'
                                  }`}
                                >
                                  {m.status}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-slate-500">{formatIST(m.lastLoginAt)}</td>
                              <td className="px-3 py-2.5 text-slate-500">{formatIST(m.createdAt)}</td>
                              <td className="px-3 py-2.5 text-right space-x-2">
                                <button
                                  type="button"
                                  onClick={() => setViewMember(m)}
                                  className="font-semibold text-[#0A3161] hover:underline cursor-pointer"
                                >
                                  View
                                </button>
                                {selectedRole.code !== 'SUPER_ADMIN' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReassignMember(m);
                                      setTargetRoleId('');
                                    }}
                                    className="font-semibold text-[#FF6325] hover:underline cursor-pointer"
                                  >
                                    Reassign
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {membersTotalPages > 1 && (
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Showing {members.length} of {membersTotal}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={membersPage <= 1}
                          onClick={() => setMembersPage((p) => Math.max(1, p - 1))}
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={membersPage >= membersTotalPages}
                          onClick={() => setMembersPage((p) => Math.min(membersTotalPages, p + 1))}
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'activity' && (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={activityActionFilter}
                      onChange={(e) => {
                        setActivityActionFilter(e.target.value);
                        setActivityPage(1);
                      }}
                      className="rounded-xl border border-slate-200 px-3 py-1.5 text-[#0A3161] outline-none focus:border-[#FF6325]"
                    >
                      <option value="ALL">All Role Events</option>
                      <option value="ROLE_CREATED">Role Created</option>
                      <option value="ROLE_UPDATED">Role Updated</option>
                      <option value="ROLE_DUPLICATED">Role Duplicated</option>
                      <option value="ROLE_PERMISSIONS_UPDATED">Permissions Updated</option>
                      <option value="ROLE_ARCHIVED">Role Archived</option>
                      <option value="ROLE_MEMBER_ASSIGNED">Member Assigned</option>
                    </select>
                    <span className="text-[11px] text-slate-400">{activityTotal} event(s)</span>
                  </div>

                  {loadingActivity ? (
                    <div className="flex items-center justify-center py-10 text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading activity...
                    </div>
                  ) : activities.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
                      No audit activity recorded for this role yet.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {activities.map((a) => (
                        <div
                          key={a.id}
                          className="rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="mt-0.5 rounded-lg bg-slate-100 p-1.5 text-[#0A3161]">
                              <Activity className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <p className="font-semibold text-[#0A3161]">
                                {formatActivityAction(a.action)}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                By <strong className="text-slate-700">{a.actorEmail || 'System'}</strong>
                                {a.reason ? ` • Reason: ${a.reason}` : ''}
                              </p>
                              {a.changes && typeof a.changes === 'object' && (
                                <p className="text-[11px] text-slate-500">
                                  {a.changes.affectedMembers !== undefined
                                    ? `Affected members: ${a.changes.affectedMembers}`
                                    : null}
                                </p>
                              )}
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
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={activityPage >= activityTotalPages}
                          onClick={() => setActivityPage((p) => Math.min(activityTotalPages, p + 1))}
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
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

      {/* Create / Edit / Duplicate Drawer */}
      {drawerState && (
        <RoleDrawer
          mode={drawerState.mode}
          initial={drawerState.role}
          departments={departments}
          eligibleCopyRoles={eligibleCopyRoles}
          modules={modules}
          onClose={() => setDrawerState(null)}
          onSaved={async (savedRole, msg) => {
            setDrawerState(null);
            setSelectedRole(savedRole);
            showToast('success', msg);
            await Promise.all([loadBootstrap(), loadDirectory()]);
          }}
        />
      )}

      {/* Activate / Deactivate / Archive Confirmation Modal */}
      {statusConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setStatusConfirm(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161] capitalize">
              {statusConfirm.action} Role: {statusConfirm.role.name}
            </h3>
            <p className="text-slate-600">
              {statusConfirm.action === 'archive'
                ? `Archiving this role will permanently disable it and revoke operational access for ${statusConfirm.role.memberCount} assigned admin(s). Historical audit records will be preserved.`
                : statusConfirm.action === 'deactivate'
                  ? `Deactivating this role will immediately suspend operational access for ${statusConfirm.role.memberCount} assigned admin(s) without granting fallback permissions.`
                  : `Activating this role will restore operational access for its assigned admins within department limits.`}
            </p>
            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">Reason (Optional)</label>
              <input
                type="text"
                value={statusReason}
                onChange={(e) => setStatusReason(e.target.value)}
                placeholder="Reason for audit log..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={statusSaving}
                onClick={() => setStatusConfirm(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={statusSaving}
                onClick={handleStatusConfirm}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold text-white cursor-pointer ${
                  statusConfirm.action === 'archive'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#FF6325] hover:bg-[#e5551c]'
                }`}
              >
                {statusSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Admin Modal */}
      {assignModalOpen && selectedRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setAssignModalOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAssignMember}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              Assign Admin to {selectedRole.name}
            </h3>
            {eligibleAdminsForRole.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600">
                No eligible active admins match this role&apos;s department scope.
              </p>
            ) : (
              <>
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Eligible Admin
                  </label>
                  <select
                    required
                    value={selectedAdminId}
                    onChange={(e) => setSelectedAdminId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                  >
                    <option value="">Select an admin...</option>
                    {eligibleAdminsForRole.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.email}) — {a.role?.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0A3161] mb-1">
                    Reason (Optional)
                  </label>
                  <input
                    type="text"
                    value={assignReason}
                    onChange={(e) => setAssignReason(e.target.value)}
                    placeholder="Reason for role assignment..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                  />
                </div>
              </>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              {eligibleAdminsForRole.length > 0 && (
                <button
                  type="submit"
                  disabled={assignSaving || !selectedAdminId}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
                >
                  {assignSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Assign Admin
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* View Member Details Modal */}
      {viewMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setViewMember(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-[#0A3161]">Admin Details</h3>
              <button
                type="button"
                onClick={() => setViewMember(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <p>
                <span className="text-slate-500">Name:</span>{' '}
                <strong className="text-[#0A3161]">{viewMember.name}</strong>
              </p>
              <p>
                <span className="text-slate-500">Email:</span>{' '}
                <strong className="text-[#0A3161]">{viewMember.email}</strong>
              </p>
              <p>
                <span className="text-slate-500">Department:</span>{' '}
                <strong className="text-[#0A3161]">
                  {viewMember.department?.name || 'Global'}
                </strong>
              </p>
              <p>
                <span className="text-slate-500">Status:</span>{' '}
                <strong className="text-[#0A3161]">{viewMember.status}</strong>
              </p>
              <p>
                <span className="text-slate-500">Last Login:</span>{' '}
                <strong className="text-[#0A3161]">{formatIST(viewMember.lastLoginAt)}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Member Modal */}
      {reassignMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setReassignMember(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleReassignMember}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              Reassign {reassignMember.name}
            </h3>
            {compatibleRolesForReassign.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-slate-600">
                No other active compatible roles are available for this admin&apos;s department.
              </p>
            ) : (
              <div>
                <label className="block font-semibold text-[#0A3161] mb-1">
                  Target Role
                </label>
                <select
                  required
                  value={targetRoleId}
                  onChange={(e) => setTargetRoleId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
                >
                  <option value="">Select new role...</option>
                  {compatibleRolesForReassign.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {r.department ? `(${r.department.name})` : '(Global)'}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignMember(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              {compatibleRolesForReassign.length > 0 && (
                <button
                  type="submit"
                  disabled={reassignSaving || !targetRoleId}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
                >
                  {reassignSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Reassign
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon: Icon,
  iconBg,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3.5">
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconBg}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xl font-bold text-[#0A3161] leading-tight">{value}</p>
        <p className="text-xs text-slate-500">{label}</p>
      </div>
    </div>
  );
}

