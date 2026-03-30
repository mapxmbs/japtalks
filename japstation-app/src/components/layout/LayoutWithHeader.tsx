import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { getMetaForPath } from '@/config/routes';
import { HubArosFooter } from '@japhub/shared';
import { Topbar } from './Topbar';
import { icons } from '@/config/icons';
import { PageMetaProvider, usePageMeta } from '@/context/PageMetaContext';
import { useMobileNav } from '@/context/MobileNavContext';
import { useAuthGuard } from '@/hooks/useAuthGuard';

/** Footer deste layout — padronizado JAP 1973. */
function LayoutSloganFooter() {
  return <HubArosFooter maskImageSrc={icons.arosPlus1975} />;
}

function LayoutWithHeaderInner() {
  const location = useLocation();
  const pathMeta = getMetaForPath(location.pathname);
  const pageMeta = usePageMeta();
  const title = pageMeta?.title ?? pathMeta.title;
  const subtitle = pageMeta?.subtitle ?? pathMeta.subtitle;
  const { user } = useAuthGuard();
  const { openMobileNav } = useMobileNav();

  const isProjetoRoute = location.pathname.startsWith('/projetos/') && !location.pathname.includes('/novo');
  const setPageMeta = pageMeta?.setPageMeta;
  useEffect(() => {
    if (setPageMeta && !isProjetoRoute) {
      setPageMeta(null, null);
    }
  }, [location.pathname, isProjetoRoute, setPageMeta]);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-japhub-gray-light">
      <main className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-japhub-gray-light">
        <div
          className="flex w-full min-w-0 flex-shrink-0 items-start border-b border-black/[0.07] bg-japhub-gray-light shadow-[0_2px_12px_rgba(0,0,0,0.08)]"
          style={{ height: 'var(--hub-topbar-strip-height, 96px)', paddingTop: '1.75rem' }}
        >
          <div className="mx-auto flex w-full max-w-[1440px] items-start px-6 lg:px-8 xl:px-10">
            <Topbar
              title={title}
              subtitle={subtitle}
              user={user}
              menuButton={
                <button
                  type="button"
                  className="lg:hidden -ml-1 mr-1 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-japhub-gray-dark shadow-sm transition-colors hover:bg-japhub-gray-light"
                  onClick={() => openMobileNav()}
                  aria-label="Abrir menu de navegação"
                >
                  <Menu className="h-5 w-5" strokeWidth={2} aria-hidden />
                </button>
              }
            />
          </div>
        </div>

        <div className="px-6 pb-6 pt-3 lg:px-8 lg:pb-8 lg:pt-4 xl:px-10">
          <div className="mx-auto max-w-[1440px]">
            <Outlet />
          </div>
        </div>
      </main>

      <LayoutSloganFooter />
    </div>
  );
}

/**
 * Sidebar + coluna (main rolável + footer fixo).
 * O rodapé deste ficheiro mantém o padrão com imagem horizontal; `JapStationLayout` usa `SloganFooter.tsx` (Aros).
 */
export function LayoutWithHeader() {
  return (
    <PageMetaProvider>
      <LayoutWithHeaderInner />
    </PageMetaProvider>
  );
}
