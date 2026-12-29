'use client';

import { useAdminSession } from '@/components/admin/AdminGuard';
import AdminOverviewView from '@/components/admin/AdminOverviewView';

export default function SuperAdminOverviewPage() {
  const { admin } = useAdminSession();
  return <AdminOverviewView mode="superadmin" admin={admin} />;
}

