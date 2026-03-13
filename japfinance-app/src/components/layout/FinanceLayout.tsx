import { ReactNode, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ModuleSidebar } from './ModuleSidebar';
import { Topbar } from './Topbar';
import { icons } from '../../config/icons';

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera';

const SloganFooter = () => {
  const [imgError, setImgError] = useState(false);
  return (
    <footer className="flex-shrink-0 border-t border-gray-200/60 bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-6">
      <div className="max-w-screen-2xl mx-auto flex justify-center">
        {imgError ? (
          <p className="text-sm font-medium text-japhub-gray-medium tracking-wide">{SLOGAN_TEXT}</p>
        ) : (
          <img
            src={icons.sloganHorizontal}
            alt={SLOGAN_TEXT}
            className="h-12 w-auto max-w-[320px] object-contain object-center opacity-90"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        )}
      </div>
    </footer>
  );
};

interface FinanceLayoutProps {
  children: ReactNode;
  user: any | null;
}

const PAGE_METADATA: Record<string, { title: string; subtitle: string }> = {
  '/modules': {
    title: 'Selecione um Módulo',
    subtitle: 'Escolha o módulo que deseja acessar',
  },
  '/': {
    title: 'Panorama Financeiro Integrado',
    subtitle: 'Acompanhe indicadores, SLAs e gargalos do fluxo de pagamento em tempo real.',
  },
  '/jappay/dashboard': {
    title: 'Dashboard JAPPay',
    subtitle: 'Visão geral do período, indicadores e ações rápidas.',
  },
  '/jappay/requests': {
    title: 'Solicitações de Pagamento',
    subtitle: 'Centralize requisições, valide duplicidades e garanta informações completas.',
  },
  '/jappay/compliance': {
    title: 'Compliance Financeiro',
    subtitle: 'Checklist detalhado, logs automáticos e aderência às políticas internas.',
  },
  '/jappay/scheduling': {
    title: 'Programação de Pagamentos',
    subtitle: 'Priorize por data limite, acompanhe status e dispare comprovantes automaticamente.',
  },
  '/jappay/card-expenses': {
    title: 'Despesas de Cartão',
    subtitle: 'Gerencie todas as compras registradas no cartão, organizadas por data de vencimento.',
  },
  '/jappay/accounts-payable': {
    title: 'Pendentes de Pagamento',
    subtitle: 'Visualize programação e dados, e marque pagamentos como realizados.',
  },
  '/jappay/accounts-paid': {
    title: 'Pagamentos Realizados',
    subtitle: 'Visualize pagamentos concluídos e insira comprovantes.',
  },
  '/cost-centers': {
    title: 'JAPBudget',
    subtitle: 'Gestão de orçamento por departamento, saldos e acompanhamento.',
  },
};

export const FinanceLayout = ({ children, user }: FinanceLayoutProps) => {
  const location = useLocation();

  const current = useMemo(() => {
    const pathname = location.pathname.replace(/^\/japfinance/, '') || '/';
    const match = Object.entries(PAGE_METADATA).find(([path]) =>
      path === '/' ? pathname === '/' || pathname === '' : pathname.startsWith(path),
    );
    return match?.[1] ?? PAGE_METADATA['/'];
  }, [location.pathname]);

  return (
    <div className="flex min-w-0 flex-col h-full min-h-0 bg-japhub-gray-light overflow-hidden">
      <div className="flex flex-1 min-w-0 min-h-0 overflow-hidden">
        <ModuleSidebar user={user} />
        <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
          <Topbar title={current.title} subtitle={current.subtitle} user={user} />
          <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-4 sm:px-6 md:px-8 lg:px-10 py-6 md:py-8 main-scroll-clean bg-japhub-gray-light">
            <div className="mx-auto w-full max-w-6xl space-y-6 md:space-y-8 pb-4">{children}</div>
          </div>
          <SloganFooter />
        </div>
      </div>
    </div>
  );
};

