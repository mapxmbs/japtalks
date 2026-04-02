import React, { useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  CheckCircle2,
  Wallet,
  Building2,
  FileText,
  ShieldCheck,
  CreditCard,
  Clock,
  Receipt,
  Lock,
} from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import { Module } from '../../hooks/useModuleSidebar';

const MODULE_ICONS: Record<string, React.ComponentType<any>> = {
  jappay: Wallet,
  'cost-centers': Building2,
};

const ROUTE_ICONS: Record<string, React.ComponentType<any>> = {
  '/jappay/requests': FileText,
  '/jappay/compliance': ShieldCheck,
  '/jappay/scheduling': CreditCard,
  '/jappay/accounts-payable': Clock,
  '/jappay/accounts-paid': Receipt,
  '/cost-centers': Building2,
};

interface ModuleDropdownProps {
  module: Module;
  isExpanded: boolean;
  onToggle: () => void;
  activeModule: string | null;
  getModuleRoutes: (module: Module) => Array<{
    to: string;
    label: string;
    description: string;
    requiredPermission?: string;
    hasAccess?: boolean;
  }>;
  jappay: any;
  japfinance: any;
  onNavigate?: () => void; // Callback para fechar sidebar mobile ao navegar
}

export const ModuleDropdown: React.FC<ModuleDropdownProps> = ({
  module,
  isExpanded,
  onToggle,
  activeModule,
  getModuleRoutes,
  jappay,
  japfinance,
  onNavigate,
}) => {
  const location = useLocation();
  const Icon = MODULE_ICONS[module.id] || MODULE_ICONS.jappay;
  
  const isModuleActive = activeModule === module.id;
  
  // Obter todas as rotas do módulo (com informações de acesso)
  const availableRoutes = useMemo(() => {
    return getModuleRoutes(module);
  }, [module, getModuleRoutes]);

  const hasActiveRoute = availableRoutes.some(route => 
    route.hasAccess !== false && (location.pathname === route.to || location.pathname.startsWith(route.to))
  );

  // Verificar se o módulo tem acesso
  const moduleHasAccess = module.hasAccess !== false;

  return (
    <div className="mb-2">
      {/* Botão do Módulo */}
      <button
        onClick={onToggle}
        className={clsx(
          'w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200',
          'hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1',
          hasActiveRoute && isExpanded
            ? 'border-japhub-gray-dark bg-japhub-gray-light shadow-sm'
            : hasActiveRoute
            ? 'border-japhub-gray-medium bg-japhub-gray-light/70 shadow-sm'
            : 'border-neutral-200 bg-white text-japhub-text hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-sm active:scale-[0.98]'
        )}
        aria-expanded={isExpanded}
        aria-controls={`module-${module.id}-routes`}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className={clsx(
              'rounded-lg p-2 transition-all duration-200 flex-shrink-0 relative',
              !moduleHasAccess
                ? 'bg-japhub-gray-light/60 text-japhub-gray-medium'
                : hasActiveRoute
                  ? 'bg-japhub-gray-medium text-white'
                  : 'bg-japhub-gray-light text-japhub-text'
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            {!moduleHasAccess && (
              <Lock className="h-3 w-3 absolute -bottom-0.5 -right-0.5 text-japhub-gray-medium" strokeWidth={2.5} />
            )}
          </div>
          <div className="flex-1 min-w-0 text-left">
            <div className="flex items-center gap-2">
              <h3 className={clsx(DesignTokens.typography.label, '!text-sm truncate !text-japhub-text')}>
                {module.label}
              </h3>
              {!moduleHasAccess && (
                <span className="text-sm bg-japhub-gray-light text-japhub-text px-2 py-0.5 rounded font-medium flex-shrink-0">
                  Acesso Restrito
                </span>
              )}
            </div>
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-sm !text-japhub-gray-medium truncate')}>
              {module.id === 'jappay' ? 'Módulo de pagamentos' : 'Gestão de orçamento por departamento'}
            </p>
          </div>
        </div>
        <ChevronDown
          className={clsx(
            'h-4 w-4 flex-shrink-0 transition-transform duration-200 ml-2',
            isExpanded && 'rotate-180',
            'text-japhub-gray-medium',
          )}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {/* Rotas do Módulo (expandidas) */}
      {isExpanded && (
        <nav
          id={`module-${module.id}-routes`}
          className="mt-2 ml-4 space-y-1 border-l-2 border-neutral-200 pl-4 transition-all duration-300 animate-fade-in"
          aria-label={`Navegação do módulo ${module.label}`}
        >
          {availableRoutes.map((route) => {
            const RouteIcon = ROUTE_ICONS[route.to] || FileText;
            const isRouteActive = location.pathname === route.to || 
              (route.to !== `/${module.id}` && location.pathname.startsWith(route.to));
            const hasAccess = route.hasAccess !== false; // Default true se não especificado
            
            if (!hasAccess) {
              // Rota sem acesso - mostrar como desabilitada
              return (
                <div
                  key={route.to}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200',
                    'opacity-60 cursor-not-allowed',
                    'text-japhub-gray-medium'
                  )}
                  title="Acesso Restrito - Entre em contato com o administrador"
                >
                  <Lock className="h-4 w-4 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span className="flex-1">{route.label}</span>
                  <span className="text-sm bg-japhub-gray-light text-japhub-text px-2 py-0.5 rounded font-medium">
                    Acesso Restrito
                  </span>
                </div>
              );
            }
            
            return (
              <NavLink
                key={route.to}
                to={route.to}
                onClick={onNavigate}
                className={clsx(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200',
                  'hover:bg-japhub-gray-light hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1',
                  isRouteActive
                    ? 'bg-japhub-gray-light text-japhub-text font-medium shadow-sm'
                    : 'text-japhub-gray-medium hover:text-japhub-text active:scale-[0.98]'
                )}
                aria-current={isRouteActive ? 'page' : undefined}
              >
                <RouteIcon className="h-4 w-4 flex-shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="flex-1">{route.label}</span>
                {isRouteActive && (
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-japhub-text flex-shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>
      )}
    </div>
  );
};

