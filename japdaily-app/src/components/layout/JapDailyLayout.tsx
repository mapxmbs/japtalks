import { ReactNode, useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuth, HubArosFooter, redirectTo } from '@japhub/shared';
import { useJapDailyHeader } from '../../contexts/JapDailyHeaderContext';
import { JapDailySidebar } from './JapDailySidebar';
import { Topbar } from './Topbar';
import { icons } from '../../config/icons';
import { JAPDAILY_HOME_METADATA, JAPDAILY_SECTION_METADATA } from '../../config/japdailySectionMeta';

interface JapDailyLayoutProps {
  children: ReactNode;
  user: any | null;
}

export const JapDailyLayout = ({ children, user }: JapDailyLayoutProps) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { override: headerOverride, hideFooter, hideTopbar } = useJapDailyHeader();

  const handleLogout = useCallback(() => {
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('japdaily');
  }, []);

  const current = useMemo(() => {
    if (headerOverride) {
      return { title: headerOverride.title, subtitle: headerOverride.subtitle };
    }
    const pathname = location.pathname;
    if (pathname === '/' || pathname === '') {
      const section = searchParams.get('section');
      if (!section) {
        return JAPDAILY_HOME_METADATA;
      }
      return JAPDAILY_SECTION_METADATA[section] ?? JAPDAILY_HOME_METADATA;
    }
    return JAPDAILY_HOME_METADATA;
  }, [headerOverride, location.pathname, searchParams]);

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
        <JapDailySidebar />
        <div className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <main className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-japhub-gray-light">
            {!hideTopbar && (
              <div className="sticky top-0 z-40 shrink-0 bg-japhub-gray-light">
                <Topbar title={current.title} subtitle={current.subtitle} user={user} onLogout={handleLogout} />
              </div>
            )}
            <div
              className={
                hideFooter
                  ? 'main-container px-6 pb-6 pt-0 lg:px-8 lg:pb-8 lg:pt-0 xl:px-10'
                  : 'main-container px-6 pb-6 pt-3 lg:px-8 lg:pb-8 lg:pt-4 xl:px-10'
              }
            >
              <div className="mx-auto w-full max-w-[1440px] space-y-6 md:space-y-8">{children}</div>
            </div>
          </main>
          {!hideFooter && <HubArosFooter maskImageSrc={icons.arosPlus1975} />}
        </div>
      </div>
    </div>
  );
};
