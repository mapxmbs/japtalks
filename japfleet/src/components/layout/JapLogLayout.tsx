import { ReactNode, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ModuleSidebar } from './ModuleSidebar';
import { ImpersonationBanner } from './ImpersonationBanner';

interface JapLogLayoutProps {
  children: ReactNode;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
}

const isMapPage = (pathname: string) =>
  pathname === '/japfleet/map' || pathname.startsWith('/japfleet/map/');

export const JapLogLayout = ({ children, user }: JapLogLayoutProps) => {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const onMapPage = isMapPage(location.pathname);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <div className="japfleet-layout-root min-h-screen max-h-screen bg-japhub-gray-light text-japhub-black overflow-hidden w-full min-w-0 max-w-full flex flex-col">
      <ImpersonationBanner />
      <div className="flex flex-col xl:flex-row flex-1 min-h-0">
      <ModuleSidebar user={user} />
      <main
        ref={mainRef}
        className={`japfleet-layout-main main-content-scroll w-full min-w-0 max-w-full flex-1 min-h-0 xl:flex-1 px-4 sm:px-6 md:px-8 lg:px-10 pb-20 sm:pb-24 md:pb-16 pt-6 sm:pt-8 ${
          onMapPage ? 'overflow-x-visible overflow-y-hidden relative z-10' : 'overflow-x-hidden overflow-y-auto'
        }`}
      >
        {onMapPage ? (
          children
        ) : (
          <div className="w-full max-w-full min-w-0 flex flex-col items-center">
            <div className="mx-auto w-full max-w-full sm:max-w-2xl md:max-w-4xl lg:max-w-5xl xl:max-w-7xl min-w-0 space-y-5 sm:space-y-6 md:space-y-8 px-0">
              {children}
            </div>
          </div>
        )}
      </main>
      </div>
    </div>
  );
};
