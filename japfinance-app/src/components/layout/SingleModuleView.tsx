import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  FileText,
  ShieldCheck,
  CreditCard,
  Building2,
  Clock,
  Receipt,
  Home,
  Lock,
  Package,
  Settings,
  User,
  LayoutDashboard,
  DollarSign,
  Scale,
  ArrowDownToLine,
  Gavel,
  ClipboardCheck,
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
  '/cost-centers': Home,
  '/cost-centers/departments': Building2,
  '/cost-centers/lines': FileText,
  '/cost-centers/top-suppliers': FileText,
  '/cost-centers/top-items': FileText,
  '/cost-centers/payments': FileText,
  '/cost-centers/alerts': FileText,
  '/cost-centers/import': FileText,
  '/japreceive': Package,
  '/japreceive/admin': Settings,
  '/japreceive/user': User,
  // Rotas do JAPReceive com query param (?section=...)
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

interface SingleModuleViewProps {
  module: Module;
  routes: Array<{
    to: string;
    label: string;
    description: string;
    hasAccess?: boolean;
  }>;
  onNavigate?: () => void; // Callback para fechar sidebar mobile ao navegar
  darkMode?: boolean;
}

export const SingleModuleView: React.FC<SingleModuleViewProps> = ({ module, routes, onNavigate }) => {
  const location = useLocation();

  return (
    <nav className="flex-1 py-1 space-y-1" aria-label={`Navegação do módulo ${module.label}`}>
      {routes.map((route) => {
        const RouteIcon = ROUTE_ICONS[route.to] || FileText;
        const [routePath, routeSearch] = route.to.split('?');
        const currentSearch = new URLSearchParams(location.search);
        const routeSearchParams = routeSearch ? new URLSearchParams(routeSearch) : null;
        const queryMatches = routeSearchParams
          ? [...routeSearchParams.entries()].every(([key, value]) => currentSearch.get(key) === value)
          : true;
        const isActive = routeSearchParams
          ? location.pathname === routePath && queryMatches
          : location.pathname === route.to || (route.to !== `/${module.id}` && location.pathname.startsWith(route.to));
        const hasAccess = route.hasAccess !== false;

        if (!hasAccess) {
          return (
            <div
              key={route.to}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              className={clsx(
                'group relative block w-full rounded-lg transition-colors duration-200 px-3 py-2',
                'opacity-60 cursor-not-allowed text-white/45',
              )}
              title="Acesso Restrito - Entre em contato com o administrador"
            >
              <div className="flex items-center gap-3">
                <Lock className="h-4 w-4 text-white/50 flex-shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <h2 className="font-medium text-sm leading-none text-white/55">{route.label}</h2>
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
            className={({ isActive: navIsActive }) => {
              // Para rotas do JAPReceive com query string (?section=...),
              // o react-router pode considerar "active" apenas pelo pathname.
              // Então usamos SOMENTE o `isActive` calculado acima para não pintar todos.
              const active = isActive;
              return clsx(
                'group relative block w-full rounded-lg transition-colors duration-200 px-3 py-2',
                'focus:outline-none focus:ring-2 focus:ring-white/30 focus:ring-offset-0',
                active
                  ? 'bg-white/10 text-white'
                  : 'text-white/85 hover:bg-white/7 hover:text-white',
              );
            }}
            aria-current={location.pathname === route.to ? 'page' : undefined}
          >
            <div className="flex items-center gap-3">
              <RouteIcon
                className={clsx('h-4 w-4 flex-shrink-0 transition-colors', isActive ? 'text-white' : 'text-white/75 group-hover:text-white')}
                strokeWidth={isActive ? 2 : 1.75}
                aria-hidden="true"
              />
              <div className="flex-1 min-w-0">
                <h2 className={clsx(
                  'font-semibold text-sm leading-none transition-colors',
                  isActive ? 'text-white' : 'text-white/85 group-hover:text-white'
                )}>
                  {route.label}
                </h2>
              </div>
            </div>
          </NavLink>
        );
      })}
    </nav>
  );
};

