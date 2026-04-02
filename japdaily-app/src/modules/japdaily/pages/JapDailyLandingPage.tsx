import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getUser } from '@japhub/shared';
import { AccessDenied } from '../../../components/ui/AccessDenied';
import { LoadingView } from '../../../components/ui/LoadingView';
import { useJapDailyPermissions } from '../../../hooks/useJapDailyPermissions';
import {
  JapDailyExecutivePanel,
  JapDailyAreaDetailPanel,
  JapDailyTeamPanel,
  JapDailyMyDayPanel,
  JapDailyMeetingsPanel,
  JapDailyBoardPanel,
  JapDailyAlertsPanel,
  JapDailyAreasReference,
  JapDailySettingsPanel,
} from '../components/JapDailyPanels';
import { OrganizerPanel } from '../components/OrganizerPanel';

const SECTION_ORDER = [
  'executive',
  'area-detail',
  'my-day',
  'organizer',
  'team',
  'board',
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
    if (isAdmin) return [...SECTION_ORDER];
    if (!japdaily?.canAccess) return [];
    const ids: SectionId[] = [];
    if (japdaily.canAccessJapDailyExecutive) { ids.push('executive'); ids.push('area-detail'); }
    if (japdaily.canAccessJapDailyTeam) ids.push('team');
    ids.push('my-day', 'organizer', 'settings');
    if (japdaily.canAccessJapDailyTeam) ids.push('alerts');
    if (japdaily.canAccessJapDailyMeetings) ids.push('meetings');
    if (japdaily.canAccessJapDailyBoard) ids.push('board');
    return ids;
  }, [japdaily, isAdmin]);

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
        return (
          <>
            <JapDailyMyDayPanel />
            <JapDailyAreasReference />
          </>
        );
      case 'organizer':
        return <OrganizerPanel />;
      case 'meetings':
        return <JapDailyMeetingsPanel />;
      case 'board':
        return <JapDailyBoardPanel />;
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

  return <div className="min-w-0">{renderContent()}</div>;
}
