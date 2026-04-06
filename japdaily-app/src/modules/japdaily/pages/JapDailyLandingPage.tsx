import { lazy, Suspense, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getUser } from '@japhub/shared';
import { AccessDenied } from '../../../components/ui/AccessDenied';
import { LoadingView } from '../../../components/ui/LoadingView';
import { useJapDailyPermissions } from '../../../hooks/useJapDailyPermissions';
import { warmJapDailySessionCache } from '../../../hooks/useJapDailyData';

const JapDailyExecutivePanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailyExecutivePanel })));
const JapDailyAreaDetailPanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailyAreaDetailPanel })));
const JapDailyTeamPanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailyTeamPanel })));
const JapDailyMyDayPanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailyMyDayPanel })));
const JapDailyMeetingsPanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailyMeetingsPanel })));
const JapDailyAlertsPanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailyAlertsPanel })));
const JapDailySettingsPanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailySettingsPanel })));
const JapDailyTasksPanel = lazy(() => import('../components/JapDailyPanels').then(m => ({ default: m.JapDailyTasksPanel })));
const RecurringTasksPanel = lazy(() =>
  import('../components/RecurringTasksPanel').then(m => ({ default: m.RecurringTasksPanel })),
);
const OrganizerPanel = lazy(() => import('../components/OrganizerPanel').then(m => ({ default: m.OrganizerPanel })));

const SECTION_ORDER = [
  'executive',
  'area-detail',
  'my-day',
  'tasks',
  'recurring-tasks',
  'organizer',
  'team',

  'meetings',
  'alerts',
  'settings',
] as const;

type SectionId = (typeof SECTION_ORDER)[number];

export function JapDailyLandingPage() {
  const { japdaily, isLoading } = useJapDailyPermissions();
  const user = getUser();
  const isAdmin = user?.role === 'admin';

  const [searchParams, setSearchParams] = useSearchParams();
  const sectionFromQuery = searchParams.get('section') ?? '';

  const allowedSectionIds = useMemo(() => {
    if (isAdmin) return SECTION_ORDER as unknown as SectionId[];
    if (!japdaily?.canAccess) return [] as SectionId[];
    const ids: SectionId[] = [];
    if (japdaily.canAccess) {
      ids.push('executive');
      ids.push('area-detail');
    }
    if (japdaily.canAccessJapDailyTeam) ids.push('team');
    ids.push('my-day');
    ids.push('tasks');
    ids.push('recurring-tasks');
    ids.push('organizer');
    ids.push('settings');
    if (japdaily.canAccessJapDailyTeam) ids.push('alerts');
    if (japdaily.canAccessJapDailyMeetings) ids.push('meetings');
    return ids;
  }, [japdaily?.canAccess, japdaily?.canAccessJapDailyExecutive, japdaily?.canAccessJapDailyTeam, japdaily?.canAccessJapDailyMeetings, isAdmin]);

  /** Fonte única de verdade: a URL. Evita painel “travado” em executive após setSearchParams (cliques na tabela/cards). */
  const activeSection = useMemo((): SectionId | null => {
    if (allowedSectionIds.length === 0) return null;
    if (sectionFromQuery && allowedSectionIds.includes(sectionFromQuery as SectionId)) {
      return sectionFromQuery as SectionId;
    }
    return null;
  }, [sectionFromQuery, allowedSectionIds]);

  useEffect(() => {
    if (isLoading) return;
    if (allowedSectionIds.length === 0) return;

    if (sectionFromQuery && allowedSectionIds.includes(sectionFromQuery as SectionId)) {
      return;
    }

    const prefer = allowedSectionIds.includes('executive')
      ? 'executive'
      : allowedSectionIds.includes('my-day')
        ? 'my-day'
        : allowedSectionIds[0];

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('section', prefer);
        if (prefer !== 'area-detail') next.delete('areaId');
        return next;
      },
      { replace: true },
    );
  }, [isLoading, allowedSectionIds, sectionFromQuery, setSearchParams]);

  /** Pré-carrega cache compartilhado entre abas (áreas, meu dia, dashboard se aplicável). */
  useEffect(() => {
    if (isLoading || !japdaily) return;
    warmJapDailySessionCache({
      canAccess: !!japdaily.canAccess,
      canAccessExecutive: !!japdaily.canAccessJapDailyExecutive,
    });
  }, [isLoading, japdaily]);

  const hasAccessToCurrentSection = !!activeSection && allowedSectionIds.includes(activeSection as SectionId);

  const renderContent = () => {
    if (!activeSection) {
      if (!isLoading && allowedSectionIds.length > 0) {
        return <LoadingView inline />;
      }
      return null;
    }
    if (!hasAccessToCurrentSection) {
      return <AccessDenied message="Sem permissão para esta seção." />;
    }
    switch (activeSection as SectionId) {
      case 'executive':
        return <JapDailyExecutivePanel />;
      case 'area-detail':
        return <JapDailyAreaDetailPanel />;
      case 'team':
        return <JapDailyTeamPanel />;
      case 'my-day':
        return <JapDailyMyDayPanel />;
      case 'tasks':
        return <JapDailyTasksPanel />;
      case 'recurring-tasks':
        return <RecurringTasksPanel />;
      case 'organizer':
        return <OrganizerPanel />;
      case 'meetings':
        return <JapDailyMeetingsPanel />;

      case 'alerts':
        return <JapDailyAlertsPanel />;
      case 'settings':
        return <JapDailySettingsPanel />;
      default:
        return <AccessDenied message="Seção inválida." />;
    }
  };

  if (!isLoading && allowedSectionIds.length === 0) {
    return <AccessDenied message="Sem permissão para acessar o JapDaily." />;
  }

  if (isLoading) {
    return <LoadingView inline />;
  }

  return <div className="min-w-0"><Suspense fallback={<LoadingView inline />}>{renderContent()}</Suspense></div>;
}
