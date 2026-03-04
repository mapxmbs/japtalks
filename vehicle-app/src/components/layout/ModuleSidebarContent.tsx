import React, { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, LayoutGrid, ArrowLeft, ChevronLeft, ChevronRight, LogOut } from 'lucide-react';
import clsx from 'clsx';
import toast from 'react-hot-toast';
import { redirectTo } from '@japhub/shared';
import type { Module } from '../../hooks/useModuleSidebar';
import { SingleModuleView } from './SingleModuleView';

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
  getModuleRoutes,
  onNavigate,
  isCollapsed = false,
  onToggleCollapse,
  user,
}: ModuleSidebarContentProps) => {
  const navigate = useNavigate();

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

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1280) onNavigate?.();
  }, [onNavigate]);

  const ToggleIcon = isCollapsed ? ChevronRight : ChevronLeft;

  return (
    <div className="flex h-full flex-col overflow-hidden">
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
          'flex-shrink-0 border-b border-neutral-100',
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
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-japhub-gray-dark text-white flex-shrink-0 group-hover:bg-black transition-colors">
              <Car className="h-4 w-4" />
            </div>
            {!isCollapsed && (
              <div>
                <p className="text-sm font-bold text-japhub-black leading-tight">JAPLOG</p>
                <p className="text-xs text-japhub-gray-medium">
                  {currentModule ? currentModule.label : 'Selecione um módulo'}
                </p>
              </div>
            )}
          </div>
        </button>
      </div>

      {/* Nav area — flex-shrink-0 quando recolhido para não criar gap interno */}
      <div
        className={clsx(
          isCollapsed
            ? 'flex-shrink-0 overflow-x-hidden'
            : 'flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain',
        )}
      >
        {!currentModule ? (
          <div
            className={clsx(
              'flex flex-col items-center justify-center text-center',
              isCollapsed ? 'py-3 px-2' : 'py-8 px-4',
            )}
          >
            {!isCollapsed && (
              <>
                <p className="text-sm font-semibold text-japhub-black mb-2">Nenhum módulo selecionado</p>
                <p className="text-xs text-japhub-gray-medium mb-4">Selecione um módulo no seletor.</p>
                <button
                  onClick={handleReturnToModuleSelector}
                  className="px-4 py-2 rounded-lg bg-japhub-gray-dark text-white text-sm font-medium hover:bg-black"
                >
                  Ir para Seletor de Módulos
                </button>
              </>
            )}
          </div>
        ) : (
          <SingleModuleView
            module={currentModule}
            routes={getModuleRoutes(currentModule)}
            onNavigate={handleNavClick}
            isCollapsed={isCollapsed}
          />
        )}
      </div>

      {/* Spacer — empurra rodapé para baixo somente no modo recolhido */}
      {isCollapsed && <div className="flex-1" />}

      {/* Bottom controls — nav actions */}
      <div
        className={clsx(
          'flex-shrink-0 border-t border-neutral-100',
          isCollapsed ? 'px-2 py-1.5 flex flex-col items-center gap-0.5' : 'p-2 space-y-0.5',
        )}
      >
        <button
          onClick={handleReturnToModuleSelector}
          className={clsx(
            'rounded-lg text-japhub-gray-dark transition-colors hover:bg-neutral-100 hover:text-japhub-black',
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
            'rounded-lg text-japhub-gray-dark transition-colors hover:bg-neutral-100 hover:text-japhub-black',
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
      <div
        className={clsx(
          'flex-shrink-0 border-t border-neutral-200 bg-neutral-50',
          isCollapsed ? 'px-2 py-2 flex items-center justify-between gap-1' : 'px-3 py-3',
        )}
      >
        {isCollapsed ? (
          <>
            <div className="h-7 w-7 rounded-full bg-japhub-gray-dark text-white text-xs font-semibold flex items-center justify-center flex-shrink-0 overflow-hidden">
              {user?.picture ? (
                <img src={user.picture} alt={user.name ?? 'Usuário'} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span>{getInitials(user?.name)}</span>
              )}
            </div>
            <button
              onClick={handleLogout}
              title="Sair"
              aria-label="Sair"
              className="p-1 rounded-lg text-japhub-gray-medium hover:bg-neutral-200 hover:text-japhub-black transition-colors flex-shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-full bg-japhub-gray-dark text-white text-xs font-semibold flex items-center justify-center flex-shrink-0 overflow-hidden">
              {user?.picture ? (
                <img src={user.picture} alt={user.name ?? 'Usuário'} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span>{getInitials(user?.name)}</span>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-japhub-black truncate">{user?.name ?? 'Usuário'}</p>
              <p className="text-xs text-japhub-gray-medium truncate">{user?.email ?? ''}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sair"
              aria-label="Sair"
              className="p-1.5 rounded-lg text-japhub-gray-medium hover:bg-neutral-200 hover:text-japhub-black transition-colors flex-shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
