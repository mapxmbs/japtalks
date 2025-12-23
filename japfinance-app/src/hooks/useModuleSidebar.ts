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
        to: '/jappay/requests',
        label: 'Solicitações',
        description: 'Fluxo digitalizado de requisições',
        requiredPermission: 'canAccess',
      },
      {
        to: '/jappay/compliance',
        label: 'Compliance',
        description: 'Checklist manual e logs',
        requiredPermission: 'canApprove',
      },
      {
        to: '/jappay/scheduling',
        label: 'Programação de Pagamentos',
        description: 'Execução e comprovantes',
        requiredPermission: 'canExecutePayments',
      },
      {
        to: '/jappay/card-expenses',
        label: 'Despesas de Cartão',
        description: 'Compras no cartão (não contabilizam em contas a pagar)',
        requiredPermission: 'canAccess',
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
    if (location.pathname.startsWith('/jappay')) return 'jappay';
    if (location.pathname.startsWith('/cost-centers')) return 'cost-centers';
    return null;
  };

  const activeModule = getActiveModule();

  // Filtrar módulos baseado em permissões
  const filteredModules = useMemo(() => {
    if (isLoading) return MODULES;

    return MODULES.filter((module) => {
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
  }, [isLoading, jappay, japfinance]);

  const currentModule = activeModule ? MODULES.find((m) => m.id === activeModule) : null;

  // Função para obter a primeira rota disponível de um módulo
  const getFirstAvailableRoute = (module: Module): string => {
    if (module.id === 'jappay') {
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) return true;
        return jappay.hasPermission(route.requiredPermission as any);
      });
      return availableRoute?.to || '/jappay/requests';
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

