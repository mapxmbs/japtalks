import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { CheckCircle2, FileText, ShieldCheck, CreditCard, Building2, Wallet, Clock, Receipt, Home, Lock } from 'lucide-react';
import clsx from 'clsx';
import { DesignTokens, hubSidebarNavItemClass } from '@japhub/shared';
import { Module } from '../../hooks/useModuleSidebar';

const ROUTE_ICONS: Record<string, React.ComponentType<any>> = {
  '/jappay/dashboard': Home,
  '/jappay/requests': FileText,
  '/jappay/compliance': ShieldCheck,
  '/jappay/scheduling': CreditCard,
  '/jappay/accounts-payable': Clock,
  '/jappay/accounts-paid': Receipt,
  '/jappay/card-expenses': CreditCard,
  '/cost-centers': Building2,
};

const MODULE_ICONS: Record<string, React.ComponentType<any>> = {
  jappay: Wallet,
  'cost-centers': Building2,
  japreceive: Receipt,
};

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

/** pathname casa com a rota (exata ou sub-rota). */
function pathMatchesRoute(pathname: string, routeTo: string): boolean {
  return pathname === routeTo || pathname.startsWith(routeTo + '/');
}

/**
 * Apenas uma item do menu fica ativo: se `/cost-centers` e `/cost-centers/lines` existem,
 * em `/cost-centers/lines` só a rota mais longa que casa ganha (evita Dashboard + Item ativos).
 * O NavLink do RR também marca o prefixo; por isso não usamos isActive do RR no estilo.
 */
function isSidebarRouteActive(pathname: string, routeTo: string, siblingPaths: string[]): boolean {
  if (!pathMatchesRoute(pathname, routeTo)) return false;
  return !siblingPaths.some(
    (other) =>
      other !== routeTo &&
      other.length > routeTo.length &&
      pathMatchesRoute(pathname, other),
  );
}

export const SingleModuleView: React.FC<SingleModuleViewProps> = ({ module, routes, onNavigate, darkMode }) => {
  const location = useLocation();
  const pathname = location.pathname;
  const Icon = MODULE_ICONS[module.id] || Wallet;

  const siblingPaths = routes.filter((r) => r.hasAccess !== false).map((r) => r.to);

  if (darkMode) {
    return (
      <nav className="space-y-0.5" aria-label={`Navegação do módulo ${module.label}`}>
        {routes.map((route) => {
          const RouteIcon = ROUTE_ICONS[route.to] || FileText;
          const isActive = isSidebarRouteActive(pathname, route.to, siblingPaths);
          const hasAccess = route.hasAccess !== false;
          if (!hasAccess) return null;
          return (
            <NavLink
              key={route.to}
              to={route.to}
              onClick={onNavigate}
              className={clsx(
                hubSidebarNavItemClass({ collapsed: false, active: isActive }),
                'gap-2 !px-2',
              )}
              aria-current={isActive ? 'page' : undefined}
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
            <h2 className={clsx(DesignTokens.typography.sectionTitle, '!text-lg !text-japhub-text')}>
              {module.label}
            </h2>
            <p className={clsx(DesignTokens.typography.bodySmall, '!text-xs !text-japhub-gray-medium')}>
              {module.id === 'jappay' ? 'Módulo de pagamentos' : module.id === 'japreceive' ? 'Gestão de cobrança e recebíveis' : 'Gestão de orçamento por departamento'}
            </p>
          </div>
        </div>
      </div>

      {/* Rotas como cards diretos */}
      {routes.map((route) => {
        const RouteIcon = ROUTE_ICONS[route.to] || FileText;
        const isActive = isSidebarRouteActive(pathname, route.to, siblingPaths);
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
                  <Lock className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className={clsx(DesignTokens.typography.label, '!text-sm !text-japhub-gray-medium')}>
                      {route.label}
                    </h2>
                    <span className="text-xs bg-japhub-gray-light text-japhub-text px-2 py-0.5 rounded font-medium">
                      Acesso Restrito
                    </span>
                  </div>
                  <p
                    className={clsx(
                      DesignTokens.typography.bodySmall,
                      '!text-xs !leading-relaxed mt-0.5 !text-japhub-gray-medium',
                    )}
                  >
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
            className={clsx(
              'group relative block w-full rounded-lg border-2 transition-all duration-200 p-4',
              'hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 focus-visible:ring-offset-1',
              'active:scale-[0.98]',
              isActive
                ? 'border-japhub-gray-dark bg-japhub-gray-dark text-white shadow-md'
                : 'border-neutral-200 bg-white text-japhub-text hover:border-japhub-gray-medium hover:bg-japhub-gray-light hover:shadow-sm',
            )}
            aria-current={isActive ? 'page' : undefined}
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
                <RouteIcon className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <h2
                  className={clsx(
                    DesignTokens.typography.label,
                    '!text-sm transition-colors',
                    isActive ? 'text-white' : 'text-japhub-text group-hover:text-japhub-text',
                  )}
                >
                  {route.label}
                </h2>
                <p
                  className={clsx(
                    DesignTokens.typography.bodySmall,
                    '!text-xs !leading-relaxed mt-0.5 transition-colors',
                    isActive
                      ? 'text-white/90'
                      : 'text-japhub-gray-medium group-hover:text-japhub-text',
                  )}
                >
                  {route.description}
                </p>
              </div>
              {isActive && (
                <CheckCircle2
                  className="h-4 w-4 text-white flex-shrink-0"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
            </div>
          </NavLink>
        );
      })}
    </nav>
  );
};

