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
  }>;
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

  // Filtrar módulos baseado em permissões
  // Quando estiver dentro de um módulo, não mostrar o outro (para não aparecer dropdown)
  const filteredModules = useMemo(() => {
    if (isLoading) return MODULES;

    return MODULES.filter((module) => {
      // Se estiver dentro do módulo JAPPAY, não mostrar cost-centers
      if (activeModule === 'jappay' && module.id === 'cost-centers') {
        return false;
      }
      
      // Se estiver dentro do módulo cost-centers, não mostrar JAPPAY
      if (activeModule === 'cost-centers' && module.id === 'jappay') {
        return false;
      }

      if (module.requiredPermission) {
        if (module.id === 'jappay') {
          return jappay.hasPermission(module.requiredPermission as any);
        }
        if (module.id === 'cost-centers') {
          return japfinance?.canViewAllCostCenters || false;
        }
        return jappay.hasPermission(module.requiredPermission as any);
      }
      
      if (module.id === 'jappay') {
        return jappay.canAccessModule();
      }
      
      if (module.id === 'cost-centers') {
        return japfinance?.canViewAllCostCenters || false;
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

  // Filtrar rotas do módulo ativo baseado em permissões
  const filteredRoutes = useMemo(() => {
    if (!currentModule) return [];
    
    return currentModule.routes.filter((route) => {
      if (!route.requiredPermission) return true;
      
      if (activeModule === 'jappay') {
        return jappay.hasPermission(route.requiredPermission as any);
      }
      
      if (activeModule === 'cost-centers') {
        return japfinance?.canViewAllCostCenters || false;
      }
      
      return jappay.hasPermission(route.requiredPermission as any);
    });
  }, [currentModule, activeModule, jappay, japfinance]);

  // Função para obter rotas filtradas de um módulo específico
  const getModuleRoutes = (module: Module) => {
    return module.routes.filter((route) => {
      if (!route.requiredPermission) return true;
      
      if (module.id === 'jappay') {
        return jappay.hasPermission(route.requiredPermission as any);
      }
      
      if (module.id === 'cost-centers') {
        return japfinance?.canViewAllCostCenters || false;
      }
      
      return jappay.hasPermission(route.requiredPermission as any);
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

