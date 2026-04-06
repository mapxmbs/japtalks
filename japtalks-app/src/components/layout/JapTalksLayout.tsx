import { ReactNode, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuth, HubArosFooter, redirectTo } from '@japhub/shared';
import { JapTalksSidebar } from './JapTalksSidebar';
import { Topbar } from './Topbar';
import { icons } from '../../config/icons';
import { ROUTE_META } from '../../config/japtalksRoutes';

interface JapTalksLayoutProps {
  children: ReactNode;
  user: any | null;
}

export const JapTalksLayout = ({ children, user }: JapTalksLayoutProps) => {
  const location = useLocation();

  const handleLogout = useCallback(() => {
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('japtalks');
  }, []);

  const current = useMemo(() => {
    const pathname = location.pathname;
    return ROUTE_META[pathname] ?? ROUTE_META['/'];
  }, [location.pathname]);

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
          <main className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-japhub-gray-light">
            <div className="sticky top-0 z-40 shrink-0 bg-japhub-gray-light">
              <Topbar title={current.title} subtitle={current.subtitle} user={user} onLogout={handleLogout} />
            </div>
            <div className="main-container px-6 pb-6 pt-3 lg:px-8 lg:pb-8 lg:pt-4 xl:px-10">
              <div className="mx-auto w-full max-w-[1440px] space-y-6 md:space-y-8">{children}</div>
            </div>
          </main>
          <HubArosFooter maskImageSrc={icons.arosPlus1975} />
        </div>
      </div>
    </div>
  );
};
