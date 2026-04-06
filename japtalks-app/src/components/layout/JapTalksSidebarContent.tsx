import { useCallback, useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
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
import {
  INICIO_SUBITEMS,
  INICIO_SUBITEM_ICONS,
  JAPTALKS_NAV,
  JAPTALKS_NAV_ICONS,
} from '../../config/japtalksRoutes';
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

  const [inicioOpen, setInicioOpen] = useState(
    () => pathname === '/' || pathname.startsWith('/inicio'),
  );

  useEffect(() => {
    if (pathname === '/' || pathname.startsWith('/inicio')) {
      setInicioOpen(true);
    } else {
      setInicioOpen(false);
    }
  }, [pathname]);

  const handleReturnToApps = () => {
    redirectTo.apps('japtalks');
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  const user = getUser();
  const isAdmin = user?.role === 'admin';

  const visibleItems = JAPTALKS_NAV.filter((item) => !item.adminOnly || isAdmin);

  const isInicioPathActive = pathname === '/' || pathname.startsWith('/inicio');

  const isRouteActive = (to: string) => {
    if (to === '/') return pathname === '/' || pathname === '';
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  const isSubActive = (to: string) => pathname === to || pathname.startsWith(`${to}/`);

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
          {/* Início — expansível */}
          {collapsed ? (
            <HubSidebarNavItemTooltip label="Início" disabled={false}>
              <NavLink
                to="/"
                end
                onClick={handleNavClick}
                className={clsx(hubSidebarNavItemClass({ collapsed: true, active: isInicioPathActive }), 'w-full')}
                title="Início"
              >
                <Home className="h-5 w-5 flex-shrink-0" strokeWidth={2} aria-hidden />
              </NavLink>
            </HubSidebarNavItemTooltip>
          ) : (
            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => setInicioOpen((o) => !o)}
                className={clsx(
                  hubSidebarNavItemClass({ collapsed: false, active: isInicioPathActive }),
                  'w-full',
                )}
                aria-expanded={inicioOpen}
                aria-controls="japtalks-inicio-subnav"
              >
                <ChevronRight
                  className={clsx('h-4 w-4 flex-shrink-0 transition-transform', inicioOpen && 'rotate-90')}
                  strokeWidth={2}
                  aria-hidden
                />
                <Home className="h-5 w-5 flex-shrink-0" strokeWidth={2} aria-hidden />
                <span className="truncate">Início</span>
              </button>
              {inicioOpen ? (
                <ul id="japtalks-inicio-subnav" className="ml-1 space-y-0.5 border-l border-white/15 pl-2">
                  {INICIO_SUBITEMS.map((sub) => {
                    const SubIcon = INICIO_SUBITEM_ICONS[sub.iconKey];
                    const active = isSubActive(sub.to);
                    return (
                      <li key={sub.to}>
                        <NavLink
                          to={sub.to}
                          onClick={handleNavClick}
                          className={clsx(
                            hubSidebarNavItemClass({ collapsed: false, active }),
                            'w-full py-2 text-sm',
                          )}
                          aria-current={active ? 'page' : undefined}
                        >
                          <SubIcon className="h-4 w-4 flex-shrink-0" strokeWidth={2} aria-hidden />
                          <span className="truncate">{sub.label}</span>
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          )}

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
                  <Icon className="h-5 w-5 flex-shrink-0" strokeWidth={2} />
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
