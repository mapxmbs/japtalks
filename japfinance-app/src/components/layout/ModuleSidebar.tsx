import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Wallet,
  Building2,
  ReceiptText,
  ShieldCheck,
  CreditCard,
  CheckCircle2,
  TrendingUp,
  ChevronRight,
  Home,
  Menu,
  X,
} from 'lucide-react';
import clsx from 'clsx';
import { useModulePermissionsForSidebar } from '../../hooks/useModulePermissionsForSidebar';

interface Module {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  requiredPermission?: keyof import('../../contexts/ModulePermissionContext').ModulePermissions;
  routes: {
    to: string;
    label: string;
    description: string;
    icon: React.ComponentType<any>;
    requiredPermission?: keyof import('../../contexts/ModulePermissionContext').ModulePermissions;
  }[];
}

const MODULES: Module[] = [
  {
    id: 'jappay',
    label: 'JAPPay',
    icon: Wallet,
    routes: [
      {
        to: '/jappay/requests',
        label: 'Solicitações',
        description: 'Fluxo digitalizado de requisições',
        icon: ReceiptText,
        requiredPermission: 'canAccess' as const,
      },
      {
        to: '/jappay/compliance',
        label: 'Compliance',
        description: 'Checklist manual e logs',
        icon: ShieldCheck,
        requiredPermission: 'canApprove' as const,
      },
      {
        to: '/jappay/scheduling',
        label: 'Programação de Pagamentos',
        description: 'Execução e comprovantes',
        icon: CreditCard,
        requiredPermission: 'canExecutePayments' as const,
      },
    ],
  },
  {
    id: 'cost-centers',
    label: 'Centro de Custo',
    icon: Building2,
    routes: [
      {
        to: '/cost-centers',
        label: 'Departamentos',
        description: 'Visão do gestor por departamento',
        icon: Building2,
        requiredPermission: 'canViewAllCostCenters' as const,
      },
    ],
  },
];

