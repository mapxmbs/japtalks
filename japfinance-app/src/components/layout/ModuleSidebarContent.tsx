import React, { useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Wallet,
  Home,
  ChevronRight,
  LayoutGrid,
  AlertCircle,
  ArrowLeft,
} from 'lucide-react';
import { redirectTo } from '@japhub/shared';
import { Module } from '../../hooks/useModuleSidebar';
import { SingleModuleView } from './SingleModuleView';
import { Skeleton } from '../ui/Skeleton';

interface ModuleSidebarContentProps {
  activeModule: string | null;
  currentModule: Module | null;
  filteredModules: Module[];
  filteredRoutes: Array<{
    to: string;
    label: string;
    description: string;
    hasAccess?: boolean;
  }>;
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
  onNavigate?: () => void; // Callback para fechar sidebar mobile ao navegar
}

export const ModuleSidebarContent = ({
  currentModule,
  getModuleRoutes,
  isLoading,
  onNavigate,
}: ModuleSidebarContentProps) => {
  const navigate = useNavigate();

  const handleReturnToApps = () => {
    redirectTo.apps('japfinance');
  };

  const handleReturnToModuleSelector = () => {
    navigate('/modules');
    onNavigate?.();
  };

  // Handler para fechar sidebar ao navegar (apenas em mobile)
  const handleNavClick = useCallback(() => {
    // Só fechar sidebar se estiver em mobile (lg breakpoint = 1024px)
    if (window.innerWidth < 1024) {
      onNavigate?.();
    }
  }, [onNavigate]);

  return (
    <div className="flex h-full flex-col px-4 sm:px-5 lg:px-6 py-4 sm:py-5 lg:py-6 overflow-y-auto scrollbar-thin">
      {/* Header Section - Simplificado */}
      <div className="space-y-3 pb-4 border-b border-neutral-200">
        <div className="flex items-center justify-between gap-2">
          <NavLink 
            to="/modules" 
            className="block group" 
            aria-label="Ir para seletor de módulos"
            onClick={handleNavClick}
          >
            <span className="inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white transition-all group-hover:bg-black">
              <Wallet className="h-3 w-3" aria-hidden="true" />
              JAPFINANCE
            </span>
          </NavLink>
          <button
            onClick={handleReturnToApps}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-japhub-gray-light text-japhub-gray-dark transition-all duration-200 hover:bg-japhub-gray-medium hover:text-japhub-black hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 active:scale-95"
            title="Voltar aos aplicativos"
            aria-label="Voltar para todos os aplicativos"
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="text-xs font-medium hidden sm:inline">Apps</span>
          </button>
        </div>
        <div>
          <h1 className="font-sans text-xl sm:text-2xl font-semibold text-japhub-black leading-tight">
            {currentModule ? currentModule.label : 'Dashboard'}
          </h1>
          {currentModule && (
            <div className="flex items-center gap-1.5 text-xs text-japhub-gray-medium mt-1" aria-label="Breadcrumb">
              <Home className="h-3 w-3" aria-hidden="true" />
              <span>JAPFinance</span>
              <ChevronRight className="h-3 w-3" aria-hidden="true" />
              <span className="font-medium text-japhub-black">{currentModule.label}</span>
            </div>
          )}
        </div>
      </div>

      {/* Botão para voltar ao seletor de módulos */}
      <div className="pb-3">
        <button
          onClick={handleReturnToModuleSelector}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-japhub-gray-light text-japhub-gray-dark transition-all duration-200 hover:bg-japhub-gray-medium hover:text-japhub-black hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2 active:scale-95"
          title="Voltar ao seletor de módulos"
          aria-label="Voltar ao seletor de módulos"
        >
          <ArrowLeft className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium">Selecionar Módulo</span>
        </button>
      </div>

      {/* Separador Visual */}
      <div className="py-2">
        <div className="h-px bg-gradient-to-r from-transparent via-neutral-200 to-transparent" />
      </div>

      {/* Conteúdo da Navegação - Apenas rotas do módulo atual */}
      {isLoading ? (
        <div className="flex-1 py-6 space-y-3">
          <Skeleton variant="rectangular" width="100%" height={80} className="rounded-lg" />
          <Skeleton variant="rectangular" width="100%" height={80} className="rounded-lg" />
          <Skeleton variant="rectangular" width="100%" height={60} className="rounded-lg" />
        </div>
      ) : !currentModule ? (
        <div className="flex flex-col items-center justify-center py-12 text-center px-4">
          <div className="rounded-full bg-japhub-gray-light p-4 mb-4">
            <AlertCircle className="h-8 w-8 text-japhub-gray-medium" aria-hidden="true" />
          </div>
          <p className="text-sm font-semibold text-japhub-black mb-2">
            Nenhum módulo selecionado
          </p>
          <p className="text-xs text-japhub-gray-medium leading-relaxed max-w-xs mb-4">
            Selecione um módulo para ver as opções de navegação.
          </p>
          <button
            onClick={handleReturnToModuleSelector}
            className="px-4 py-2 rounded-lg bg-japhub-gray-dark text-white text-sm font-medium hover:bg-black transition-colors"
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

