import { ReactNode, useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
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
  '/jappay/requests/table': {
    title: 'Solicitações de Pagamento',
    subtitle: 'Visão tabular, filtros avançados, exportação e ações em massa.',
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
    title: 'JAPReceive',
    subtitle: 'Gestão de cobrança, metas e desempenho de colaboradores.',
  },
};

const JAPRECEIVE_SECTION_METADATA: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Visão geral de recebíveis, aging e recuperação.' },
  collection: { title: 'Cobrança Admin', subtitle: 'Painel administrativo de cobrança e desempenho dos cobradores.' },
  titulos: { title: 'Títulos', subtitle: 'Gestão dos títulos e status atuais.' },
  recebiveis: { title: 'Recebíveis', subtitle: 'Acompanhamento de recebíveis.' },
  conciliacao: { title: 'Conciliação Bancária', subtitle: 'Conciliação financeira e bancária.' },
  baixas: { title: 'Baixas', subtitle: 'Baixas manuais e automáticas.' },
  serasa: { title: 'Serasa', subtitle: 'Consulta e tratamento de risco.' },
  juridico: { title: 'Jurídico', subtitle: 'Casos e encaminhamentos jurídicos.' },
  auditoria: { title: 'Auditoria', subtitle: 'Trilhas e conferências de processo.' },
};

export const FinanceLayout = ({ children, user }: FinanceLayoutProps) => {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const handleLogout = useCallback(() => {
    clearAuth();
    toast.success('Sessão encerrada');
    redirectTo.apps('japfinance');
  }, []);

  const current = useMemo(() => {
    const pathname = location.pathname.replace(/^\/japfinance/, '') || '/';

    // JAPReceive: título dinâmico baseado no query param ?section=
    if (pathname === '/japreceive' || pathname.startsWith('/japreceive/')) {
      const section = searchParams.get('section');
      if (section && JAPRECEIVE_SECTION_METADATA[section]) {
        return JAPRECEIVE_SECTION_METADATA[section];
      }
      return PAGE_METADATA['/japreceive'];
    }

    const pathMatches = (metaPath: string): boolean => {
      if (metaPath === '/') {
        return pathname === '/' || pathname === '';
      }
      return pathname === metaPath || pathname.startsWith(`${metaPath}/`);
    };

    if (pathname === '/japreceive' || pathname.startsWith('/japreceive/')) {
      const section = searchParams.get('section');
      if (section && JAPRECEIVE_SECTION_METADATA[section]) {
        return JAPRECEIVE_SECTION_METADATA[section];
      }
    }

    let best: { path: string; meta: { title: string; subtitle: string } } | null = null;
    for (const [path, meta] of Object.entries(PAGE_METADATA)) {
      if (!pathMatches(path)) continue;
      if (!best || path.length > best.path.length) {
        best = { path, meta };
      }
    }
    return best?.meta ?? PAGE_METADATA['/'];
  }, [location.pathname, searchParams]);

  return (
    <div
      className="font-sans antialiased flex min-w-0 flex-col h-full min-h-0 bg-japhub-gray-light overflow-hidden"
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
          <main className="main-scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-japhub-gray-light">
            <Topbar
              title={current.title}
              subtitle={current.subtitle}
              user={user}
              onLogout={handleLogout}
            />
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


