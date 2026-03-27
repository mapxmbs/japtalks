import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  CheckCircle2, FileText, ShieldCheck, CreditCard, Building2, Wallet, Clock, Receipt, Home, Lock,
  Package, Settings, User, LayoutDashboard, DollarSign, Scale, ArrowDownToLine, Gavel, ClipboardCheck,
} from 'lucide-react';
import clsx from 'clsx';
import { Module } from '../../hooks/useModuleSidebar';

const ROUTE_ICONS: Record<string, React.ComponentType<any>> = {
  '/jappay/dashboard': Home,
  '/jappay/requests': FileText,
  '/jappay/compliance': ShieldCheck,
  '/jappay/scheduling': CreditCard,
  '/jappay/accounts-payable': Clock,
  '/jappay/accounts-paid': Receipt,
  '/jappay/card-expenses': CreditCard,
  '/jappay/subscriptions': FileText,
  '/cost-centers': Building2,
  '/japreceive': Package,
  '/japreceive/admin': Settings,
  '/japreceive/user': User,
  '/japreceive?section=dashboard': LayoutDashboard,
  '/japreceive?section=titulos': FileText,
  '/japreceive?section=collection': DollarSign,
  '/japreceive?section=recebiveis': Receipt,
  '/japreceive?section=conciliacao': Scale,
  '/japreceive?section=baixas': ArrowDownToLine,
  '/japreceive?section=serasa': ShieldCheck,
  '/japreceive?section=juridico': Gavel,
  '/japreceive?section=auditoria': ClipboardCheck,
};

const MODULE_ICONS: Record<string, React.ComponentType<any>> = {
  jappay: Wallet,
  'cost-centers': Building2,
  japreceive: Package,
};

/** Verifica se uma rota (pode conter ?query) está ativa comparando pathname e search params */
function isRouteActive(routeTo: string, locationPathname: string, locationSearch: string, moduleId: string): boolean {
  const [routePath, routeSearch] = routeTo.split('?');
  if (routeSearch) {
    const currentParams = new URLSearchParams(locationSearch);
    const routeParams = new URLSearchParams(routeSearch);
    return locationPathname === routePath && [...routeParams.entries()].every(([k, v]) => currentParams.get(k) === v);
  }
  return locationPathname === routeTo || (routeTo !== `/${moduleId}` && locationPathname.startsWith(routeTo));
}

interface SingleModuleViewProps {
  module: Module;
  routes: Array<{
    to: string;
    label: string;
    description: string;
    hasAccess?: boolean;
  }>;
  onNavigate?: () => void;
  /** Quando true, exibe lista compacta para sidebar escura (sem header, estilo claro) */
  darkMode?: boolean;
}

export const SingleModuleView: React.FC<SingleModuleViewProps> = ({ module, routes, onNavigate, darkMode }) => {
  const location = useLocation();
  const Icon = MODULE_ICONS[module.id] || Wallet;

  if (darkMode) {
    return (
      <nav className="space-y-0.5" aria-label={`Navegação do módulo ${module.label}`}>
        {routes.map((route) => {
          const RouteIcon = ROUTE_ICONS[route.to] || FileText;
          const isActive = isRouteActive(route.to, location.pathname, location.search, module.id);
          const hasAccess = route.hasAccess !== false;
          if (!hasAccess) return null;
          return (
            <NavLink
              key={route.to}
              to={route.to}
              onClick={onNavigate}
              className={() => {
                // Usa apenas isActive calculado (suporta query params do JAPReceive)
                return clsx(
                  'flex items-center gap-2 px-2 py-2 rounded-lg text-sm font-medium transition-colors',
                  isActive ? 'bg-white/20 text-white' : 'text-white/85 hover:bg-white/10 hover:text-white'
                );
              }}
              aria-current={location.pathname === route.to ? 'page' : undefined}
            >
              <RouteIcon className="w-4 h-4 flex-shrink-0" strokeWidth={2} />
              <span className="truncate">{route.label}</span>
            </NavLink>
          );
        })}
      </nav>
    );
  }

  return (
    <nav className="flex-1 py-6 space-y-3" aria-label={`Navegação do módulo ${module.label}`}>
      {/* Header do módulo */}
      <div className="mb-4 pb-4 border-b border-neutral-200">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-japhub-gray-light p-2 text-japhub-text">
            <Icon className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-japhub-text">{module.label}</h2>
            <p className="text-xs text-japhub-gray-medium">
              {module.id === 'jappay' ? 'Módulo de pagamentos' : module.id === 'japreceive' ? 'Gestão de cobrança e colaboradores' : 'Área de centro de custo por gestor'}
            </p>
          </div>
        </div>
      </div>

      {/* Rotas como cards diretos */}
      {routes.map((route) => {
        const RouteIcon = ROUTE_ICONS[route.to] || FileText;
        const isActive = isRouteActive(route.to, location.pathname, location.search, module.id);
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
                'group relative block w-full rounded-lg border-2 transition-all duration-200 p-4',
                'opacity-60 cursor-not-allowed',
                'border-neutral-200 bg-white text-japhub-gray-medium',
              )}
              title="Acesso Restrito - Entre em contato com o administrador"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg p-2 bg-japhub-gray-light text-japhub-gray-medium flex-shrink-0">
                  <Lock className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-sm text-japhub-gray-medium">
                      {route.label}
                    </h2>
                    <span className="text-xs bg-japhub-gray-light text-japhub-text px-2 py-0.5 rounded font-medium">
                      Acesso Restrito
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed mt-0.5 text-japhub-gray-medium">
                    {route.description}
                  </p>
                </div>
              </div>
            </div>
          );
        }

        return (
          <NavLink
            key={route.to}
            to={route.to}
            onClick={onNavigate}
            className={() => {
              // Usa isActive calculado (suporta query params do JAPReceive)
              return clsx(
                'group relative block w-full rounded-lg border-2 transition-all duration-200 p-4',
                'hover:shadow-md focus:outline-none focus:ring-2 focus:ring-japhub-gray-medium focus:ring-offset-2',
                'active:scale-[0.98]',
                isActive
                  ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white shadow-md'
                  : 'border-neutral-200 bg-white text-japhub-text hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-sm',
              );
            }}
            aria-current={location.pathname === route.to ? 'page' : undefined}
          >
            <div className="flex items-center gap-3">
              <div
                className={clsx(
                  'rounded-lg p-2 transition-all duration-200 flex-shrink-0',
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-japhub-gray-light text-japhub-text group-hover:bg-japhub-gray-medium group-hover:text-white',
                )}
              >
                <RouteIcon className="h-5 w-5" strokeWidth={isActive ? 2 : 1.5} aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className={clsx(
                  'font-semibold text-sm transition-colors',
                  isActive ? 'text-white' : 'text-japhub-text group-hover:text-japhub-text'
                )}>
                  {route.label}
                </h2>
                <p className={clsx(
                  'text-xs leading-relaxed mt-0.5 transition-colors',
                  isActive 
                    ? 'text-white/90' 
                    : 'text-japhub-gray-medium group-hover:text-japhub-text'
                )}>
                  {route.description}
                </p>
              </div>
              {isActive && (
                <CheckCircle2 className="h-4 w-4 text-white flex-shrink-0" aria-hidden="true" />
              )}
            </div>
          </NavLink>
        );
      })}
    </nav>
  );
};

