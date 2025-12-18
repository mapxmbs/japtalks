import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  Home,
  ChevronRight,
  CheckCircle2,
  LayoutGrid,
} from 'lucide-react';
import { redirectTo } from '@japhub/shared';
import { Module } from '../../hooks/useModuleSidebar';
import { useModuleExpansion } from '../../hooks/useModuleExpansion';
import { ModuleDropdown } from './ModuleDropdown';
import { SingleModuleView } from './SingleModuleView';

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
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-200 hover:shadow-sm"
          style={{ 
            backgroundColor: '#F0EFEE',
            color: '#3E3F40'
          }}
          title="Voltar aos aplicativos"
        >
          <LayoutGrid className="w-4 h-4" />
          <span className="text-sm font-medium">Todos os Apps</span>
        </button>
      </div>

      {/* Conteúdo da Navegação - Lógica Adaptativa */}
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <p className="text-sm text-japhub-gray-medium">Carregando permissões...</p>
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

      {/* Footer - Benefícios do fluxo */}
      <div className="pt-6 border-t border-neutral-200 mt-auto">
        <div className="rounded-xl border border-neutral-200 bg-gradient-to-br from-white to-neutral-50/50 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-4 w-4 text-japhub-gray-dark" aria-hidden="true" />
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-japhub-gray-medium">
              Benefícios do fluxo
            </p>
          </div>
          <ul className="space-y-2.5 text-sm" role="list">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="text-japhub-gray-dark leading-relaxed">Centralização em um único sistema</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="text-japhub-gray-dark leading-relaxed">Validação orçamentária e compliance integrados</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="text-japhub-gray-dark leading-relaxed">Indicadores em tempo real e dashboards</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="text-japhub-gray-dark leading-relaxed">Transparência e governança financeira</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

