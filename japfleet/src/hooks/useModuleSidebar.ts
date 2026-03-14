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
  '/japfleet': 'canViewDashboard',
  '/japfleet/fleet': 'canViewFleet',
  '/japfleet/maintenance': 'canViewMaintenance',
  '/japfleet/preventive': 'canViewAlerts',
  '/japfleet/fuel': 'canViewFuel',
  '/japfleet/map': 'canAccessMap',
  '/japfleet/checklist': 'canAccessChecklist',
  '/japfleet/reports': 'canViewReports',
  '/japfleet/routes': 'canViewRoutes',
  '/japfleet/tyres': 'canViewTyres',
  '/japfleet/fuel-audit': 'canViewAudit',
  '/japfleet/permissions': 'canManageSettings',
};

export const BASE_JAPFLEET_ROUTES: Module['routes'] = [
  { to: '/japfleet', label: 'Resumo', description: 'Visão geral da frota e manutenções' },
  { to: '/japfleet/fleet', label: 'Frota de Veículos', description: 'Gerenciar caminhões e status' },
  { to: '/japfleet/maintenance', label: 'Manutenções', description: 'Controle e histórico de manutenção' },
  { to: '/japfleet/preventive', label: 'Alertas', description: 'Alertas e planos preventivos' },
  { to: '/japfleet/fuel', label: 'Combustível', description: 'Abastecimentos e Veloe Go' },
  { to: '/japfleet/fuel-audit', label: 'Auditoria', description: 'Investigação de anomalias de combustível' },
  { to: '/japfleet/map', label: 'Mapa', description: 'Localização dos veículos' },
  { to: '/japfleet/checklist', label: 'Checklist', description: 'Inspeções e verificações' },
  { to: '/japfleet/routes', label: 'Rotas', description: 'Gestão de rotas e entregas' },
  { to: '/japfleet/tyres', label: 'Pneus', description: 'Controle do ciclo de vida dos pneus' },
  { to: '/japfleet/reports', label: 'Relatórios', description: 'Financeiros e custos da frota' },
  { to: '/japfleet/permissions', label: 'Permissões', description: 'Gerenciar acessos da equipe' },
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
    id: 'japfleet',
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
    if (location.pathname.startsWith('/japfleet')) return 'japfleet';
    if (location.pathname.startsWith('/japdistribution')) return 'japdistribution';
    if (location.pathname.startsWith('/japdock')) return 'japdock';
    if (location.pathname.startsWith('/japload')) return 'japload';
    return null;
  };

  const activeModule = getActiveModule();

  const filteredModules = useMemo(() => {
    if (!permissions) return MODULES;
    const MODULE_ACCESS_FLAGS: Record<string, keyof VehiclePermissionData> = {
      japdistribution: 'canAccessDistribution',
      japdock: 'canAccessDock',
      japload: 'canAccessLoad',
    };
    return MODULES.map((m) => {
      const flag = MODULE_ACCESS_FLAGS[m.id];
      if (!flag) return m;
      return { ...m, enabled: Boolean(permissions[flag]) };
    });
  }, [permissions]);

  const currentModule = activeModule ? MODULES.find((m) => m.id === activeModule) ?? null : null;

  const getFirstAvailableRoute = (module: Module): string => {
    return module.routes[0]?.to ?? `/${module.id}`;
  };

  const filteredRoutes = useMemo(() => {
    if (!currentModule) return [];
    const withPerms = applyPermissions(currentModule.routes, permissions);
    // Filter out routes with no access unless we're still loading (show all while loading)
    return permsLoading ? withPerms : withPerms.filter((r) => r.hasAccess !== false);
  }, [currentModule, permissions, permsLoading]);

  const getModuleRoutes = (module: Module) => {
    const withPerms = applyPermissions(module.routes, permissions);
    return permsLoading ? withPerms : withPerms.filter((r) => r.hasAccess !== false);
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
