import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useModulePermissionsForSidebar } from './useModulePermissionsForSidebar';

export interface Module {
  id: string;
  label: string;
  requiredPermission?: string;
  routes: Array<{
    to: string;
    label: string;
    description: string;
    requiredPermission?: string;
    hasAccess?: boolean; // Indica se o usuário tem acesso a esta rota
  }>;
  hasAccess?: boolean; // Indica se o usuário tem acesso a este módulo
}

const MODULES: Module[] = [
  {
    id: 'jappay',
    label: 'JAPPay',
    routes: [
      {
        to: '/jappay/dashboard',
        label: 'Dashboard',
        description: 'Visão geral e métricas financeiras',
        requiredPermission: 'canAccessDashboard',
      },
      {
        to: '/jappay/requests',
        label: 'Solicitações',
        description: 'Fluxo digitalizado de requisições',
        // SEM requiredPermission - sempre visível para todos
      },
      {
        to: '/jappay/compliance',
        label: 'Compliance',
        description: 'Checklist manual e logs',
        requiredPermission: 'canAccessCompliance',
      },
      {
        to: '/jappay/scheduling',
        label: 'Programação de Pagamentos',
        description: 'Execução e comprovantes',
        requiredPermission: 'canAccessScheduling',
      },
      {
        to: '/jappay/accounts-payable',
        label: 'Pendentes de Pagamento',
        description: 'Visualizar programação/dados e marcar como pago',
        requiredPermission: 'canAccessAccountsPayable',
      },
      {
        to: '/jappay/accounts-paid',
        label: 'Pagamentos Realizados',
        description: 'Visualizar pagamentos e inserir comprovantes',
        requiredPermission: 'canAccessAccountsPaid',
      },
      {
        to: '/jappay/card-expenses',
        label: 'Despesas de Cartão',
        description: 'Compras no cartão (não contabilizam em contas a pagar)',
        requiredPermission: 'canAccessCardExpenses',
      },
    ],
  },
  {
    id: 'cost-centers',
    label: 'Centro de Custo',
    routes: [
      {
        to: '/cost-centers',
        label: 'Departamentos',
        description: 'Visão do gestor por departamento',
        requiredPermission: 'canViewAllCostCenters',
      },
    ],
  },
];

export const useModuleSidebar = () => {
  const location = useLocation();
  const { jappay, japfinance, isLoading } = useModulePermissionsForSidebar();

  const getActiveModule = () => {
    if (location.pathname === '/') return null;
    if (location.pathname.startsWith('/jappay') || location.pathname === '/dashboard') return 'jappay';
    if (location.pathname.startsWith('/cost-centers')) return 'cost-centers';
    return null;
  };

  const activeModule = getActiveModule();

  // Marcar módulos com informações de acesso (não filtrar)
  // Quando estiver dentro de um módulo, não mostrar o outro (para não aparecer dropdown)
  const filteredModules = useMemo(() => {
    if (isLoading) {
      return MODULES.map(m => ({ ...m, hasAccess: false }));
    }

    return MODULES.map((module) => {
      // Se estiver dentro do módulo JAPPAY, não mostrar cost-centers
      if (activeModule === 'jappay' && module.id === 'cost-centers') {
        return { ...module, hasAccess: false };
      }
      
      // Se estiver dentro do módulo cost-centers, não mostrar JAPPAY
      if (activeModule === 'cost-centers' && module.id === 'jappay') {
        return { ...module, hasAccess: false };
      }

      let hasAccess = false;

      if (module.requiredPermission) {
        if (module.id === 'jappay') {
          hasAccess = jappay.hasPermission(module.requiredPermission as any);
        } else if (module.id === 'cost-centers') {
          hasAccess = japfinance?.canViewAllCostCenters || false;
        } else {
          hasAccess = jappay.hasPermission(module.requiredPermission as any);
        }
      } else {
        if (module.id === 'jappay') {
          hasAccess = jappay.canAccessModule();
        } else if (module.id === 'cost-centers') {
          hasAccess = japfinance?.canViewAllCostCenters || false;
        } else {
          hasAccess = true;
        }
      }

      // Marcar rotas com informações de acesso
      const routesWithAccess = module.routes.map((route) => {
        let routeHasAccess = false;

        if (!route.requiredPermission) {
          routeHasAccess = true;
        } else {
          if (module.id === 'jappay') {
            routeHasAccess = jappay.hasPermission(route.requiredPermission as any);
          } else if (module.id === 'cost-centers') {
            routeHasAccess = japfinance?.canViewAllCostCenters || false;
          } else {
            routeHasAccess = jappay.hasPermission(route.requiredPermission as any);
          }
        }

        return { ...route, hasAccess: routeHasAccess };
      });

      return { ...module, hasAccess, routes: routesWithAccess };
    }).filter((module) => {
      // Ainda filtrar quando estiver dentro de um módulo específico
      if (activeModule === 'jappay' && module.id === 'cost-centers') {
        return false;
      }
      if (activeModule === 'cost-centers' && module.id === 'jappay') {
        return false;
      }
      return true;
    });
  }, [isLoading, jappay, japfinance, activeModule]);

  const currentModule = activeModule ? MODULES.find((m) => m.id === activeModule) : null;

  // Função para obter a primeira rota disponível de um módulo
  const getFirstAvailableRoute = (module: Module): string => {
    if (module.id === 'jappay') {
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) return true;
        return jappay.hasPermission(route.requiredPermission as any);
      });
      return availableRoute?.to || '/jappay/dashboard';
    }
    
    if (module.routes.length > 0) {
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) return true;
        if (module.id === 'cost-centers') {
          return japfinance?.canViewAllCostCenters || false;
        }
        return jappay.hasPermission(route.requiredPermission as any);
      });
      return availableRoute?.to || module.routes[0].to;
    }
    return `/${module.id}`;
  };

  // Retornar todas as rotas do módulo ativo com informações de acesso (não filtrar)
  const filteredRoutes = useMemo(() => {
    if (!currentModule) return [];
    
    return currentModule.routes.map((route) => {
      let hasAccess = false;

      if (!route.requiredPermission) {
        hasAccess = true;
      } else {
        if (activeModule === 'jappay') {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        } else if (activeModule === 'cost-centers') {
          hasAccess = japfinance?.canViewAllCostCenters || false;
        } else {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        }
      }

      return { ...route, hasAccess };
    });
  }, [currentModule, activeModule, jappay, japfinance]);

  // Função para obter todas as rotas de um módulo específico com informações de acesso (não filtrar)
  const getModuleRoutes = (module: Module) => {
    return module.routes.map((route) => {
      let hasAccess = false;

      if (!route.requiredPermission) {
        hasAccess = true;
      } else {
        if (module.id === 'jappay') {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        } else if (module.id === 'cost-centers') {
          hasAccess = japfinance?.canViewAllCostCenters || false;
        } else {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        }
      }

      return { ...route, hasAccess };
    });
  };

  return {
    activeModule,
    currentModule,
    filteredModules,
    filteredRoutes,
    getFirstAvailableRoute,
    getModuleRoutes,
    isLoading,
    jappay,
    japfinance,
  };
};

