import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useVehiclePermissions, type VehiclePermissionData } from './useVehiclePermissions';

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

/** Map each JapFleet route to the permission flag that controls access */
export const ROUTE_PERMISSION_MAP: Record<string, keyof VehiclePermissionData | null> = {
  '/japlog': 'canViewDashboard',
  '/japlog/fleet': 'canViewFleet',
  '/japlog/maintenance': 'canViewMaintenance',
  '/japlog/preventive': 'canViewAlerts',
  '/japlog/fuel': 'canViewFuel',
  '/japlog/map': 'canAccessMap',
  '/japlog/checklist': 'canAccessChecklist',
  '/japlog/reports': 'canViewReports',
  '/japlog/routes': 'canViewRoutes',
  '/japlog/tyres': 'canViewTyres',
  '/japlog/fuel-audit': 'canViewAudit',
  '/japlog/permissions': 'canManageSettings',
};

export const BASE_JAPFLEET_ROUTES: Module['routes'] = [
  { to: '/japlog', label: 'Resumo', description: 'Visão geral da frota e manutenções' },
  { to: '/japlog/fleet', label: 'Frota de Veículos', description: 'Gerenciar caminhões e status' },
  { to: '/japlog/maintenance', label: 'Manutenções', description: 'Controle e histórico de manutenção' },
  { to: '/japlog/preventive', label: 'Alertas', description: 'Alertas e planos preventivos' },
  { to: '/japlog/fuel', label: 'Combustível', description: 'Abastecimentos e Veloe Go' },
  { to: '/japlog/fuel-audit', label: 'Auditoria', description: 'Investigação de anomalias de combustível' },
  { to: '/japlog/map', label: 'Mapa', description: 'Localização dos veículos' },
  { to: '/japlog/checklist', label: 'Checklist', description: 'Inspeções e verificações' },
  { to: '/japlog/routes', label: 'Rotas', description: 'Gestão de rotas e entregas' },
  { to: '/japlog/tyres', label: 'Pneus', description: 'Controle do ciclo de vida dos pneus' },
  { to: '/japlog/reports', label: 'Relatórios', description: 'Financeiros e custos da frota' },
  { to: '/japlog/permissions', label: 'Permissões', description: 'Gerenciar acessos da equipe' },
];

function applyPermissions(
  routes: Module['routes'],
  perms: VehiclePermissionData | null,
): Module['routes'] {
  if (!perms) return routes.map((r) => ({ ...r, hasAccess: true }));
  return routes.map((r) => {
    const flagKey = ROUTE_PERMISSION_MAP[r.to];
    if (flagKey === null || flagKey === undefined) return { ...r, hasAccess: true };
    return { ...r, hasAccess: Boolean(perms[flagKey]) };
  });
}

const MODULES: Module[] = [
  {
    id: 'japlog',
    label: 'JapFleet',
    enabled: true,
    hasAccess: true,
    routes: BASE_JAPFLEET_ROUTES,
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

interface UseModuleSidebarOptions {
  userId?: string;
  userRole?: string;
}

export const useModuleSidebar = (opts: UseModuleSidebarOptions = {}) => {
  const location = useLocation();
  const { permissions, loading: permsLoading } = useVehiclePermissions(opts.userId, opts.userRole);

  const getActiveModule = (): string | null => {
    if (location.pathname.startsWith('/japlog')) return 'japlog';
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
    if (permsLoading) return [];
    const withPerms = applyPermissions(currentModule.routes, permissions);
    return withPerms.filter((r) => r.hasAccess !== false);
  }, [currentModule, permissions, permsLoading]);

  const getModuleRoutes = (module: Module) => {
    if (permsLoading) return [];
    const withPerms = applyPermissions(module.routes, permissions);
    return withPerms.filter((r) => r.hasAccess !== false);
  };

  return {
    activeModule,
    currentModule,
    filteredModules,
    filteredRoutes,
    getFirstAvailableRoute,
    getModuleRoutes,
    isLoading: permsLoading,
  };
};
