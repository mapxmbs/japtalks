import { ReactNode, useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuth, HubArosFooter, redirectTo } from '@japhub/shared';
import { useJapDailyHeader } from '../../contexts/JapDailyHeaderContext';
import { JapDailySidebar } from './JapDailySidebar';
import { Topbar } from './Topbar';
import { icons } from '../../config/icons';

interface JapDailyLayoutProps {
  children: ReactNode;
  user: any | null;
}

const PAGE_METADATA: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'JapDaily',
    subtitle: 'Tarefas, produtividade, reuniões e governança.',
  },
};

const JAPDAILY_SECTION_METADATA: Record<string, { title: string; subtitle: string }> = {
  executive: { title: 'Dashboard', subtitle: 'Painel executivo, áreas e indicadores.' },
  'area-detail': { title: 'Detalhe da área', subtitle: 'Visão completa do setor: time, tarefas, alertas e logs.' },
  team: { title: 'Time', subtitle: 'Acompanhamento do time e aprovações.' },
  'my-day': { title: 'Minha Área de Trabalho', subtitle: 'Seu espaço pessoal: desempenho, avisos e pendências.' },
  tasks: { title: 'Tarefas', subtitle: 'Lista e fluxo de status.' },
  organizer: { title: 'Quadros', subtitle: 'Quadros, listas e cards do seu setor.' },
  meetings: { title: 'Reuniões', subtitle: 'Reuniões, transcrição e atas.' },
  board: { title: 'Área de diretoria', subtitle: 'Deliberações, votações e governança.' },
  alerts: { title: 'Alertas', subtitle: 'Central de alertas e políticas de notificação.' },
  settings: { title: 'Configurações', subtitle: 'Preferências e ajustes da sua conta.' },
};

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
        return PAGE_METADATA['/'];
      }
      return JAPDAILY_SECTION_METADATA[section] ?? PAGE_METADATA['/'];
    }
    return PAGE_METADATA['/'];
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
