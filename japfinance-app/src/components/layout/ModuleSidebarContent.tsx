import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  Home,
  ChevronRight,
  CheckCircle2,
  LayoutGrid,
  ChevronUp,
} from 'lucide-react';
import { redirectTo } from '@japhub/shared';
import { Module } from '../../hooks/useModuleSidebar';
import { useModuleExpansion } from '../../hooks/useModuleExpansion';
import { ModuleDropdown } from './ModuleDropdown';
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
  }>;
  getFirstAvailableRoute: (module: Module) => string;
  getModuleRoutes: (module: Module) => Array<{
    to: string;
    label: string;
    description: string;
    requiredPermission?: string;
  }>;
  jappay: any;
  japfinance: any;
  isLoading: boolean;
}

export const ModuleSidebarContent = ({
  activeModule,
  currentModule,
  filteredModules,
  filteredRoutes,
  getFirstAvailableRoute,
  getModuleRoutes,
  jappay,
  japfinance,
  isLoading,
}: ModuleSidebarContentProps) => {
  const [isFooterExpanded, setIsFooterExpanded] = useState(false);
  
  // Lógica adaptativa: determinar se deve usar dropdown
  const shouldUseDropdown = filteredModules.length > 1;
  const singleModule = filteredModules.length === 1 ? filteredModules[0] : null;

  // Hook de expansão (apenas se usar dropdown)
  const { expandedModules, toggleModule, isExpanded } = useModuleExpansion({
    activeModule,
    allowMultiple: false, // Apenas um expandido por vez
  });

  const handleReturnToApps = () => {
    redirectTo.apps('japfinance');
  };

  return (
    <div className="flex h-full flex-col px-4 sm:px-5 lg:px-6 py-4 sm:py-5 lg:py-6">
      {/* Header Section - Simplificado */}
      <div className="space-y-2 pb-4 border-b border-neutral-200">
        <NavLink to="/" className="block group" aria-label="Ir para dashboard principal">
          <span className="inline-flex items-center gap-2 rounded-lg bg-japhub-gray-dark px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-white transition-all group-hover:bg-black">
            <Wallet className="h-3 w-3" aria-hidden="true" />
            JAPFINANCE
          </span>
        </NavLink>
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

      {/* Botão Retornar aos Apps */}
      <div className="pt-3 pb-3">
        <button
          onClick={handleReturnToApps}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-japhub-gray-light text-japhub-gray-dark transition-all duration-200 hover:bg-japhub-gray-medium hover:text-japhub-black hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2"
          title="Voltar aos aplicativos"
          aria-label="Voltar para todos os aplicativos"
        >
          <LayoutGrid className="w-4 h-4" aria-hidden="true" />
          <span className="text-sm font-medium">Todos os Apps</span>
        </button>
      </div>

      {/* Conteúdo da Navegação - Lógica Adaptativa */}
      {isLoading ? (
        <div className="flex-1 py-6 space-y-3">
          <Skeleton variant="rectangular" width="100%" height={80} className="rounded-lg" />
          <Skeleton variant="rectangular" width="100%" height={80} className="rounded-lg" />
          <Skeleton variant="rectangular" width="100%" height={60} className="rounded-lg" />
        </div>
      ) : filteredModules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <p className="text-sm font-medium text-japhub-gray-dark mb-2">
            Nenhum módulo disponível
          </p>
          <p className="text-xs text-japhub-gray-medium">
            Você não tem permissão para acessar nenhum módulo no momento.
          </p>
        </div>
      ) : shouldUseDropdown ? (
        // CASO 1: 2+ módulos - usar dropdowns
        <nav className="flex-1 py-6 space-y-2" aria-label="Módulos disponíveis">
          {filteredModules.map((module) => (
            <ModuleDropdown
              key={module.id}
              module={module}
              isExpanded={isExpanded(module.id)}
              onToggle={() => toggleModule(module.id)}
              activeModule={activeModule}
              getModuleRoutes={getModuleRoutes}
              jappay={jappay}
              japfinance={japfinance}
            />
          ))}
        </nav>
      ) : singleModule ? (
        // CASO 2: Apenas 1 módulo - mostrar rotas diretas (sem dropdown)
        <SingleModuleView
          module={singleModule}
          routes={getModuleRoutes(singleModule)}
        />
      ) : null}

      {/* Footer - Benefícios do fluxo (Colapsável) */}
      <div className="pt-4 border-t border-neutral-200 mt-auto">
        <button
          onClick={() => setIsFooterExpanded(!isFooterExpanded)}
          className="w-full flex items-center justify-between p-3 rounded-lg bg-japhub-gray-light hover:bg-japhub-gray-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2"
          aria-expanded={isFooterExpanded}
          aria-label={isFooterExpanded ? "Recolher benefícios" : "Expandir benefícios"}
        >
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-japhub-gray-dark" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-dark">
              Benefícios do fluxo
            </p>
          </div>
          {isFooterExpanded ? (
            <ChevronUp className="h-4 w-4 text-japhub-gray-dark transition-transform duration-200" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-4 w-4 text-japhub-gray-dark transition-transform duration-200" aria-hidden="true" />
          )}
        </button>
        {isFooterExpanded && (
          <div className="mt-2 rounded-lg border border-neutral-200 bg-white p-3 shadow-sm animate-fade-in">
            <ul className="space-y-2 text-sm" role="list">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="text-japhub-gray-dark leading-relaxed text-xs">Centralização em um único sistema</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="text-japhub-gray-dark leading-relaxed text-xs">Validação orçamentária e compliance integrados</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="text-japhub-gray-dark leading-relaxed text-xs">Indicadores em tempo real e dashboards</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="text-japhub-gray-dark leading-relaxed text-xs">Transparência e governança financeira</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

