import React, { useState, useCallback, useEffect } from 'react';
import {
  Wallet,
  LayoutGrid,
  Building2,
  Package,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react';
import { clearAuth, redirectTo } from '@japhub/shared';
import toast from 'react-hot-toast';
import { Module } from '../../hooks/useModuleSidebar';
import { SingleModuleView } from './SingleModuleView';
import { Skeleton } from '../ui/Skeleton';
import { icons } from '../../config/icons';

interface ModuleSidebarContentProps {
  user: { id?: string; name?: string; email?: string; department?: string } | null;
  collapsed: boolean;
  activeModule: string | null;
  currentModule: Module | null;
  filteredModules: Module[];
  filteredRoutes: Array<{ to: string; label: string; description: string; hasAccess?: boolean }>;
  getFirstAvailableRoute: (module: Module) => string;
  getModuleRoutes: (module: Module) => Array<{
    to: string;
    label: string;
    description: string;
    requiredPermission?: string;
    hasAccess?: boolean;
  }>;
  jappay: any;
  japfinance: any;
  isLoading: boolean;
  onNavigate?: () => void;
  onToggleCollapsed?: () => void;
}

export const ModuleSidebarContent = ({
  user,
  collapsed,
  currentModule,
  filteredModules,
  getFirstAvailableRoute,
  getModuleRoutes,
  isLoading,
  onNavigate,
  onToggleCollapsed,
}: ModuleSidebarContentProps) => {
  const [logoError, setLogoError] = useState(false);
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
    redirectTo.apps('japfinance');
  };

  const handleLogout = () => {
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('japfinance');
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto overflow-x-hidden sidebar-nav-scroll">
      {/* Logo + JAPFinance — mesma altura do Topbar (padrão JAPForm/sistema_admin) */}
      <div className={`flex-shrink-0 border-b border-white/10 flex flex-col justify-center ${collapsed ? 'px-3 py-4' : 'p-5'}`} style={{ height: 'var(--header-height, 120px)' }}>
        <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
            {logoError ? (
              <span className="text-white font-bold text-lg leading-none">J</span>
            ) : (
              <img
                src={icons.logoJaphub}
                alt="JAPFinance"
                className="w-full h-full object-contain object-center"
                onError={() => setLogoError(true)}
              />
            )}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-extrabold text-white tracking-tight leading-none">
                JAPFinance
              </h1>
              <p className="text-[10px] font-semibold text-white/70 uppercase tracking-widest mt-0.5">
                Financeiro
              </p>
            </div>
          )}
        </div>
        <button
          onClick={handleReturnToApps}
          className={`mt-3 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 text-sm font-medium transition-colors border border-white/10 ${collapsed ? 'justify-center' : ''}`}
          title="Voltar aos aplicativos"
        >
          <LayoutGrid className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span className="truncate">Todos os Apps</span>}
        </button>
      </div>

      {/* Seção JAPFINANCE: JAPPay e JAPBudget — mesmo espaçamento do JAPForm */}
      <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5 sidebar-nav-scroll">
        {!collapsed && (
          <p className="px-3 py-1.5 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
            JAPFINANCE
          </p>
        )}
        {isLoading ? (
          <div className="space-y-2 py-2">
            <Skeleton variant="rectangular" width="100%" height={44} className="rounded-xl" />
            <Skeleton variant="rectangular" width="100%" height={44} className="rounded-xl" />
          </div>
        ) : (
          <>
            {filteredModules.map((module) => {
              const iconByModule: Record<string, any> = {
                jappay: Wallet,
                'cost-centers': Building2,
                japreceive: Package,
              };
              const Icon = iconByModule[module.id] || Wallet;
              const isActive = currentModule?.id === module.id;
              const isExpanded = !!expandedModules[module.id];
              return (
                <React.Fragment key={module.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (collapsed) return;
                      toggleModule(module.id);
                    }}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200 text-left
                      ${collapsed ? 'justify-center' : ''}
                      ${isActive
                        ? 'bg-white/5 text-white'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'}
                    `}
                    title={collapsed ? module.label : isExpanded ? 'Recolher' : 'Ampliar'}
                  >
                    <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
                    {!collapsed && (
                      <>
                        <span className="truncate flex-1">{module.label}</span>
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 flex-shrink-0 text-white/70" />
                        ) : (
                          <ChevronRight className="w-4 h-4 flex-shrink-0 text-white/70" />
                        )}
                      </>
                    )}
                  </button>
                  {isExpanded && !collapsed && (
                    <div className="pl-2 mt-1 space-y-0.5 border-l-2 border-white/20 ml-3">
                      <SingleModuleView
                        module={module}
                        routes={getModuleRoutes(module)}
                        onNavigate={handleNavClick}
                        darkMode
                      />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </>
        )}
      </nav>

      {/* Usuário + Sair + Recolher — padrão JAPHub */}
      <div className="flex-shrink-0 border-t border-white/10 py-3 px-2 space-y-0.5">
        {user && (
          <div
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/90 ${collapsed ? 'justify-center' : ''}`}
          >
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-white text-xs font-semibold">
              {user.name?.charAt(0)?.toUpperCase() ?? '?'}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{user.name ?? 'Usuário'}</p>
                <p className="text-[11px] text-white/50 truncate">{user.email ?? ''}</p>
              </div>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors
            ${collapsed ? 'justify-center' : ''}
          `}
          title={collapsed ? 'Sair' : undefined}
        >
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
            <LogOut className="w-4 h-4" strokeWidth={2} />
          </div>
          {!collapsed && <span className="truncate">Sair</span>}
        </button>
        {onToggleCollapsed && (
          <button
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            className={`
              w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors
              ${collapsed ? 'justify-center' : ''}
            `}
          >
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </div>
            {!collapsed && <span>Recolher</span>}
          </button>
        )}
      </div>
    </div>
  );
};
