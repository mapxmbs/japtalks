import { ReactNode, useMemo, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ModuleSidebar } from './ModuleSidebar';
import { Topbar } from './Topbar';

interface JapLogLayoutProps {
  children: ReactNode;
  user: { id: string; name?: string; email?: string; picture?: string } | null;
}

const PAGE_METADATA: Record<string, { title: string; subtitle: string }> = {
  '/japfleet': {
    title: 'Resumo JapFleet',
    subtitle: 'Visão geral da frota e indicadores.',
  },
  '/japfleet/fleet': {
    title: 'Frota de Veículos',
    subtitle: 'Veículos, status e histórico de manutenção.',
  },
  '/japfleet/maintenance': {
    title: 'Manutenção de Veículos',
    subtitle: 'Controle e histórico de manutenção da frota.',
  },
  '/japfleet/preventive': {
    title: 'Próximas Revisões',
    subtitle: 'Planos preventivos e alertas por km ou tempo.',
  },
  '/japfleet/fuel': {
    title: 'Combustível',
    subtitle: 'Abastecimentos e integração Veloe Go.',
  },
  '/japfleet/map': {
    title: 'Mapa da Frota',
    subtitle: 'Localização dos veículos em tempo real.',
  },
  '/japdistribution': {
    title: 'JapDistribution',
    subtitle: 'Em breve.',
  },
  '/japdock': {
    title: 'JapDock',
    subtitle: 'Em breve.',
  },
  '/japload': {
    title: 'JapLoad',
    subtitle: 'Em breve.',
  },
};

export const JapLogLayout = ({ children, user }: JapLogLayoutProps) => {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const current = useMemo(() => {
    const entries = Object.entries(PAGE_METADATA)
      .filter(([path]) => location.pathname === path || location.pathname.startsWith(path + '/'))
      .sort(([a], [b]) => b.length - a.length);
    const match = entries[0];
    return match?.[1] ?? { title: 'JapLog', subtitle: 'Logística e frotas' };
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-japhub-gray-light text-japhub-black">
      <ModuleSidebar />
      <div className="flex min-h-screen flex-1 flex-col min-w-0">
        <Topbar title={current.title} subtitle={current.subtitle} user={user} />
        <main ref={mainRef} className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 lg:px-10 pb-8 md:pb-16 pt-6 md:pt-10">
          <div className="mx-auto w-full max-w-6xl space-y-6 md:space-y-8">{children}</div>
        </main>
      </div>
    </div>
  );
};
