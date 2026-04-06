import { useCallback } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import {
  redirectTo,
  DesignTokens,
  getUser,
  HubSidebarBrandPanel,
  HubSidebarNavItemTooltip,
  HubShellSidebarFooter,
  hubSidebarNavSectionLabelClass,
  hubSidebarNavItemClass,
} from '@japhub/shared';
import { JAPTALKS_NAV, JAPTALKS_NAV_ICONS } from '../../config/japtalksRoutes';
import { icons } from '../../config/icons';

interface JapTalksSidebarContentProps {
  collapsed: boolean;
  onNavigate?: () => void;
  onToggleCollapsed?: () => void;
}

export const JapTalksSidebarContent = ({
  collapsed,
  onNavigate,
  onToggleCollapsed,
}: JapTalksSidebarContentProps) => {
  const location = useLocation();
  const pathname = location.pathname;

  const handleReturnToApps = () => {
    redirectTo.apps('japtalks');
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  const user = getUser();
  const isAdmin = user?.role === 'admin';

  const visibleItems = JAPTALKS_NAV.filter((item) => !item.adminOnly || isAdmin);

  const isRouteActive = (to: string) => {
    if (to === '/') return pathname === '/' || pathname === '';
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HubSidebarBrandPanel
        collapsed={collapsed}
        brandLogoSrc={icons.logoJaphub}
        brandLogoAlt="JapTalks"
        title="JapTalks"
        subtitle="Comunicação"
        onReturnToApps={handleReturnToApps}
      />

      <div className="flex min-h-0 flex-1 flex-col">
        {!collapsed ? <p className={hubSidebarNavSectionLabelClass(false)}>JapTalks</p> : null}
        {collapsed ? (
          <div className={clsx(DesignTokens.spacing.px, 'pt-4 pb-1')} style={{ height: '28px' }} aria-hidden />
        ) : null}

        <nav
          className={clsx(
            'sidebar-nav-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto space-y-0.5',
            DesignTokens.spacing.py,
            DesignTokens.spacing.pxSmall,
          )}
          aria-label="Navegação JapTalks"
        >
          {visibleItems.map((route) => {
            const active = isRouteActive(route.to);
            const Icon = JAPTALKS_NAV_ICONS[route.iconKey];
            return (
              <HubSidebarNavItemTooltip key={route.to} label={route.label} disabled={!collapsed}>
                <NavLink
                  to={route.to}
                  end={route.to === '/'}
                  onClick={handleNavClick}
                  className={clsx(hubSidebarNavItemClass({ collapsed, active }), 'w-full')}
                  aria-current={active ? 'page' : undefined}
                  title={!collapsed ? undefined : route.label}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
                  {!collapsed ? <span className="truncate">{route.label}</span> : null}
                </NavLink>
              </HubSidebarNavItemTooltip>
            );
          })}
        </nav>

        {onToggleCollapsed ? (
          <HubShellSidebarFooter
            collapsed={collapsed}
            showBackButton={false}
            onToggleCollapsed={onToggleCollapsed}
          />
        ) : null}
      </div>
    </div>
  );
};
