import { ReactNode, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ModuleSidebar } from './ModuleSidebar';
import { Topbar } from './Topbar';
import { icons } from '../../config/icons';

const SLOGAN_TEXT = 'Tradição que guia, inovação que acelera';

const SloganFooter = () => {
  const [imgError, setImgError] = useState(false);
  return (
    <footer className="flex-shrink-0 border-t bg-japhub-gray-light px-6 lg:px-8 xl:px-10 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.04)]" style={{ borderTopWidth: '1px', borderTopColor: 'rgba(32, 33, 33, 0.2)' }}>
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
};

interface FinanceLayoutProps {
  children: ReactNode;
  user: any | null;
}

const PAGE_METADATA: Record<string, { title: string; subtitle: string }> = {
  '/modules': {
    title: 'Contas a Pagar',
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
  '/jappay/subscriptions': {
    title: 'Gestão de Assinaturas',
    subtitle: 'Assinaturas recorrentes e cobranças vinculadas.',
  },
  '/cost-centers': {
    title: 'JAPBudget',
    subtitle: 'Orçado vs. realizado por centro de custo — integrado ao JAPPay.',
  },
  '/cost-centers/departments': {
    title: 'Departamentos',
    subtitle: 'Visão por departamento e centro de custo.',
  },
  '/cost-centers/lines': {
    title: 'Orçado vs. Realizado por Item',
    subtitle: 'Detalhe item a item, mês a mês, com filtros e exportação.',
  },
  '/cost-centers/top-suppliers': {
    title: 'Top Fornecedores',
    subtitle: 'Ranking por volume realizado no período.',
  },
  '/cost-centers/top-items': {
    title: 'Top Itens',
    subtitle: 'Itens com maior consumo e desvio vs. orçado.',
  },
  '/cost-centers/payments': {
    title: 'Pagamentos',
    subtitle: 'Lançamentos JAPPay vinculados ao centro de custo.',
  },
  '/cost-centers/alerts': {
    title: 'Central de Alertas',
    subtitle: 'Estouro, pagamento sem orçamento e saldo inativo.',
  },
  '/cost-centers/import': {
    title: 'Importar Orçamento',
    subtitle: 'Upload da planilha Excel (Item · Código CC · Categoria · Jan–Dez).',
  },
  '/japreceive': {
    title: 'Dashboard',
    subtitle: 'Consolidado geral de cobrança e desempenho dos cobradores.',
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

const JAPRECEIVE_SECTION_META: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Consolidado geral de cobrança e desempenho dos cobradores.' },
  titulos: { title: 'Títulos', subtitle: 'Gestão dos títulos e status atuais.' },
  collection: { title: 'Cobrança', subtitle: 'Painel operacional de cobrança.' },
  recebiveis: { title: 'Recebíveis', subtitle: 'Acompanhamento de recebíveis.' },
  conciliacao: { title: 'Conciliação', subtitle: 'Conciliação financeira e bancária.' },
  baixas: { title: 'Baixas', subtitle: 'Baixas manuais e automáticas.' },
  serasa: { title: 'Serasa', subtitle: 'Consulta e tratamento de risco.' },
  juridico: { title: 'Jurídico', subtitle: 'Casos e encaminhamentos jurídicos.' },
  auditoria: { title: 'Auditoria', subtitle: 'Trilhas e conferências de processo.' },
};

export const FinanceLayout = ({ children, user }: FinanceLayoutProps) => {
  const location = useLocation();

  const current = useMemo(() => {
    const pathname = location.pathname.replace(/^\/japfinance/, '') || '/';

    // Para /japreceive, usar o query param ?section= para determinar título e descrição
    if (pathname === '/japreceive' || pathname.startsWith('/japreceive')) {
      const params = new URLSearchParams(location.search);
      const section = params.get('section');
      if (section && JAPRECEIVE_SECTION_META[section]) {
        return JAPRECEIVE_SECTION_META[section];
      }
    }

    const match = Object.entries(PAGE_METADATA).find(([path]) =>
      path === '/' ? pathname === '/' || pathname === '' : pathname.startsWith(path),
    );
    return match?.[1] ?? PAGE_METADATA['/'];
  }, [location.pathname, location.search]);

  return (
    <div className="flex min-w-0 flex-col h-full min-h-0 bg-japhub-gray-light overflow-hidden lg:[--header-height:140px]" style={{ ['--header-height' as string]: '128px' }}>
      <div className="flex flex-1 min-w-0 min-h-0 overflow-hidden">
        <ModuleSidebar user={user} />
        <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
          <main className="flex-1 min-h-0 overflow-x-hidden overflow-y-auto bg-japhub-gray-light main-scroll-clean">
            <Topbar title={current.title} subtitle={current.subtitle} user={user} />
            <div className="main-container pt-3 pb-6 lg:pt-4 lg:pb-8 px-6 lg:px-8 xl:px-10">
              <div className="mx-auto w-full max-w-6xl space-y-6 md:space-y-8">{children}</div>
            </div>
          </main>
          <SloganFooter />
        </div>
      </div>
    </div>
  );
};

