import { ReactNode, useMemo, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { SloganFooter } from './SloganFooter';
import { Topbar } from './Topbar';

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Início', subtitle: 'Dashboard consolidado' },
  '/projetos': { title: 'Projetos', subtitle: 'Todos · Macros · Meus · Favoritos · Arquivo' },
  '/tarefas': { title: 'Tarefas', subtitle: 'Minhas · Delegadas · Board geral' },
  '/time': { title: 'Time', subtitle: 'Visão geral · Carga de trabalho' },
  '/relatorios': { title: 'Relatórios', subtitle: 'Executivo · Por projeto · Desempenho' },
  '/configuracoes': { title: 'Configurações', subtitle: 'Membros, permissões e campos customizados' },
};

const DEFAULT_META = { title: 'JapStation', subtitle: 'Gestão de Projetos de Inovação' };

interface JapStationLayoutProps {
  children: ReactNode;
}

export const JapStationLayout = ({ children }: JapStationLayoutProps) => {
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const current = useMemo(() => {
    const path = location.pathname.replace(/\/$/, '') || '/';
    if (path.startsWith('/projetos/') && path !== '/projetos') {
      return { title: 'Projeto', subtitle: 'Visão geral, plano, tarefas, time e mais' };
    }
    return PAGE_META[path] ?? DEFAULT_META;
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
      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <Sidebar />
        <div className="relative z-0 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <main
            ref={mainRef}
            className="flex-1 min-h-0 bg-japhub-gray-light overflow-x-hidden overflow-y-auto main-scroll-clean"
          >
            <Topbar title={current.title} subtitle={current.subtitle} user={null} />
            <div className="main-container min-w-0 pt-3 pb-6 lg:pt-4 lg:pb-8 px-6 lg:px-8 xl:px-10">
              <div className="mx-auto w-full min-w-0 max-w-7xl space-y-6 md:space-y-8">
                {children}
              </div>
            </div>
          </main>
          <SloganFooter />
        </div>
      </div>
    </div>
  );
};
