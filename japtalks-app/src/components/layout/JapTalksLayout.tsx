import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuth, HubArosFooter, redirectTo } from '@japhub/shared';
import { JapTalksSidebar } from './JapTalksSidebar';
import { Topbar } from './Topbar';
import { icons } from '../../config/icons';
import { resolveJaptalksRouteMeta } from '../../config/japtalksRoutes';
import {
  JapTalksHeaderOverrideContext,
  type JapTalksHeaderOverride,
} from '../../contexts/JapTalksHeaderContext';

interface JapTalksLayoutProps {
  children: ReactNode;
  user: any | null;
}

export const JapTalksLayout = ({ children, user }: JapTalksLayoutProps) => {
  const location = useLocation();
  const [headerOverride, setHeaderOverride] = useState<JapTalksHeaderOverride>(null);

  const handleLogout = useCallback(() => {
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('japtalks');
  }, []);

  const current = useMemo(() => resolveJaptalksRouteMeta(location.pathname), [location.pathname]);

  useEffect(() => {
    if (!location.pathname.startsWith('/inicio/conversas')) {
      setHeaderOverride(null);
    }
  }, [location.pathname]);

  const topTitle = headerOverride?.title ?? current.title;
  const topSubtitle = headerOverride?.subtitle ?? current.subtitle;

  return (
    <div
      className="font-sans antialiased flex min-w-0 flex-col h-full min-h-0 bg-japhub-gray-light overflow-hidden"
      style={{
        ['--header-height' as string]: '160px',
        ['--hub-topbar-strip-height' as string]: '96px',
        ['--sidebar-brand-height' as string]: '160px',
      }}
    >
      <div className="flex min-h-0 min-w-0 flex-1 overflow-x-hidden">
        <JapTalksSidebar />
        <div className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <JapTalksHeaderOverrideContext.Provider value={setHeaderOverride}>
            <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-japhub-gray-light">
              <div className="relative z-40 shrink-0 bg-japhub-gray-light">
                <Topbar title={topTitle} subtitle={topSubtitle} user={user} onLogout={handleLogout} />
              </div>
              <div className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
                <div className="main-container px-6 pb-6 pt-3 lg:px-8 lg:pb-8 lg:pt-4 xl:px-10">
                  <div className="mx-auto w-full max-w-[1440px] space-y-6 md:space-y-8">{children}</div>
                </div>
              </div>
            </main>
          </JapTalksHeaderOverrideContext.Provider>
          <HubArosFooter maskImageSrc={icons.arosPlus1975} />
        </div>
      </div>
    </div>
  );
};
