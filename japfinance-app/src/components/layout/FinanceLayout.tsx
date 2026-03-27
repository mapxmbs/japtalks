import { ReactNode, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuth, HubArosFooter, redirectTo } from '@japhub/shared';
import { ModuleSidebar } from './ModuleSidebar';
import { Topbar } from './Topbar';
import { icons } from '../../config/icons';

interface FinanceLayoutProps {
  children: ReactNode;
  user: any | null;
}

const PAGE_METADATA: Record<string, { title: string; subtitle: string }> = {
  '/modules': {
    title: 'Visão Geral',
    subtitle: 'Panorama financeiro integrado',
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

  const handleLogout = useCallback(() => {
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('japfinance');
  }, []);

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
    <div
      className="flex min-w-0 flex-col h-full min-h-0 bg-japhub-gray-light overflow-hidden"
      style={{
        ['--header-height' as string]: '160px',
        ['--hub-topbar-strip-height' as string]: '96px',
        ['--sidebar-brand-height' as string]: '160px',
      }}
    >
      {/* Só clip horizontal — vertical visível ajuda foco/triângulo da sidebar; coluna direita continua com scroll próprio */}
      <div className="flex min-h-0 min-w-0 flex-1 overflow-x-hidden">
        <ModuleSidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Header fixo na coluna (não rola com o conteúdo) — alinhado ao JapStation */}
          <Topbar
            title={current.title}
            subtitle={current.subtitle}
            user={user}
            onLogout={handleLogout}
          />
          <main className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-japhub-gray-light">
            <div className="main-container px-6 pb-6 pt-3 lg:px-8 lg:pb-8 lg:pt-4 xl:px-10">
              <div className="mx-auto w-full max-w-[1440px] space-y-6 md:space-y-8">{children}</div>
            </div>
          </main>
          <HubArosFooter maskImageSrc={icons.arosPlus1975} />
        </div>
      </div>
    </div>
  );
};

