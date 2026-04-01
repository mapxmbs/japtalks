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
    label: 'JAPBudget',
    routes: [
      {
        to: '/cost-centers',
        label: 'Dashboard',
        description: 'Orçado vs. realizado e saúde orçamentária',
      },
      {
        to: '/cost-centers/departments',
        label: 'Departamentos',
        description: 'Visão por departamento e centro de custo',
      },
      {
        to: '/cost-centers/lines',
        label: 'Orçado vs. Item',
        description: 'Detalhe por item, mês a mês',
      },
      {
        to: '/cost-centers/top-suppliers',
        label: 'Top Fornecedores',
        description: 'Ranking por volume realizado',
      },
      {
        to: '/cost-centers/top-items',
        label: 'Top Itens',
        description: 'Itens com maior consumo e desvio',
      },
      {
        to: '/cost-centers/payments',
        label: 'Pagamentos',
        description: 'Lançamentos JAPPay do centro de custo',
      },
      {
        to: '/cost-centers/alerts',
        label: 'Alertas',
        description: 'Estouro, sem orçamento, saldo inativo',
      },
      {
        to: '/cost-centers/import',
        label: 'Importar Orçamento',
        description: 'Upload da planilha Excel',
      },
    ],
  },
  {
    id: 'japreceive',
    label: 'JAPReceive',
    routes: [
      { to: '/japreceive?section=dashboard', label: 'Dashboard', description: 'Visão geral de cobrança e desempenho.', requiredPermission: 'canAccessJapReceiveDashboard' },
      { to: '/japreceive?section=titulos', label: 'Títulos', description: 'Gestão dos títulos e status atuais.', requiredPermission: 'canAccessJapReceiveTitulos' },
      { to: '/japreceive?section=collection', label: 'Cobrança Admin', description: 'Painel administrativo de cobrança.', requiredPermission: 'canAccessJapReceive' },
      { to: '/japreceive?section=recebiveis', label: 'Recebíveis', description: 'Acompanhamento de recebíveis.', requiredPermission: 'canAccessJapReceiveRecebiveis' },
      { to: '/japreceive?section=conciliacao', label: 'Conciliação', description: 'Conciliação financeira e bancária.', requiredPermission: 'canAccessJapReceiveConciliacao' },
      { to: '/japreceive?section=baixas', label: 'Baixas', description: 'Baixas manuais e automáticas.', requiredPermission: 'canAccessJapReceiveBaixas' },
      { to: '/japreceive?section=serasa', label: 'Serasa', description: 'Consulta e tratamento de risco.', requiredPermission: 'canAccessJapReceiveSerasa' },
      { to: '/japreceive?section=juridico', label: 'Jurídico', description: 'Casos e encaminhamentos jurídicos.', requiredPermission: 'canAccessJapReceiveJuridico' },
      { to: '/japreceive?section=auditoria', label: 'Auditoria', description: 'Trilhas e conferências de processo.', requiredPermission: 'canAccessJapReceiveAuditoria' },
    ],
  },
  {
    id: 'japdaily',
    label: 'JapDaily',
    routes: [
      { to: '/japdaily?section=executive', label: 'Visão executiva', description: 'Painel COO — 11 áreas, score e alertas.', requiredPermission: 'canAccessJapDailyExecutive' },
      { to: '/japdaily?section=team', label: 'Meu time', description: 'Gestor: score e tarefas do time.', requiredPermission: 'canAccessJapDailyTeam' },
      { to: '/japdaily?section=my-day', label: 'Meu dia', description: 'Colaborador: prioridades e score pessoal.' },
      { to: '/japdaily?section=tasks', label: 'Tarefas', description: 'Lista e fluxo de status (MVP).' },
      { to: '/japdaily?section=meetings', label: 'JapMeeting', description: 'Reuniões, transcrição e atas.', requiredPermission: 'canAccessJapDailyMeetings' },
      { to: '/japdaily?section=board', label: 'Área de diretoria', description: 'Deliberações e votações restritas.', requiredPermission: 'canAccessJapDailyBoard' },
      { to: '/japdaily?section=alerts', label: 'Alertas', description: 'Central de alertas e silenciamentos (gestor/COO).' },
    ],
  },
];

