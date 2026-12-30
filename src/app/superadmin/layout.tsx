'use client';

import React from 'react';
import AdminGuard from '@/components/admin/AdminGuard';
import AdminShell from '@/components/admin/AdminShell';

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminGuard requireSuperAdmin>
      {({ admin, logout, refreshAdmin }) => (
        <AdminShell
          mode="superadmin"
          admin={admin}
          onLogout={logout}
          onRefreshAdmin={refreshAdmin}
        >
          {children}
        </AdminShell>
      )}
    </AdminGuard>
  );
}
