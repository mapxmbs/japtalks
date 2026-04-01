import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getUser } from '@japhub/shared';
import { AccessDenied } from '../../../components/ui/AccessDenied';
import { useModulePermissionsForSidebar } from '../../../hooks/useModulePermissionsForSidebar';
import {
  JapDailyExecutivePanel,
  JapDailyTeamPanel,
  JapDailyMyDayPanel,
  JapDailyTasksPanel,
  JapDailyMeetingsPanel,
  JapDailyBoardPanel,
  JapDailyAlertsPanel,
  JapDailyAreasReference,
} from '../components/JapDailyPanels';

const SECTION_ORDER = [
  'executive',
  'team',
  'my-day',
  'tasks',
  'meetings',
  'board',
  'alerts',
] as const;

type SectionId = (typeof SECTION_ORDER)[number];

/**
 * JapDaily + referências JapMeeting e Diretoria (documento Arquitetura Funcional v1.0).
 * Navegação por `?section=` — mesmo padrão do JAPReceive.
 */
export function JapDailyLandingPage() {
  const { japdaily, isLoading } = useModulePermissionsForSidebar();
  const user = getUser();
  const isAdmin = user?.role === 'admin';

  const [searchParams, setSearchParams] = useSearchParams();
  const sectionFromQuery = searchParams.get('section');

  const allowedSectionIds = useMemo(() => {
    if (isAdmin) return [...SECTION_ORDER];
    if (!japdaily?.canAccess) return [];
    const ids: SectionId[] = [];
    if (japdaily.canAccessJapDailyExecutive) ids.push('executive');
    if (japdaily.canAccessJapDailyTeam) ids.push('team');
    ids.push('my-day', 'tasks', 'alerts');
    if (japdaily.canAccessJapDailyMeetings) ids.push('meetings');
    if (japdaily.canAccessJapDailyBoard) ids.push('board');
    return ids;
  }, [japdaily, isAdmin]);

  const [activeSection, setActiveSection] = useState<string | null>(sectionFromQuery);

  useEffect(() => {
    if (sectionFromQuery) setActiveSection(sectionFromQuery);
  }, [sectionFromQuery]);

  useEffect(() => {
    if (isLoading) return;
    if (allowedSectionIds.length === 0) {
      setActiveSection(null);
      return;
    }
    if (!activeSection || !allowedSectionIds.includes(activeSection as SectionId)) {
      const prefer = allowedSectionIds.includes('executive')
        ? 'executive'
        : allowedSectionIds.includes('my-day')
          ? 'my-day'
          : allowedSectionIds[0];
      setActiveSection(prefer);
      setSearchParams({ section: prefer }, { replace: true });
    }
  }, [isLoading, allowedSectionIds, activeSection, setSearchParams]);

  const hasAccessToCurrentSection = !!activeSection && allowedSectionIds.includes(activeSection as SectionId);

  const renderContent = () => {
    if (!activeSection) return null;
    if (!hasAccessToCurrentSection) {
      return <AccessDenied message="Sem permissão para esta seção." />;
    }
    switch (activeSection as SectionId) {
      case 'executive':
        return <JapDailyExecutivePanel />;
      case 'team':
        return <JapDailyTeamPanel />;
      case 'my-day':
        return (
          <>
            <JapDailyMyDayPanel />
            <JapDailyAreasReference />
          </>
        );
      case 'tasks':
        return <JapDailyTasksPanel />;
      case 'meetings':
        return <JapDailyMeetingsPanel />;
      case 'board':
        return <JapDailyBoardPanel />;
      case 'alerts':
        return <JapDailyAlertsPanel />;
      default:
        return <AccessDenied message="Seção inválida." />;
    }
  };

  if (!isLoading && allowedSectionIds.length === 0) {
    return <AccessDenied message="Sem permissão para acessar o JapDaily." />;
  }

  return <div className="min-w-0">{renderContent()}</div>;
}
