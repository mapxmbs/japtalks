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
} from 'lucide-react';
import clsx from 'clsx';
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
  
  // Filtrar rotas do módulo por permissões
  const availableRoutes = useMemo(() => {
    return getModuleRoutes(module);
  }, [module, getModuleRoutes]);

  const hasActiveRoute = availableRoutes.some(route => 
    location.pathname === route.to || location.pathname.startsWith(route.to)
  );

  return (
    <div className="mb-2">
      {/* Botão do Módulo */}
      <button
        onClick={onToggle}
        className={clsx(
          'w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200',
          'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2',
          hasActiveRoute && isExpanded
            ? 'border-japhub-gray-dark bg-japhub-gray-light shadow-sm'
            : hasActiveRoute
            ? 'border-japhub-gray-medium bg-japhub-gray-light/70 shadow-sm'
            : 'border-neutral-200 bg-white text-japhub-black hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-sm active:scale-[0.98]'
        )}
        aria-expanded={isExpanded}
        aria-controls={`module-${module.id}-routes`}
      >
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div
            className={clsx(
              'rounded-lg p-2 transition-all duration-200 flex-shrink-0',
              hasActiveRoute
                ? 'bg-japhub-gray-medium text-white'
                : 'bg-japhub-gray-light text-japhub-gray-dark'
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={hasActiveRoute ? 2 : 1.5} aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0 text-left">
            <h3 className={clsx(
              'font-semibold text-sm truncate',
              hasActiveRoute ? 'text-japhub-black' : 'text-japhub-black'
            )}>
              {module.label}
            </h3>
            <p className="text-xs text-japhub-gray-medium truncate">
              {module.id === 'jappay' ? 'Módulo de pagamentos' : 'Área de centro de custo por gestor'}
            </p>
          </div>
        </div>
        <ChevronDown
          className={clsx(
            'h-4 w-4 flex-shrink-0 transition-transform duration-200 ml-2',
            isExpanded && 'rotate-180',
            'text-japhub-gray-medium'
          )}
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
            
            return (
              <NavLink
                key={route.to}
                to={route.to}
                onClick={onNavigate}
                className={clsx(
                  'flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all duration-200',
                  'hover:bg-japhub-gray-light hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-1',
                  isRouteActive
                    ? 'bg-japhub-gray-light text-japhub-black font-medium shadow-sm'
                    : 'text-japhub-gray-medium hover:text-japhub-black active:scale-[0.98]'
                )}
                aria-current={isRouteActive ? 'page' : undefined}
              >
                <RouteIcon className="h-4 w-4 flex-shrink-0" strokeWidth={isRouteActive ? 2 : 1.5} aria-hidden="true" />
                <span className="flex-1">{route.label}</span>
                {isRouteActive && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-japhub-black flex-shrink-0" aria-hidden="true" />
                )}
              </NavLink>
            );
          })}
        </nav>
      )}
    </div>
  );
};

