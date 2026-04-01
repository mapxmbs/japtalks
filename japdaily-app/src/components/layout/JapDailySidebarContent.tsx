import React, { useState, useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ListTodo, ChevronRight, ChevronDown } from 'lucide-react';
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
import { SingleModuleView } from './SingleModuleView';
import { Skeleton } from '../ui/Skeleton';
import { icons } from '../../config/icons';
import { isSidebarRouteActive } from '../../utils/sidebarRoutes';

interface JapDailySidebarContentProps {
  collapsed: boolean;
  currentModule: Module | null;
  filteredModules: Module[];
  getModuleRoutes: (module: Module) => Array<{
    to: string;
    label: string;
    description: string;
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
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => ({
    ...(currentModule?.id ? { [currentModule.id]: true } : {}),
  }));

  const toggleModule = useCallback((moduleId: string) => {
    setExpandedModules((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  }, []);

  useEffect(() => {
    if (currentModule?.id) {
      setExpandedModules((prev) => ({ ...prev, [currentModule.id]: true }));
    }
  }, [currentModule?.id]);

  const handleReturnToApps = () => {
    redirectTo.apps('japdaily');
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  const pathname = location.pathname;
  const search = location.search;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HubSidebarBrandPanel
        collapsed={collapsed}
        brandLogoSrc={icons.logoJaphub}
        brandLogoAlt="JapDaily"
        title="JapDaily"
        subtitle="Produtividade"
        onReturnToApps={handleReturnToApps}
      />

      <div className="flex min-h-0 flex-1 flex-col">
        {!collapsed ? <p className={hubSidebarNavSectionLabelClass(false)}>Navegação</p> : null}
        {collapsed ? (
          <div className={clsx(DesignTokens.spacing.px, 'pt-4 pb-1')} style={{ height: '28px' }} aria-hidden />
        ) : null}

        <nav
          className={clsx(
            'sidebar-nav-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto space-y-0.5',
            DesignTokens.spacing.py,
            DesignTokens.spacing.pxSmall,
          )}
        >
          {isLoading ? (
            <div className="space-y-2 py-2">
              <Skeleton variant="rectangular" width="100%" height={44} className="rounded-xl" />
              <Skeleton variant="rectangular" width="100%" height={44} className="rounded-xl" />
            </div>
          ) : (
            <>
              {filteredModules.map((module) => {
                const Icon = ListTodo;
                const isActive = currentModule?.id === module.id;
                const isExpanded = !!expandedModules[module.id];
                const routes = getModuleRoutes(module);
                const siblingPaths = routes.filter((r) => r.hasAccess !== false).map((r) => r.to);
                const activeChildLabel = routes.find(
                  (r) =>
                    r.hasAccess !== false && isSidebarRouteActive(pathname, search, r.to, siblingPaths),
                )?.label;
                const collapsedDetail =
                  collapsed && activeChildLabel ? `Atual: ${activeChildLabel}` : undefined;
                return (
                  <React.Fragment key={module.id}>
                    <HubSidebarNavItemTooltip
                      label={module.label}
                      detail={collapsedDetail}
                      disabled={!collapsed}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (collapsed) return;
                          const wasCollapsed = !expandedModules[module.id];
                          toggleModule(module.id);
                          if (wasCollapsed) {
                            const firstRoute = routes.find((r) => r.hasAccess !== false);
                            if (firstRoute) {
                              navigate(firstRoute.to);
                              handleNavClick();
                            }
                          }
                        }}
                        className={clsx(
                          hubSidebarNavItemClass({ collapsed, active: isActive }),
                          'text-left w-full',
                          collapsed && activeChildLabel && 'ring-2 ring-inset ring-white/35',
                        )}
                        title={
                          collapsed && activeChildLabel
                            ? `${module.label} — ${activeChildLabel}`
                            : collapsed
                              ? module.label
                              : isExpanded
                                ? 'Recolher'
                                : 'Ampliar'
                        }
                        aria-label={
                          collapsed && activeChildLabel
                            ? `${module.label}, página atual: ${activeChildLabel}`
                            : module.label
                        }
                      >
                        <Icon className="w-6 h-6 flex-shrink-0" strokeWidth={2} />
                        {!collapsed ? (
                          <>
                            <span className="truncate flex-1">{module.label}</span>
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 flex-shrink-0 text-white/70" strokeWidth={2} />
                            ) : (
                              <ChevronRight className="w-4 h-4 flex-shrink-0 text-white/70" strokeWidth={2} />
                            )}
                          </>
                        ) : null}
                      </button>
                    </HubSidebarNavItemTooltip>
                    {isExpanded && !collapsed ? (
                      <div className="pl-2 mt-1 space-y-0.5 border-l-2 border-white/20 ml-3">
                        <SingleModuleView
                          module={module}
                          routes={getModuleRoutes(module)}
                          onNavigate={handleNavClick}
                          darkMode
                        />
                      </div>
                    ) : null}
                  </React.Fragment>
                );
              })}
            </>
          )}
        </nav>

        {onToggleCollapsed ? (
          <HubShellSidebarFooter
            collapsed={collapsed}
            showBackButton={false}
            onBack={() => {}}
            onToggleCollapsed={onToggleCollapsed}
          />
        ) : null}
      </div>
    </div>
  );
};