export const ModuleSidebar = () => {
  const location = useLocation();
  const { jappay, japfinance, isLoading } = useModulePermissionsForSidebar();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const getActiveModule = () => {
    if (location.pathname === '/') return null;
    if (location.pathname.startsWith('/jappay')) return 'jappay';
    if (location.pathname.startsWith('/cost-centers')) return 'cost-centers';
    return null;
  };

  const activeModule = getActiveModule();

  // Filtrar módulos baseado em permissões
  // Mostrar módulos mesmo durante o loading inicial (será filtrado quando permissões carregarem)
  const filteredModules = MODULES.filter((module) => {
    // Se ainda está carregando, mostrar todos temporariamente (será re-filtrado depois)
    if (isLoading) {
      return true;
    }
        // Se o módulo requer permissão específica, verificar
        if (module.requiredPermission) {
          // Para rotas do JAPPay, usar permissões do jappay
          if (module.id === 'jappay') {
            return jappay.hasPermission(module.requiredPermission);
          }
          // Para rotas de cost-centers, usar permissões do japfinance
          if (module.id === 'cost-centers') {
            return japfinance?.canViewAllCostCenters || false;
          }
          return jappay.hasPermission(module.requiredPermission);
        }
        
        // Se não tem permissão específica, verificar acesso geral ao módulo
        if (module.id === 'jappay') {
          const result = jappay.canAccessModule();
          console.log(`[ModuleSidebar] Módulo ${module.id} (jappay) - canAccessModule: ${result}`, {
            jappayPermissions: jappay.permissions,
          });
          return result;
        }
        
        // Para cost-centers, verificar se pode ver todos os centros de custo (usando japfinance)
        if (module.id === 'cost-centers') {
          const result = japfinance?.canViewAllCostCenters || false;
          console.log(`[ModuleSidebar] Módulo ${module.id} (cost-centers) - canViewAllCostCenters: ${result}`, {
            japfinancePermissions: japfinance,
          });
          return result;
        }
        
        return true;
      });

  const currentModule = activeModule ? MODULES.find((m) => m.id === activeModule) : null;

  // Função para obter a primeira rota disponível de um módulo
  const getFirstAvailableRoute = (module: Module): string => {
    // Para o módulo jappay, retornar a primeira rota disponível
    if (module.id === 'jappay') {
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) return true;
        return jappay.hasPermission(route.requiredPermission);
      });
      return availableRoute?.to || '/jappay/requests';
    }
    // Para outros módulos, retornar a primeira rota ou a rota padrão
    if (module.routes.length > 0) {
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) return true;
        if (module.id === 'cost-centers') {
          return japfinance?.canViewAllCostCenters || false;
        }
        return jappay.hasPermission(route.requiredPermission);
      });
      return availableRoute?.to || module.routes[0].to;
    }
    return `/${module.id}`;
  };

  const SidebarContent = () => (
      <div className="flex h-full flex-col px-6 py-8">
        {/* Header Section */}
        <div className="space-y-3 pb-6 border-b border-neutral-200">
          <NavLink to="/" className="block group">
            <span className="inline-flex items-center rounded-full bg-japhub-gray-dark px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-white transition-opacity group-hover:opacity-90">
              JAPFINANCE
            </span>
          </NavLink>
          <div>
            <h1 className="font-sans text-2xl font-semibold text-japhub-black leading-tight mb-1">
              {currentModule ? currentModule.label : 'JAPFinance'}
            </h1>
            {currentModule && (
              <div className="flex items-center gap-1.5 text-xs text-japhub-gray-medium">
                <Home className="h-3 w-3" />
                <span>JAPFinance</span>
                <ChevronRight className="h-3 w-3" />
                <span className="font-medium text-japhub-black">{currentModule.label}</span>
              </div>
            )}
          </div>
          <p className="text-xs text-japhub-gray-medium leading-relaxed">
            Sistema integrado de pagamentos e fluxo de caixa inteligente.
          </p>
        </div>

        {/* Módulo Ativo - Destaque Visual */}
        {currentModule && (
          <div className="mt-6 mb-4 p-3 rounded-lg bg-info-50 border border-info-200">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-info-500 p-2 text-white">
                <currentModule.icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-info-700 mb-0.5">
                  Módulo Ativo
                </p>
                <p className="text-sm font-semibold text-japhub-black truncate">
                  {currentModule.label}
                </p>
              </div>
              <CheckCircle2 className="h-4 w-4 text-info-600 flex-shrink-0" />
            </div>
          </div>
        )}

        {activeModule ? (
          <nav className="flex-1 py-6 space-y-3">
            <div className="mb-4">
              <NavLink
                to="/"
                className="flex items-center gap-2 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors group"
              >
                <Home className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />
                Voltar para visão geral
              </NavLink>
            </div>
            <div className="mb-3">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-japhub-gray-medium px-1">
                Navegação do Módulo
              </p>
            </div>
            {MODULES.find((m) => m.id === activeModule)
              ?.routes.filter((item) => {
                // Filtrar rotas baseado em permissões
                if (item.requiredPermission) {
                  // Todas as rotas do JAPPay usam permissões do jappay
                  if (activeModule === 'jappay') {
                    return jappay.hasPermission(item.requiredPermission);
                  }
                  // Rotas de cost-centers usam permissões do japfinance
                  if (activeModule === 'cost-centers') {
                    return japfinance?.canViewAllCostCenters || false;
                  }
                  return jappay.hasPermission(item.requiredPermission);
                }
                return true;
              })
              .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === `/${activeModule}`}
                className={({ isActive }) =>
                  clsx(
                    'group relative block w-full rounded-lg border-2 transition-all duration-200',
                    'hover:shadow-md hover:-translate-y-0.5',
                    isActive
                      ? 'border-info-500 bg-info-500 text-white shadow-lg'
                      : 'border-neutral-200 bg-white text-japhub-black hover:border-info-300 hover:bg-info-50',
                  )
                }
              >
                {({ isActive }) => (
                  <button
                    type="button"
                    className="w-full text-left p-4 flex items-center gap-3"
                  >
                    <div
                      className={clsx(
                        'rounded-lg p-2 transition-all duration-200 flex-shrink-0',
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-japhub-gray-light text-japhub-gray-dark group-hover:bg-info-100 group-hover:text-info-700',
                      )}
                    >
                      {React.createElement(item.icon, { className: "h-5 w-5", strokeWidth: isActive ? 2 : 1.5 })}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className={clsx(
                        'font-semibold text-sm transition-colors',
                        isActive ? 'text-white' : 'text-japhub-black group-hover:text-info-700'
                      )}>
                        {item.label}
                      </h2>
                      <p className={clsx(
                        'text-xs leading-relaxed mt-0.5 transition-colors',
                        isActive 
                          ? 'text-white/90' 
                          : 'text-japhub-gray-medium group-hover:text-japhub-gray-dark'
                      )}>
                        {item.description}
                      </p>
                    </div>
                    {isActive && (
                      <CheckCircle2 className="h-4 w-4 text-white flex-shrink-0" />
                    )}
                  </button>
                )}
              </NavLink>
            ))}
          </nav>
        ) : isLoading ? (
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
        ) : (
          <nav className="flex-1 py-6 space-y-3">
            <div className="mb-4">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-japhub-gray-medium px-1">
                Módulos Disponíveis
              </p>
              <p className="text-xs text-japhub-gray-medium mt-1 px-1">
                Selecione um módulo para começar
              </p>
            </div>
            {filteredModules.map((module) => (
              <NavLink
                key={module.id}
                to={getFirstAvailableRoute(module)}
                className={({ isActive }) =>
                  clsx(
                    'group relative block w-full rounded-lg border-2 transition-all duration-200',
                    'hover:shadow-md hover:-translate-y-0.5',
                    isActive
                      ? 'border-info-500 bg-info-500 text-white shadow-lg'
                      : 'border-neutral-200 bg-white text-japhub-black hover:border-info-300 hover:bg-info-50',
                  )
                }
              >
                {({ isActive }) => (
                  <button
                    type="button"
                    className="w-full text-left p-4 flex items-center gap-3"
                  >
                    <div
                      className={clsx(
                        'rounded-lg p-2 transition-all duration-200 flex-shrink-0',
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-japhub-gray-light text-japhub-gray-dark group-hover:bg-info-100 group-hover:text-info-700',
                      )}
                    >
                      {React.createElement(module.icon, { className: "h-5 w-5", strokeWidth: isActive ? 2 : 1.5 })}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className={clsx(
                        'font-semibold text-sm transition-colors',
                        isActive ? 'text-white' : 'text-japhub-black group-hover:text-info-700'
                      )}>
                        {module.label}
                      </h2>
                      <p className={clsx(
                        'text-xs leading-relaxed mt-0.5 transition-colors',
                        isActive 
                          ? 'text-white/90' 
                          : 'text-japhub-gray-medium group-hover:text-japhub-gray-dark'
                      )}>
                        {module.id === 'jappay' ? 'Módulo de pagamentos' : 'Área de centro de custo por gestor'}
                      </p>
                    </div>
                    {isActive && (
                      <CheckCircle2 className="h-4 w-4 text-white flex-shrink-0" />
                    )}
                  </button>
                )}
              </NavLink>
            ))}
          </nav>
        )}

        {/* Outros Módulos Disponíveis - Quando dentro de um módulo */}
        {activeModule && filteredModules.length > 1 && (
          <div className="mt-6 mb-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-japhub-gray-medium px-1">
              Outros Módulos
            </p>
            {filteredModules
              .filter((m) => m.id !== activeModule)
              .map((module) => (
                <NavLink
                  key={module.id}
                  to={getFirstAvailableRoute(module)}
                  className="group block rounded-lg border border-neutral-200 bg-white p-3 transition-all duration-200 hover:border-info-300 hover:bg-info-50 hover:shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-japhub-gray-light p-1.5 text-japhub-gray-dark group-hover:bg-info-100 group-hover:text-info-700 transition-colors">
                      <module.icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-japhub-black truncate">{module.label}</p>
                    </div>
                    <ChevronRight className="h-3.5 w-3.5 text-japhub-gray-medium group-hover:text-info-600 transition-colors" />
                  </div>
                </NavLink>
              ))}
          </div>
        )}

        <div className="pt-6 border-t border-neutral-200">
          <div className="rounded-xl border border-neutral-200 bg-gradient-to-br from-white to-neutral-50/50 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-info-600" />
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-japhub-gray-medium">
                Benefícios do fluxo
              </p>
            </div>
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} />
                <span className="text-japhub-gray-dark leading-relaxed">Centralização em um único sistema</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} />
                <span className="text-japhub-gray-dark leading-relaxed">Validação orçamentária e compliance integrados</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} />
                <span className="text-japhub-gray-dark leading-relaxed">Indicadores em tempo real e dashboards</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-success-600 mt-0.5 flex-shrink-0" strokeWidth={2} />
                <span className="text-japhub-gray-dark leading-relaxed">Transparência e governança financeira</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-white border border-neutral-200 shadow-md hover:shadow-lg transition-all"
        aria-label="Toggle menu"
      >
        {isMobileOpen ? (
          <X className="h-5 w-5 text-japhub-black" />
        ) : (
          <Menu className="h-5 w-5 text-japhub-black" />
        )}
      </button>

      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={clsx(
          'w-80 shrink-0 border-r border-neutral-200 bg-gradient-to-b from-white via-white to-japhub-gray-light/40',
          'fixed lg:static inset-y-0 left-0 z-40',
          'transform transition-transform duration-300 ease-in-out',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <SidebarContent />
      </aside>
    </>
  );
};

