'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  ChevronDown,
  X,
} from 'lucide-react';
import { AdminPrincipal, hasAdminPermission } from '@/lib/adminAuth';
import {
  isSuperAdminRouteActive,
  SUPER_ADMIN_NAV_SECTIONS,
  SuperAdminNavChild,
  SuperAdminNavItem,
} from './superAdminNavConfig';

const COLLAPSE_STORAGE_KEY = 'bokspot_sa_sidebar_collapsed';
const SCROLL_STORAGE_KEY = 'bokspot_sa_sidebar_scroll';

interface SuperAdminSidebarProps {
  admin: AdminPrincipal;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  badgeCounts?: Partial<Record<'openTickets', number>>;
  collapsed?: boolean;
}

function readCollapsedPref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(COLLAPSE_STORAGE_KEY) === 'true';
  } catch {
    try {
      return sessionStorage.getItem(COLLAPSE_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }
}

function writeCollapsedPref(collapsed: boolean) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(COLLAPSE_STORAGE_KEY, String(collapsed));
  } catch {
    try {
      sessionStorage.setItem(COLLAPSE_STORAGE_KEY, String(collapsed));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export default function SuperAdminSidebar({
  admin,
  mobileOpen,
  onCloseMobile,
  badgeCounts,
  collapsed: controlledCollapsed,
}: SuperAdminSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get('tab');
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const [flyoutId, setFlyoutId] = useState<string | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (controlledCollapsed === undefined) {
      setInternalCollapsed(readCollapsedPref());
    }
  }, [controlledCollapsed]);

  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    try {
      const saved = sessionStorage.getItem(SCROLL_STORAGE_KEY);
      if (saved) el.scrollTop = Number(saved) || 0;
    } catch {
      // Ignore storage errors
    }
    const activeEl = el.querySelector('[data-active-nav="true"]') as HTMLElement | null;
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [pathname, currentTab]);

  // Filter sections/items by permissions & future department metadata
  const visibleSections = useMemo(() => {
    return SUPER_ADMIN_NAV_SECTIONS.map((section) => {
      const items = section.items
        .filter((item) => !item.permission || hasAdminPermission(admin, item.permission))
        .map((item) => {
          if (!item.children) return item;
          const visibleChildren = item.children.filter(
            (child) => !child.permission || hasAdminPermission(admin, child.permission),
          );
          return { ...item, children: visibleChildren };
        })
        .filter((item) => !item.children || item.children.length > 0);
      return { ...section, items };
    }).filter((section) => section.items.length > 0);
  }, [admin]);

  // Automatically expand the parent accordion matching the current route
  useEffect(() => {
    const nextOpen: Record<string, boolean> = {};
    for (const section of visibleSections) {
      for (const item of section.items) {
        if (item.children?.some((c) => isSuperAdminRouteActive(pathname, c.href, currentTab))) {
          nextOpen[item.id] = true;
        }
      }
    }
    if (Object.keys(nextOpen).length > 0) {
      setOpenMenus((prev) => ({ ...prev, ...nextOpen }));
    }
  }, [pathname, currentTab, visibleSections]);

  const toggleMenu = (id: string) => {
    setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getBadge = (key?: 'openTickets'): number | undefined => {
    if (!key || !badgeCounts) return undefined;
    const val = badgeCounts[key];
    return typeof val === 'number' && val > 0 ? val : undefined;
  };

  const renderChildItem = (child: SuperAdminNavChild, isFlyout = false) => {
    const active = isSuperAdminRouteActive(pathname, child.href, currentTab);
    const badge = getBadge(child.badgeKey);

    if (child.comingSoon || !child.href) {
      return (
        <div
          key={child.id}
          role={isFlyout ? 'menuitem' : undefined}
          aria-disabled="true"
          title="Coming Soon"
          className="flex min-h-[36px] items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[#0A3161]/45 cursor-not-allowed select-none"
        >
          <span className="truncate">{child.label}</span>
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400">
            Soon
          </span>
        </div>
      );
    }

    return (
      <Link
        key={child.id}
        href={child.href}
        role={isFlyout ? 'menuitem' : undefined}
        data-active-nav={active ? 'true' : undefined}
        onClick={() => {
          setFlyoutId(null);
          onCloseMobile();
        }}
        className={`flex min-h-[36px] items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5201]/50 ${
          active
            ? 'bg-[#FFF5F0] font-semibold text-[#FF5201]'
            : 'font-medium text-[#0A3161]/85 hover:bg-[#FFF5F0] hover:text-[#0A3161]'
        }`}
      >
        <span className="truncate">{child.label}</span>
        {badge !== undefined && (
          <span className="shrink-0 rounded-full bg-[#FF5201] px-1.5 py-0.5 text-[10px] font-bold text-white">
            {badge}
          </span>
        )}
      </Link>
    );
  };

  const renderSidebarBody = (isMobileDrawer: boolean) => {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div
        className={`flex h-full flex-col bg-white border-r border-slate-200 font-sans transition-[width] duration-200 ease-in-out ${
          isCollapsed ? 'w-[72px]' : 'w-[260px]'
        }`}
      >
        {/* Fixed Sidebar Header (No duplicate collapse button; controlled by header toggle) */}
        <div
          className={`flex h-14 sm:h-16 shrink-0 items-center border-b border-slate-200/80 px-3 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link
            href="/superadmin"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5201]/50 rounded-lg"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A3161] text-white font-bold text-sm">
              B
            </div>
            {!isCollapsed && (
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-sm font-bold tracking-tight text-[#0A3161] truncate">
                  BOKSPOT
                </span>
                <span className="rounded bg-[#FFF5F0] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#FF5201] border border-[#FF5201]/20">
                  Super Admin
                </span>
              </div>
            )}
          </Link>

          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-[#0A3161]/70 hover:bg-[#FFF5F0] hover:text-[#FF5201] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5201]/50 cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Scrollable Middle Navigation */}
        <nav
          ref={isMobileDrawer ? undefined : navRef}
          onScroll={
            isMobileDrawer
              ? undefined
              : (e) => {
                  try {
                    sessionStorage.setItem(SCROLL_STORAGE_KEY, String(e.currentTarget.scrollTop));
                  } catch {
                    // Ignore
                  }
                }
          }
          aria-label="Super Admin Navigation"
          className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-2.5 space-y-3"
        >
          {visibleSections.map((section) => (
            <div key={section.id} className="space-y-0.5">
              {!isCollapsed ? (
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {section.title}
                </div>
              ) : (
                <div className="mx-2 my-1 border-t border-slate-100" />
              )}

              {section.items.map((item: SuperAdminNavItem) => {
                const Icon = item.icon;
                const hasChildren = Boolean(item.children && item.children.length > 0);
                const directActive = isSuperAdminRouteActive(pathname, item.href, currentTab);
                const childActive = Boolean(
                  item.children?.some((c) => isSuperAdminRouteActive(pathname, c.href, currentTab)),
                );
                const isActive = directActive || childActive;
                const isOpen = Boolean(openMenus[item.id]);
                const badge = getBadge(item.badgeKey);

                // Collapsed Icon-Only Mode with Tooltip & Accessible Flyout
                if (isCollapsed) {
                  const showFlyout = flyoutId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="relative flex justify-center"
                      onMouseEnter={() => hasChildren && setFlyoutId(item.id)}
                      onMouseLeave={() => hasChildren && setFlyoutId(null)}
                    >
                      {item.href && !hasChildren ? (
                        <Link
                          href={item.href}
                          title={item.label}
                          aria-label={item.label}
                          className={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5201]/50 ${
                            isActive
                              ? 'bg-[#FF5201] text-white'
                              : 'text-[#0A3161]/75 hover:bg-[#FFF5F0] hover:text-[#FF5201]'
                          }`}
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                          {badge !== undefined && (
                            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#FF5201] ring-2 ring-white" />
                          )}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          title={item.label}
                          aria-label={item.label}
                          aria-haspopup={hasChildren ? 'menu' : undefined}
                          aria-expanded={hasChildren ? showFlyout : undefined}
                          onClick={() => hasChildren && setFlyoutId(showFlyout ? null : item.id)}
                          className={`relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5201]/50 cursor-pointer ${
                            isActive
                              ? 'bg-[#FFF5F0] text-[#FF5201]'
                              : 'text-[#0A3161]/75 hover:bg-[#FFF5F0] hover:text-[#FF5201]'
                          }`}
                        >
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                          {badge !== undefined && (
                            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#FF5201] ring-2 ring-white" />
                          )}
                        </button>
                      )}

                      {hasChildren && showFlyout && (
                        <div
                          role="menu"
                          aria-label={item.label}
                          className="fixed left-[74px] z-50 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-sm"
                        >
                          <div className="px-2.5 py-1.5 text-[11px] font-bold text-[#0A3161] border-b border-slate-100 mb-1">
                            {item.label}
                          </div>
                          <div className="space-y-0.5">
                            {item.children!.map((child) => renderChildItem(child, true))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                // Expanded Mode: Direct Link (no children)
                if (item.href && !hasChildren) {
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={onCloseMobile}
                      className={`flex min-h-[40px] items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5201]/50 ${
                        isActive
                          ? 'bg-[#FF5201] font-semibold text-white'
                          : 'font-medium text-[#0A3161]/85 hover:bg-[#FFF5F0] hover:text-[#0A3161]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-[#0A3161]/65'}`}
                          strokeWidth={1.75}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badge !== undefined && (
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            isActive ? 'bg-white text-[#FF5201]' : 'bg-[#FF5201] text-white'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </Link>
                  );
                }

                // Expanded Mode: Accordion Group
                return (
                  <div key={item.id} className="space-y-0.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleMenu(item.id)}
                      className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5201]/50 cursor-pointer ${
                        isActive
                          ? 'bg-[#FFF5F0] font-semibold text-[#FF5201]'
                          : 'font-medium text-[#0A3161]/85 hover:bg-[#FFF5F0] hover:text-[#0A3161]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#FF5201]' : 'text-[#0A3161]/65'
                          }`}
                          strokeWidth={1.75}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {badge !== undefined && (
                          <span className="rounded-full bg-[#FF5201] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {badge}
                          </span>
                        )}
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[#FF5201]' : 'text-[#0A3161]/45'
                          }`}
                          strokeWidth={1.75}
                        />
                      </span>
                    </button>

                    <div
                      className={`overflow-hidden transition-all duration-200 ease-in-out ${
                        isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                      }`}
                    >
                      <div className="ml-4 border-l border-slate-200 pl-2.5 py-1 space-y-0.5">
                        {item.children?.map((child) => renderChildItem(child))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </nav>

      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed-Height Sticky Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen z-20">
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/40" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{renderSidebarBody(true)}</div>
        </div>
      )}
    </>
  );
}
