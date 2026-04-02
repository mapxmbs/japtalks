import { useMemo } from 'react';
import { getUser } from '@japhub/shared';
import { useJapDailyPermissions } from './useJapDailyPermissions';

export interface Module {
  id: string;
  label: string;
  requiredPermission?: string;
  routes: Array<{
    to: string;
    label: string;
    description: string;
    icon: string;
    requiredPermission?: string;
    hasAccess?: boolean;
  }>;
  hasAccess?: boolean;
}

const JAPDAILY_MODULE: Module = {
  id: 'japdaily',
  label: 'JapDaily',
  routes: [
    { to: '/?section=executive', label: 'Dashboard', description: 'Painel COO — 11 áreas, score e alertas.', icon: 'BarChart3', requiredPermission: 'canAccessJapDailyExecutive' },
    { to: '/?section=my-day', label: 'My Day', description: 'Colaborador: prioridades e score pessoal.', icon: 'Sun' },
    { to: '/?section=organizer', label: 'JAPOrganizer', description: 'Boards de tarefas por setor e equipe.', icon: 'LayoutDashboard' },
    { to: '/?section=team', label: 'JapTeam', description: 'Gestor: score e tarefas do time.', icon: 'Users', requiredPermission: 'canAccessJapDailyTeam' },
    { to: '/?section=board', label: 'JapBoard', description: 'Deliberações e votações restritas.', icon: 'Gavel', requiredPermission: 'canAccessJapDailyBoard' },
    { to: '/?section=meetings', label: 'JapMeeting', description: 'Reuniões, transcrição e atas.', icon: 'Mic', requiredPermission: 'canAccessJapDailyMeetings' },
    { to: '/?section=alerts', label: 'Alerts', description: 'Central de alertas e silenciamentos.', icon: 'Bell', requiredPermission: 'canAccessJapDailyTeam' },
    { to: '/?section=settings', label: 'Settings', description: 'Configurações pessoais e perfil.', icon: 'Settings' },
  ],
};

export function useJapDailySidebar() {
  const { japdaily, isLoading } = useJapDailyPermissions();

  const activeModule = 'japdaily';
  const currentModule = JAPDAILY_MODULE;

  const filteredModules = useMemo(() => {
    if (isLoading) {
      return [{ ...JAPDAILY_MODULE, hasAccess: false, routes: JAPDAILY_MODULE.routes.map((r) => ({ ...r, hasAccess: false })) }];
    }

    const user = getUser();
    const isAdmin = user?.role === 'admin';
    const moduleHasAccess = isAdmin || (japdaily?.canAccess ?? false);

    const routesWithAccess = JAPDAILY_MODULE.routes.map((route) => {
      let routeHasAccess = false;
      if (!route.requiredPermission) {
        routeHasAccess = isAdmin || (japdaily?.canAccess ?? false);
      } else {
        routeHasAccess = isAdmin || Boolean((japdaily as Record<string, boolean> | null)?.[route.requiredPermission]);
      }
      return { ...route, hasAccess: routeHasAccess };
    });

    const mod = { ...JAPDAILY_MODULE, hasAccess: moduleHasAccess, routes: routesWithAccess };
    return moduleHasAccess ? [mod] : [];
  }, [isLoading, japdaily]);

  const getModuleRoutes = (module: Module) => {
    if (module.id !== 'japdaily') return [];
    return module.routes.map((route) => {
      const user = getUser();
      const isAdmin = user?.role === 'admin';
      let hasAccess = false;
      if (!route.requiredPermission) {
        hasAccess = isAdmin || (japdaily?.canAccess ?? false);
      } else {
        hasAccess = isAdmin || Boolean((japdaily as Record<string, boolean> | null)?.[route.requiredPermission]);
      }
      return { ...route, hasAccess };
    });
  };

  return {
    activeModule,
    currentModule,
    filteredModules,
    getModuleRoutes,
    isLoading,
    japdaily,
  };
}
