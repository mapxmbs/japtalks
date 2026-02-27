import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useModulePermissionsForSidebar } from './useModulePermissionsForSidebar';
import { getUser } from '@japhub/shared';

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
      {
        to: '/jappay/subscriptions',
        label: 'Gestão de Assinaturas',
        description: 'Gerenciar assinaturas recorrentes por cartão',
        requiredPermission: 'canAccessSubscriptions',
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
  {
    id: 'japreceive',
    label: 'JAPReceive',
    routes: [
      { to: '/japreceive/admin', label: 'Administração', description: 'Painel do administrador de cobrança', requiredPermission: undefined },
      { to: '/japreceive/user', label: 'Área do usuário', description: 'Metas, regras e cobrança do cobrador', requiredPermission: undefined },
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
    if (location.pathname.startsWith('/japreceive')) return 'japreceive';
    return null;
  };

  const activeModule = getActiveModule();

  // Marcar módulos com informações de acesso
  // Sempre mostrar todos os módulos disponíveis (não filtrar baseado no módulo ativo)
  const filteredModules = useMemo(() => {
    if (isLoading) {
      return MODULES.map(m => ({ ...m, hasAccess: false }));
    }

    return MODULES.map((module) => {
      let hasAccess = false;

      if (module.id === 'cost-centers') {
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        hasAccess = japfinance?.canAccess || isAdmin;
      } else if (module.id === 'japreceive') {
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        // Acesso ao módulo JAPReceive só com Admin ou Cobrador (não por permissões de rota isoladas)
        hasAccess = isAdmin || (japfinance?.canAccessJapReceive ?? false) || (japfinance?.canAccessJapReceiveAdmin ?? false);
      } else if (module.requiredPermission) {
        // Para outros módulos com requiredPermission
        if (module.id === 'jappay') {
          hasAccess = jappay.hasPermission(module.requiredPermission as any);
        } else {
          hasAccess = jappay.hasPermission(module.requiredPermission as any);
        }
      } else {
        // Para módulos sem requiredPermission (como jappay)
        if (module.id === 'jappay') {
          hasAccess = jappay.canAccessModule();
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
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          routeHasAccess = japfinance?.canAccess || isAdmin;
        } else if (module.id === 'japreceive') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          const canAccessAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
          routeHasAccess = route.to === '/japreceive/admin' ? canAccessAdmin : ((japfinance?.canAccessJapReceive ?? false) || isAdmin);
        } else {
          routeHasAccess = jappay.hasPermission(route.requiredPermission as any);
        }
        }

        return { ...route, hasAccess: routeHasAccess };
      });

      return { ...module, hasAccess, routes: routesWithAccess };
    }).filter((module) => {
      // Filtrar apenas módulos sem acesso (não baseado no módulo ativo)
      return module.hasAccess;
    });
  }, [isLoading, jappay, japfinance]);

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
    if (module.id === 'japreceive') {
      return '/japreceive';
    }
    if (module.routes.length > 0) {
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) return true;
        if (module.id === 'cost-centers') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          // Para rotas, verificar apenas canAccess (ou é admin)
          return japfinance?.canAccess || isAdmin;
        }
        return jappay.hasPermission(route.requiredPermission as any);
      });
      return availableRoute?.to || module.routes[0].to;
    }
    return `/${module.id}`;
  };

  // Retornar rotas do módulo ativo com acesso. JAPReceive: admin vê ambas (Administração + Área do usuário); cobrador vê só Área do usuário (direto para /me)
  const filteredRoutes = useMemo(() => {
    if (!currentModule) return [];

    if (currentModule.id === 'japreceive') {
      const user = getUser();
      const isAdmin = user?.role === 'admin';
      const canAccess = japfinance?.canAccessJapReceive ?? false;
      const hasModuleAccess = canAccess || isAdmin;
      if (!hasModuleAccess) return [];
      const canAccessAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
      const routes: { to: string; label: string; description?: string; requiredPermission?: string; hasAccess: boolean }[] = [];
      if (canAccessAdmin) {
        const adminRoute = currentModule.routes.find((r) => r.to === '/japreceive/admin');
        if (adminRoute) routes.push({ ...adminRoute, hasAccess: true });
      }
      if (canAccess) {
        const userRoute = currentModule.routes.find((r) => r.to === '/japreceive/user');
        if (userRoute) {
          routes.push({
            ...userRoute,
            to: canAccessAdmin ? '/japreceive/user' : '/japreceive/user/me',
            hasAccess: true,
          });
        }
      }
      return routes;
    }

    return currentModule.routes.map((route) => {
      let hasAccess = false;

      if (!route.requiredPermission) {
        hasAccess = true;
      } else {
        if (activeModule === 'jappay') {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        } else if (activeModule === 'cost-centers') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          hasAccess = (japfinance?.canAccess && 
                      japfinance.departmentIds && 
                      japfinance.departmentIds.length > 0) || isAdmin;
        } else {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        }
      }

      return { ...route, hasAccess };
    });
  }, [currentModule, activeModule, jappay, japfinance]);

  // Função para obter rotas de um módulo. JAPReceive: admin vê ambas; cobrador vê só Área do usuário (link para /me)
  const getModuleRoutes = (module: Module) => {
    if (module.id === 'japreceive') {
      const user = getUser();
      const isAdmin = user?.role === 'admin';
      const canAccess = japfinance?.canAccessJapReceive ?? false;
      const hasModuleAccess = canAccess || isAdmin;
      if (!hasModuleAccess) return [];
      const canAccessAdmin = (japfinance?.canAccessJapReceiveAdmin ?? false) || isAdmin;
      const routes: { to: string; label: string; description?: string; requiredPermission?: string; hasAccess: boolean }[] = [];
      if (canAccessAdmin) {
        const adminRoute = module.routes.find((r) => r.to === '/japreceive/admin');
        if (adminRoute) routes.push({ ...adminRoute, hasAccess: true });
      }
      if (canAccess) {
        const userRoute = module.routes.find((r) => r.to === '/japreceive/user');
        if (userRoute) {
          routes.push({
            ...userRoute,
            to: canAccessAdmin ? '/japreceive/user' : '/japreceive/user/me',
            hasAccess: true,
          });
        }
      }
      return routes;
    }

    return module.routes.map((route) => {
      let hasAccess = false;

      if (!route.requiredPermission) {
        hasAccess = true;
      } else {
        if (module.id === 'jappay') {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        } else if (module.id === 'cost-centers') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          hasAccess = (japfinance?.canAccess && 
                      japfinance.departmentIds && 
                      japfinance.departmentIds.length > 0) || isAdmin;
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

