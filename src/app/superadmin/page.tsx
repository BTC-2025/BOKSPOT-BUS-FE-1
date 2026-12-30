'use client';

import React, { Suspense } from 'react';
import SuperAdminDashboardView from '@/components/superadmin/dashboard/SuperAdminDashboardView';

export default function SuperAdminOverviewPage() {
  return (
    <Suspense fallback={null}>
      <SuperAdminDashboardView />
    </Suspense>
  );
}
