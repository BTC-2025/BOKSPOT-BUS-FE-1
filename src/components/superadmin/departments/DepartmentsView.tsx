'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AdminAccountItem, adminApi, AdminRoleItem } from '@/lib/adminAuth';
import { getInitials } from '@/components/admin/superAdminNavConfig';
import {
  AddMemberModal,
  DepartmentFormModal,
  ManagerModal,
  MemberActionModal,
} from './DepartmentModals';
import {
  DepartmentActivityItem,
  departmentApi,
  DepartmentItem,
  DepartmentMemberItem,
  DepartmentModuleOption,
  DepartmentRoleSummary,
  DepartmentStats,
  getDepartmentIconMeta,
} from './departmentTypes';

const STATUS_BADGE: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
  ARCHIVED: 'bg-amber-50 text-amber-700 border-amber-200',
  SUSPENDED: 'bg-rose-50 text-rose-700 border-rose-200',
  INVITED: 'bg-sky-50 text-sky-700 border-sky-200',
  REVOKED: 'bg-rose-50 text-rose-700 border-rose-200',
};

function formatDateShort(iso?: string | null): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export default function DepartmentsView() {
  const [stats, setStats] = useState<DepartmentStats | null>(null);
  const [modules, setModules] = useState<DepartmentModuleOption[]>([]);
  const [allAdmins, setAllAdmins] = useState<AdminAccountItem[]>([]);
  const [roles, setRoles] = useState<AdminRoleItem[]>([]);

  // Left panel state
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [deptTotal, setDeptTotal] = useState(0);
  const [deptPage, setDeptPage] = useState(1);
  const [deptTotalPages, setDeptTotalPages] = useState(1);
  const [deptSearch, setDeptSearch] = useState('');
  const [deptStatusFilter, setDeptStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE' | 'ARCHIVED'>('ALL');
  const [deptLoading, setDeptLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Right panel state
  const [activeTab, setActiveTab] = useState<'members' | 'roles' | 'activity'>('members');
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  // Members tab state
  const [members, setMembers] = useState<DepartmentMemberItem[]>([]);
  const [membersTotal, setMembersTotal] = useState(0);
  const [membersPage, setMembersPage] = useState(1);
  const [membersTotalPages, setMembersTotalPages] = useState(1);
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState('ALL');
  const [memberRoleFilter, setMemberRoleFilter] = useState('ALL');
  const [membersLoading, setMembersLoading] = useState(false);
  const [openMemberMenuId, setOpenMemberMenuId] = useState<string | null>(null);

  // Roles tab state
  const [deptRoles, setDeptRoles] = useState<DepartmentRoleSummary[]>([]);
  const [draftModules, setDraftModules] = useState<string[]>([]);
  const [modulesSaving, setModulesSaving] = useState(false);
  const [rolesLoading, setRolesLoading] = useState(false);

  // Activity tab state
  const [activity, setActivity] = useState<DepartmentActivityItem[]>([]);
  const [activityTotal, setActivityTotal] = useState(0);
  const [activityPage, setActivityPage] = useState(1);
  const [activityTotalPages, setActivityTotalPages] = useState(1);
  const [activityFilter, setActivityFilter] = useState('ALL');
  const [activityLoading, setActivityLoading] = useState(false);

  // Modals & Confirmations
  const [formModal, setFormModal] = useState<'create' | 'edit' | null>(null);
  const [managerModalOpen, setManagerModalOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberModal, setMemberModal] = useState<{
    action: 'details' | 'role' | 'transfer' | 'remove';
    member: DepartmentMemberItem;
  } | null>(null);
  const [confirmDeptAction, setConfirmDeptAction] = useState<'deactivate' | 'activate' | 'archive' | null>(null);
  const [confirmReason, setConfirmReason] = useState('');
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const selectedDept = useMemo(
    () => departments.find((d) => d.id === selectedId) || null,
    [departments, selectedId],
  );

  const eligibleManagers = useMemo(
    () => allAdmins.filter((a) => a.status === 'ACTIVE'),
    [allAdmins],
  );

  const unassignedAdmins = useMemo(() => allAdmins.filter((a) => a.status !== 'REVOKED'), [allAdmins]);

  const loadMetadata = useCallback(async () => {
    try {
      const [s, m, adm, rl] = await Promise.all([
        departmentApi.stats(),
        departmentApi.modules(),
        adminApi.accounts.list(),
        adminApi.roles.list(),
      ]);
      setStats(s);
      setModules(m);
      setAllAdmins(adm);
      setRoles(rl);
    } catch (err: any) {
      setError(err?.message || 'Failed to load department metadata.');
    }
  }, []);

  const loadDepartments = useCallback(async () => {
    setDeptLoading(true);
    try {
      const res = await departmentApi.list({
        search: deptSearch.trim() || undefined,
        status: deptStatusFilter,
        page: deptPage,
        limit: 8,
      });
      setDepartments(res.items);
      setDeptTotal(res.total);
      setDeptTotalPages(res.totalPages);
      if (res.items.length > 0 && (!selectedId || !res.items.some((d) => d.id === selectedId))) {
        setSelectedId(res.items[0].id);
      } else if (res.items.length === 0) {
        setSelectedId(null);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load departments.');
    } finally {
      setDeptLoading(false);
    }
  }, [deptSearch, deptStatusFilter, deptPage, selectedId]);

  const loadMembers = useCallback(async () => {
    if (!selectedId) return;
    setMembersLoading(true);
    try {
      const res = await departmentApi.members(selectedId, {
        search: memberSearch.trim() || undefined,
        status: memberStatusFilter,
        roleCode: memberRoleFilter,
        page: membersPage,
        limit: 5,
      });
      setMembers(res.items);
      setMembersTotal(res.total);
      setMembersTotalPages(res.totalPages);
    } catch {
      setMembers([]);
    } finally {
      setMembersLoading(false);
    }
  }, [selectedId, memberSearch, memberStatusFilter, memberRoleFilter, membersPage]);

  const loadRoles = useCallback(async () => {
    if (!selectedId) return;
    setRolesLoading(true);
    try {
      const res = await departmentApi.roles(selectedId);
      setDeptRoles(res.roles);
      setDraftModules(res.allowedModules);
    } catch {
      setDeptRoles([]);
    } finally {
      setRolesLoading(false);
    }
  }, [selectedId]);

  const loadActivity = useCallback(async () => {
    if (!selectedId) return;
    setActivityLoading(true);
    try {
      const res = await departmentApi.activity(selectedId, {
        action: activityFilter,
        page: activityPage,
        limit: 8,
      });
      setActivity(res.items);
      setActivityTotal(res.total);
      setActivityTotalPages(res.totalPages);
    } catch {
      setActivity([]);
    } finally {
      setActivityLoading(false);
    }
  }, [selectedId, activityFilter, activityPage]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  useEffect(() => {
    if (!selectedId) return;
    if (activeTab === 'members') loadMembers();
    else if (activeTab === 'roles') loadRoles();
    else if (activeTab === 'activity') loadActivity();
  }, [selectedId, activeTab, loadMembers, loadRoles, loadActivity]);

  const refreshAll = async (focusDeptId?: string) => {
    await Promise.all([loadMetadata(), loadDepartments()]);
    if (focusDeptId) setSelectedId(focusDeptId);
    if (activeTab === 'members') await loadMembers();
    if (activeTab === 'roles') await loadRoles();
    if (activeTab === 'activity') await loadActivity();
  };

  const handleSaveModules = async () => {
    if (!selectedDept) return;
    setModulesSaving(true);
    try {
      await departmentApi.updateModules(selectedDept.id, draftModules, 'Updated module access');
      notify('Department allowed modules updated.');
      await refreshAll(selectedDept.id);
    } catch (err: any) {
      setError(err?.message || 'Failed to update department modules.');
    } finally {
      setModulesSaving(false);
    }
  };

  const handleConfirmDeptAction = async () => {
    if (!selectedDept || !confirmDeptAction) return;
    setConfirmBusy(true);
    try {
      if (confirmDeptAction === 'archive') {
        await departmentApi.archive(selectedDept.id, confirmReason.trim() || undefined);
        notify(`Department "${selectedDept.name}" archived.`);
      } else {
        const nextStatus = confirmDeptAction === 'activate' ? 'ACTIVE' : 'INACTIVE';
        await departmentApi.update(selectedDept.id, {
          status: nextStatus,
          reason: confirmReason.trim() || undefined,
        });
        notify(
          `Department "${selectedDept.name}" ${nextStatus === 'ACTIVE' ? 'activated' : 'deactivated'}.`,
        );
      }
      setConfirmDeptAction(null);
      setConfirmReason('');
      await refreshAll(confirmDeptAction === 'archive' ? undefined : selectedDept.id);
    } catch (err: any) {
      setError(err?.message || 'Failed to update department status.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const summaryCards = [
    {
      label: 'Departments',
      value: stats?.totalDepartments ?? 0,
      icon: Layers,
      iconClass: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Active',
      value: stats?.activeDepartments ?? 0,
      icon: CheckCircle2,
      iconClass: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Members',
      value: stats?.totalMembers ?? 0,
      icon: Users,
      iconClass: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Unassigned manager',
      value: stats?.unassignedManagers ?? 0,
      icon: UserCheck,
      iconClass: 'bg-orange-50 text-[#FF6325]',
    },
  ];

  return (
    <div className="space-y-4 bg-[#F8FAFC]">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0A3161] px-4 py-2.5 text-xs font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Top Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#0A3161]">Departments</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Organize teams, assign managers and review access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal('create')}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 text-xs font-bold text-white hover:brightness-95 transition-all cursor-pointer shadow-xs"
        >
          <Plus className="h-4 w-4" />
          <span>Create Department</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 4 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="flex items-center gap-3 rounded-[14px] border border-slate-200/90 bg-white p-3.5 shadow-xs"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${c.iconClass}`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.85} />
              </span>
              <div>
                <div className="text-lg font-bold text-[#0A3161] leading-tight">{c.value}</div>
                <div className="text-[11px] font-medium text-slate-500">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main 34% / 66% Two-Panel Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[34fr_66fr] gap-4 items-start">
        {/* LEFT PANEL: All Departments */}
        <section className="rounded-[14px] border border-slate-200/90 bg-white p-4 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-[#0A3161]">All departments</h2>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={deptSearch}
                onChange={(e) => {
                  setDeptSearch(e.target.value);
                  setDeptPage(1);
                }}
                placeholder="Search departments..."
                className="h-8 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-8 pr-3 text-xs font-medium text-[#0A3161] outline-none focus:border-[#FF6325]"
              />
            </div>

            <select
              aria-label="Filter departments by status"
              value={deptStatusFilter}
              onChange={(e) => {
                setDeptStatusFilter(e.target.value as any);
                setDeptPage(1);
              }}
              className="h-8 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0A3161] outline-none focus:border-[#FF6325] cursor-pointer"
            >
              <option value="ALL">All</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          {deptLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : departments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-8 px-4 text-center space-y-2">
              <p className="text-xs font-semibold text-[#0A3161]">No departments found</p>
              <p className="text-[11px] text-slate-500">
                Create your first department to organize admins and module access.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {departments.map((dept) => {
                const active = dept.id === selectedId;
                const iconMeta = getDepartmentIconMeta(dept.icon);
                const Icon = iconMeta.icon;
                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(dept.id);
                      setMembersPage(1);
                      setActivityPage(1);
                      setMoreMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#FF6325]/45 bg-[#FFF5F0]'
                        : 'border-transparent hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconMeta.colorClass}`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.85} />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#0A3161]">{dept.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {dept.memberCount} {dept.memberCount === 1 ? 'member' : 'members'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {dept.status !== 'ACTIVE' && (
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            STATUS_BADGE[dept.status]
                          }`}
                        >
                          {dept.status === 'INACTIVE' ? 'Inactive' : 'Archived'}
                        </span>
                      )}
                      <ChevronRight
                        className={`h-3.5 w-3.5 ${
                          active ? 'text-[#FF6325]' : 'text-slate-400'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {deptTotalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
              <span>
                Page {deptPage} of {deptTotalPages} ({deptTotal})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={deptPage <= 1}
                  onClick={() => setDeptPage((p) => p - 1)}
                  className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={deptPage >= deptTotalPages}
                  onClick={() => setDeptPage((p) => p + 1)}
                  className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT PANEL: Selected Department Workspace */}
        <section className="rounded-[14px] border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
          {!selectedDept ? (
            <div className="py-16 text-center space-y-2">
              <p className="text-sm font-bold text-[#0A3161]">Select or create a department</p>
              <p className="text-xs text-slate-500">
                Department members, role permissions, and audit history will appear here.
              </p>
            </div>
          ) : (
            <>
              {/* Department Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-[#0A3161]">{selectedDept.name}</h2>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                      {selectedDept.code}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        STATUS_BADGE[selectedDept.status]
                      }`}
                    >
                      {selectedDept.status === 'ACTIVE'
                        ? 'Active'
                        : selectedDept.status === 'INACTIVE'
                          ? 'Inactive'
                          : 'Archived'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedDept.description || 'No description provided.'}
                  </p>
                </div>

                {selectedDept.status !== 'ARCHIVED' && (
                  <div className="flex items-center gap-2 shrink-0 relative">
                    <button
                      type="button"
                      onClick={() => setFormModal('edit')}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0A3161] hover:border-[#FF6325] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen((v) => !v)}
                      aria-label="More department actions"
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#0A3161] hover:border-[#FF6325] cursor-pointer"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>

                    {moreMenuOpen && (
                      <div className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg text-xs">
                        {selectedDept.status === 'ACTIVE' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              setConfirmDeptAction('deactivate');
                            }}
                            className="flex w-full rounded-lg px-3 py-2 text-left font-semibold text-amber-700 hover:bg-amber-50 cursor-pointer"
                          >
                            Deactivate Department
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              setConfirmDeptAction('activate');
                            }}
                            className="flex w-full rounded-lg px-3 py-2 text-left font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                          >
                            Activate Department
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            setConfirmDeptAction('archive');
                          }}
                          className="flex w-full rounded-lg px-3 py-2 text-left font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          Archive Department
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Department Manager Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0A3161] text-xs font-bold text-white">
                    {selectedDept.manager ? getInitials(selectedDept.manager.name) : '—'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-slate-500">Department manager</div>
                    <div className="truncate text-xs font-bold text-[#0A3161]">
                      {selectedDept.manager ? selectedDept.manager.name : 'Unassigned'}
                    </div>
                  </div>
                </div>

                {selectedDept.status !== 'ARCHIVED' && (
                  <button
                    type="button"
                    onClick={() => setManagerModalOpen(true)}
                    className="text-xs font-bold text-[#FF6325] hover:underline cursor-pointer self-start sm:self-center"
                  >
                    {selectedDept.manager ? 'Change manager' : 'Assign manager'}
                  </button>
                )}
              </div>

              {/* Three Tabs */}
              <div className="flex items-center gap-6 border-b border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('members')}
                  className={`pb-2.5 font-bold transition-colors border-b-2 cursor-pointer ${
                    activeTab === 'members'
                      ? 'border-[#FF6325] text-[#FF6325]'
                      : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                  }`}
                >
                  Members ({selectedDept.memberCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('roles')}
                  className={`pb-2.5 font-bold transition-colors border-b-2 cursor-pointer ${
                    activeTab === 'roles'
                      ? 'border-[#FF6325] text-[#FF6325]'
                      : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                  }`}
                >
                  Roles &amp; Permissions
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('activity')}
                  className={`pb-2.5 font-bold transition-colors border-b-2 cursor-pointer ${
                    activeTab === 'activity'
                      ? 'border-[#FF6325] text-[#FF6325]'
                      : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                  }`}
                >
                  Activity
                </button>
              </div>

              {/* TAB 1: MEMBERS */}
              {activeTab === 'members' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                      <div className="relative min-w-[180px] flex-1 max-w-xs">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={memberSearch}
                          onChange={(e) => {
                            setMemberSearch(e.target.value);
                            setMembersPage(1);
                          }}
                          placeholder="Search members..."
                          className="h-8 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-8 pr-3 text-xs font-medium text-[#0A3161] outline-none focus:border-[#FF6325]"
                        />
                      </div>

                      <select
                        value={memberStatusFilter}
                        onChange={(e) => {
                          setMemberStatusFilter(e.target.value);
                          setMembersPage(1);
                        }}
                        className="h-8 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0A3161] outline-none"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INVITED">Invited</option>
                        <option value="SUSPENDED">Suspended</option>
                      </select>

                      <select
                        value={memberRoleFilter}
                        onChange={(e) => {
                          setMemberRoleFilter(e.target.value);
                          setMembersPage(1);
                        }}
                        className="h-8 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0A3161] outline-none"
                      >
                        <option value="ALL">All Roles</option>
                        {roles.map((r) => (
                          <option key={r.id} value={r.code}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedDept.status !== 'ARCHIVED' && (
                      <button
                        type="button"
                        onClick={() => setAddMemberOpen(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#0A3161] hover:border-[#FF6325] hover:text-[#FF6325] cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        <span>Add member</span>
                      </button>
                    )}
                  </div>

                  {membersLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
                      ))}
                    </div>
                  ) : members.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-8 text-center">
                      <p className="text-xs font-semibold text-[#0A3161]">
                        No members in this department
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Add an existing admin or invite a new admin to get started.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <th className="py-2 pr-3">Member</th>
                            <th className="py-2 pr-3">Role</th>
                            <th className="py-2 pr-3">Status</th>
                            <th className="py-2 pr-3">Last Login</th>
                            <th className="py-2 pr-3">Joined</th>
                            <th className="py-2 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {members.map((m) => (
                            <tr key={m.membershipId} className="hover:bg-[#F8FAFC]">
                              <td className="py-2.5 pr-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0A3161] text-[10px] font-bold text-white">
                                    {getInitials(m.name)}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-bold text-[#0A3161] truncate">
                                        {m.name}
                                      </span>
                                      {m.isManager && (
                                        <span className="rounded bg-[#FFF5F0] px-1.5 py-0.5 text-[9px] font-bold text-[#FF6325]">
                                          Manager
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate">
                                      {m.email}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-2.5 pr-3 font-medium text-[#0A3161] whitespace-nowrap">
                                {m.roleName}
                              </td>
                              <td className="py-2.5 pr-3 whitespace-nowrap">
                                <span
                                  className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                    STATUS_BADGE[m.status]
                                  }`}
                                >
                                  {m.status === 'ACTIVE' ? 'Active' : m.status}
                                </span>
                              </td>
                              <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                                {formatDateShort(m.lastLoginAt)}
                              </td>
                              <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                                {formatDateShort(m.joinedAt)}
                              </td>
                              <td className="py-2.5 text-right relative">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenMemberMenuId(
                                      openMemberMenuId === m.adminId ? null : m.adminId,
                                    )
                                  }
                                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0A3161] cursor-pointer"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>

                                {openMemberMenuId === m.adminId && (
                                  <div className="absolute right-0 top-9 z-30 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg text-left text-xs">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMemberMenuId(null);
                                        setMemberModal({ action: 'details', member: m });
                                      }}
                                      className="flex w-full rounded-lg px-3 py-1.5 font-semibold text-[#0A3161] hover:bg-[#F8FAFC] cursor-pointer"
                                    >
                                      View Member Details
                                    </button>
                                    {m.roleCode !== 'SUPER_ADMIN' && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMemberMenuId(null);
                                          setMemberModal({ action: 'role', member: m });
                                        }}
                                        className="flex w-full rounded-lg px-3 py-1.5 font-semibold text-[#0A3161] hover:bg-[#F8FAFC] cursor-pointer"
                                      >
                                        Change Role
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMemberMenuId(null);
                                        setMemberModal({ action: 'transfer', member: m });
                                      }}
                                      className="flex w-full rounded-lg px-3 py-1.5 font-semibold text-[#0A3161] hover:bg-[#F8FAFC] cursor-pointer"
                                    >
                                      Transfer Department
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMemberMenuId(null);
                                        setMemberModal({ action: 'remove', member: m });
                                      }}
                                      className="flex w-full rounded-lg px-3 py-1.5 font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                                    >
                                      Remove from Department
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {membersTotal > 0 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                      <span>
                        {(membersPage - 1) * 5 + 1}–{Math.min(membersPage * 5, membersTotal)} of{' '}
                        {membersTotal}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={membersPage <= 1}
                          onClick={() => setMembersPage((p) => p - 1)}
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={membersPage >= membersTotalPages}
                          onClick={() => setMembersPage((p) => p + 1)}
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: ROLES & PERMISSIONS */}
              {activeTab === 'roles' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold text-[#0A3161]">
                          Department Allowed Modules
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Effective member permissions = intersection of Department Allowed Modules and Assigned Role Permissions.
                        </p>
                      </div>
                      {selectedDept.status !== 'ARCHIVED' && (
                        <button
                          type="button"
                          disabled={modulesSaving}
                          onClick={handleSaveModules}
                          className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#FF6325] px-3.5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                        >
                          {modulesSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          <span>Save Module Access</span>
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {modules.map((mod) => {
                        const checked = draftModules.includes(mod.key);
                        return (
                          <label
                            key={mod.key}
                            className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 cursor-pointer ${
                              checked
                                ? 'border-[#FF6325]/50 bg-white text-[#0A3161]'
                                : 'border-slate-200 bg-white/60 text-slate-500'
                            }`}
                          >
                            <span className="truncate font-semibold text-[11px]">{mod.label}</span>
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={selectedDept.status === 'ARCHIVED'}
                              onChange={() =>
                                setDraftModules((prev) =>
                                  prev.includes(mod.key)
                                    ? prev.filter((k) => k !== mod.key)
                                    : [...prev, mod.key],
                                )
                              }
                              className="accent-[#FF6325]"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {rolesLoading ? (
                    <div className="h-32 rounded-xl bg-slate-100 animate-pulse" />
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {deptRoles.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-slate-200 p-3.5 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <Shield className="h-3.5 w-3.5 text-[#FF6325]" />
                              <span className="font-bold text-[#0A3161]">{r.name}</span>
                            </div>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              {r.departmentMemberCount} in dept
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Effective in department:{' '}
                            <strong className="text-[#0A3161]">
                              {r.effectivePermissions.length}
                            </strong>{' '}
                            / {r.rolePermissions.length} role permissions
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {r.effectivePermissions.length === 0 ? (
                              <span className="text-[10px] text-slate-400">
                                No active permissions in this department
                              </span>
                            ) : (
                              r.effectivePermissions.map((perm) => (
                                <span
                                  key={perm}
                                  className="rounded bg-[#FFF5F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#FF6325]"
                                >
                                  {perm}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: ACTIVITY */}
              {activeTab === 'activity' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <select
                      value={activityFilter}
                      onChange={(e) => {
                        setActivityFilter(e.target.value);
                        setActivityPage(1);
                      }}
                      className="h-8 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0A3161] outline-none"
                    >
                      <option value="ALL">All Department Events</option>
                      <option value="DEPARTMENT_CREATED">Department Created</option>
                      <option value="DEPARTMENT_UPDATED">Department Updated</option>
                      <option value="DEPARTMENT_MANAGER_CHANGED">Manager Changed</option>
                      <option value="DEPARTMENT_MEMBER_ADDED">Member Added</option>
                      <option value="DEPARTMENT_MEMBER_REMOVED">Member Removed</option>
                      <option value="DEPARTMENT_MEMBER_TRANSFERRED">Member Transferred</option>
                      <option value="DEPARTMENT_MEMBER_ROLE_CHANGED">Role Changed</option>
                      <option value="DEPARTMENT_MODULES_UPDATED">Modules Modified</option>
                      <option value="DEPARTMENT_ACTIVATED">Activated</option>
                      <option value="DEPARTMENT_DEACTIVATED">Deactivated</option>
                      <option value="DEPARTMENT_ARCHIVED">Archived</option>
                    </select>
                  </div>

                  {activityLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />
                      ))}
                    </div>
                  ) : activity.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] py-8 text-center">
                      <p className="text-xs font-semibold text-[#0A3161]">
                        No department audit activity recorded
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {activity.map((log) => (
                        <div key={log.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-[#0A3161]">
                                {log.actorEmail || 'System'}
                              </span>
                              <span className="rounded bg-[#FFF5F0] px-1.5 py-0.5 text-[10px] font-bold text-[#FF6325]">
                                {log.action}
                              </span>
                            </div>
                            {log.reason && (
                              <p className="text-[11px] text-slate-500">Reason: {log.reason}</p>
                            )}
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-400">
                            {formatDateShort(log.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {activityTotalPages > 1 && (
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                      <span>
                        Page {activityPage} of {activityTotalPages} ({activityTotal})
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={activityPage <= 1}
                          onClick={() => setActivityPage((p) => p - 1)}
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={activityPage >= activityTotalPages}
                          onClick={() => setActivityPage((p) => p + 1)}
                          className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Modals */}
      {formModal && (
        <DepartmentFormModal
          mode={formModal}
          initial={formModal === 'edit' ? selectedDept : null}
          modules={modules}
          eligibleManagers={eligibleManagers}
          onClose={() => setFormModal(null)}
          onSaved={async (dept, msg) => {
            setFormModal(null);
            notify(msg);
            await refreshAll(dept.id);
          }}
        />
      )}

      {managerModalOpen && selectedDept && (
        <ManagerModal
          department={selectedDept}
          eligibleManagers={eligibleManagers}
          onClose={() => setManagerModalOpen(false)}
          onSaved={async (dept, msg) => {
            setManagerModalOpen(false);
            notify(msg);
            await refreshAll(dept.id);
          }}
        />
      )}

      {addMemberOpen && selectedDept && (
        <AddMemberModal
          department={selectedDept}
          availableAdmins={unassignedAdmins}
          roles={roles}
          onClose={() => setAddMemberOpen(false)}
          onAdded={async (msg) => {
            setAddMemberOpen(false);
            notify(msg);
            await refreshAll(selectedDept.id);
          }}
        />
      )}

      {memberModal && selectedDept && (
        <MemberActionModal
          action={memberModal.action}
          member={memberModal.member}
          department={selectedDept}
          allDepartments={departments}
          roles={roles}
          onClose={() => setMemberModal(null)}
          onDone={async (msg) => {
            setMemberModal(null);
            notify(msg);
            await refreshAll(selectedDept.id);
          }}
        />
      )}

      {confirmDeptAction && selectedDept && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setConfirmDeptAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
          >
            <h3 className="text-sm font-bold text-[#0A3161]">
              {confirmDeptAction === 'archive'
                ? `Archive ${selectedDept.name}?`
                : confirmDeptAction === 'deactivate'
                  ? `Deactivate ${selectedDept.name}?`
                  : `Activate ${selectedDept.name}?`}
            </h3>
            <p className="text-slate-600">
              {confirmDeptAction === 'activate'
                ? `Activating this department will restore module access for its ${selectedDept.memberCount} member(s).`
                : `This department currently has ${selectedDept.memberCount} member(s). ${
                    confirmDeptAction === 'archive'
                      ? 'Archiving preserves audit history and revokes department access.'
                      : 'Deactivating immediately revokes department-scoped access for all members.'
                  }`}
            </p>
            <input
              type="text"
              value={confirmReason}
              onChange={(e) => setConfirmReason(e.target.value)}
              placeholder="Audit reason (optional)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeptAction(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={handleConfirmDeptAction}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-bold text-white cursor-pointer ${
                  confirmDeptAction === 'activate' ? 'bg-emerald-600' : 'bg-rose-600'
                }`}
              >
                {confirmBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

