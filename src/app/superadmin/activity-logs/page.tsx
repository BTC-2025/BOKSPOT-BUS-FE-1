import React, { Suspense } from 'react';
import ActivityLogsView from '@/components/superadmin/activity/ActivityLogsView';

export default function SuperAdminActivityLogsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-xs text-slate-500">Loading activity logs...</div>
      }
    >
      <ActivityLogsView />
    </Suspense>
  );
}

