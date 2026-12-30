'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { departmentApi, DepartmentItem } from '../departments/departmentTypes';
import { roleApi, RoleDirectoryItem } from '../roles/roleTypes';
import AccessOverviewTab from './AccessOverviewTab';
import ManageAccessTab from './ManageAccessTab';

export default function AccessManagementView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlTab = searchParams.get('tab') === 'overview' ? 'overview' : 'manage';
  const urlAdminId = searchParams.get('adminId');
  const urlSubTab = searchParams.get('subTab') === 'history' ? 'history' : 'scope';

  const [tab, setTab] = useState<'manage' | 'overview'>(urlTab);
  const [selectedAdminId, setSelectedAdminId] = useState<string | null>(urlAdminId);
  const [subTab, setSubTab] = useState<'scope' | 'history'>(urlSubTab);
  const [departments, setDepartments] = useState<DepartmentItem[]>([]);
  const [roles, setRoles] = useState<RoleDirectoryItem[]>([]);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setTab(urlTab);
  }, [urlTab]);

  useEffect(() => {
    if (urlAdminId) setSelectedAdminId(urlAdminId);
  }, [urlAdminId]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  useEffect(() => {
    Promise.all([
      departmentApi.list({ status: 'ALL', limit: 50 }),
      roleApi.directory({ status: 'ALL', limit: 50 }),
    ])
      .then(([d, r]) => {
        setDepartments(d.items || []);
        setRoles(r.items || []);
      })
      .catch(() => {});
  }, []);

  const syncUrl = useCallback(
    (nextTab: 'manage' | 'overview', nextAdminId: string | null, nextSubTab: 'scope' | 'history' = 'scope') => {
      const q = new URLSearchParams();
      q.set('tab', nextTab);
      if (nextTab === 'manage' && nextAdminId) {
        q.set('adminId', nextAdminId);
        if (nextSubTab === 'history') q.set('subTab', 'history');
      }
      router.replace(`${pathname}?${q.toString()}`, { scroll: false });
    },
    [pathname, router],
  );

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

      {/* Heading & Primary Tabs */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A3161]">Access Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage administrator access by city, category, business and validity period.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setTab('manage');
              setSubTab('scope');
              syncUrl('manage', selectedAdminId, 'scope');
            }}
            className={`rounded-lg px-4 py-1.5 transition-colors cursor-pointer ${
              tab === 'manage'
                ? 'bg-[#FF6325] text-white'
                : 'text-slate-600 hover:text-[#0A3161]'
            }`}
          >
            Manage Access
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('overview');
              syncUrl('overview', selectedAdminId);
            }}
            className={`rounded-lg px-4 py-1.5 transition-colors cursor-pointer ${
              tab === 'overview'
                ? 'bg-[#FF6325] text-white'
                : 'text-slate-600 hover:text-[#0A3161]'
            }`}
          >
            Access Overview
          </button>
        </div>
      </div>

      {tab === 'manage' ? (
        <ManageAccessTab
          selectedAdminId={selectedAdminId}
          initialSubTab={subTab}
          departments={departments}
          roles={roles}
          onSelectAdmin={(id) => {
            setSelectedAdminId(id);
            setSubTab('scope');
            syncUrl('manage', id, 'scope');
          }}
          onToast={showToast}
        />
      ) : (
        <AccessOverviewTab
          departments={departments}
          roles={roles}
          onEditAccess={(id) => {
            setSelectedAdminId(id);
            setSubTab('scope');
            setTab('manage');
            syncUrl('manage', id, 'scope');
          }}
          onViewHistory={(id) => {
            setSelectedAdminId(id);
            setSubTab('history');
            setTab('manage');
            syncUrl('manage', id, 'history');
          }}
          onToast={showToast}
        />
      )}
    </div>
  );
}

