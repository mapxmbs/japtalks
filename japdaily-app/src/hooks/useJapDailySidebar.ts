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
    requiredPermission?: string;
    hasAccess?: boolean;
  }>;
  hasAccess?: boolean;
}

const JAPDAILY_MODULE: Module = {
  id: 'japdaily',
  label: 'JapDaily',
  routes: [
    { to: '/?section=executive', label: 'Visão executiva', description: 'Painel COO — 11 áreas, score e alertas.', requiredPermission: 'canAccessJapDailyExecutive' },
    { to: '/?section=team', label: 'Meu time', description: 'Gestor: score e tarefas do time.', requiredPermission: 'canAccessJapDailyTeam' },
    { to: '/?section=my-day', label: 'Meu dia', description: 'Colaborador: prioridades e score pessoal.' },
    { to: '/?section=tasks', label: 'Tarefas', description: 'Lista e fluxo de status (MVP).' },
    { to: '/?section=meetings', label: 'JapMeeting', description: 'Reuniões, transcrição e atas.', requiredPermission: 'canAccessJapDailyMeetings' },
    { to: '/?section=board', label: 'Área de diretoria', description: 'Deliberações e votações restritas.', requiredPermission: 'canAccessJapDailyBoard' },
    { to: '/?section=alerts', label: 'Alertas', description: 'Central de alertas e silenciamentos (gestor/COO).' },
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
