import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Package, Ship, Truck, LayoutGrid, LogOut, ChevronLeft, ChevronRight, ChevronDown, Bell } from 'lucide-react';
import clsx from 'clsx';
import { clearAuth, redirectTo } from '@japhub/shared';
import { isImpersonating, endImpersonation } from './ImpersonationBanner';
import toast from 'react-hot-toast';
import type { Module } from '../../hooks/useModuleSidebar';
import { SingleModuleView } from './SingleModuleView';
import { icons } from '../../config/icons';
import { useNotifications } from '../../hooks/useNotifications';
import { UserMenuPopover } from './UserMenuPopover';

const MODULE_SIDEBAR_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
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
  user: { id: string; name?: string; email?: string; picture?: string } | null;
}

export const ModuleSidebarContent = ({
  currentModule,
  filteredModules,
  getModuleRoutes,
  onNavigate,
  isCollapsed = false,
  onToggleCollapse,
  user,
}: ModuleSidebarContentProps) => {
  const navigate = useNavigate();
  const [logoError, setLogoError] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const userRef = useRef<HTMLButtonElement>(null);
  const { notifications, unreadCount, loading, fetchNotifications, markRead, markAllRead } = useNotifications();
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

  const handleLogout = () => {
    if (isImpersonating()) {
      endImpersonation();
      return;
    }
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('vehicle');
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  const toggleUserMenu = useCallback(() => {
    setMenuOpen((prev) => {
      if (!prev) fetchNotifications();
      return !prev;
    });
  }, [fetchNotifications]);

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto overflow-x-hidden sidebar-nav-scroll">
      {/* Logo + JAPLog — mesma altura do Topbar */}
      <div
        className={`flex-shrink-0 border-b border-white/10 flex flex-col justify-center ${isCollapsed ? 'px-3 py-4' : 'p-5'}`}
        style={{ height: 'var(--header-height, 120px)' }}
      >
        <div className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : ''}`}>
          <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0 overflow-hidden p-1.5">
            {logoError ? (
              <span className="text-white font-bold text-lg leading-none">J</span>
            ) : (
              <img
                src={icons.logoJaphub}
                alt="JAPLog"
                className="w-full h-full object-contain object-center"
                onError={() => setLogoError(true)}
              />
            )}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-xl font-extrabold text-white tracking-tight leading-none">
                JAPLog
              </h1>
              <p className="text-[10px] font-semibold text-white/70 uppercase tracking-widest mt-0.5">
                Logística
              </p>
            </div>
          )}
        </div>
        {!isImpersonating() && (
          <button
            onClick={handleReturnToApps}
            className={`mt-3 w-full flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 text-sm font-medium transition-colors border border-white/10 ${isCollapsed ? 'justify-center' : ''}`}
            title="Voltar aos aplicativos"
          >
            <LayoutGrid className="w-4 h-4 flex-shrink-0" />
            {!isCollapsed && <span className="truncate">Todos os Apps</span>}
          </button>
        )}
      </div>

      {/* Nav area — lista de módulos expansível */}
      <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-0.5 sidebar-nav-scroll">
        {!isCollapsed && (
          <p className="px-3 py-1.5 text-[10px] font-semibold text-white/50 uppercase tracking-widest">
            JAPLOG
          </p>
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
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200 text-left',
                  isCollapsed && 'justify-center',
                  !enabled && 'opacity-40 cursor-not-allowed',
                  isActive
                    ? 'bg-white/5 text-white'
                    : 'text-white/85 hover:bg-white/10 hover:text-white',
                )}
                title={isCollapsed ? module.label : isExpanded ? 'Recolher' : 'Ampliar'}
              >
                <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={2} />
                {!isCollapsed && (
                  <>
                    <span className="truncate flex-1">{module.label}</span>
                    {enabled && (
                      isExpanded ? (
                        <ChevronDown className="w-4 h-4 flex-shrink-0 text-white/70" />
                      ) : (
                        <ChevronRight className="w-4 h-4 flex-shrink-0 text-white/70" />
                      )
                    )}
                    {!enabled && (
                      <span className="text-[9px] text-white/40 uppercase tracking-wider">Em breve</span>
                    )}
                  </>
                )}
              </button>
              {isExpanded && !isCollapsed && enabled && (
                <div className="pl-2 mt-1 space-y-0.5 border-l-2 border-white/20 ml-3">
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

      {/* User + Notificações + Sair + Recolher — padrão JAPHub, sem bolha no avatar */}
      <div className="flex-shrink-0 border-t border-white/10 py-3 px-2 space-y-0.5">
        {user && (
          <>
            <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/90 ${isCollapsed ? 'justify-center' : ''}`}>
              <button
                ref={userRef}
                type="button"
                onClick={toggleUserMenu}
                className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-lg -m-1 p-1 hover:bg-white/10 transition-colors focus:outline-none focus:ring-2 focus:ring-white/30 focus:ring-inset"
                title="Menu do usuário"
              >
                <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0 text-white text-xs font-semibold overflow-hidden ring-0 border-0">
                  {user.picture ? (
                    <img src={user.picture} alt={user.name ?? 'Usuário'} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <span>{user.name?.charAt(0)?.toUpperCase() ?? '?'}</span>
                  )}
                </div>
                {!isCollapsed && (
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{user.name ?? 'Usuário'}</p>
                    <p className="text-[11px] text-white/50 truncate">{user.email ?? ''}</p>
                  </div>
                )}
              </button>
              {!isCollapsed && unreadCount > 0 && (
                <button
                  type="button"
                  onClick={toggleUserMenu}
                  className="relative flex-shrink-0 p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                  title={`${unreadCount} notificação(ões)`}
                >
                  <Bell className="w-4 h-4 text-white/80" />
                  <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                </button>
              )}
            </div>
          </>
        )}
        {menuOpen && user && (
          <UserMenuPopover
            anchorRef={userRef as React.RefObject<HTMLElement>}
            user={user}
            notifications={notifications}
            unreadCount={unreadCount}
            loading={loading}
            onMarkRead={markRead}
            onMarkAllRead={markAllRead}
            onClose={() => setMenuOpen(false)}
            onLogout={handleLogout}
            onNavigate={(path) => {
              navigate(path);
              setMenuOpen(false);
              handleNavClick();
            }}
          />
        )}
        <button
          type="button"
          onClick={handleLogout}
          className={clsx(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white transition-colors',
            isCollapsed && 'justify-center',
          )}
          title={isCollapsed ? (isImpersonating() ? 'Encerrar visualização' : 'Sair') : undefined}
        >
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
            <LogOut className="w-4 h-4" strokeWidth={2} />
          </div>
          {!isCollapsed && <span className="truncate">{isImpersonating() ? 'Encerrar visualização' : 'Sair'}</span>}
        </button>
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            className={clsx(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white transition-colors',
              isCollapsed && 'justify-center',
            )}
          >
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center flex-shrink-0">
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </div>
            {!isCollapsed && <span>Recolher</span>}
          </button>
        )}
      </div>
    </div>
  );
};
