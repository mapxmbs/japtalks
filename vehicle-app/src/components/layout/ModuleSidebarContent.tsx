import React, { useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Car, ChevronRight, LayoutGrid, ArrowLeft } from 'lucide-react';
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
}

export const ModuleSidebarContent = ({
  currentModule,
  getModuleRoutes,
  onNavigate,
}: ModuleSidebarContentProps) => {
  const navigate = useNavigate();

  const handleReturnToApps = () => {
    redirectTo.apps('vehicle');
  };

  const handleReturnToModuleSelector = () => {
    navigate('/modules');
    onNavigate?.();
  };

  const handleNavClick = useCallback(() => {
    if (window.innerWidth < 1024) onNavigate?.();
  }, [onNavigate]);

  return (
    <div className="flex h-full flex-col px-4 sm:px-5 lg:px-6 py-4 sm:py-5 lg:py-6 overflow-y-auto">
      <div className="space-y-3 pb-4 border-b border-neutral-200">
        <div className="flex items-center justify-between gap-2">
          <NavLink
            to="/modules"
            className="block group"
            aria-label="Ir para seletor de módulos"
            onClick={handleNavClick}
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white transition-all group-hover:bg-black">
              <Car className="h-3 w-3" />
              JAPLOG
            </span>
          </NavLink>
          <button
            onClick={handleReturnToApps}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-japhub-gray-light text-japhub-gray-dark transition-all hover:bg-japhub-gray-medium hover:text-japhub-black"
            title="Voltar aos aplicativos"
            aria-label="Voltar para todos os aplicativos"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="text-xs font-medium hidden sm:inline">Apps</span>
          </button>
        </div>
        <div>
          <h1 className="font-sans text-xl sm:text-2xl font-semibold text-japhub-black leading-tight">
            {currentModule ? currentModule.label : 'JapLog'}
          </h1>
          {currentModule && (
            <div className="flex items-center gap-1.5 text-xs text-japhub-gray-medium mt-1">
              <span>JapLog</span>
              <ChevronRight className="h-3 w-3" />
              <span className="font-medium text-japhub-black">{currentModule.label}</span>
            </div>
          )}
        </div>
      </div>
      <div className="pb-3">
        <button
          onClick={handleReturnToModuleSelector}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-japhub-gray-light text-japhub-gray-dark transition-all hover:bg-japhub-gray-medium hover:text-japhub-black"
          title="Voltar ao seletor de módulos"
          aria-label="Voltar ao seletor de módulos"
        >
          <ArrowLeft className="h-4 w-4 flex-shrink-0" />
          <span className="text-sm font-medium">Selecionar Módulo</span>
        </button>
      </div>
      <div className="py-2">
        <div className="h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent" />
      </div>
      {!currentModule ? (
        <div className="flex flex-col items-center justify-center py-12 text-center px-4">
          <p className="text-sm font-semibold text-japhub-black mb-2">Nenhum módulo selecionado</p>
          <p className="text-xs text-japhub-gray-medium mb-4">Selecione um módulo no seletor.</p>
          <button
            onClick={handleReturnToModuleSelector}
            className="px-4 py-2 rounded-lg bg-japhub-gray-dark text-white text-sm font-medium hover:bg-black"
          >
            Ir para Seletor de Módulos
          </button>
        </div>
      ) : (
        <SingleModuleView
          module={currentModule}
          routes={getModuleRoutes(currentModule)}
          onNavigate={handleNavClick}
        />
      )}
    </div>
  );
};
