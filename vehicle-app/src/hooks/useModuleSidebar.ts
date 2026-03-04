import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

export interface Module {
  id: string;
  label: string;
  enabled: boolean; // false = "Em breve"
  routes: Array<{
    to: string;
    label: string;
    description: string;
    hasAccess?: boolean;
  }>;
  hasAccess?: boolean;
}

const MODULES: Module[] = [
  {
    id: 'japfleet',
    label: 'JapFleet',
    enabled: true,
    hasAccess: true,
    routes: [
      { to: '/japfleet', label: 'Resumo', description: 'Visão geral da frota e manutenções', hasAccess: true },
      { to: '/japfleet/fleet', label: 'Frota de Veículos', description: 'Gerenciar caminhões e status', hasAccess: true },
      { to: '/japfleet/maintenance', label: 'Manutenções', description: 'Controle e histórico de manutenção', hasAccess: true },
      { to: '/japfleet/preventive', label: 'Próximas revisões', description: 'Planos preventivos e alertas', hasAccess: true },
      { to: '/japfleet/fuel', label: 'Combustível', description: 'Abastecimentos e Veloe Go', hasAccess: true },
      { to: '/japfleet/map', label: 'Mapa', description: 'Localização dos veículos', hasAccess: true },
      { to: '/japfleet/checklist', label: 'Checklist', description: 'Inspeções e verificações', hasAccess: true },
      { to: '/japfleet/reports', label: 'Relatórios', description: 'Financeiros e custos da frota', hasAccess: true },
    ],
  },
  {
    id: 'japdistribution',
    label: 'JapDistribution',
    enabled: false,
    hasAccess: false,
    routes: [{ to: '/japdistribution', label: 'Em breve', description: 'Módulo em desenvolvimento', hasAccess: false }],
  },
  {
    id: 'japdock',
    label: 'JapDock',
    enabled: false,
    hasAccess: false,
    routes: [{ to: '/japdock', label: 'Em breve', description: 'Módulo em desenvolvimento', hasAccess: false }],
  },
  {
    id: 'japload',
    label: 'JapLoad',
    enabled: false,
    hasAccess: false,
    routes: [{ to: '/japload', label: 'Em breve', description: 'Módulo em desenvolvimento', hasAccess: false }],
  },
];

export const useModuleSidebar = () => {
  const location = useLocation();

  const getActiveModule = (): string | null => {
    if (location.pathname.startsWith('/japfleet')) return 'japfleet';
    if (location.pathname.startsWith('/japdistribution')) return 'japdistribution';
    if (location.pathname.startsWith('/japdock')) return 'japdock';
    if (location.pathname.startsWith('/japload')) return 'japload';
    return null;
  };

  const activeModule = getActiveModule();

  const filteredModules = useMemo(() => MODULES, []);

  const currentModule = activeModule ? MODULES.find((m) => m.id === activeModule) ?? null : null;

  const getFirstAvailableRoute = (module: Module): string => {
    return module.routes[0]?.to ?? `/${module.id}`;
  };

  const filteredRoutes = useMemo(() => {
    if (!currentModule) return [];
    return currentModule.routes.map((r) => ({ ...r, hasAccess: r.hasAccess !== false }));
  }, [currentModule]);

  const getModuleRoutes = (module: Module) =>
    module.routes.map((r) => ({ ...r, hasAccess: r.hasAccess !== false }));

  return {
    activeModule,
    currentModule,
    filteredModules,
    filteredRoutes,
    getFirstAvailableRoute,
    getModuleRoutes,
    isLoading: false,
  };
};
