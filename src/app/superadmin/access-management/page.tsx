import React, { Suspense } from 'react';
import AccessManagementView from '@/components/superadmin/access/AccessManagementView';

export default function SuperAdminAccessManagementPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-xs text-slate-500">Loading access management...</div>
      }
    >
      <AccessManagementView />
    </Suspense>
  );
}

