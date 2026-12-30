'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Loader2,
  Lock,
  MapPin,
  RotateCcw,
  Save,
  Search,
  Shield,
  Tag,
  X,
} from 'lucide-react';
import { formatIST, formatReadableRole } from '../admins/adminAccountTypes';
import { StatusBadge } from '../admins/AdminProfileDrawer';
import { DepartmentItem } from '../departments/departmentTypes';
import { RoleDirectoryItem } from '../roles/roleTypes';
import {
  accessApi,
  AccessDirectoryEmployee,
  AccessHistoryItem,
  EligibleBusinessItem,
  EligibleCategoryGroup,
  EligibleCityOption,
  EmployeeAccessDetails,
  ScopeMode,
  ValidityType,
} from './accessTypes';

function toLocalDatetimeInput(iso?: string | null) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const ist = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${ist.getFullYear()}-${pad(ist.getMonth() + 1)}-${pad(ist.getDate())}T${pad(ist.getHours())}:${pad(ist.getMinutes())}`;
  } catch {
    return '';
  }
}

function localIstInputToUtcIso(val: string) {
  if (!val) return null;
  // Treat input as Asia/Kolkata (+05:30)
  return new Date(`${val}:00+05:30`).toISOString();
}

export default function ManageAccessTab({
  selectedAdminId,
  initialSubTab = 'scope',
  departments,
  roles,
  onSelectAdmin,
  onToast,
}: {
  selectedAdminId: string | null;
  initialSubTab?: 'scope' | 'history';
  departments: DepartmentItem[];
  roles: RoleDirectoryItem[];
  onSelectAdmin: (id: string) => void;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  // Left directory state
  const [dirSearch, setDirSearch] = useState('');
  const [dirDept, setDirDept] = useState('ALL');
  const [dirRole, setDirRole] = useState('ALL');
  const [dirStatus, setDirStatus] = useState('ALL');
  const [dirPage, setDirPage] = useState(1);
  const [dirItems, setDirItems] = useState<AccessDirectoryEmployee[]>([]);
  const [dirTotalPages, setDirTotalPages] = useState(1);
  const [loadingDir, setLoadingDir] = useState(true);

  // Reference options
  const [cityOptions, setCityOptions] = useState<EligibleCityOption[]>([]);
  const [categoryGroups, setCategoryGroups] = useState<EligibleCategoryGroup[]>([]);

  // Right employee state
  const [subTab, setSubTab] = useState<'scope' | 'history'>(initialSubTab);
  const [details, setDetails] = useState<EmployeeAccessDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Draft state
  const [cityMode, setCityMode] = useState<ScopeMode>('ALL');
  const [cities, setCities] = useState<string[]>([]);
  const [categoryMode, setCategoryMode] = useState<ScopeMode>('ALL');
  const [categories, setCategories] = useState<string[]>([]);
  const [businessMode, setBusinessMode] = useState<ScopeMode>('ALL');
  const [businessIds, setBusinessIds] = useState<string[]>([]);
  const [selectedBizCache, setSelectedBizCache] = useState<Map<string, EligibleBusinessItem>>(new Map());
  const [validityType, setValidityType] = useState<ValidityType>('NO_EXPIRY');
  const [validFromInput, setValidFromInput] = useState('');
  const [validUntilInput, setValidUntilInput] = useState('');

  // Selectors UI state
  const [citySearch, setCitySearch] = useState('');
  const [catSearch, setCatSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [bizSearch, setBizSearch] = useState('');
  const [bizPage, setBizPage] = useState(1);
  const [bizList, setBizList] = useState<EligibleBusinessItem[]>([]);
  const [bizTotalPages, setBizTotalPages] = useState(1);
  const [loadingBiz, setLoadingBiz] = useState(false);

  // Save Confirmation Modal
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saveReason, setSaveReason] = useState('');
  const [saving, setSaving] = useState(false);

  // History sub-tab
  const [historyItems, setHistoryItems] = useState<AccessHistoryItem[]>([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    Promise.all([accessApi.cities(), accessApi.categories()])
      .then(([c, cat]) => {
        setCityOptions(c || []);
        setCategoryGroups(cat.groups || []);
        setExpandedGroups(new Set((cat.groups || []).map((g) => g.id)));
      })
      .catch(() => {});
  }, []);

  const loadDirectory = useCallback(async () => {
    setLoadingDir(true);
    try {
      const res = await accessApi.directory({
        search: dirSearch.trim() || undefined,
        departmentId: dirDept,
        roleId: dirRole,
        status: dirStatus,
        page: dirPage,
        limit: 12,
      });
      setDirItems(res.items || []);
      setDirTotalPages(res.totalPages || 1);
      if (!selectedAdminId && res.items?.length > 0) {
        onSelectAdmin(res.items[0].id);
      }
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to load admin directory.');
    } finally {
      setLoadingDir(false);
    }
  }, [dirSearch, dirDept, dirRole, dirStatus, dirPage, selectedAdminId, onSelectAdmin, onToast]);

  useEffect(() => {
    const t = setTimeout(loadDirectory, 160);
    return () => clearTimeout(t);
  }, [loadDirectory]);

  const syncDraftFromDetails = useCallback((d: EmployeeAccessDetails) => {
    setCityMode(d.config.cityMode);
    setCities(d.config.cities || []);
    setCategoryMode(d.config.categoryMode);
    setCategories(d.config.categories || []);
    setBusinessMode(d.config.businessMode);
    setBusinessIds(d.config.businessIds || []);
    const map = new Map<string, EligibleBusinessItem>();
    for (const b of d.config.selectedBusinesses || []) {
      map.set(b.id, { ...b, isVerified: true });
    }
    setSelectedBizCache(map);
    setValidityType(d.config.validityType);
    setValidFromInput(toLocalDatetimeInput(d.config.validFrom));
    setValidUntilInput(toLocalDatetimeInput(d.config.validUntil));
  }, []);

  const loadEmployee = useCallback(async () => {
    if (!selectedAdminId) return;
    setLoadingDetails(true);
    try {
      const d = await accessApi.employee(selectedAdminId);
      setDetails(d);
      syncDraftFromDetails(d);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to load employee access.');
    } finally {
      setLoadingDetails(false);
    }
  }, [selectedAdminId, syncDraftFromDetails, onToast]);

  useEffect(() => {
    loadEmployee();
  }, [loadEmployee]);

  const loadBusinesses = useCallback(async () => {
    if (businessMode !== 'SELECTED') return;
    setLoadingBiz(true);
    try {
      const res = await accessApi.businesses({
        search: bizSearch.trim() || undefined,
        cities: cityMode === 'SELECTED' ? cities : undefined,
        categories: categoryMode === 'SELECTED' ? categories : undefined,
        page: bizPage,
        limit: 8,
      });
      setBizList(res.items || []);
      setBizTotalPages(res.totalPages || 1);
      setSelectedBizCache((prev) => {
        const next = new Map(prev);
        for (const item of res.items || []) {
          next.set(item.id, item);
        }
        return next;
      });
    } catch {
      // Non-blocking
    } finally {
      setLoadingBiz(false);
    }
  }, [businessMode, bizSearch, cityMode, cities, categoryMode, categories, bizPage]);

  useEffect(() => {
    const t = setTimeout(loadBusinesses, 180);
    return () => clearTimeout(t);
  }, [loadBusinesses]);

  const loadHistory = useCallback(async () => {
    if (!selectedAdminId) return;
    setLoadingHistory(true);
    try {
      const res = await accessApi.history(selectedAdminId, historyPage, 12);
      setHistoryItems(res.items || []);
      setHistoryTotalPages(res.totalPages || 1);
    } catch {
      // Non-blocking
    } finally {
      setLoadingHistory(false);
    }
  }, [selectedAdminId, historyPage]);

  useEffect(() => {
    if (subTab === 'history') loadHistory();
  }, [subTab, loadHistory]);

  const isDirty = useMemo(() => {
    if (!details || details.isProtectedSuperAdmin) return false;
    const c = details.config;
    if (cityMode !== c.cityMode) return true;
    if (categoryMode !== c.categoryMode) return true;
    if (businessMode !== c.businessMode) return true;
    if (validityType !== c.validityType) return true;
    if (JSON.stringify([...cities].sort()) !== JSON.stringify([...c.cities].sort())) return true;
    if (JSON.stringify([...categories].sort()) !== JSON.stringify([...c.categories].sort()))
      return true;
    if (JSON.stringify([...businessIds].sort()) !== JSON.stringify([...c.businessIds].sort()))
      return true;
    if (validityType !== 'NO_EXPIRY') {
      if (validFromInput !== toLocalDatetimeInput(c.validFrom)) return true;
      if (validUntilInput !== toLocalDatetimeInput(c.validUntil)) return true;
    }
    return false;
  }, [
    details,
    cityMode,
    cities,
    categoryMode,
    categories,
    businessMode,
    businessIds,
    validityType,
    validFromInput,
    validUntilInput,
  ]);

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const handleSelectEmployee = (id: string) => {
    if (id === selectedAdminId) return;
    if (isDirty && !window.confirm('You have unsaved access changes. Discard them?')) return;
    onSelectAdmin(id);
  };

  // Detect incompatible selected businesses when city or category changes
  const checkIncompatibleBusinesses = (nextCities: string[], nextCityMode: ScopeMode, nextCats: string[], nextCatMode: ScopeMode) => {
    if (businessMode !== 'SELECTED' || businessIds.length === 0) return;
    const incompatible: string[] = [];
    for (const id of businessIds) {
      const b = selectedBizCache.get(id);
      if (!b) continue;
      if (nextCityMode === 'SELECTED' && !nextCities.includes(b.city.toLowerCase())) {
        incompatible.push(b.name);
        continue;
      }
      if (
        nextCatMode === 'SELECTED' &&
        b.bookingType?.slug &&
        !nextCats.includes(b.bookingType.slug.toLowerCase())
      ) {
        incompatible.push(b.name);
      }
    }
    if (incompatible.length > 0) {
      const ok = window.confirm(
        `The following selected businesses are outside the updated city/category scope and will be removed:\n\n${incompatible.join(', ')}`,
      );
      if (ok) {
        const removeSet = new Set(incompatible);
        setBusinessIds((prev) =>
          prev.filter((id) => {
            const b = selectedBizCache.get(id);
            return !b || !removeSet.has(b.name);
          }),
        );
      }
    }
  };

  const handleSaveConfirm = async () => {
    if (!details) return;
    setSaving(true);
    try {
      const updated = await accessApi.updateEmployee(details.admin.id, {
        cityMode,
        cities,
        categoryMode,
        categories,
        businessMode,
        businessIds,
        validityType,
        validFrom: validityType !== 'NO_EXPIRY' ? localIstInputToUtcIso(validFromInput) : null,
        validUntil: validityType !== 'NO_EXPIRY' ? localIstInputToUtcIso(validUntilInput) : null,
        expectedVersion: details.config.version,
        reason: saveReason.trim() || undefined,
      });
      setDetails(updated);
      syncDraftFromDetails(updated);
      setConfirmOpen(false);
      setSaveReason('');
      onToast('success', `Access settings updated for ${updated.admin.name}.`);
    } catch (err: any) {
      onToast('error', err?.message || 'Failed to save access settings.');
    } finally {
      setSaving(false);
    }
  };

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    return q ? cityOptions.filter((c) => c.label.toLowerCase().includes(q)) : cityOptions;
  }, [cityOptions, citySearch]);

  const filteredCategoryGroups = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    if (!q) return categoryGroups;
    return categoryGroups
      .map((g) => {
        if (g.name.toLowerCase().includes(q)) return g;
        const subs = g.subcategories.filter((s) => s.name.toLowerCase().includes(q));
        return subs.length > 0 ? { ...g, subcategories: subs } : null;
      })
      .filter(Boolean) as EligibleCategoryGroup[];
  }, [categoryGroups, catSearch]);

  const previewSentence = useMemo(() => {
    if (!details) return '';
    if (details.isProtectedSuperAdmin) return details.summarySentence;
    if (
      cityMode === 'NONE' ||
      (cityMode === 'SELECTED' && cities.length === 0) ||
      categoryMode === 'NONE' ||
      (categoryMode === 'SELECTED' && categories.length === 0) ||
      businessMode === 'NONE' ||
      (businessMode === 'SELECTED' && businessIds.length === 0)
    ) {
      return 'No operational access: at least one scope dimension is set to None or has zero selections.';
    }
    const cityText =
      cityMode === 'ALL'
        ? 'all cities'
        : cities.map((c) => c.charAt(0).toUpperCase() + c.slice(1)).join(', ');
    const catText = categoryMode === 'ALL' ? 'all eligible categories' : categories.join(', ');
    const bizText =
      businessMode === 'ALL' ? 'all eligible businesses' : `${businessIds.length} selected business(es)`;
    return `This ${formatReadableRole(details.admin.role.code, details.admin.role.name)} can access ${catText} in ${cityText} (${bizText}) with ${details.effectivePermissions.length} role permission(s).`;
  }, [details, cityMode, cities, categoryMode, categories, businessMode, businessIds]);

  const isExpansionWarning = useMemo(() => {
    if (!details) return false;
    const c = details.config;
    if (c.cityMode !== 'ALL' && cityMode === 'ALL') return true;
    if (c.categoryMode !== 'ALL' && categoryMode === 'ALL') return true;
    if (c.businessMode !== 'ALL' && businessMode === 'ALL') return true;
    return false;
  }, [details, cityMode, categoryMode, businessMode]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[32fr_68fr] gap-4 items-start">
      {/* LEFT PANEL – STICKY ADMIN DIRECTORY (32%) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 lg:sticky lg:top-[118px] lg:max-h-[calc(100vh-136px)] lg:overflow-y-auto">
        <div>
          <h2 className="text-sm font-bold text-[#0A3161]">Admin Directory</h2>
          <p className="text-[11px] text-slate-500">
            Select an administrator to view and manage their access.
          </p>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={dirSearch}
            onChange={(e) => {
              setDirSearch(e.target.value);
              setDirPage(1);
            }}
            placeholder="Search admins by name or role..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-[#0A3161] outline-none focus:border-[#FF6325] focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
          <select
            value={dirDept}
            onChange={(e) => {
              setDirDept(e.target.value);
              setDirPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[#0A3161]"
          >
            <option value="ALL">All Depts</option>
            {departments
              .filter((d) => d.status !== 'ARCHIVED')
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
          </select>
          <select
            value={dirRole}
            onChange={(e) => {
              setDirRole(e.target.value);
              setDirPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[#0A3161]"
          >
            <option value="ALL">All Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {formatReadableRole(r.code, r.name)}
              </option>
            ))}
          </select>
          <select
            value={dirStatus}
            onChange={(e) => {
              setDirStatus(e.target.value);
              setDirPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[#0A3161]"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INVITED">Invited</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>

        <div className="space-y-1.5">
          {loadingDir ? (
            <div className="py-8 flex justify-center text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> Loading...
            </div>
          ) : dirItems.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">No administrators found.</p>
          ) : (
            dirItems.map((emp) => {
              const selected = emp.id === selectedAdminId;
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => handleSelectEmployee(emp.id)}
                  className={`w-full text-left rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#FF6325] bg-[#FFF5F0]'
                      : 'border-slate-100 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-[#0A3161]">
                      {emp.name
                        .split(' ')
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A3161] truncate">{emp.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {formatReadableRole(emp.role.code, emp.role.name)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={emp.status} />
                </button>
              );
            })
          )}
        </div>

        {dirTotalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
            <span>
              Page {dirPage} of {dirTotalPages}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={dirPage <= 1}
                onClick={() => setDirPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={dirPage >= dirTotalPages}
                onClick={() => setDirPage((p) => Math.min(dirTotalPages, p + 1))}
                className="rounded-lg border border-slate-200 p-1 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANEL – EMPLOYEE ACCESS (68%) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        {loadingDetails || !details ? (
          <div className="py-16 flex items-center justify-center text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading employee access...
          </div>
        ) : (
          <>
            {/* Employee Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#FFF5F0] border border-[#FF6325]/25 text-sm font-bold text-[#FF6325]">
                  {details.admin.name
                    .split(' ')
                    .map((s) => s[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[#0A3161]">{details.admin.name}</h2>
                    <StatusBadge status={details.admin.status} />
                    {details.isProtectedSuperAdmin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Lock className="h-2.5 w-2.5" /> Protected
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {details.admin.email} •{' '}
                    {details.admin.department ? details.admin.department.name : 'Global Platform'} •{' '}
                    {formatReadableRole(details.admin.role.code, details.admin.role.name)}
                  </p>
                  {details.config.updatedAt && (
                    <p className="text-[11px] text-slate-400">
                      Last access update: {formatIST(details.config.updatedAt)}
                      {details.config.updatedByEmail ? ` by ${details.config.updatedByEmail}` : ''}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center gap-6 border-b border-slate-100 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSubTab('scope')}
                className={`pb-2.5 border-b-2 cursor-pointer ${
                  subTab === 'scope'
                    ? 'border-[#FF6325] text-[#0A3161]'
                    : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                }`}
              >
                Access Scope
              </button>
              <button
                type="button"
                onClick={() => setSubTab('history')}
                className={`pb-2.5 border-b-2 cursor-pointer ${
                  subTab === 'history'
                    ? 'border-[#FF6325] text-[#0A3161]'
                    : 'border-transparent text-slate-500 hover:text-[#0A3161]'
                }`}
              >
                Access History
              </button>
            </div>

            {subTab === 'scope' ? (
              <div className="space-y-4 text-xs pb-14">
                {details.isProtectedSuperAdmin && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900">
                    <Lock className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Protected Super Admin Account</p>
                      <p className="mt-0.5 text-[11px]">
                        The default Super Admin remains independent of operational city, category,
                        business, and expiry restrictions.
                      </p>
                    </div>
                  </div>
                )}

                {/* STEP 5 – CITY ACCESS */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-[#0A3161]">
                      <MapPin className="h-4 w-4 text-[#FF6325]" />
                      Cities <span className="text-rose-500">*</span>
                    </div>
                    <select
                      disabled={details.isProtectedSuperAdmin}
                      value={cityMode}
                      onChange={(e) => {
                        const nextMode = e.target.value as ScopeMode;
                        setCityMode(nextMode);
                        checkIncompatibleBusinesses(cities, nextMode, categories, categoryMode);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#0A3161] disabled:opacity-60"
                    >
                      <option value="ALL">All Cities</option>
                      <option value="SELECTED">Selected Cities ({cities.length})</option>
                      <option value="NONE">No City Access</option>
                    </select>
                  </div>

                  {cityMode === 'SELECTED' && !details.isProtectedSuperAdmin && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={citySearch}
                            onChange={(e) => setCitySearch(e.target.value)}
                            placeholder="Search platform cities..."
                            className="w-full rounded-xl border border-slate-200 py-1.5 pl-9 pr-3 outline-none focus:border-[#FF6325]"
                          />
                        </div>
                        {cities.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCities([]);
                              checkIncompatibleBusinesses([], 'SELECTED', categories, categoryMode);
                            }}
                            className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            Clear ({cities.length})
                          </button>
                        )}
                      </div>

                      {cities.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {cities.map((c) => (
                            <span
                              key={c}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FFF5F0] border border-[#FF6325]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#0A3161]"
                            >
                              {c.charAt(0).toUpperCase() + c.slice(1)}
                              <button
                                type="button"
                                onClick={() => {
                                  const next = cities.filter((x) => x !== c);
                                  setCities(next);
                                  checkIncompatibleBusinesses(next, 'SELECTED', categories, categoryMode);
                                }}
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="max-h-36 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 rounded-xl border border-slate-100 bg-slate-50/50 p-2">
                        {filteredCities.length === 0 ? (
                          <p className="col-span-full text-center text-slate-500 py-2">
                            No cities found in platform records.
                          </p>
                        ) : (
                          filteredCities.map((c) => {
                            const checked = cities.includes(c.value);
                            return (
                              <label
                                key={c.value}
                                className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-white cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const next = checked
                                      ? cities.filter((x) => x !== c.value)
                                      : [...cities, c.value];
                                    setCities(next);
                                    checkIncompatibleBusinesses(next, 'SELECTED', categories, categoryMode);
                                  }}
                                  className="accent-[#FF6325]"
                                />
                                <span className="truncate">{c.label}</span>
                              </label>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* STEP 6 – CATEGORY ACCESS */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-[#0A3161]">
                      <Tag className="h-4 w-4 text-[#FF6325]" />
                      Categories <span className="text-rose-500">*</span>
                    </div>
                    <select
                      disabled={details.isProtectedSuperAdmin}
                      value={categoryMode}
                      onChange={(e) => {
                        const nextMode = e.target.value as ScopeMode;
                        setCategoryMode(nextMode);
                        checkIncompatibleBusinesses(cities, cityMode, categories, nextMode);
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#0A3161] disabled:opacity-60"
                    >
                      <option value="ALL">All Eligible Categories</option>
                      <option value="SELECTED">Selected Categories ({categories.length})</option>
                      <option value="NONE">No Category Access</option>
                    </select>
                  </div>

                  {categoryMode === 'SELECTED' && !details.isProtectedSuperAdmin && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={catSearch}
                            onChange={(e) => setCatSearch(e.target.value)}
                            placeholder="Search categories or subcategories..."
                            className="w-full rounded-xl border border-slate-200 py-1.5 pl-9 pr-3 outline-none focus:border-[#FF6325]"
                          />
                        </div>
                        {categories.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCategories([]);
                              checkIncompatibleBusinesses(cities, cityMode, [], 'SELECTED');
                            }}
                            className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                          >
                            Clear ({categories.length})
                          </button>
                        )}
                      </div>

                      {categories.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {categories.map((c) => (
                            <span
                              key={c}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FFF5F0] border border-[#FF6325]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#0A3161]"
                            >
                              {c}
                              <button
                                type="button"
                                onClick={() => {
                                  const next = categories.filter((x) => x !== c);
                                  setCategories(next);
                                  checkIncompatibleBusinesses(cities, cityMode, next, 'SELECTED');
                                }}
                                className="text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="max-h-44 overflow-y-auto space-y-2 rounded-xl border border-slate-100 bg-slate-50/50 p-2.5">
                        {filteredCategoryGroups.map((grp) => {
                          const expanded = expandedGroups.has(grp.id);
                          const grpChecked = categories.includes(grp.slug);
                          return (
                            <div key={grp.id} className="space-y-1">
                              <div className="flex items-center gap-2">
                                {grp.subcategories.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedGroups((prev) => {
                                        const next = new Set(prev);
                                        if (next.has(grp.id)) next.delete(grp.id);
                                        else next.add(grp.id);
                                        return next;
                                      })
                                    }
                                    className="text-slate-400 cursor-pointer"
                                  >
                                    {expanded ? (
                                      <ChevronDown className="h-3.5 w-3.5" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5" />
                                    )}
                                  </button>
                                )}
                                <label className="flex items-center gap-2 font-semibold text-[#0A3161] cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={grpChecked}
                                    onChange={() => {
                                      const slugs = [
                                        grp.slug,
                                        ...grp.subcategories.map((s) => s.slug),
                                      ];
                                      const next = grpChecked
                                        ? categories.filter((x) => !slugs.includes(x))
                                        : Array.from(new Set([...categories, ...slugs]));
                                      setCategories(next);
                                      checkIncompatibleBusinesses(cities, cityMode, next, 'SELECTED');
                                    }}
                                    className="accent-[#FF6325]"
                                  />
                                  {grp.name}
                                </label>
                              </div>
                              {expanded && grp.subcategories.length > 0 && (
                                <div className="pl-6 grid grid-cols-2 gap-1">
                                  {grp.subcategories.map((sub) => (
                                    <label
                                      key={sub.id}
                                      className="flex items-center gap-2 text-slate-600 cursor-pointer"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={categories.includes(sub.slug)}
                                        onChange={() => {
                                          const next = categories.includes(sub.slug)
                                            ? categories.filter((x) => x !== sub.slug)
                                            : [...categories, sub.slug];
                                          setCategories(next);
                                          checkIncompatibleBusinesses(
                                            cities,
                                            cityMode,
                                            next,
                                            'SELECTED',
                                          );
                                        }}
                                        className="accent-[#FF6325]"
                                      />
                                      <span className="truncate">{sub.name}</span>
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* STEP 7 – BUSINESS ACCESS */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-[#0A3161]">
                      <Building2 className="h-4 w-4 text-[#FF6325]" />
                      Businesses <span className="text-rose-500">*</span>
                    </div>
                    <select
                      disabled={details.isProtectedSuperAdmin}
                      value={businessMode}
                      onChange={(e) => setBusinessMode(e.target.value as ScopeMode)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#0A3161] disabled:opacity-60"
                    >
                      <option value="ALL">All Eligible Businesses</option>
                      <option value="SELECTED">Selected Businesses ({businessIds.length})</option>
                      <option value="NONE">No Business Access</option>
                    </select>
                  </div>

                  {businessMode === 'SELECTED' && !details.isProtectedSuperAdmin && (
                    <div className="space-y-2.5">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={bizSearch}
                          onChange={(e) => {
                            setBizSearch(e.target.value);
                            setBizPage(1);
                          }}
                          placeholder="Search eligible businesses by name or ID..."
                          className="w-full rounded-xl border border-slate-200 py-1.5 pl-9 pr-3 outline-none focus:border-[#FF6325]"
                        />
                      </div>

                      {businessIds.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {businessIds.map((id) => {
                            const b = selectedBizCache.get(id);
                            return (
                              <span
                                key={id}
                                className="inline-flex items-center gap-1 rounded-full bg-[#FFF5F0] border border-[#FF6325]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#0A3161]"
                              >
                                {b ? `${b.name} (${b.city})` : id.slice(0, 8)}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBusinessIds((prev) => prev.filter((x) => x !== id))
                                  }
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      )}

                      <div className="rounded-xl border border-slate-100 bg-slate-50/50 divide-y divide-slate-100">
                        {loadingBiz ? (
                          <div className="p-4 text-center text-slate-400">Loading businesses...</div>
                        ) : bizList.length === 0 ? (
                          <div className="p-4 text-center text-slate-500">
                            No eligible businesses match the selected city/category filters.
                          </div>
                        ) : (
                          bizList.map((b) => {
                            const checked = businessIds.includes(b.id);
                            return (
                              <label
                                key={b.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-white cursor-pointer"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      setBusinessIds((prev) =>
                                        checked ? prev.filter((x) => x !== b.id) : [...prev, b.id],
                                      )
                                    }
                                    className="accent-[#FF6325]"
                                  />
                                  <span className="font-semibold text-[#0A3161] truncate">
                                    {b.name}
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-500 shrink-0">
                                  {b.city} • {b.bookingType?.name || 'General'}
                                </span>
                              </label>
                            );
                          })
                        )}
                      </div>

                      {bizTotalPages > 1 && (
                        <div className="flex justify-between items-center text-[11px] text-slate-500">
                          <span>
                            Page {bizPage} of {bizTotalPages}
                          </span>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              disabled={bizPage <= 1}
                              onClick={() => setBizPage((p) => Math.max(1, p - 1))}
                              className="rounded border border-slate-200 px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                            >
                              Prev
                            </button>
                            <button
                              type="button"
                              disabled={bizPage >= bizTotalPages}
                              onClick={() => setBizPage((p) => Math.min(bizTotalPages, p + 1))}
                              className="rounded border border-slate-200 px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* STEP 8 – ACCESS VALIDITY */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-[#0A3161]">
                      <Clock className="h-4 w-4 text-[#FF6325]" />
                      Valid until
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          details.config.accessStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700'
                            : details.config.accessStatus === 'SCHEDULED'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {details.config.accessStatus}
                      </span>
                    </div>
                    <select
                      disabled={details.isProtectedSuperAdmin}
                      value={validityType}
                      onChange={(e) => setValidityType(e.target.value as ValidityType)}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-[#0A3161] disabled:opacity-60"
                    >
                      <option value="NO_EXPIRY">No Expiry</option>
                      <option value="TEMPORARY">Temporary Access</option>
                      <option value="CUSTOM">Custom Start & End Date</option>
                    </select>
                  </div>

                  {validityType !== 'NO_EXPIRY' && !details.isProtectedSuperAdmin && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Start Date & Time (IST)
                        </label>
                        <input
                          type="datetime-local"
                          value={validFromInput}
                          onChange={(e) => setValidFromInput(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-[#0A3161]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                          Expiration Date & Time (IST)
                        </label>
                        <input
                          type="datetime-local"
                          value={validUntilInput}
                          onChange={(e) => setValidUntilInput(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-[#0A3161]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* STEP 9 – EFFECTIVE ACCESS PREVIEW */}
                <div className="rounded-xl border border-blue-200/80 bg-[#EFF6FF] p-4 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-[#0A3161]">
                    <Info className="h-4 w-4 text-[#1D4ED8]" />
                    Effective access preview
                  </div>
                  <p className="text-[#0A3161] font-medium">{previewSentence}</p>
                  {details.effectivePermissions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {details.effectivePermissions.map((p) => (
                        <span
                          key={p.key}
                          className="rounded-full border border-blue-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0A3161]"
                        >
                          {p.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* STEP 10 – STICKY ACTION BAR */}
                {!details.isProtectedSuperAdmin && (
                  <div className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
                    <div className="text-xs text-slate-500">
                      {isDirty ? (
                        <span className="font-semibold text-[#FF6325]">
                          ● Unsaved access changes
                        </span>
                      ) : (
                        'No pending changes'
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!isDirty}
                        onClick={() => syncDraftFromDetails(details)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reset Changes
                      </button>
                      <button
                        type="button"
                        disabled={!isDirty}
                        onClick={() => setConfirmOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-45 cursor-pointer"
                      >
                        <Save className="h-3.5 w-3.5" /> Review Changes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ACCESS HISTORY SUB-TAB */
              <div className="space-y-3 text-xs">
                {loadingHistory ? (
                  <div className="py-10 flex justify-center text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading access history...
                  </div>
                ) : historyItems.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
                    No access scope changes recorded for this administrator yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {historyItems.map((h) => (
                      <div
                        key={h.id}
                        className="rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="mt-0.5 rounded-lg bg-slate-100 p-1.5 text-[#0A3161]">
                            <Activity className="h-3.5 w-3.5" />
                          </div>
                          <div>
                            <p className="font-semibold text-[#0A3161]">
                              {h.action.replace(/_/g, ' ')}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Changed by <strong>{h.actorEmail || 'System'}</strong>
                              {h.reason ? ` • Reason: ${h.reason}` : ''}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {formatIST(h.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {historyTotalPages > 1 && (
                  <div className="flex justify-between items-center text-[11px] text-slate-500">
                    <span>
                      Page {historyPage} of {historyTotalPages}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        disabled={historyPage <= 1}
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40 cursor-pointer"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={historyPage >= historyTotalPages}
                        onClick={() => setHistoryPage((p) => Math.min(historyTotalPages, p + 1))}
                        className="rounded border border-slate-200 px-2 py-1 disabled:opacity-40 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Save Confirmation Modal */}
      {confirmOpen && details && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          onClick={() => setConfirmOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-[#0A3161]">
                Confirm Access Changes — {details.admin.name}
              </h3>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isExpansionWarning && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  This update expands scope to unrestricted (`All`) access for one or more
                  dimensions.
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div>
                <p className="font-bold text-slate-500 mb-1">Previous Access</p>
                <p>
                  Cities:{' '}
                  {details.config.cityMode === 'ALL'
                    ? 'All'
                    : details.config.cityMode === 'NONE'
                      ? 'None'
                      : details.config.cities.join(', ') || '0 selected'}
                </p>
                <p>
                  Categories:{' '}
                  {details.config.categoryMode === 'ALL'
                    ? 'All'
                    : details.config.categoryMode === 'NONE'
                      ? 'None'
                      : details.config.categories.join(', ') || '0 selected'}
                </p>
                <p>
                  Businesses:{' '}
                  {details.config.businessMode === 'ALL'
                    ? 'All'
                    : details.config.businessMode === 'NONE'
                      ? 'None'
                      : `${details.config.businessIds.length} selected`}
                </p>
              </div>
              <div>
                <p className="font-bold text-[#0A3161] mb-1">New Access</p>
                <p>
                  Cities:{' '}
                  {cityMode === 'ALL'
                    ? 'All'
                    : cityMode === 'NONE'
                      ? 'None'
                      : cities.join(', ') || '0 selected'}
                </p>
                <p>
                  Categories:{' '}
                  {categoryMode === 'ALL'
                    ? 'All'
                    : categoryMode === 'NONE'
                      ? 'None'
                      : categories.join(', ') || '0 selected'}
                </p>
                <p>
                  Businesses:{' '}
                  {businessMode === 'ALL'
                    ? 'All'
                    : businessMode === 'NONE'
                      ? 'None'
                      : `${businessIds.length} selected`}
                </p>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#0A3161] mb-1">
                Reason for Change {isExpansionWarning && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="text"
                required={isExpansionWarning}
                value={saveReason}
                onChange={(e) => setSaveReason(e.target.value)}
                placeholder="Reason recorded in audit history..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-[#FF6325]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving || (isExpansionWarning && saveReason.trim().length < 3)}
                onClick={handleSaveConfirm}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6325] px-4 py-2 font-semibold text-white hover:bg-[#e5551c] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

