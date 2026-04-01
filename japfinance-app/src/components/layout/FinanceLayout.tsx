import { ReactNode, useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { clearAuth, getUser, HubArosFooter, redirectTo } from '@japhub/shared';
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
  '/japdaily': {
    title: 'JapDaily',
    subtitle: 'Tarefas rastreáveis, score de produtividade, JapMeeting e diretoria.',
  },
};

const JAPDAILY_SECTION_METADATA: Record<string, { title: string; subtitle: string }> = {
  executive: { title: 'Visão executiva', subtitle: 'Painel COO — onze áreas, scores e alertas.' },
  team: { title: 'Meu time', subtitle: 'Gestão: acompanhamento do time e aprovações.' },
  'my-day': { title: 'Meu dia', subtitle: 'Suas prioridades, score e tarefas do dia.' },
  tasks: { title: 'Tarefas', subtitle: 'Lista e fluxo de status do JapDaily.' },
  meetings: { title: 'JapMeeting', subtitle: 'Reuniões, transcrição e atas com IA.' },
  board: { title: 'Área de diretoria', subtitle: 'Deliberações, votações e governança.' },
  alerts: { title: 'Alertas', subtitle: 'Central de alertas e políticas de notificação.' },
};

const JAPRECEIVE_SECTION_METADATA: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Visão geral de recebíveis, aging e recuperação.' },
  collection: { title: 'Cobrança', subtitle: 'Operação de cobrança — admin ou cobrador conforme seu perfil.' },
  titulos: { title: 'Títulos', subtitle: 'Gestão dos títulos e status atuais.' },
  recebiveis: { title: 'Recebíveis', subtitle: 'Acompanhamento de recebíveis.' },
  conciliacao: { title: 'Conciliação Bancária', subtitle: 'Conciliação financeira e bancária.' },
  baixas: { title: 'Baixas', subtitle: 'Baixas manuais e automáticas.' },
  serasa: { title: 'Serasa', subtitle: 'Consulta e tratamento de risco.' },
  juridico: { title: 'Jurídico', subtitle: 'Casos e encaminhamentos jurídicos.' },
  auditoria: { title: 'Auditoria', subtitle: 'Trilhas e conferências de processo.' },
};

/** Sub-rotas em `?section=collection&collectionView=…` (admin e cobrador). */
const JAPRECEIVE_COLLECTION_VIEW_METADATA: Record<string, { title: string; subtitle: string }> = {
  cobradores: { title: 'Cobradores', subtitle: 'Lista, metas e desempenho da equipe de cobrança.' },
  'admin-dashboard': { title: 'Dashboard de cobrança', subtitle: 'Indicadores e resumo da operação administrativa.' },
  'admin-relatorios': { title: 'Relatórios de cobrança', subtitle: 'Análises, exportação e visões consolidadas.' },
  'admin-colaboradores': { title: 'Colaboradores', subtitle: 'Gestão da equipe e cadastros de cobrança.' },
  'admin-regua': { title: 'Fila do cobrador', subtitle: 'Régua, históricos e tarefas da operação.' },
  'solute-cobcloud': { title: 'Solute · CobCloud', subtitle: 'Integração e consultas na nuvem Solute.' },
  avisos: { title: 'Avisos', subtitle: 'Comunicados e mural da cobrança.' },
  painel: { title: 'Meu painel', subtitle: 'Resumo da sua carteira e metas.' },
  dashboard: { title: 'Meu dashboard', subtitle: 'Indicadores pessoais de desempenho.' },
  relatorios: { title: 'Meus relatórios', subtitle: 'Relatórios e consultas do cobrador.' },
  metas: { title: 'Metas', subtitle: 'Acompanhamento de metas individuais.' },
  notas: { title: 'Notas', subtitle: 'Anotações e lembretes.' },
  fila: { title: 'Fila do cobrador', subtitle: 'Sua fila de títulos e tarefas.' },
};

/** Sub-abas da fila admin (`?reguaSub=…` com `collectionView=admin-regua`). */
const JAPRECEIVE_REGUA_SUB_METADATA: Record<string, { title: string; subtitle: string }> = {
  'cobrancas-semanais': { title: 'Cobranças semanais', subtitle: 'Prioridades e títulos da semana na fila do cobrador.' },
  'ligacoes-reativas': { title: 'Ligações reativas', subtitle: 'Retornos e contatos reativos do cliente.' },
  'regua-automatica': { title: 'Régua de cobrança', subtitle: 'Etapas automáticas e priorização da régua.' },
  historicos: { title: 'Históricos', subtitle: 'Linha do tempo e histórico de cobrança.' },
  revisitas: { title: 'Revisitas', subtitle: 'Clientes com revisitas pendentes.' },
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

    const pathMatches = (metaPath: string): boolean => {
      if (metaPath === '/') {
        return pathname === '/' || pathname === '';
      }
      return pathname === metaPath || pathname.startsWith(`${metaPath}/`);
    };

    if (pathname === '/japreceive' || pathname.startsWith('/japreceive/')) {
      const section = searchParams.get('section');
      if (!section) {
        return PAGE_METADATA['/japreceive'];
      }
      const sectionMeta = JAPRECEIVE_SECTION_METADATA[section];
      if (!sectionMeta) {
        return PAGE_METADATA['/japreceive'];
      }
      if (section === 'collection') {
        const cv = searchParams.get('collectionView');
        const reguaSub = searchParams.get('reguaSub');
        if (cv === 'admin-regua' && reguaSub && JAPRECEIVE_REGUA_SUB_METADATA[reguaSub]) {
          return JAPRECEIVE_REGUA_SUB_METADATA[reguaSub];
        }
        if (cv && JAPRECEIVE_COLLECTION_VIEW_METADATA[cv]) {
          return JAPRECEIVE_COLLECTION_VIEW_METADATA[cv];
        }
        const user = getUser();
        const defaultCvKey = user?.role === 'admin' ? 'cobradores' : 'painel';
        const fallback = JAPRECEIVE_COLLECTION_VIEW_METADATA[defaultCvKey];
        return fallback ?? sectionMeta;
      }
      return sectionMeta;
    }

    if (pathname === '/japdaily' || pathname.startsWith('/japdaily/')) {
      const section = searchParams.get('section');
      if (!section) {
        return PAGE_METADATA['/japdaily'];
      }
      return JAPDAILY_SECTION_METADATA[section] ?? PAGE_METADATA['/japdaily'];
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


