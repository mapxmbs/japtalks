import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CheckCircle2, FileText, ShieldCheck, CreditCard, Building2, Wallet } from 'lucide-react';
import clsx from 'clsx';
import { Module } from '../../hooks/useModuleSidebar';

const ROUTE_ICONS: Record<string, React.ComponentType<any>> = {
  '/jappay/requests': FileText,
  '/jappay/compliance': ShieldCheck,
  '/jappay/scheduling': CreditCard,
  '/cost-centers': Building2,
};

const MODULE_ICONS: Record<string, React.ComponentType<any>> = {
  jappay: Wallet,
  'cost-centers': Building2,
};

interface SingleModuleViewProps {
  module: Module;
  routes: Array<{
    to: string;
    label: string;
    description: string;
  }>;
  onNavigate?: () => void; // Callback para fechar sidebar mobile ao navegar
}

export const SingleModuleView: React.FC<SingleModuleViewProps> = ({ module, routes, onNavigate }) => {
  const location = useLocation();
  const Icon = MODULE_ICONS[module.id] || Wallet;

  return (
    <nav className="flex-1 py-6 space-y-3" aria-label={`Navegação do módulo ${module.label}`}>
      {/* Header do módulo */}
      <div className="mb-4 pb-4 border-b border-neutral-200">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-japhub-gray-light p-2 text-japhub-gray-dark">
            <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-japhub-black">{module.label}</h2>
            <p className="text-xs text-japhub-gray-medium">
              {module.id === 'jappay' ? 'Módulo de pagamentos' : 'Área de centro de custo por gestor'}
            </p>
          </div>
        </div>
      </div>

      {/* Rotas como cards diretos */}
      {routes.map((route) => {
        const RouteIcon = ROUTE_ICONS[route.to] || FileText;
        const isActive = location.pathname === route.to || 
          (route.to !== `/${module.id}` && location.pathname.startsWith(route.to));

        return (
          <NavLink
            key={route.to}
            to={route.to}
            onClick={onNavigate}
            className={({ isActive: navIsActive }) =>
              clsx(
                'group relative block w-full rounded-lg border-2 transition-all duration-200',
                'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2',
                'active:scale-[0.98]',
                navIsActive || isActive
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white shadow-md'
                  : 'border-neutral-200 bg-white text-japhub-black hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-sm',
              )
            }
          >
            {({ isActive: navIsActive }) => {
              const active = navIsActive || isActive;
              return (
                <button
                  type="button"
                  className="w-full text-left p-4 flex items-center gap-3"
                  aria-current={active ? 'page' : undefined}
                >
                  <div
                    className={clsx(
                      'rounded-lg p-2 transition-all duration-200 flex-shrink-0',
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-japhub-gray-light text-japhub-gray-dark group-hover:bg-japhub-gray-medium group-hover:text-white',
                    )}
                  >
                    <RouteIcon className="h-5 w-5" strokeWidth={active ? 2 : 1.5} aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className={clsx(
                      'font-semibold text-sm transition-colors',
                      active ? 'text-white' : 'text-japhub-black group-hover:text-japhub-gray-dark'
                    )}>
                      {route.label}
                    </h2>
                    <p className={clsx(
                      'text-xs leading-relaxed mt-0.5 transition-colors',
                      active 
                        ? 'text-white/90' 
                        : 'text-japhub-gray-medium group-hover:text-japhub-gray-dark'
                    )}>
                      {route.description}
                    </p>
                  </div>
                  {active && (
                    <CheckCircle2 className="h-4 w-4 text-white flex-shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            }}
          </NavLink>
        );
      })}
    </nav>
  );
};

