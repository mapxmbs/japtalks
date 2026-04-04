import { ReactNode, useRef, useEffect, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuth, HubArosFooter, redirectTo } from '@japhub/shared';
import { ModuleSidebar } from './ModuleSidebar';
import { Topbar } from './Topbar';
import { ImpersonationBanner, endImpersonation, isImpersonating } from './ImpersonationBanner';
import { icons } from '../../config/icons';

interface JapLogLayoutProps {
  children: ReactNode;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
}

const isMapPage = (pathname: string) =>
  pathname === '/japfleet/map' || pathname.startsWith('/japfleet/map/');

const PAGE_METADATA: Record<string, { title: string; subtitle: string }> = {
  '/modules': { title: 'Logística', subtitle: 'Escolha o módulo que deseja acessar' },
  '/japfleet': { title: 'Resumo', subtitle: 'Visão geral da frota e manutenções' },
  '/japfleet/fleet': { title: 'Frota', subtitle: 'Gestão de Veículos' },
  '/japfleet/maintenance': { title: 'Manutenções', subtitle: 'Gestão da Frota' },
  '/japfleet/preventive': { title: 'Alertas', subtitle: 'Gestão de Alertas e Regras Preventivas' },
  '/japfleet/fuel': { title: 'Abastecimentos', subtitle: 'Gestão da Frota' },
  '/japfleet/fuel-audit': { title: 'Auditoria de Combustível', subtitle: 'Gestão da Frota' },
  '/japfleet/map': { title: 'Mapa', subtitle: 'Localização em Tempo Real' },
  '/japfleet/checklist': { title: 'Checklist', subtitle: 'Inspeções Veiculares' },
  '/japfleet/reports': { title: 'Relatórios', subtitle: 'Gestão da Frota' },
  '/japfleet/routes': { title: 'Rotas', subtitle: 'Gestão de Entregas' },
  '/japfleet/tyres': { title: 'Pneus', subtitle: 'Controle de Pneus' },
  '/japfleet/permissions': { title: 'Permissões', subtitle: 'Configurações' },
};

const DEFAULT_META = { title: 'JAPLog', subtitle: 'Gestão de Frota' };

export const JapLogLayout = ({ children, user }: JapLogLayoutProps) => {
  const handleLogout = useCallback(() => {
    if (isImpersonating()) {
      endImpersonation();
      return;
    }
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.login({ endSession: true });
  }, []);
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const onMapPage = isMapPage(location.pathname);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const current = useMemo(() => {
    const matches = Object.entries(PAGE_METADATA).filter(([path]) =>
      location.pathname.startsWith(path),
    );
    // Pick the most specific (longest) matching path
    matches.sort((a, b) => b[0].length - a[0].length);
    return matches[0]?.[1] ?? DEFAULT_META;
  }, [location.pathname]);

  return (
    <div
      className="flex min-w-0 flex-col h-full min-h-0 bg-japhub-gray-light text-japhub-black overflow-hidden"
      style={{
        ['--header-height' as string]: '160px',
        ['--hub-topbar-strip-height' as string]: '96px',
        ['--sidebar-brand-height' as string]: '160px',
      }}
    >
      <ImpersonationBanner />
      <div className="flex flex-1 min-w-0 min-h-0 overflow-hidden">
        <ModuleSidebar user={user} />
        <div className="relative z-0 flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
          <main
            ref={mainRef}
            className={`flex-1 min-h-0 bg-japhub-gray-light ${
              onMapPage
                ? 'flex flex-col overflow-x-visible overflow-y-hidden relative z-10'
                : 'overflow-x-hidden overflow-y-auto main-scroll-clean'
            }`}
          >
            <Topbar
              title={current.title}
              subtitle={current.subtitle}
              user={user}
              onLogout={handleLogout}
            />
            {onMapPage ? (
              children
            ) : (
              <div className="main-container pt-3 pb-6 lg:pt-4 lg:pb-8 px-6 lg:px-8 xl:px-10">
                <div className="mx-auto w-full max-w-7xl space-y-6 md:space-y-8">
                  {children}
                </div>
              </div>
            )}
          </main>
          {!onMapPage && (
            <HubArosFooter maskImageSrc={icons.arosPlus1975} />
          )}
        </div>
      </div>
    </div>
  );
};
