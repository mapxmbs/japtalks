import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Package, Ship, Truck, LayoutGrid, ArrowLeft, ChevronLeft, ChevronRight, ChevronDown, LogOut } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { clearAuth, redirectTo } from '@japhub/shared';
import type { Module } from '../../hooks/useModuleSidebar';
import { SingleModuleView } from './SingleModuleView';
import { UserMenuPopover } from './UserMenuPopover';
import { useNotifications } from '../../hooks/useNotifications';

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

const getInitials = (name?: string) => {
  if (!name) return 'JL';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
};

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
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => ({
    ...(currentModule?.id ? { [currentModule.id]: true } : {}),
  }));
  const userMenuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (currentModule?.id) {
      setExpandedModules((prev) => ({ ...prev, [currentModule.id]: true }));
    }
  }, [currentModule?.id]);

  const toggleModule = useCallback((moduleId: string) => {
    setExpandedModules((prev) => ({ ...prev, [moduleId]: !prev[moduleId] }));
  }, []);
  const { notifications, unreadCount, loading, fetchNotifications, markRead, markAllRead } =
    useNotifications();

  const handleReturnToApps = () => {
    redirectTo.apps('vehicle');
  };

  const handleReturnToModuleSelector = () => {
    navigate('/modules');
    onNavigate?.();
  };

  const handleLogout = async () => {
    localStorage.removeItem('japhub_token');
    localStorage.removeItem('japhub_user');
    localStorage.removeItem('japhub_refresh_token');
    toast.success('Sessão encerrada');
    redirectTo.login();
  };

  const handleOpenUserMenu = () => {
    if (!isUserMenuOpen) fetchNotifications();
    setIsUserMenuOpen((prev) => !prev);
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1280) onNavigate?.();
  }, [onNavigate]);

  const ToggleIcon = isCollapsed ? ChevronRight : ChevronLeft;

  return (
    <div className="flex h-full flex-col overflow-x-hidden">
      {/* Toggle button — desktop only */}
      <button
        onClick={onToggleCollapse}
        className="hidden xl:flex absolute -right-3 top-5 z-10 h-6 w-6 items-center justify-center rounded-full bg-japhub-gray-dark text-white border-2 border-white hover:bg-black transition-colors shadow-sm"
        title={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
        aria-label={isCollapsed ? 'Expandir menu' : 'Recolher menu'}
      >
        <ToggleIcon className="h-3 w-3" />
      </button>

      {/* Header — brand + módulo atual */}
      <div
        className={clsx(
          'flex-shrink-0 border-b border-white/10',
          isCollapsed ? 'flex justify-center px-2 py-3' : 'px-5 py-4',
        )}
      >
        <button
          onClick={() => { navigate('/modules'); handleNavClick(); }}
          className="block group text-left"
          aria-label="Módulos JapLog"
          title="JapLog"
        >
          <div className={clsx('flex items-center gap-3', isCollapsed && 'justify-center')}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white flex-shrink-0 group-hover:bg-white/25 transition-colors">
              <Car className="h-4 w-4" />
            </div>
            {!isCollapsed && (
              <div>
                <p className="text-sm font-bold text-white leading-tight">JAPLOG</p>
                <p className="text-xs text-gray-400">
                  {currentModule ? currentModule.label : 'Selecione um módulo'}
                </p>
              </div>
            )}
          </div>
        </button>
      </div>

      {/* Nav area — lista de módulos expansível (padrão JAPFinance) */}
      <nav
        className={clsx(
          'py-3 px-2 space-y-0.5',
          isCollapsed
            ? 'flex-shrink-0 overflow-x-hidden'
            : 'flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain sidebar-nav-scroll',
        )}
      >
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
                    ? 'bg-white/20 text-white'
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

      {/* Spacer — empurra rodapé para baixo somente no modo recolhido */}
      {isCollapsed && <div className="flex-1" />}

      {/* Bottom controls — nav actions */}
      <div
        className={clsx(
          'flex-shrink-0 border-t border-white/10',
          isCollapsed ? 'px-2 py-1.5 flex flex-col items-center gap-0.5' : 'p-2 space-y-0.5',
        )}
      >
        <button
          onClick={handleReturnToModuleSelector}
          className={clsx(
            'rounded-lg text-gray-300 transition-colors hover:bg-white/10 hover:text-white',
            isCollapsed ? 'p-2 flex items-center justify-center' : 'w-full flex items-center gap-3 px-3 py-2.5',
          )}
          title="Selecionar módulo"
          aria-label="Selecionar módulo"
        >
          <ArrowLeft className="h-4 w-4 flex-shrink-0" />
          {!isCollapsed && <span className="text-sm">Selecionar Módulo</span>}
        </button>
        <button
          onClick={handleReturnToApps}
          className={clsx(
            'rounded-lg text-gray-300 transition-colors hover:bg-white/10 hover:text-white',
            isCollapsed ? 'p-2 flex items-center justify-center' : 'w-full flex items-center gap-3 px-3 py-2.5',
          )}
          title="Todos os aplicativos"
          aria-label="Ir para todos os aplicativos"
        >
          <LayoutGrid className="h-4 w-4 flex-shrink-0" />
          {!isCollapsed && <span className="text-sm">Todos os Apps</span>}
        </button>
      </div>

      {/* User section */}
      <div className="flex-shrink-0 border-t border-white/10 bg-white/5 relative">
        {isUserMenuOpen && (
          <UserMenuPopover
            anchorRef={userMenuButtonRef}
            user={user}
            notifications={notifications}
            unreadCount={unreadCount}
            loading={loading}
            onMarkRead={markRead}
            onMarkAllRead={markAllRead}
            onClose={() => setIsUserMenuOpen(false)}
            onLogout={handleLogout}
            onNavigate={(path) => { navigate(path); onNavigate?.(); }}
          />
        )}
        <button
          ref={userMenuButtonRef}
          type="button"
          onClick={handleOpenUserMenu}
          title="Menu do usuário"
          aria-label="Menu do usuário"
          className={clsx(
            'w-full hover:bg-white/10 transition-colors',
            isCollapsed ? 'flex items-center justify-center px-2 py-2' : 'flex items-center gap-2.5 px-3 py-3',
          )}
        >
          {/* Avatar with badge */}
          <div className="relative flex-shrink-0">
            <div
              className={clsx(
                'rounded-full bg-white/15 text-white font-semibold flex items-center justify-center overflow-hidden',
                isCollapsed ? 'h-7 w-7 text-xs' : 'h-8 w-8 text-xs',
              )}
            >
              {user?.picture ? (
                <img src={user.picture} alt={user.name ?? 'Usuário'} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span>{getInitials(user?.name)}</span>
              )}
            </div>
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-red-500 px-0.5 text-[9px] font-bold text-white leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </div>
          {!isCollapsed && (
            <div className="flex-1 min-w-0 text-left">
              <p className="text-xs font-semibold text-white truncate">{user?.name ?? 'Usuário'}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email ?? ''}</p>
            </div>
          )}
        </button>
      </div>
    </div>
  );
};
