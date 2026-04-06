import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getUser } from '@japhub/shared';
import { AccessDenied } from '../../../components/ui/AccessDenied';
import { LoadingView } from '../../../components/ui/LoadingView';
import { useJapDailyPermissions } from '../../../hooks/useJapDailyPermissions';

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
  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;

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

  const allowedRef = useRef(allowedSectionIds);
  allowedRef.current = allowedSectionIds;

  const [activeSection, setActiveSection] = useState<string | null>(null);

  const navigate = useCallback((section: string) => {
    setSearchParamsRef.current({ section }, { replace: true });
  }, []);

  useEffect(() => {
    if (isLoading) return;

    if (allowedSectionIds.length === 0) {
      setActiveSection(null);
      return;
    }

    if (sectionFromQuery && allowedSectionIds.includes(sectionFromQuery as SectionId)) {
      setActiveSection((prev) => (prev === sectionFromQuery ? prev : sectionFromQuery));
      return;
    }

    const prefer = allowedSectionIds.includes('executive')
      ? 'executive'
      : allowedSectionIds.includes('my-day')
        ? 'my-day'
        : allowedSectionIds[0];

    setActiveSection(prefer);
    navigate(prefer);
  }, [isLoading, allowedSectionIds, sectionFromQuery, navigate]);

  const hasAccessToCurrentSection = !!activeSection && allowedSectionIds.includes(activeSection as SectionId);

  const renderContent = () => {
    if (!activeSection) return null;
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
