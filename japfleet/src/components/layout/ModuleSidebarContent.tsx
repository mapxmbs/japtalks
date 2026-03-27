import React, { useCallback, useEffect, useState } from 'react';
import type { LucideProps } from 'lucide-react';
import { Car, Package, Ship, Truck, ChevronRight, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { redirectTo, DesignTokens, HubSidebarBrandPanel, HubShellSidebarFooter, hubSidebarNavSectionLabelClass, hubSidebarNavItemClass } from '@japhub/shared';
import { isImpersonating } from './ImpersonationBanner';
import type { Module } from '../../hooks/useModuleSidebar';
import { SingleModuleView } from './SingleModuleView';
import { icons } from '../../config/icons';

const MODULE_SIDEBAR_ICONS: Record<string, React.ComponentType<LucideProps>> = {
  japfleet: Car,
  japdistribution: Package,
  japdock: Ship,
  japload: Truck,
};

interface ModuleSidebarContentProps {
  activeModule: string | null;
  currentModule: Module | null;
  filteredModules: Module[];
  filteredRoutes: Array<{ to: string; label: string; description: string; hasAccess?: boolean }>;
  getFirstAvailableRoute: (module: Module) => string;
  getModuleRoutes: (module: Module) => Array<{ to: string; label: string; description: string; hasAccess?: boolean }>;
  onNavigate?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isLoading?: boolean;
}

export const ModuleSidebarContent = ({
  currentModule,
  filteredModules,
  getModuleRoutes,
  onNavigate,
  isCollapsed = false,
  onToggleCollapse,
  isLoading = false,
}: ModuleSidebarContentProps) => {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => ({
    ...(currentModule?.id ? { [currentModule.id]: true } : {}),
  }));

  useEffect(() => {
    if (currentModule?.id) {
      setExpandedModules((prev) => ({ ...prev, [currentModule.id]: true }));
    }
  }, [currentModule?.id]);

  const toggleModule = useCallback((moduleId: string) => {
    setExpandedModules((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  }, []);

  const handleReturnToApps = () => {
    redirectTo.apps('vehicle');
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <HubSidebarBrandPanel
        collapsed={isCollapsed}
        brandLogoSrc={icons.logoJaphub}
        brandLogoAlt="JAPLog"
        title="JAPLog"
        subtitle="Logística"
        onReturnToApps={handleReturnToApps}
        hideReturnToApps={isImpersonating()}
      />

      <div className="flex min-h-0 flex-1 flex-col">
        <nav
          className={clsx(
            'sidebar-nav-scroll min-h-0 flex-1 space-y-0.5 overflow-x-hidden overflow-y-auto',
            DesignTokens.spacing.py,
            DesignTokens.spacing.pxSmall,
          )}
        >
          {!isCollapsed && <p className={hubSidebarNavSectionLabelClass(false)}>JAPLog</p>}
          {isLoading && !isCollapsed && (
            <div className="space-y-2 py-2">
              <div className="h-11 rounded-xl bg-white/10 animate-pulse" />
              <div className="h-11 rounded-xl bg-white/10 animate-pulse" />
            </div>
          )}
          {filteredModules.map((module) => {
            const Icon = MODULE_SIDEBAR_ICONS[module.id] || Car;
            const isActive = currentModule?.id === module.id;
            const isExpanded = !!expandedModules[module.id];
            const enabled = module.enabled;

            return (
              <React.Fragment key={module.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (isCollapsed || !enabled) return;
                    toggleModule(module.id);
                  }}
                  disabled={!enabled}
                  className={clsx(
                    hubSidebarNavItemClass({ collapsed: isCollapsed, active: isActive }),
                    'w-full text-left',
                    !enabled && 'cursor-not-allowed opacity-40',
                  )}
                  title={isCollapsed ? module.label : isExpanded ? 'Recolher' : 'Ampliar'}
                >
                  <Icon className="h-6 w-6 flex-shrink-0" strokeWidth={2} />
                  {!isCollapsed && (
                    <>
                      <span className="flex-1 truncate">{module.label}</span>
                      {enabled &&
                        (isExpanded ? (
                          <ChevronDown className="h-4 w-4 flex-shrink-0 text-white/70" />
                        ) : (
                          <ChevronRight className="h-4 w-4 flex-shrink-0 text-white/70" />
                        ))}
                      {!enabled && (
                        <span className={clsx(DesignTokens.typography.mainHeaderSubtitle, 'text-white/50')}>Em breve</span>
                      )}
                    </>
                  )}
                </button>
                {isExpanded && !isCollapsed && enabled && (
                  <div className="ml-3 mt-1 space-y-0.5 border-l-2 border-white/20 pl-2">
                    <SingleModuleView
                      module={module}
                      routes={getModuleRoutes(module)}
                      onNavigate={handleNavClick}
                      isCollapsed={false}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {onToggleCollapse ? (
          <HubShellSidebarFooter collapsed={isCollapsed} showBackButton={false} onToggleCollapsed={onToggleCollapse} />
        ) : null}
      </div>
    </div>
  );
};