export const useModuleSidebar = () => {
  const location = useLocation();
  const { jappay, japfinance, japreceive, japdaily, isLoading } = useModulePermissionsForSidebar();

  const getActiveModule = () => {
    if (location.pathname === '/') return null;
    if (location.pathname.startsWith('/jappay') || location.pathname === '/dashboard') return 'jappay';
    if (location.pathname.startsWith('/cost-centers')) return 'cost-centers';
    if (location.pathname.startsWith('/japreceive')) return 'japreceive';
    if (location.pathname.startsWith('/japdaily')) return 'japdaily';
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

      // Para cost-centers, verificar apenas canAccess (ou é admin)
      // A verificação de departmentIds será feita ao listar departamentos/centros de custo
      if (module.id === 'cost-centers') {
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        hasAccess = japfinance?.canAccess || isAdmin;
      } else if (module.requiredPermission) {
        // Para outros módulos com requiredPermission
        if (module.id === 'jappay') {
          hasAccess = jappay.hasPermission(module.requiredPermission as any);
        } else {
          hasAccess = jappay.hasPermission(module.requiredPermission as any);
        }
      } else if (module.id === 'japreceive') {
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        hasAccess = isAdmin || (japreceive?.canAccess ?? false);
      } else if (module.id === 'japdaily') {
        const user = getUser();
        const isAdmin = user?.role === 'admin';
        hasAccess = isAdmin || (japdaily?.canAccess ?? false);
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
            // Para rotas, verificar apenas canAccess (ou é admin)
            // A verificação de departmentIds será feita ao listar departamentos/centros de custo
            routeHasAccess = japfinance?.canAccess || isAdmin;
          } else if (module.id === 'japreceive') {
            const user = getUser();
            const isAdmin = user?.role === 'admin';
            routeHasAccess = isAdmin || ((japreceive as any)?.[route.requiredPermission] ?? false);
          } else if (module.id === 'japdaily') {
            const user = getUser();
            const isAdmin = user?.role === 'admin';
            if (!route.requiredPermission) {
              routeHasAccess = isAdmin || (japdaily?.canAccess ?? false);
            } else {
              routeHasAccess = isAdmin || ((japdaily as any)?.[route.requiredPermission] ?? false);
            }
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
  }, [isLoading, jappay, japfinance, japreceive, japdaily]);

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
      const user = getUser();
      const isAdmin = user?.role === 'admin';
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) return true;
        return isAdmin || ((japreceive as any)?.[route.requiredPermission] ?? false);
      });
      return availableRoute?.to || '/japreceive';
    }

    if (module.id === 'japdaily') {
      const user = getUser();
      const isAdmin = user?.role === 'admin';
      const availableRoute = module.routes.find((route) => {
        if (!route.requiredPermission) {
          return isAdmin || (japdaily?.canAccess ?? false);
        }
        return isAdmin || ((japdaily as any)?.[route.requiredPermission] ?? false);
      });
      return availableRoute?.to || '/japdaily';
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
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          hasAccess = (japfinance?.canAccess && 
                      japfinance.departmentIds && 
                      japfinance.departmentIds.length > 0) || isAdmin;
        } else if (activeModule === 'japreceive') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          hasAccess = isAdmin || ((japreceive as any)?.[route.requiredPermission] ?? false);
        } else if (activeModule === 'japdaily') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          if (!route.requiredPermission) {
            hasAccess = isAdmin || (japdaily?.canAccess ?? false);
          } else {
            hasAccess = isAdmin || ((japdaily as any)?.[route.requiredPermission] ?? false);
          }
        } else {
          hasAccess = jappay.hasPermission(route.requiredPermission as any);
        }
      }

      return { ...route, hasAccess };
    });
  }, [currentModule, activeModule, jappay, japfinance, japreceive, japdaily]);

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
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          hasAccess = (japfinance?.canAccess && 
                      japfinance.departmentIds && 
                      japfinance.departmentIds.length > 0) || isAdmin;
        } else if (module.id === 'japreceive') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          hasAccess = isAdmin || ((japreceive as any)?.[route.requiredPermission] ?? false);
        } else if (module.id === 'japdaily') {
          const user = getUser();
          const isAdmin = user?.role === 'admin';
          if (!route.requiredPermission) {
            hasAccess = isAdmin || (japdaily?.canAccess ?? false);
          } else {
            hasAccess = isAdmin || ((japdaily as any)?.[route.requiredPermission] ?? false);
          }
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
    japreceive,
    japdaily,
  };
};

