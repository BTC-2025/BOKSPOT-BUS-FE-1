'use client';

import { useAdminSession } from '@/components/admin/AdminGuard';
import AdminOverviewView from '@/components/admin/AdminOverviewView';

export default function AdminOverviewPage() {
  const { admin } = useAdminSession();
  return <AdminOverviewView mode="admin" admin={admin} />;
}
