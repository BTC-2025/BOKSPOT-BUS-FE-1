import React, { Suspense } from 'react';
import InvitationsView from '@/components/superadmin/invitations/InvitationsView';

export default function SuperAdminInvitationsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-xs text-slate-500">Loading invitations directory...</div>
      }
    >
      <InvitationsView />
    </Suspense>
  );
}

