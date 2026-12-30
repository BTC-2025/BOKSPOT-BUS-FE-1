'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import AllAdminsView from '@/components/superadmin/admins/AllAdminsView';

function SuperAdminAdminsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');

  useEffect(() => {
    if (tab === 'invitations') {
      router.replace('/superadmin/invitations');
    } else if (tab === 'roles') {
      router.replace('/superadmin/roles');
    } else if (tab === 'audit') {
      router.replace('/superadmin/activity-logs');
    }
  }, [tab, router]);

  if (tab === 'invitations' || tab === 'roles' || tab === 'audit') {
    return <div className="p-6 text-xs text-slate-500">Redirecting...</div>;
  }

  return <AllAdminsView />;
}

export default function SuperAdminAdminsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-xs text-slate-500">Loading administrators directory...</div>
      }
    >
      <SuperAdminAdminsContent />
    </Suspense>
  );
}
