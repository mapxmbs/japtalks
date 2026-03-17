import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { getMetaForPath } from '@/config/routes';
import { Topbar } from './Topbar';
import { icons } from '@/config/icons';

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera';

/** Footer padrão JAPHub — igual dashboard-app e sistema_admin: fundo claro + imagem do slogan centralizada */
function SloganFooter() {
  const [imgError, setImgError] = useState(false);
  return (
    <footer
      className="flex-shrink-0 border-t bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]"
      style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}
    >
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        {imgError ? (
          <p className="text-sm font-medium text-japhub-gray-medium tracking-wide">{SLOGAN_TEXT}</p>
        ) : (
          <img
            src={icons.sloganHorizontal}
            alt={SLOGAN_TEXT}
            className="h-11 w-auto max-w-[300px] object-contain object-center opacity-90"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </footer>
  );
}

/**
 * Estrutura igual ao JAPForm / dashboard: Sidebar + coluna (main rolável + footer fixo).
 * Header rola com o conteúdo; footer escuro fixo no rodapé.
 */
export function LayoutWithHeader() {
  const location = useLocation();
  const { title, subtitle } = getMetaForPath(location.pathname);

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-japhub-gray-light">
      <main className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto bg-japhub-gray-light main-scroll-clean">
        {/* Header — rola com o conteúdo (padrão dashboard/JAPForm) */}
        <div
          className="flex-shrink-0 w-full min-w-0 flex items-center border-b bg-japhub-gray-light shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
          style={{ borderBottomColor: 'rgba(32, 33, 33, 0.2)', height: 'var(--header-height, 120px)' }}
        >
          <div className="w-full flex items-center px-6 lg:px-8 xl:px-10 max-w-[1440px] mx-auto">
            <Topbar title={title} subtitle={subtitle} />
          </div>
        </div>

        {/* Conteúdo */}
        <div className="px-6 lg:px-8 xl:px-10 pt-3 pb-6 lg:pt-4 lg:pb-8">
          <div className="max-w-[1440px] mx-auto">
            <Outlet />
          </div>
        </div>
      </main>

      <SloganFooter />
    </div>
  );
}
