import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarCheck,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  LifeBuoy,
  Megaphone,
  Settings,
  ShieldAlert,
  Star,
  UserCog,
  Users,
} from 'lucide-react';

export interface SuperAdminNavChild {
  id: string;
  label: string;
  href?: string;
  permission?: string;
  departments?: string[];
  badgeKey?: 'openTickets';
  comingSoon?: boolean;
}

export interface SuperAdminNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  href?: string;
  permission?: string;
  departments?: string[];
  badgeKey?: 'openTickets';
  comingSoon?: boolean;
  children?: SuperAdminNavChild[];
}

export interface SuperAdminNavSection {
  id: string;
  title: string;
  items: SuperAdminNavItem[];
}

export const SUPER_ADMIN_NAV_SECTIONS: SuperAdminNavSection[] = [
  {
    id: 'overview',
    title: 'OVERVIEW',
    items: [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        href: '/superadmin',
      },
    ],
  },
  {
    id: 'administration',
    title: 'ADMINISTRATION',
    items: [
      {
        id: 'admins-permissions',
        label: 'Admins & Permissions',
        icon: UserCog,
        permission: 'admin.accounts.read',
        children: [
          {
            id: 'all-admins',
            label: 'All Admins',
            href: '/superadmin/admins?tab=accounts',
            permission: 'admin.accounts.read',
          },
          {
            id: 'departments',
            label: 'Departments',
            href: '/superadmin/departments',
            permission: 'admin.accounts.manage',
          },
          {
            id: 'roles-permissions',
            label: 'Roles & Permissions',
            href: '/superadmin/roles',
            permission: 'admin.roles.manage',
          },
          {
            id: 'invitations',
            label: 'Invitations',
            href: '/superadmin/invitations',
            permission: 'admin.accounts.manage',
          },
          {
            id: 'access-management',
            label: 'Access Management',
            href: '/superadmin/access-management',
            permission: 'admin.accounts.manage',
          },
          {
            id: 'activity-logs',
            label: 'Activity Logs',
            href: '/superadmin/activity-logs',
            permission: 'admin.audit.read',
          },
        ],
      },
    ],
  },
  {
    id: 'management',
    title: 'MANAGEMENT',
    items: [
      {
        id: 'customer-management',
        label: 'Customer Management',
        icon: Users,
        permission: 'users.read',
        children: [
          {
            id: 'all-customers',
            label: 'All Customers',
            href: '/superadmin/users',
            permission: 'users.read',
          },
          {
            id: 'blocked-customers',
            label: 'Blocked Customers',
            permission: 'users.manage',
            comingSoon: true,
          },
        ],
      },
      {
        id: 'business-management',
        label: 'Business Management',
        icon: Building2,
        permission: 'merchants.read',
        children: [
          { id: 'all-businesses', label: 'All Businesses', comingSoon: true },
          { id: 'pending-approvals', label: 'Pending Approvals', comingSoon: true },
          { id: 'verified-businesses', label: 'Verified Businesses', comingSoon: true },
          { id: 'suspended-businesses', label: 'Suspended Businesses', comingSoon: true },
          { id: 'business-listings', label: 'Business Listings', comingSoon: true },
          { id: 'reported-listings', label: 'Reported Listings', comingSoon: true },
        ],
      },
      {
        id: 'categories-services',
        label: 'Categories & Services',
        icon: FolderTree,
        permission: 'categories.manage',
        children: [
          { id: 'categories', label: 'Categories', comingSoon: true },
          { id: 'service-types', label: 'Service Types', comingSoon: true },
          { id: 'attributes', label: 'Attributes', comingSoon: true },
        ],
      },
    ],
  },
  {
    id: 'operations',
    title: 'OPERATIONS',
    items: [
      {
        id: 'booking-management',
        label: 'Booking Management',
        icon: CalendarCheck,
        children: [
          { id: 'all-bookings', label: 'All Bookings', comingSoon: true },
          { id: 'upcoming-bookings', label: 'Upcoming', comingSoon: true },
          { id: 'ongoing-bookings', label: 'Ongoing', comingSoon: true },
          { id: 'completed-bookings', label: 'Completed', comingSoon: true },
          { id: 'cancelled-bookings', label: 'Cancelled', comingSoon: true },
          { id: 'failed-bookings', label: 'Failed', comingSoon: true },
        ],
      },
      {
        id: 'finance-payments',
        label: 'Finance & Payments',
        icon: CreditCard,
        permission: 'payments.refund',
        children: [
          { id: 'transactions', label: 'Transactions', comingSoon: true },
          { id: 'commissions', label: 'Commissions', comingSoon: true },
          { id: 'refunds', label: 'Refunds', comingSoon: true },
          { id: 'settlements', label: 'Settlements', comingSoon: true },
          { id: 'invoices', label: 'Invoices', comingSoon: true },
        ],
      },
      {
        id: 'support-disputes',
        label: 'Support & Disputes',
        icon: LifeBuoy,
        permission: 'tickets.read',
        badgeKey: 'openTickets',
        children: [
          {
            id: 'support-tickets',
            label: 'Support Tickets',
            href: '/superadmin/tickets',
            permission: 'tickets.read',
            badgeKey: 'openTickets',
          },
          { id: 'complaints', label: 'Complaints', comingSoon: true },
          { id: 'disputes', label: 'Disputes', comingSoon: true },
        ],
      },
      {
        id: 'reviews-ratings',
        label: 'Reviews & Ratings',
        icon: Star,
        children: [
          { id: 'all-reviews', label: 'All Reviews', comingSoon: true },
          { id: 'reported-reviews', label: 'Reported Reviews', comingSoon: true },
        ],
      },
    ],
  },
  {
    id: 'growth',
    title: 'GROWTH',
    items: [
      {
        id: 'marketing-content',
        label: 'Marketing & Content',
        icon: Megaphone,
        children: [
          { id: 'banners', label: 'Banners', comingSoon: true },
          { id: 'coupons-offers', label: 'Coupons & Offers', comingSoon: true },
          { id: 'homepage-management', label: 'Homepage Management', comingSoon: true },
          { id: 'featured-listings', label: 'Featured Listings', comingSoon: true },
          { id: 'policies', label: 'Policies', comingSoon: true },
        ],
      },
      {
        id: 'notifications',
        label: 'Notifications',
        icon: Bell,
        children: [
          { id: 'all-notifications', label: 'All Notifications', comingSoon: true },
          { id: 'send-notification', label: 'Send Notification', comingSoon: true },
          { id: 'templates', label: 'Templates', comingSoon: true },
        ],
      },
    ],
  },
  {
    id: 'insights',
    title: 'INSIGHTS',
    items: [
      {
        id: 'reports-analytics',
        label: 'Reports & Analytics',
        icon: BarChart3,
        permission: 'analytics.global.read',
        children: [
          { id: 'booking-reports', label: 'Booking Reports', comingSoon: true },
          { id: 'revenue-reports', label: 'Revenue Reports', comingSoon: true },
          { id: 'customer-reports', label: 'Customer Reports', comingSoon: true },
          { id: 'business-reports', label: 'Business Reports', comingSoon: true },
          { id: 'category-reports', label: 'Category Reports', comingSoon: true },
        ],
      },
    ],
  },
  {
    id: 'system',
    title: 'SYSTEM',
    items: [
      {
        id: 'platform-settings',
        label: 'Platform Settings',
        icon: Settings,
        permission: 'settings.manage',
        children: [
          {
            id: 'general-settings',
            label: 'General Settings',
            href: '/superadmin/settings',
            permission: 'settings.manage',
          },
          { id: 'locations', label: 'Locations', comingSoon: true },
          { id: 'booking-rules', label: 'Booking Rules', comingSoon: true },
          { id: 'feature-controls', label: 'Feature Controls', comingSoon: true },
        ],
      },
      {
        id: 'security-monitoring',
        label: 'Security & Monitoring',
        icon: ShieldAlert,
        permission: 'admin.audit.read',
        children: [
          {
            id: 'audit-logs',
            label: 'Audit Logs',
            href: '/superadmin/admins?tab=audit',
            permission: 'admin.audit.read',
          },
          { id: 'login-history', label: 'Login History', comingSoon: true },
          { id: 'api-monitoring', label: 'API Monitoring', comingSoon: true },
          { id: 'system-health', label: 'System Health', comingSoon: true },
        ],
      },
    ],
  },
];

export function isSuperAdminRouteActive(
  pathname: string,
  href?: string,
  currentTab?: string | null,
): boolean {
  if (!href) return false;
  const [baseHref, queryString] = href.split('?');
  if (queryString) {
    const targetParams = new URLSearchParams(queryString);
    const targetTab = targetParams.get('tab');
    if (pathname !== baseHref) return false;
    if (targetTab) {
      return currentTab === targetTab || (targetTab === 'accounts' && !currentTab);
    }
  }
  if (baseHref === '/superadmin') {
    return pathname === '/superadmin';
  }
  return pathname === baseHref || pathname.startsWith(`${baseHref}/`);
}

export function getInitials(name?: string): string {
  const parts = (name || 'SA').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export { Activity };

