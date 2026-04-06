import { useMemo, useCallback } from 'react';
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
  label: 'Navegação',
  routes: [
    { to: '/?section=executive', label: 'Dashboard', description: 'Indicadores do seu setor ou visão consolidada (gestores/diretoria).', icon: 'BarChart3' },
    { to: '/?section=my-day', label: 'Minhas listas', description: 'Delegações (atribuídos a mim / minhas atribuições) e listas locais.', icon: 'Sun' },
    { to: '/?section=tasks', label: 'Tarefas', description: 'Lista e Kanban das tarefas JapDaily por setor.', icon: 'ClipboardList' },
    {
      to: '/?section=recurring-tasks',
      label: 'Tarefas recorrentes',
      description: 'Regras de checklist que entram ao criar cards nas listas dos quadros.',
      icon: 'Repeat',
    },
    { to: '/?section=organizer', label: 'Quadros', description: 'Quadros de tarefas por setor e equipe.', icon: 'LayoutDashboard' },
    { to: '/?section=team', label: 'Time', description: 'Acompanhamento do time e aprovações.', icon: 'Users', requiredPermission: 'canAccessJapDailyTeam' },
    { to: '/?section=meetings', label: 'Reuniões', description: 'Reuniões, transcrição e atas.', icon: 'Mic', requiredPermission: 'canAccessJapDailyMeetings' },
    { to: '/?section=alerts', label: 'Alertas', description: 'Central de alertas e notificações.', icon: 'Bell', requiredPermission: 'canAccessJapDailyTeam' },
    { to: '/?section=settings', label: 'Configurações', description: 'Preferências e perfil.', icon: 'Settings' },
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

  const getModuleRoutes = useCallback((module: Module) => {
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
  }, [japdaily]);

  return {
    activeModule,
    currentModule,
    filteredModules,
    getModuleRoutes,
    isLoading,
    japdaily,
  };
}
