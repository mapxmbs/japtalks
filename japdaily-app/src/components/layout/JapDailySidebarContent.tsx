import { useCallback } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  FileText,
  Gavel,
  LayoutDashboard,
  Mic,
  Repeat,
  Settings,
  Sun,
  Users,
  type LucideIcon,
} from 'lucide-react';
import clsx from 'clsx';
import {
  redirectTo,
  DesignTokens,
  HubSidebarBrandPanel,
  HubSidebarNavItemTooltip,
  HubShellSidebarFooter,
  hubSidebarNavSectionLabelClass,
  hubSidebarNavItemClass,
} from '@japhub/shared';
import type { Module } from '../../hooks/useJapDailySidebar';
import { Skeleton } from '../ui/Skeleton';
import { icons } from '../../config/icons';
import { isSidebarRouteActive } from '../../utils/sidebarRoutes';

const SIDEBAR_ICONS: Record<string, LucideIcon> = {
  BarChart3,
  Sun,
  ClipboardList,
  Repeat,
  LayoutDashboard,
  Users,
  Gavel,
  Mic,
  Bell,
  Settings,
};

interface JapDailySidebarContentProps {
  collapsed: boolean;
  currentModule: Module | null;
  filteredModules: Module[];
  getModuleRoutes: (module: Module) => Array<{
    to: string;
    label: string;
    description: string;
    icon?: string;
    requiredPermission?: string;
    hasAccess?: boolean;
  }>;
  isLoading: boolean;
  onNavigate?: () => void;
  onToggleCollapsed?: () => void;
}

export const JapDailySidebarContent = ({
  collapsed,
  currentModule,
  filteredModules,
  getModuleRoutes,
  isLoading,
  onNavigate,
  onToggleCollapsed,
}: JapDailySidebarContentProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const search = location.search;

  const params = new URLSearchParams(search);
  const sectionParam = params.get('section');
  const hasBoardId = params.has('boardId');
  const showBackButton =
    hasBoardId ||
    (!!sectionParam &&
      sectionParam !== 'executive' &&
      sectionParam !== 'my-day' &&
      sectionParam !== 'tasks' &&
      sectionParam !== 'recurring-tasks');

  const handleBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);

  const handleReturnToApps = () => {
    redirectTo.apps('japdaily');
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  const module = filteredModules[0] ?? currentModule;
  const routes = module ? getModuleRoutes(module) : [];
  const accessibleRoutes = routes.filter((r) => r.hasAccess !== false);
  const siblingPaths = accessibleRoutes.map((r) => r.to);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HubSidebarBrandPanel
        collapsed={collapsed}
        brandLogoSrc={icons.logoJaphub}
        brandLogoAlt="JAPDaily"
        title="JAPDaily"
        subtitle="Produtividade"
        onReturnToApps={handleReturnToApps}
      />

      <div className="flex min-h-0 flex-1 flex-col">
        {!collapsed ? <p className={hubSidebarNavSectionLabelClass(false)}>JAPDaily</p> : null}
        {collapsed ? (
          <div className={clsx(DesignTokens.spacing.px, 'pt-4 pb-1')} style={{ height: '28px' }} aria-hidden />
        ) : null}

        <nav
          className={clsx(
            'sidebar-nav-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto space-y-0.5',
            DesignTokens.spacing.py,
            DesignTokens.spacing.pxSmall,
          )}
          aria-label="Navegação JAPDaily"
        >
          {isLoading ? (
            <div className="space-y-2 py-2">
              <Skeleton variant="rectangular" width="100%" height={44} className="rounded-xl" />
              <Skeleton variant="rectangular" width="100%" height={44} className="rounded-xl" />
              <Skeleton variant="rectangular" width="100%" height={44} className="rounded-xl" />
            </div>
          ) : (
            accessibleRoutes.map((route) => {
              const isActive = isSidebarRouteActive(pathname, search, route.to, siblingPaths);
              return (
                <HubSidebarNavItemTooltip
                  key={route.to}
                  label={route.label}
                  disabled={!collapsed}
                >
                  <NavLink
                    to={route.to}
                    onClick={handleNavClick}
                    className={clsx(
                      hubSidebarNavItemClass({ collapsed, active: isActive }),
                      'w-full',
                    )}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {(() => { const Icon = (route as any).icon ? SIDEBAR_ICONS[(route as any).icon] || FileText : FileText; return <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />; })()}
                    {!collapsed && <span className="truncate">{route.label}</span>}
                  </NavLink>
                </HubSidebarNavItemTooltip>
              );
            })
          )}
        </nav>

        {onToggleCollapsed ? (
          <HubShellSidebarFooter
            collapsed={collapsed}
            showBackButton={showBackButton}
            onBack={handleBack}
            onToggleCollapsed={onToggleCollapsed}
          />
        ) : null}
      </div>
    </div>
  );
};
