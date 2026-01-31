import { ReactNode, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { ModuleSidebar } from './ModuleSidebar';
import { Topbar } from './Topbar';

interface FinanceLayoutProps {
  children: ReactNode;
  user: any | null;
}

const PAGE_METADATA: Record<string, { title: string; subtitle: string }> = {
  '/': {
    title: 'Panorama Financeiro Integrado',
    subtitle: 'Acompanhe indicadores, SLAs e gargalos do fluxo de pagamento em tempo real.',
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
    title: 'Centro de Custo por Gestor',
    subtitle: 'Visão do gestor por departamento, saldos e orçamentos.',
  },
  '/japreceive': {
    title: 'JAPReceive',
    subtitle: 'Gestão de cobrança, metas e desempenho de colaboradores.',
  },
  '/japreceive/admin': {
    title: 'JAPReceive - Administração',
    subtitle: 'Painel do administrador de cobrança.',
  },
  '/japreceive/user': {
    title: 'JAPReceive - Área do Usuário',
    subtitle: 'Metas, regras e cobrança do cobrador.',
  },
};

export const FinanceLayout = ({ children, user }: FinanceLayoutProps) => {
  const location = useLocation();

  const current = useMemo(() => {
    const match = Object.entries(PAGE_METADATA).find(([path]) =>
      path === '/' ? location.pathname === '/' : location.pathname.startsWith(path),
    );
    return match?.[1] ?? PAGE_METADATA['/'];
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-japhub-gray-light text-japhub-black">
      <ModuleSidebar />
      <div className="flex min-h-screen flex-1 flex-col min-w-0">
        <Topbar title={current.title} subtitle={current.subtitle} user={user} />
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 lg:px-10 pb-8 md:pb-16 pt-6 md:pt-10 scrollbar-thin">
          <div className="mx-auto w-full max-w-6xl space-y-6 md:space-y-8">{children}</div>
        </main>
      </div>
    </div>
  );
};

