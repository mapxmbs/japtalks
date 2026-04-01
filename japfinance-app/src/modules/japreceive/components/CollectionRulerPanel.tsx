import { useState, useEffect, useCallback, useMemo, forwardRef, useImperativeHandle, type Ref } from 'react';
import {
  ArrowLeft,
  FileText,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Bell,
  Clock,
  History,
  Mail,
  MessageCircle,
  Filter,
  Search,
  Info,
  AlertTriangle,
  Phone,
  MessageSquare,
  User,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Building2,
  DollarSign,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from 'lucide-react';
import clsx from 'clsx';
import { Button } from '../../../components/ui/Button';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { JAPRECEIVE_PAGE_BG } from '../theme';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import { FilaCompactListRow } from './FilaCompactListRow';
import { GoToHistoricoDetalheModalBody } from './GoToHistoricoDetalheModalBody';
import toast from 'react-hot-toast';
import type { JapReceiveHistoricoDetalhe, JapReceiveTituloListItem, RevisitaItem } from '../../../services/japreceive/types';
import { PageToolbar, DesignTokens } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import type { PageToolbarFilterOption } from '@japhub/shared';

export type ReguaSubTab = 'cobrancas-semanais' | 'ligacoes-reativas' | 'regua-automatica' | 'historicos' | 'revisitas';

export interface CollectionRulerRef {
  showFilters: boolean;
  toggleFilters: () => void;
  activeFiltersCount: number;
  activeSubTab: ReguaSubTab;
  setActiveSubTab: (t: ReguaSubTab) => void;
  subTabBadges: Record<string, number | undefined>;
  /** Abre o modal de registrar ligação reativa (aba Ligações reativas). */
  openNovaLigacao: () => void;
}

interface CollectionRulerPanelProps {
  onBack: () => void;
  hideHeaderBack?: boolean;
  embedded?: boolean;
  parentSearch?: string;
  parentSubTab?: ReguaSubTab;
  /** Atualiza contagem de filtros ativos na toolbar pai (embedded). */
  onToolbarMetricsChange?: (m: { activeFilterCount: number }) => void;
}

type RegraAtual = 'D-7' | 'D-3' | 'D-0' | 'D+1' | 'D+5' | 'D+10';
type CanalEnvio = 'Email' | 'WhatsApp';
type StatusEnvio = 'Enviado' | 'Pendente' | 'Erro';
type SituacaoTitulo = 'normal' | 'spc';

interface ReguaTitulo {
  id: string;
  cliente: string;
  doc?: string;
  valor: number;
  vencimento: string;
  empresa: string;
  estabelecimento: string;
  regraAtual: RegraAtual;
  canalEnvio: CanalEnvio;
  statusEnvio: StatusEnvio;
  dataUltimoEnvio: string;
  situacaoTitulo: SituacaoTitulo;
}

const palette = {
  bg: JAPRECEIVE_PAGE_BG,
  card: 'bg-white border border-japhub-gray-light',
  text: 'text-japhub-black',
  muted: 'text-japhub-gray-medium',
  tabActive: 'bg-japhub-gray-dark text-white',
};

const regrasInfo: Record<RegraAtual, { nome: string; descricao: string }> = {
  'D-7': { nome: 'D-7 - Lembrete Antecipado', descricao: 'Lembrete automático 7 dias antes do vencimento' },
  'D-3': { nome: 'D-3 - Lembrete de Proximidade', descricao: 'Alerta de vencimento próximo (3 dias)' },
  'D-0': { nome: 'D-0 - Vencimento Hoje', descricao: 'Aviso de vencimento no dia atual' },
  'D+1': { nome: 'D+1 - Primeira Mensagem Pós-Vencimento', descricao: 'Primeiro contato após vencimento' },
  'D+5': { nome: 'D+5 - Mensagem Gentil', descricao: '5 dias após vencimento com oferta de suporte' },
  'D+10': { nome: 'D+10 - Cobrança Automática Leve', descricao: 'Última mensagem automática antes da cobrança manual' },
};

// Mock Cobranças Semanais (designer CobrancasList + CobrancaModal)
interface CobrancaSemanal {
  id: string;
  cliente: string;
  empresa: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  statusCobranca?: string;
  telefone?: string;
  emissao?: string;
  situacaoTitulo?: 'normal' | 'spc';
  estabelecimento?: string;
  doc?: string;
}

// Mock Ligações Reativas (designer LigacoesReativasList)
type StatusReativa = 'pendente' | 'atendido' | 'resolvido' | 'fila-espera';
interface LigacaoReativa {
  id: string;
  cliente: string;
  doc?: string;
  telefoneOrigem?: string;
  email?: string;
  dataLigacao: string;
  tipoSolicitacao: string;
  status: StatusReativa;
  descricao: string;
}
const tipoSolicitacaoMap: Record<string, string> = {
  boleto: 'Solicitação de Boleto',
  'spc-serasa': 'SPC/SERASA',
  negociacao: 'Negociação',
  'informacao-divida': 'Informação sobre Dívida',
  reclamacao: 'Reclamação',
  comprovante: 'Comprovante de Pagamento',
  outros: 'Outros',
};
const statusReativaMap: Record<StatusReativa, { label: string; color: string }> = {
  pendente: { label: 'Pendente', color: 'bg-warning-100 text-warning-800 border-warning-200' },
  atendido: { label: 'Atendido', color: 'bg-info-100 text-info-800 border-info-200' },
  resolvido: { label: 'Resolvido', color: 'bg-success-100 text-success-800 border-success-200' },
  'fila-espera': { label: 'Fila de Espera', color: 'bg-warning-100 text-warning-800 border-warning-200' },
};


function ligacaoReativaApiToLocal(l: import('../../../services/japreceive/types').JapReceiveLigacaoReativaItem): LigacaoReativa {
  const statusMap: Record<string, StatusReativa> = {
    PENDENTE: 'pendente',
    EM_ATENDIMENTO: 'atendido',
    CONCLUIDA: 'resolvido',
    PERDIDA: 'fila-espera',
  };
  return {
    id: l.id,
    cliente: l.cliente,
    doc: l.doc?.trim() || undefined,
    telefoneOrigem: l.telefoneOrigem?.trim() || undefined,
    email: l.email?.trim() || undefined,
    dataLigacao: l.dataInicio,
    tipoSolicitacao: l.tipoSolicitacao?.trim() || 'outros',
    status: statusMap[l.status] ?? 'pendente',
    descricao:
      (l.descricao?.trim() || '') ||
      (l.telefoneOrigem ? `Origem: ${l.telefoneOrigem}` : 'Ligação reativa'),
  };
}

// Mock Históricos – regras de negócio e interface do HistoricosInterface (designer)
type StatusCobrancaHist = 'Em Andamento' | 'Pago' | 'Negativado' | 'Juridico' | 'Aguardando';
interface HistoricoTitulo {
  id: string;
  tituloId?: string;
  rawGoTo?: boolean;
  cliente: string;
  doc?: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  empresa: string;
  estabelecimento: string;
  situacaoTitulo: 'normal' | 'spc';
  statusCobranca: StatusCobrancaHist;
  cobrador: string;
  cobradorId: string;
  ultimaAcao: string;
  dataUltimaAcao: string;
  reguaAtual: string;
  tentativasContato: number;
  canalUltimoContato: string;
  fonteHistorico?: 'GOTO' | 'INTERNO';
  directionLabel?: string;
  durationHms?: string;
  qualityLabel?: string;
  qualityScore?: number;
  peerLabel?: string;
  extensionNumber?: string;
}

/** Opções do filtro (UI) → valores que vêm da API (status do título) */
const STATUS_HIST_FILTER_TO_API: Record<string, string[]> = {
  'Em Andamento': ['Em Andamento', 'ABERTO', 'PARCIAL'],
  Pago: ['Pago', 'PAGO'],
  Negativado: ['Negativado', 'CANCELADO'],
  Juridico: ['Juridico', 'Jurídico', 'RENEGOCIADO'],
  Aguardando: ['Aguardando'],
};

const MOCK_REGUA_TITULOS: ReguaTitulo[] = [
  { id: 'rt1', cliente: 'Bemol Comércio LTDA', doc: '04.149.079/0001-34', valor: 32000, vencimento: '2026-04-07', empresa: 'MSM Distribuidora', estabelecimento: 'Matriz', regraAtual: 'D-7', canalEnvio: 'WhatsApp', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-03-31T08:00:00', situacaoTitulo: 'normal' },
  { id: 'rt2', cliente: 'Casas Bahia S/A', doc: '59.291.534/0001-67', valor: 18500, vencimento: '2026-04-03', empresa: 'JAPURA Comércio', estabelecimento: 'Filial 02', regraAtual: 'D-3', canalEnvio: 'Email', statusEnvio: 'Pendente', dataUltimoEnvio: '2026-03-28T10:30:00', situacaoTitulo: 'normal' },
  { id: 'rt3', cliente: 'Magazine Luiza S/A', doc: '47.960.950/0001-21', valor: 56700, vencimento: '2026-03-31', empresa: 'MSM Distribuidora', estabelecimento: 'CD Manaus', regraAtual: 'D-0', canalEnvio: 'WhatsApp', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-03-31T07:00:00', situacaoTitulo: 'normal' },
  { id: 'rt4', cliente: 'Riachuelo S/A', doc: '44.074.534/0001-55', valor: 41200, vencimento: '2026-03-30', empresa: 'JAPURA Comércio', estabelecimento: 'Loja 05', regraAtual: 'D+1', canalEnvio: 'Email', statusEnvio: 'Erro', dataUltimoEnvio: '2026-03-31T09:15:00', situacaoTitulo: 'spc' },
  { id: 'rt5', cliente: 'Lojas Americanas S/A', doc: '33.014.556/0001-96', valor: 89000, vencimento: '2026-03-26', empresa: 'MSM Distribuidora', estabelecimento: 'Matriz', regraAtual: 'D+5', canalEnvio: 'WhatsApp', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-03-30T14:00:00', situacaoTitulo: 'normal' },
  { id: 'rt6', cliente: 'Carrefour Comércio LTDA', doc: '75.315.333/0001-09', valor: 125000, vencimento: '2026-03-21', empresa: 'JAPURA Comércio', estabelecimento: 'Hipermercado', regraAtual: 'D+10', canalEnvio: 'WhatsApp', statusEnvio: 'Enviado', dataUltimoEnvio: '2026-03-31T06:00:00', situacaoTitulo: 'spc' },
];

const MOCK_COBRANCAS_SEMANAIS: CobrancaSemanal[] = [
  { id: 'cs1', cliente: 'Bemol Comércio LTDA', empresa: 'MSM Distribuidora', valor: 45200, vencimento: '2026-03-20', diasAtraso: 11, telefone: '(92) 99123-4567', doc: '04.149.079/0001-34', situacaoTitulo: 'normal' },
  { id: 'cs2', cliente: 'Magazine Luiza S/A', empresa: 'JAPURA Comércio', valor: 28750, vencimento: '2026-03-15', diasAtraso: 16, telefone: '(11) 98765-4321', doc: '47.960.950/0001-21', situacaoTitulo: 'normal' },
  { id: 'cs3', cliente: 'Carrefour Comércio LTDA', empresa: 'MSM Distribuidora', valor: 112000, vencimento: '2026-03-10', diasAtraso: 21, telefone: '(11) 3004-2020', doc: '75.315.333/0001-09', situacaoTitulo: 'spc' },
  { id: 'cs4', cliente: 'Lojas Americanas S/A', empresa: 'JAPURA Comércio', valor: 67300, vencimento: '2026-02-28', diasAtraso: 31, telefone: '(21) 2206-6100', doc: '33.014.556/0001-96', situacaoTitulo: 'normal' },
  { id: 'cs5', cliente: 'Riachuelo S/A', empresa: 'MSM Distribuidora', valor: 19800, vencimento: '2026-03-25', diasAtraso: 6, telefone: '(84) 3204-5100', doc: '44.074.534/0001-55', situacaoTitulo: 'normal' },
];

const MOCK_LIGACOES_REATIVAS: LigacaoReativa[] = [
  { id: 'lr1', cliente: 'Transportadora XYZ LTDA', doc: '12.345.678/0001-90', telefoneOrigem: '(92) 3233-4455', email: 'fin@xyz.com.br', dataLigacao: '2026-03-31T09:15:00', tipoSolicitacao: 'boleto', status: 'pendente', descricao: 'Cliente solicita segunda via do boleto vencido em 20/03.' },
  { id: 'lr2', cliente: 'Auto Peças Brasil ME', doc: '34.567.890/0001-12', telefoneOrigem: '(11) 94567-8901', dataLigacao: '2026-03-31T10:30:00', tipoSolicitacao: 'negociacao', status: 'fila-espera', descricao: 'Deseja renegociar dívida de R$ 45.000 em 3x.' },
  { id: 'lr3', cliente: 'Frota Rápida LTDA', doc: '56.789.012/0001-34', telefoneOrigem: '(21) 3456-7890', email: 'pagamentos@frotarapida.com', dataLigacao: '2026-03-30T14:00:00', tipoSolicitacao: 'comprovante', status: 'atendido', descricao: 'Enviou comprovante de pagamento parcial.' },
  { id: 'lr4', cliente: 'Logistics Express S/A', doc: '78.901.234/0001-56', dataLigacao: '2026-03-30T16:45:00', tipoSolicitacao: 'spc-serasa', status: 'resolvido', descricao: 'Solicitou retirada do SPC após quitação.' },
  { id: 'lr5', cliente: 'Distribuidora Norte Ltda', doc: '11.222.333/0001-44', telefoneOrigem: '(85) 98888-1122', dataLigacao: '2026-03-29T11:20:00', tipoSolicitacao: 'reclamacao', status: 'pendente', descricao: 'Reclamação sobre cobrança duplicada na fatura de março.' },
  { id: 'lr6', cliente: 'Comercial Sul ME', doc: '99.888.777/0001-66', email: 'cobranca@comercialsul.com', dataLigacao: '2026-03-29T08:45:00', tipoSolicitacao: 'informacao-divida', status: 'fila-espera', descricao: 'Dúvida sobre saldo devedor e juros contratuais.' },
];

const MOCK_HISTORICOS: HistoricoTitulo[] = [
  { id: 'h1', cliente: 'Bemol Comércio LTDA', doc: '04.149.079/0001-34', valor: 45200, vencimento: '2026-02-15', diasAtraso: 44, empresa: 'MSM Distribuidora', estabelecimento: 'Matriz', situacaoTitulo: 'normal', statusCobranca: 'Em Andamento', cobrador: 'João Silva', cobradorId: '1', ultimaAcao: 'Ligação', dataUltimaAcao: '2026-03-28T10:00:00', reguaAtual: 'D+33', tentativasContato: 5, canalUltimoContato: 'Telefone' },
  { id: 'h2', cliente: 'Magazine Luiza S/A', doc: '47.960.950/0001-21', valor: 28750, vencimento: '2026-01-20', diasAtraso: 70, empresa: 'JAPURA Comércio', estabelecimento: 'Loja 01', situacaoTitulo: 'spc', statusCobranca: 'Negativado', cobrador: 'Maria Santos', cobradorId: '2', ultimaAcao: 'Negativação SPC', dataUltimaAcao: '2026-03-25T14:30:00', reguaAtual: 'D+60', tentativasContato: 8, canalUltimoContato: 'E-mail' },
  { id: 'h3', cliente: 'Casas Bahia S/A', doc: '59.291.534/0001-67', valor: 15600, vencimento: '2026-03-01', diasAtraso: 0, empresa: 'MSM Distribuidora', estabelecimento: 'Filial 03', situacaoTitulo: 'normal', statusCobranca: 'Pago', cobrador: 'Carlos Mendes', cobradorId: '3', ultimaAcao: 'Pagamento confirmado', dataUltimaAcao: '2026-03-29T09:00:00', reguaAtual: 'Finalizado', tentativasContato: 3, canalUltimoContato: 'WhatsApp' },
  { id: 'h4', cliente: 'Riachuelo S/A', doc: '44.074.534/0001-55', valor: 92400, vencimento: '2026-01-10', diasAtraso: 80, empresa: 'JAPURA Comércio', estabelecimento: 'Matriz', situacaoTitulo: 'normal', statusCobranca: 'Juridico', cobrador: 'João Silva', cobradorId: '1', ultimaAcao: 'Encaminhado ao jurídico', dataUltimaAcao: '2026-03-20T11:00:00', reguaAtual: 'D+90', tentativasContato: 12, canalUltimoContato: 'Telefone' },
  { id: 'h5', cliente: 'Ambev S/A', doc: '07.526.557/0001-00', valor: 34500, vencimento: '2026-03-05', diasAtraso: 26, empresa: 'MSM Distribuidora', estabelecimento: 'CD Central', situacaoTitulo: 'normal', statusCobranca: 'Aguardando', cobrador: 'Ana Paula', cobradorId: '4', ultimaAcao: 'Promessa de pagamento', dataUltimaAcao: '2026-03-30T16:00:00', reguaAtual: 'D+27', tentativasContato: 4, canalUltimoContato: 'WhatsApp' },
  { id: 'h6', cliente: 'Metalúrgica Beta S/A', doc: '22.333.444/0001-77', valor: 18900, vencimento: '2026-02-28', diasAtraso: 32, empresa: 'JAPURA Comércio', estabelecimento: 'Filial Norte', situacaoTitulo: 'normal', statusCobranca: 'Em Andamento', cobrador: 'Maria Santos', cobradorId: '2', ultimaAcao: 'Ligação GoTo', dataUltimaAcao: '2026-03-31T09:00:00', reguaAtual: 'D+35', tentativasContato: 2, canalUltimoContato: 'Telefone', fonteHistorico: 'GOTO', rawGoTo: true, peerLabel: 'Metalúrgica Beta S/A' },
];

const MOCK_REVISITAS: RevisitaItem[] = [
  { id: 'rv1', cliente: 'Transportadora XYZ LTDA', empresa: 'MSM Distribuidora', valor: 67800, vencimento: '2026-02-10', diasAtraso: 49, statusCobranca: 'Em Andamento', doc: '12.345.678/0001-90' },
  { id: 'rv2', cliente: 'Auto Peças Brasil ME', empresa: 'JAPURA Comércio', valor: 23400, vencimento: '2026-02-20', diasAtraso: 39, statusCobranca: 'Aguardando', doc: '34.567.890/0001-12' },
  { id: 'rv3', cliente: 'Frota Rápida LTDA', empresa: 'MSM Distribuidora', valor: 41200, vencimento: '2026-03-01', diasAtraso: 30, statusCobranca: 'Em Andamento', doc: '56.789.012/0001-34' },
  { id: 'rv4', cliente: 'Papelaria Central Ltda', empresa: 'JAPURA Comércio', valor: 15200, vencimento: '2026-02-25', diasAtraso: 35, statusCobranca: 'Em Andamento', doc: '55.444.333/0001-11' },
  { id: 'rv5', cliente: 'Indústria Gamma S/A', empresa: 'MSM Distribuidora', valor: 95600, vencimento: '2026-01-28', diasAtraso: 62, statusCobranca: 'Aguardando', doc: '88.777.666/0001-22' },
];

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(value);
}

function formatDateBR(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR');
}

function formatDateTimeBR(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

type TabValue = 'cobrancas-semanais' | 'ligacoes-reativas' | 'regua-automatica' | 'historicos' | 'revisitas';

function apiTituloToReguaTitulo(item: JapReceiveTituloListItem): ReguaTitulo {
  const venc = typeof item.vencimento === 'string' ? item.vencimento : new Date(item.vencimento).toISOString().slice(0, 10);
  return {
    id: item.id,
    cliente: item.cliente?.nome ?? '—',
    doc: item.doc ?? item.cliente?.doc ?? undefined,
    valor: item.valor,
    vencimento: venc,
    empresa: item.nomeEmpresa ?? item.estabelecimento ?? '—',
    estabelecimento: item.estabelecimento ?? '—',
    regraAtual: 'D+1',
    canalEnvio: 'WhatsApp',
    statusEnvio: item.status === 'ABERTO' ? 'Pendente' : 'Enviado',
    dataUltimoEnvio: '—',
    situacaoTitulo: 'normal',
  };
}


export const CollectionRulerPanel = forwardRef(function CollectionRulerPanel(
  { onBack, hideHeaderBack = false, embedded = false, parentSearch, parentSubTab, onToolbarMetricsChange }: CollectionRulerPanelProps,
  ref: Ref<CollectionRulerRef>,
) {
  const { config } = useJapReceiveConfig();
  const gotoEnabled = config?.integrations?.goto?.enabled === true;

  const [titulos, setTitulos] = useState<ReguaTitulo[]>([]);
  const [loadingTitulos, setLoadingTitulos] = useState(true);
  const [internalActiveTab, setInternalActiveTab] = useState<TabValue>('regua-automatica');
  const activeTab: TabValue = embedded && parentSubTab ? parentSubTab : internalActiveTab;
  const setActiveTab = setInternalActiveTab;

  const [cobrancasSemanais, setCobrancasSemanais] = useState<CobrancaSemanal[]>([]);
  const [erroTitulos, setErroTitulos] = useState<string | null>(null);
  const [erroLigacoes, setErroLigacoes] = useState<string | null>(null);
  const [erroHistoricos, setErroHistoricos] = useState<string | null>(null);
  const [loadingCall, setLoadingCall] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setErroTitulos(null);
    setLoadingTitulos(true);
    japreceiveApi
      .getTitulos({ page: 1, pageSize: 500 })
      .then(({ items }) => {
        if (cancelled) return;
        const mapped = items.map(apiTituloToReguaTitulo);
        setTitulos(mapped.length > 0 ? mapped : MOCK_REGUA_TITULOS);
      })
      .catch((err) => {
        if (!cancelled) {
          setTitulos(MOCK_REGUA_TITULOS);
          setErroTitulos(err?.response?.data?.message || err?.message || 'Erro ao carregar títulos.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingTitulos(false);
      });
    return () => { cancelled = true; };
  }, []);

  const [loadingCobrancasSemanais, setLoadingCobrancasSemanais] = useState(true);
  const [erroCobrancasSemanais, setErroCobrancasSemanais] = useState<string | null>(null);

  const fetchCobrancasSemanais = useCallback(() => {
    setErroCobrancasSemanais(null);
    setLoadingCobrancasSemanais(true);
    japreceiveApi
      .getCobrancasSemanais()
      .then((list) => {
        setCobrancasSemanais(list.length > 0 ? list.map((c) => ({ ...c, situacaoTitulo: 'normal' as const })) : MOCK_COBRANCAS_SEMANAIS);
      })
      .catch((err) => {
        setCobrancasSemanais(MOCK_COBRANCAS_SEMANAIS);
        setErroCobrancasSemanais(err?.response?.data?.message || err?.message || 'Erro ao carregar cobranças semanais.');
      })
      .finally(() => setLoadingCobrancasSemanais(false));
  }, []);

  useEffect(() => {
    fetchCobrancasSemanais();
  }, [fetchCobrancasSemanais]);


  const [loadingLigacoes, setLoadingLigacoes] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setErroLigacoes(null);
    setLoadingLigacoes(true);
    japreceiveApi
      .getLigacoesReativas()
      .then((list) => {
        if (!cancelled) {
          const mapped = Array.isArray(list) ? list.map(ligacaoReativaApiToLocal) : [];
          setLigacoesReativas(mapped.length > 0 ? mapped : MOCK_LIGACOES_REATIVAS);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLigacoesReativas(MOCK_LIGACOES_REATIVAS);
          setErroLigacoes(err?.response?.data?.message || err?.message || 'Erro ao carregar ligações.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingLigacoes(false);
      });
    return () => { cancelled = true; };
  }, []);

  const [filtroRegra, setFiltroRegra] = useState<string>('todos');
  const [filtroCanal, setFiltroCanal] = useState<string>('todos');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [filtroSituacaoTitulo, setFiltroSituacaoTitulo] = useState<string>('todos');
  const [busca, setBusca] = useState('');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [showSemanaisFiltersPanel, setShowSemanaisFiltersPanel] = useState(false);
  const [filtroSituacaoSem, setFiltroSituacaoSem] = useState<'todos' | 'normal' | 'spc'>('todos');
  const [showLigFiltersPanel, setShowLigFiltersPanel] = useState(false);
  const [filtroStatusLig, setFiltroStatusLig] = useState<'todos' | StatusReativa>('todos');
  const [showRevFiltersPanel, setShowRevFiltersPanel] = useState(false);
  const [filtroStatusRev, setFiltroStatusRev] = useState<string>('todos');

  const effectiveSearch = embedded ? (parentSearch ?? '') : busca;

  type SemSortKey = 'cliente' | 'empresa' | 'vencimento' | 'diasAtraso' | 'valor';
  const [semSortKey, setSemSortKey] = useState<SemSortKey | null>(null);
  const [semSortDir, setSemSortDir] = useState<'asc' | 'desc'>('asc');
  const toggleSemSort = (key: SemSortKey) => {
    if (semSortKey === key) { if (semSortDir === 'asc') setSemSortDir('desc'); else { setSemSortKey(null); setSemSortDir('asc'); } }
    else { setSemSortKey(key); setSemSortDir('asc'); }
  };

  const cobrancasSemanaisFiltradas = useMemo(() => {
    let list = cobrancasSemanais.filter((c) => {
      if (filtroSituacaoSem !== 'todos' && (c.situacaoTitulo ?? 'normal') !== filtroSituacaoSem) return false;
      if (!effectiveSearch.trim()) return true;
      const q = effectiveSearch.toLowerCase();
      return c.cliente.toLowerCase().includes(q) || c.empresa.toLowerCase().includes(q) || (c.doc ?? '').includes(q);
    });
    if (semSortKey) {
      list = [...list].sort((a, b) => {
        let cmp = 0;
        switch (semSortKey) {
          case 'cliente': cmp = a.cliente.localeCompare(b.cliente, 'pt-BR'); break;
          case 'empresa': cmp = a.empresa.localeCompare(b.empresa, 'pt-BR'); break;
          case 'vencimento': cmp = a.vencimento.localeCompare(b.vencimento); break;
          case 'diasAtraso': cmp = a.diasAtraso - b.diasAtraso; break;
          case 'valor': cmp = a.valor - b.valor; break;
        }
        return semSortDir === 'desc' ? -cmp : cmp;
      });
    }
    return list;
  }, [cobrancasSemanais, effectiveSearch, filtroSituacaoSem, semSortKey, semSortDir]);

  type LigSortKey = 'cliente' | 'dataLigacao' | 'tipoSolicitacao' | 'status' | 'descricao';
  const [ligSortKey, setLigSortKey] = useState<LigSortKey | null>(null);
  const [ligSortDir, setLigSortDir] = useState<'asc' | 'desc'>('asc');
  const toggleLigSort = (key: LigSortKey) => {
    if (ligSortKey === key) { if (ligSortDir === 'asc') setLigSortDir('desc'); else { setLigSortKey(null); setLigSortDir('asc'); } }
    else { setLigSortKey(key); setLigSortDir('asc'); }
  };

  type RegSortKey = 'cliente' | 'regraAtual' | 'canalEnvio' | 'statusEnvio' | 'vencimento' | 'valor' | 'situacaoTitulo';
  const [regSortKey, setRegSortKey] = useState<RegSortKey | null>(null);
  const [regSortDir, setRegSortDir] = useState<'asc' | 'desc'>('asc');
  const toggleRegSort = (key: RegSortKey) => {
    if (regSortKey === key) { if (regSortDir === 'asc') setRegSortDir('desc'); else { setRegSortKey(null); setRegSortDir('asc'); } }
    else { setRegSortKey(key); setRegSortDir('asc'); }
  };

  const titulosFiltrados = useMemo(() => {
    let list = titulos.filter((titulo) => {
      const matchBusca = !effectiveSearch.trim() ||
        titulo.cliente.toLowerCase().includes(effectiveSearch.toLowerCase()) ||
        (titulo.doc ?? '').includes(effectiveSearch);
      const matchRegra = filtroRegra === 'todos' || titulo.regraAtual === filtroRegra;
      const matchCanal = filtroCanal === 'todos' || titulo.canalEnvio === filtroCanal;
      const matchStatus = filtroStatus === 'todos' || titulo.statusEnvio === filtroStatus;
      const matchSituacaoTitulo = filtroSituacaoTitulo === 'todos' || titulo.situacaoTitulo === filtroSituacaoTitulo;
      return matchBusca && matchRegra && matchCanal && matchStatus && matchSituacaoTitulo;
    });
    if (regSortKey) {
      list = [...list].sort((a, b) => {
        let cmp = 0;
        switch (regSortKey) {
          case 'cliente': cmp = a.cliente.localeCompare(b.cliente, 'pt-BR'); break;
          case 'regraAtual': cmp = a.regraAtual.localeCompare(b.regraAtual); break;
          case 'canalEnvio': cmp = a.canalEnvio.localeCompare(b.canalEnvio); break;
          case 'statusEnvio': cmp = a.statusEnvio.localeCompare(b.statusEnvio); break;
          case 'vencimento': cmp = a.vencimento.localeCompare(b.vencimento); break;
          case 'valor': cmp = a.valor - b.valor; break;
          case 'situacaoTitulo': cmp = a.situacaoTitulo.localeCompare(b.situacaoTitulo); break;
        }
        return regSortDir === 'desc' ? -cmp : cmp;
      });
    }
    return list;
  }, [titulos, effectiveSearch, filtroRegra, filtroCanal, filtroStatus, filtroSituacaoTitulo, regSortKey, regSortDir]);

  const [ligacoesReativas, setLigacoesReativas] = useState<LigacaoReativa[]>(MOCK_LIGACOES_REATIVAS);
  const [ligacaoSelecionada, setLigacaoSelecionada] = useState<LigacaoReativa | null>(null);
  const [modalLigacaoViewOpen, setModalLigacaoViewOpen] = useState(false);
  const [modalNovaLigacaoOpen, setModalNovaLigacaoOpen] = useState(false);
  const [cobrancaSelecionada, setCobrancaSelecionada] = useState<CobrancaSemanal | null>(null);
  const [modalCobrancaOpen, setModalCobrancaOpen] = useState(false);
  const [cobrancaModalTab, setCobrancaModalTab] = useState<'contato' | 'informacoes'>('contato');
  const [telefoneManual, setTelefoneManual] = useState('');
  const [mostrarAlertaTelefone, setMostrarAlertaTelefone] = useState(false);
  const [showDialer, setShowDialer] = useState(false);
  const [exibirMaisDetalhes, setExibirMaisDetalhes] = useState(false);
  const [formCobranca, setFormCobranca] = useState({ telefoneAtualizado: '', tipoCobranca: '', situacao: '', valorRecuperado: '', dataCobranca: '', historico: '', dataPrevisao: '' });
  const [formNovaLigacao, setFormNovaLigacao] = useState({
    dataLigacao: '',
    nomeCliente: '',
    doc: '',
    email: '',
    telefoneOrigem: '',
    tipoSolicitacao: '',
    descricao: '',
  });
  const [resumoModalOpen, setResumoModalOpen] = useState(false);
  const [tipoResumo, setTipoResumo] = useState<'semanais' | 'resgatar' | 'realizadas' | 'pendentes' | null>(null);

  const ligacoesReativasFiltradas = useMemo(() => {
    let list = ligacoesReativas.filter((l) => {
      if (filtroStatusLig !== 'todos' && l.status !== filtroStatusLig) return false;
      if (!effectiveSearch.trim()) return true;
      const q = effectiveSearch.toLowerCase();
      return l.cliente.toLowerCase().includes(q) || (l.doc ?? '').toLowerCase().includes(q);
    });
    if (ligSortKey) {
      list = [...list].sort((a, b) => {
        let cmp = 0;
        switch (ligSortKey) {
          case 'cliente': cmp = a.cliente.localeCompare(b.cliente, 'pt-BR'); break;
          case 'dataLigacao': cmp = a.dataLigacao.localeCompare(b.dataLigacao); break;
          case 'tipoSolicitacao': cmp = a.tipoSolicitacao.localeCompare(b.tipoSolicitacao); break;
          case 'status': cmp = a.status.localeCompare(b.status); break;
          case 'descricao': cmp = a.descricao.localeCompare(b.descricao, 'pt-BR'); break;
        }
        return ligSortDir === 'desc' ? -cmp : cmp;
      });
    }
    return list;
  }, [ligacoesReativas, effectiveSearch, filtroStatusLig, ligSortKey, ligSortDir]);

  const valorAResgatar = titulos.reduce((s, t) => s + t.valor, 0);
  const cobrancasPendentes = cobrancasSemanais.length;
  const notificacoesReativas = ligacoesReativas.filter((l) => l.status === 'pendente' || l.status === 'fila-espera').length;

  const handleAbrirNovaLigacao = () => setModalNovaLigacaoOpen(true);
  const handleSalvarNovaLigacao = () => {
    if (!formNovaLigacao.nomeCliente.trim() || !formNovaLigacao.tipoSolicitacao) return;
    const nova: LigacaoReativa = {
      id: `L${Date.now()}`,
      cliente: formNovaLigacao.nomeCliente,
      doc: formNovaLigacao.doc || undefined,
      email: formNovaLigacao.email?.trim() || undefined,
      telefoneOrigem: formNovaLigacao.telefoneOrigem?.trim() || undefined,
      dataLigacao: formNovaLigacao.dataLigacao ? new Date(formNovaLigacao.dataLigacao).toISOString() : new Date().toISOString(),
      tipoSolicitacao: formNovaLigacao.tipoSolicitacao,
      status: 'pendente',
      descricao: formNovaLigacao.descricao || 'Sem descrição.',
    };
    setLigacoesReativas((prev) => [nova, ...prev]);
    setFormNovaLigacao({ dataLigacao: '', nomeCliente: '', doc: '', email: '', telefoneOrigem: '', tipoSolicitacao: '', descricao: '' });
    setModalNovaLigacaoOpen(false);
  };

  const handleDialerKey = (value: string) => {
    setTelefoneManual((prev) => prev + value);
  };

  const handleDialerBackspace = () => {
    setTelefoneManual((prev) => prev.slice(0, -1));
  };

  const handleDialerClear = () => {
    setTelefoneManual('');
  };
  const handleRetornarOuAtenderLigacao = (id: string) => {
    setLigacoesReativas((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'atendido' as StatusReativa } : l)));
    toast.success('Ligação reativa registrada como atendida.');
    setModalLigacaoViewOpen(false);
    setLigacaoSelecionada(null);
  };
  const openModalCobranca = (c: CobrancaSemanal) => {
    setCobrancaSelecionada(c);
    setModalCobrancaOpen(true);
    setCobrancaModalTab('contato');
    setTelefoneManual('');
    setMostrarAlertaTelefone(false);
    setExibirMaisDetalhes(false);
    setFormCobranca({ telefoneAtualizado: '', tipoCobranca: '', situacao: 'Em Andamento', valorRecuperado: '', dataCobranca: '', historico: '', dataPrevisao: '' });
  };
  const handleSalvarInformacoesCobranca = async () => {
    if (!cobrancaSelecionada) return;
    try {
      await japreceiveApi.postHistoricoCobranca({
        tituloId: cobrancaSelecionada.id,
        statusCobranca: (formCobranca.situacao as 'Em Andamento' | 'Pago' | 'Negativado' | 'Juridico' | 'Aguardando') || 'Em Andamento',
        tipoCobranca: formCobranca.tipoCobranca || undefined,
        historico: formCobranca.historico || undefined,
        valorRecuperado: Number(formCobranca.valorRecuperado) > 0 ? Number(formCobranca.valorRecuperado) : undefined,
      });
      fetchCobrancasSemanais();
      fetchHistoricos();
      setModalCobrancaOpen(false);
      setCobrancaSelecionada(null);
    } catch (err: any) {
      setErroHistoricos(err?.response?.data?.message || err?.message || 'Erro ao salvar histórico da cobrança.');
    }
  };

  // Revisitas
  const [revisitas, setRevisitas] = useState<RevisitaItem[]>(MOCK_REVISITAS);
  const [loadingRevisitas, setLoadingRevisitas] = useState(false);
  const [erroRevisitas, setErroRevisitas] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'revisitas') {
      setErroRevisitas(null);
      setLoadingRevisitas(true);
      japreceiveApi
        .getRevisitas()
        .then((list) => setRevisitas(Array.isArray(list) && list.length > 0 ? list : MOCK_REVISITAS))
        .catch((err) => {
          setRevisitas(MOCK_REVISITAS);
          setErroRevisitas(err?.response?.data?.message || err?.message || 'Erro ao carregar revisitas.');
        })
        .finally(() => setLoadingRevisitas(false));
    }
  }, [activeTab]);

  type RevSortKey = 'cliente' | 'empresa' | 'vencimento' | 'diasAtraso' | 'valor' | 'statusCobranca';
  const [revSortKey, setRevSortKey] = useState<RevSortKey | null>(null);
  const [revSortDir, setRevSortDir] = useState<'asc' | 'desc'>('asc');
  const toggleRevSort = (key: RevSortKey) => {
    if (revSortKey === key) { if (revSortDir === 'asc') setRevSortDir('desc'); else { setRevSortKey(null); setRevSortDir('asc'); } }
    else { setRevSortKey(key); setRevSortDir('asc'); }
  };

  const revisitasFiltradas = useMemo(() => {
    return revisitas.filter((r) => {
      if (filtroStatusRev !== 'todos' && String(r.statusCobranca ?? '') !== filtroStatusRev) return false;
      if (!effectiveSearch.trim()) return true;
      const q = effectiveSearch.toLowerCase();
      return (
        r.cliente.toLowerCase().includes(q) ||
        r.empresa.toLowerCase().includes(q) ||
        (r.doc ?? '').toLowerCase().includes(q)
      );
    });
  }, [revisitas, filtroStatusRev, effectiveSearch]);

  const revisitasOrdenadas = useMemo(() => {
    let list = [...revisitasFiltradas];
    if (revSortKey) {
      list.sort((a, b) => {
        let cmp = 0;
        switch (revSortKey) {
          case 'cliente': cmp = a.cliente.localeCompare(b.cliente, 'pt-BR'); break;
          case 'empresa': cmp = a.empresa.localeCompare(b.empresa, 'pt-BR'); break;
          case 'vencimento': cmp = a.vencimento.localeCompare(b.vencimento); break;
          case 'diasAtraso': cmp = a.diasAtraso - b.diasAtraso; break;
          case 'valor': cmp = a.valor - b.valor; break;
          case 'statusCobranca': cmp = String(a.statusCobranca ?? '').localeCompare(String(b.statusCobranca ?? ''), 'pt-BR'); break;
        }
        return revSortDir === 'desc' ? -cmp : cmp;
      });
    }
    return list;
  }, [revisitasFiltradas, revSortKey, revSortDir]);

  // Históricos – filtros e regras de negócio (HistoricosInterface)
  const [historicos, setHistoricos] = useState<HistoricoTitulo[]>(MOCK_HISTORICOS);
  const [loadingHistoricos, setLoadingHistoricos] = useState(false);
  const [historicoDetalheOpen, setHistoricoDetalheOpen] = useState(false);
  const [loadingHistoricoDetalhe, setLoadingHistoricoDetalhe] = useState(false);
  const [historicoDetalheErro, setHistoricoDetalheErro] = useState<string | null>(null);
  const [historicoDetalheData, setHistoricoDetalheData] = useState<JapReceiveHistoricoDetalhe | null>(null);
  const [gotoRawHistoricoModal, setGotoRawHistoricoModal] = useState<HistoricoTitulo | null>(null);

  const fetchHistoricos = useCallback((cobradorId?: string) => {
    setErroHistoricos(null);
    setLoadingHistoricos(true);
    japreceiveApi
      .getHistoricos(cobradorId && cobradorId !== 'todos' ? { cobradorId } : undefined)
      .then((list) => setHistoricos(Array.isArray(list) && (list as HistoricoTitulo[]).length > 0 ? (list as HistoricoTitulo[]) : MOCK_HISTORICOS))
      .catch((err) => {
        setHistoricos(MOCK_HISTORICOS);
        setErroHistoricos(err?.response?.data?.message || err?.message || 'Erro ao carregar histórico.');
      })
      .finally(() => setLoadingHistoricos(false));
  }, []);

  const [buscaHist, setBuscaHist] = useState('');
  const [filtroStatusHist, setFiltroStatusHist] = useState<string>('todos');
  const [filtroCobradorHist, setFiltroCobradorHist] = useState<string>('todos');
  const [filtroSituacaoHist, setFiltroSituacaoHist] = useState<string>('todos');
  const [filtroReguaHist, setFiltroReguaHist] = useState<string>('todos');
  const [filtroValorHist, setFiltroValorHist] = useState<string>('todos');
  const [filtroFonteHist, setFiltroFonteHist] = useState<'todos' | 'goto' | 'interno'>('todos');
  const [dataInicioHist, setDataInicioHist] = useState('');
  const [dataFimHist, setDataFimHist] = useState('');
  /** Central de filtros do histórico inicia recolhida. */
  const [filtrosHistOpen, setFiltrosHistOpen] = useState(false);

  useEffect(() => {
    setShowFiltersPanel(false);
    setShowSemanaisFiltersPanel(false);
    setShowLigFiltersPanel(false);
    setFiltrosHistOpen(false);
    setShowRevFiltersPanel(false);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'historicos') {
      const params: { cobradorId?: string; fonte?: 'todos' | 'goto' | 'interno' } = { fonte: filtroFonteHist };
      if (filtroCobradorHist !== 'todos') params.cobradorId = filtroCobradorHist;
      setErroHistoricos(null);
      setLoadingHistoricos(true);
      japreceiveApi
        .getHistoricos(params)
        .then((list) => setHistoricos(Array.isArray(list) && (list as HistoricoTitulo[]).length > 0 ? (list as HistoricoTitulo[]) : MOCK_HISTORICOS))
        .catch((err) => {
          setHistoricos(MOCK_HISTORICOS);
          setErroHistoricos(err?.response?.data?.message || err?.message || 'Erro ao carregar histórico.');
        })
        .finally(() => setLoadingHistoricos(false));
    }
  }, [activeTab, filtroCobradorHist, filtroFonteHist]);

  type HistSortKey = 'cliente' | 'cobrador' | 'statusCobranca' | 'reguaAtual' | 'vencimento' | 'diasAtraso' | 'valor' | 'fonte';
  const [histSortKey, setHistSortKey] = useState<HistSortKey | null>(null);
  const [histSortDir, setHistSortDir] = useState<'asc' | 'desc'>('asc');
  const toggleHistSort = (key: HistSortKey) => {
    if (histSortKey === key) { if (histSortDir === 'asc') setHistSortDir('desc'); else { setHistSortKey(null); setHistSortDir('asc'); } }
    else { setHistSortKey(key); setHistSortDir('asc'); }
  };

  const historicosFiltrados = useMemo(() => {
    const filtered = historicos.filter((historico) => {
      const matchBusca = !buscaHist.trim() ||
        historico.cliente.toLowerCase().includes(buscaHist.toLowerCase()) ||
        (historico.doc ?? '').includes(buscaHist);
      const statusMatch =
        filtroStatusHist === 'todos' ||
        historico.statusCobranca === filtroStatusHist ||
        (STATUS_HIST_FILTER_TO_API[filtroStatusHist]?.includes(historico.statusCobranca) ?? false);
      const matchCobrador = filtroCobradorHist === 'todos' || historico.cobradorId === filtroCobradorHist;
      const matchSituacao = filtroSituacaoHist === 'todos' || historico.situacaoTitulo === filtroSituacaoHist;
      const matchRegua = filtroReguaHist === 'todos' || historico.reguaAtual === filtroReguaHist;
      const matchFonte = filtroFonteHist === 'todos' ||
        (filtroFonteHist === 'goto' ? historico.fonteHistorico === 'GOTO' : historico.fonteHistorico === 'INTERNO');
      let matchValor = true;
      if (filtroValorHist === 'acima20k') matchValor = historico.valor >= 20000;
      else if (filtroValorHist === 'abaixo20k') matchValor = historico.valor < 20000;
      let matchData = true;
      const dataAcao = new Date(historico.dataUltimaAcao);
      if (dataInicioHist) {
        const inicio = new Date(dataInicioHist);
        inicio.setHours(0, 0, 0, 0);
        matchData = matchData && dataAcao >= inicio;
      }
      if (dataFimHist) {
        const fim = new Date(dataFimHist);
        fim.setHours(23, 59, 59, 999);
        matchData = matchData && dataAcao <= fim;
      }
      return matchBusca && statusMatch && matchCobrador && matchSituacao && matchRegua && matchFonte && matchValor && matchData;
    });
    if (!histSortKey) return filtered;
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (histSortKey) {
        case 'cliente': cmp = a.cliente.localeCompare(b.cliente, 'pt-BR'); break;
        case 'cobrador': cmp = a.cobrador.localeCompare(b.cobrador, 'pt-BR'); break;
        case 'statusCobranca': cmp = String(a.statusCobranca).localeCompare(String(b.statusCobranca), 'pt-BR'); break;
        case 'reguaAtual': cmp = (a.reguaAtual ?? '').localeCompare(b.reguaAtual ?? '', 'pt-BR'); break;
        case 'vencimento': cmp = a.vencimento.localeCompare(b.vencimento); break;
        case 'diasAtraso': cmp = a.diasAtraso - b.diasAtraso; break;
        case 'valor': cmp = a.valor - b.valor; break;
        case 'fonte': {
          const ord = (f?: string) => (f === 'GOTO' ? 0 : f === 'INTERNO' ? 1 : 2);
          cmp = ord(a.fonteHistorico) - ord(b.fonteHistorico);
          break;
        }
      }
      return histSortDir === 'desc' ? -cmp : cmp;
    });
  }, [
    historicos, buscaHist, filtroStatusHist, filtroCobradorHist, filtroSituacaoHist, filtroReguaHist,
    filtroFonteHist, filtroValorHist, dataInicioHist, dataFimHist, histSortKey, histSortDir,
  ]);

  const cobradoresHist = Array.from(
    new Map(
      historicos
        .filter((h) => Boolean(h.cobradorId))
        .map((h) => [h.cobradorId, { id: h.cobradorId, nome: h.cobrador }])
    ).values()
  );

  const statusApiToLabel: Record<string, string> = {
    'Em Andamento': 'Em Andamento',
    'Pago': 'Pago',
    'Negativado': 'Negativado',
    'Juridico': 'Jurídico',
    'Aguardando': 'Aguardando',
    ABERTO: 'Em Andamento',
    PARCIAL: 'Em Andamento',
    PAGO: 'Pago',
    CANCELADO: 'Negativado',
    RENEGOCIADO: 'Jurídico',
  };
  const statusHistLabel = (status: string) => statusApiToLabel[status] || status;
  const isGoToRawHistorico = (h: HistoricoTitulo) => h.rawGoTo === true || h.id.startsWith('goto-raw-');
  const safeFormatDateBR = (value: string) => {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : formatDateBR(value);
  };
  const safeFormatDateTimeBR = (value: string) => {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };
  const cobrancasRealizadas = historicos.filter((h) => ['Pago', 'Negativado', 'Juridico', 'PAGO', 'CANCELADO', 'RENEGOCIADO'].includes(h.statusCobranca)).length;
  const historicosRecentes = [...historicos]
    .sort((a, b) => new Date(b.dataUltimaAcao).getTime() - new Date(a.dataUltimaAcao).getTime())
    .slice(0, 3);
  const valorRecuperadoTotal = historicos
    .filter((h) => ['Pago', 'PAGO'].includes(String(h.statusCobranca)))
    .reduce((s, h) => s + h.valor, 0);
  const valorEmNegociacao = historicos
    .filter((h) => ['Em Andamento', 'ABERTO', 'PARCIAL', 'Aguardando'].includes(String(h.statusCobranca)))
    .reduce((s, h) => s + h.valor, 0);
  const valorPendenteTotal = cobrancasSemanais.reduce((s, c) => s + c.valor, 0);
  const taxaSucessoReal = historicos.length > 0 ? Math.round((cobrancasRealizadas / historicos.length) * 100) : 0;
  const valorMedioReal = cobrancasRealizadas > 0 ? valorRecuperadoTotal / cobrancasRealizadas : 0;
  const urgenciaCritica = cobrancasSemanais.filter((c) => c.diasAtraso > 30);
  const urgenciaAlta = cobrancasSemanais.filter((c) => c.diasAtraso >= 15 && c.diasAtraso <= 30);
  const urgenciaMedia = cobrancasSemanais.filter((c) => c.diasAtraso > 0 && c.diasAtraso < 15);

  const getStatusColorHist = (status: string) => {
    const label = statusHistLabel(status);
    const colors: Record<string, string> = {
      'Em Andamento': 'bg-info-100 text-info-800 border-info-200',
      'Pago': 'bg-success-100 text-success-800 border-success-200',
      'Negativado': 'bg-error-100 text-error-800 border-error-200',
      'Juridico': 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/15',
      'Jurídico': 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/15',
      'Aguardando': 'bg-warning-100 text-warning-800 border-warning-200',
    };
    return colors[label] || colors[status] || 'bg-japhub-gray-light text-japhub-gray-medium border-japhub-gray-light';
  };

  const handleLimparFiltrosHist = () => {
    setBuscaHist('');
    setFiltroStatusHist('todos');
    setFiltroCobradorHist('todos');
    setFiltroSituacaoHist('todos');
    setFiltroReguaHist('todos');
    setFiltroValorHist('todos');
    setFiltroFonteHist('todos');
    setDataInicioHist('');
    setDataFimHist('');
  };
  const handleOpenHistoricoDetalhe = async (historico: HistoricoTitulo) => {
    if (isGoToRawHistorico(historico)) {
      setGotoRawHistoricoModal(historico);
      setHistoricoDetalheData(null);
      setHistoricoDetalheErro(null);
      setLoadingHistoricoDetalhe(false);
      setHistoricoDetalheOpen(true);
      return;
    }
    setGotoRawHistoricoModal(null);
    setHistoricoDetalheOpen(true);
    setLoadingHistoricoDetalhe(true);
    setHistoricoDetalheErro(null);
    setHistoricoDetalheData(null);
    try {
      const detalhe = await japreceiveApi.getHistoricoDetalhe(historico.tituloId ?? historico.id);
      setHistoricoDetalheData(detalhe);
    } catch (err: any) {
      setHistoricoDetalheErro(err?.response?.data?.message || err?.message || 'Erro ao carregar detalhes.');
    } finally {
      setLoadingHistoricoDetalhe(false);
    }
  };
  const filtrosAtivosHist = [
    buscaHist.trim() !== '',
    filtroStatusHist !== 'todos',
    filtroCobradorHist !== 'todos',
    filtroFonteHist !== 'todos',
    filtroSituacaoHist !== 'todos',
    filtroReguaHist !== 'todos',
    filtroValorHist !== 'todos',
    dataInicioHist !== '',
    dataFimHist !== '',
  ].filter(Boolean).length;


  const getRegraColor = (regra: string) => {
    const colors: Record<string, string> = {
      'D-7': 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/15',
      'D-3': 'bg-japhub-gray-light text-japhub-gray-medium border-japhub-gray-medium/15',
      'D-0': 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30',
      'D+1': 'bg-japhub-gray-light text-japhub-gray-dark border-japhub-gray-medium/30',
      'D+3': 'bg-japhub-gray-medium/30 text-japhub-gray-dark border-japhub-gray-medium/30',
      'D+5': 'bg-japhub-gray-medium/30 text-japhub-gray-dark border-japhub-gray-medium/30',
      'D+7': 'bg-japhub-gray-medium/30 text-white border-japhub-gray-medium',
      'D+10': 'bg-japhub-gray-medium text-white border-japhub-gray-medium',
    };
    return colors[regra] || 'bg-japhub-gray-light text-japhub-gray-medium border-japhub-gray-light';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Enviado: 'bg-success-100 text-success-800 border-success-200',
      Pendente: 'bg-warning-100 text-warning-800 border-warning-200',
      Erro: 'bg-error-100 text-error-800 border-error-200',
    };
    return colors[status] || 'bg-japhub-gray-light text-japhub-gray-medium border-japhub-gray-light';
  };

  const handleClearFilters = () => {
    setBusca('');
    setFiltroRegra('todos');
    setFiltroCanal('todos');
    setFiltroStatus('todos');
    setFiltroSituacaoTitulo('todos');
  };

  const reguaActiveFilters = [filtroRegra !== 'todos', filtroCanal !== 'todos', filtroStatus !== 'todos', filtroSituacaoTitulo !== 'todos'].filter(Boolean).length;

  const semanaisActiveFilterCount = filtroSituacaoSem !== 'todos' ? 1 : 0;
  const ligActiveFilterCount = filtroStatusLig !== 'todos' ? 1 : 0;
  const revActiveFilterCount = filtroStatusRev !== 'todos' ? 1 : 0;

  const toolbarActiveFiltersCount =
    activeTab === 'regua-automatica'
      ? reguaActiveFilters
      : activeTab === 'historicos'
        ? filtrosAtivosHist
        : activeTab === 'cobrancas-semanais'
          ? semanaisActiveFilterCount
          : activeTab === 'ligacoes-reativas'
            ? ligActiveFilterCount
            : activeTab === 'revisitas'
              ? revActiveFilterCount
              : 0;

  const filtersPanelVisible =
    (activeTab === 'regua-automatica' && showFiltersPanel) ||
    (activeTab === 'historicos' && filtrosHistOpen) ||
    (activeTab === 'cobrancas-semanais' && showSemanaisFiltersPanel) ||
    (activeTab === 'ligacoes-reativas' && showLigFiltersPanel) ||
    (activeTab === 'revisitas' && showRevFiltersPanel);

  const toggleToolbarFilters = useCallback(() => {
    switch (activeTab) {
      case 'regua-automatica':
        setShowFiltersPanel((p) => !p);
        break;
      case 'historicos':
        setFiltrosHistOpen((p) => !p);
        break;
      case 'cobrancas-semanais':
        setShowSemanaisFiltersPanel((p) => !p);
        break;
      case 'ligacoes-reativas':
        setShowLigFiltersPanel((p) => !p);
        break;
      case 'revisitas':
        setShowRevFiltersPanel((p) => !p);
        break;
      default:
        break;
    }
  }, [activeTab]);

  useEffect(() => {
    onToolbarMetricsChange?.({ activeFilterCount: toolbarActiveFiltersCount });
  }, [toolbarActiveFiltersCount, onToolbarMetricsChange]);

  useImperativeHandle(ref, () => ({
    showFilters: filtersPanelVisible,
    toggleFilters: toggleToolbarFilters,
    activeFiltersCount: toolbarActiveFiltersCount,
    activeSubTab: activeTab,
    setActiveSubTab: setActiveTab,
    openNovaLigacao: handleAbrirNovaLigacao,
    subTabBadges: {
      'ligacoes-reativas': notificacoesReativas > 0 ? notificacoesReativas : undefined,
      'revisitas': revisitas.length > 0 ? revisitas.length : undefined,
    },
  }), [
    filtersPanelVisible,
    toggleToolbarFilters,
    toolbarActiveFiltersCount,
    activeTab,
    notificacoesReativas,
    revisitas.length,
  ]);

  const tabFilters: PageToolbarFilterOption[] = [
    { id: 'cobrancas-semanais', label: 'Cobranças Semanais', icon: FileText },
    { id: 'ligacoes-reativas', label: 'Ligações Reativas', icon: Bell, badge: notificacoesReativas > 0 ? notificacoesReativas : undefined },
    { id: 'regua-automatica', label: 'Régua Automática', icon: Clock },
    { id: 'historicos', label: 'Históricos', icon: History },
    { id: 'revisitas', label: 'Revisitas', icon: RotateCcw, badge: revisitas.length > 0 ? revisitas.length : undefined },
  ];

  const pillBtn = (id: TabValue, label: string, icon: React.ReactNode, badge?: number) => (
    <button
      key={id}
      type="button"
      onClick={() => setActiveTab(id)}
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap',
        activeTab === id
          ? 'bg-japhub-gray-dark text-white'
          : 'bg-white text-japhub-gray-medium border border-japhub-gray-light hover:bg-japhub-gray-light',
      )}
    >
      {icon}
      {label}
      {badge != null && badge > 0 && (
        <span className="ml-1 rounded-full bg-error-500 text-white text-xs px-1.5 py-0.5 leading-none">{badge}</span>
      )}
    </button>
  );

  const kpiCards = (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {([
        { key: 'semanais' as const, label: 'Cobranças Semanais', value: String(cobrancasSemanais.length), Icon: FileText, color: 'text-japhub-black' },
        { key: 'resgatar' as const, label: 'Valor a Resgatar', value: formatCurrency(valorAResgatar), Icon: TrendingUp, color: 'text-japhub-black' },
        { key: 'realizadas' as const, label: 'Realizadas', value: String(cobrancasRealizadas), Icon: CheckCircle, color: 'text-success-600' },
        { key: 'pendentes' as const, label: 'Pendentes', value: String(cobrancasPendentes), Icon: AlertCircle, color: 'text-error-600' },
      ] as const).map(({ key, label, value, Icon, color }) => (
        <button key={key} type="button" onClick={() => { setTipoResumo(key); setResumoModalOpen(true); }} className="bg-white rounded-xl border border-japhub-gray-medium/15 p-3 text-left hover:border-japhub-gray-medium/30 transition-all">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="rounded-lg bg-japhub-gray-dark p-1.5"><Icon className="size-3.5 text-white" /></div>
            <span className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium truncate">{label}</span>
          </div>
          <p className={clsx('text-base font-bold tabular-nums truncate', color)}>{value}</p>
        </button>
      ))}
    </section>
  );

  const SortThSem = ({ label, sortKey: sk, align }: { label: string; sortKey: SemSortKey; align?: string }) => (
    <th className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', align)} onClick={() => toggleSemSort(sk)}>
      <span className={clsx('inline-flex items-center gap-1', align === 'text-right' ? 'justify-end' : align === 'text-center' ? 'justify-center' : '')}>
        {label}
        {semSortKey === sk ? (semSortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
      </span>
    </th>
  );

  const SortThLig = ({ label, sortKey: sk, align }: { label: string; sortKey: LigSortKey; align?: string }) => (
    <th className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', align)} onClick={() => toggleLigSort(sk)}>
      <span className={clsx('inline-flex items-center gap-1', align === 'text-right' ? 'justify-end' : align === 'text-center' ? 'justify-center' : '')}>
        {label}
        {ligSortKey === sk ? (ligSortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
      </span>
    </th>
  );

  const SortThReg = ({ label, sortKey: sk, align }: { label: string; sortKey: RegSortKey; align?: string }) => (
    <th className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', align)} onClick={() => toggleRegSort(sk)}>
      <span className={clsx('inline-flex items-center gap-1', align === 'text-right' ? 'justify-end' : align === 'text-center' ? 'justify-center' : '')}>
        {label}
        {regSortKey === sk ? (regSortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
      </span>
    </th>
  );

  const SortThHist = ({ label, sortKey: sk, align }: { label: string; sortKey: HistSortKey; align?: string }) => (
    <th className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', align)} onClick={() => toggleHistSort(sk)}>
      <span className={clsx('inline-flex items-center gap-1', align === 'text-right' ? 'justify-end' : align === 'text-center' ? 'justify-center' : '')}>
        {label}
        {histSortKey === sk ? (histSortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
      </span>
    </th>
  );

  const SortThRev = ({ label, sortKey: sk, align }: { label: string; sortKey: RevSortKey; align?: string }) => (
    <th className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', align)} onClick={() => toggleRevSort(sk)}>
      <span className={clsx('inline-flex items-center gap-1', align === 'text-right' ? 'justify-end' : align === 'text-center' ? 'justify-center' : '')}>
        {label}
        {revSortKey === sk ? (revSortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <ArrowUpDown className="w-3 h-3 opacity-30" />}
      </span>
    </th>
  );

  const INPUT_FILTER = 'h-9 rounded-lg border border-japhub-gray-medium/20 bg-white px-3 text-sm text-japhub-black focus-visible:border-japhub-gray-dark focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15';

  const reguaFiltersPanel = showFiltersPanel ? (
    <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 mb-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Régua</label>
          <select value={filtroRegra} onChange={(e) => setFiltroRegra(e.target.value)} className={INPUT_FILTER}>
            <option value="todos">Todas</option>
            {(['D-7', 'D-3', 'D-0', 'D+1', 'D+5', 'D+10'] as const).map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Canal</label>
          <select value={filtroCanal} onChange={(e) => setFiltroCanal(e.target.value)} className={INPUT_FILTER}>
            <option value="todos">Todos</option>
            <option value="Email">Email</option>
            <option value="WhatsApp">WhatsApp</option>
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Status</label>
          <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)} className={INPUT_FILTER}>
            <option value="todos">Todos</option>
            <option value="Enviado">Enviado</option>
            <option value="Pendente">Pendente</option>
            <option value="Erro">Erro</option>
          </select>
        </div>
        <div className="flex flex-col gap-0.5">
          <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Situação</label>
          <select value={filtroSituacaoTitulo} onChange={(e) => setFiltroSituacaoTitulo(e.target.value)} className={INPUT_FILTER}>
            <option value="todos">Todas</option>
            <option value="normal">Normal</option>
            <option value="spc">SPC / Negativado</option>
          </select>
        </div>
        <button type="button" onClick={handleClearFilters} className="h-9 px-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors">
          Limpar
        </button>
      </div>
    </div>
  ) : null;

  const tabContent = (
    <>
      {activeTab === 'cobrancas-semanais' && (
        <div className="space-y-3">
          {showSemanaisFiltersPanel && (
            <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 mb-1">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-0.5">
                  <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Situação do título</label>
                  <select
                    value={filtroSituacaoSem}
                    onChange={(e) => setFiltroSituacaoSem(e.target.value as 'todos' | 'normal' | 'spc')}
                    className={INPUT_FILTER}
                  >
                    <option value="todos">Todas</option>
                    <option value="normal">Normal</option>
                    <option value="spc">SPC / Negativado</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setFiltroSituacaoSem('todos')}
                  className="h-9 px-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors"
                >
                  Limpar
                </button>
              </div>
            </div>
          )}
          {erroCobrancasSemanais && (
            <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
              {erroCobrancasSemanais}
            </div>
          )}
          {loadingCobrancasSemanais ? (
            <p className="text-japhub-gray-medium py-12 text-center">Carregando cobranças semanais...</p>
          ) : cobrancasSemanaisFiltradas.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-japhub-gray-medium">Nenhum título atribuído a você esta semana.</p>
              <p className="text-sm text-japhub-gray-medium">Os títulos são distribuídos automaticamente pela carteira semanal e régua de cobrança.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-japhub-gray-medium/15 bg-white">
              <table className="w-full text-left min-w-[900px]">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-200/80">
                    <SortThSem label="Cliente" sortKey="cliente" />
                    <SortThSem label="Empresa" sortKey="empresa" />
                    <SortThSem label="Vencimento" sortKey="vencimento" />
                    <SortThSem label="Atraso" sortKey="diasAtraso" align="text-center" />
                    <SortThSem label="Valor" sortKey="valor" align="text-right" />
                    <th className="px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider text-center">Situação</th>
                    <th className="px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider text-center w-20">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-japhub-gray-light">
                  {cobrancasSemanaisFiltradas.map((c) => {
                    const atrasoBadge = c.diasAtraso >= 30
                      ? { cls: 'text-error-700 bg-error-50', label: `${c.diasAtraso}d` }
                      : c.diasAtraso >= 15
                        ? { cls: 'text-warning-700 bg-warning-50', label: `${c.diasAtraso}d` }
                        : c.diasAtraso > 0
                          ? { cls: 'text-japhub-gray-dark bg-japhub-gray-light', label: `${c.diasAtraso}d` }
                          : null;
                    return (
                      <tr key={c.id} onClick={() => openModalCobranca(c)} className="group hover:bg-japhub-gray-light/50 transition-colors cursor-pointer">
                        <td className="px-3 py-2 max-w-[200px]">
                          <p className="text-sm font-medium text-japhub-black truncate" title={c.cliente}>{c.cliente}</p>
                          {c.doc && <p className="text-xs text-japhub-gray-medium truncate" title={c.doc}>{c.doc}</p>}
                        </td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold bg-zinc-100 text-zinc-700 border-zinc-200">
                            {c.empresa}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">{formatDateBR(c.vencimento)}</td>
                        <td className="px-3 py-2 text-center">
                          {atrasoBadge ? (
                            <span className={clsx('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold tabular-nums', atrasoBadge.cls)}>
                              {atrasoBadge.label}
                            </span>
                          ) : (
                            <span className="text-xs text-japhub-gray-medium">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-sm font-medium text-japhub-black text-right tabular-nums whitespace-nowrap">{formatCurrency(c.valor)}</td>
                        <td className="px-3 py-2 text-center">
                          {c.situacaoTitulo === 'spc' ? (
                            <span className="inline-flex items-center gap-1 rounded border border-error-200 bg-error-100 px-1.5 py-0.5 text-xs font-semibold text-error-800">
                              <AlertTriangle className="size-3" /> SPC
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded border border-success-200 bg-success-50 px-1.5 py-0.5 text-xs font-semibold text-success-700">Normal</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <div className="flex justify-center gap-1">
                            <button type="button" className="p-1.5 rounded-lg hover:bg-zinc-200 transition-colors" aria-label="Ligar" onClick={(e) => { e.stopPropagation(); openModalCobranca(c); }}>
                              <Phone className="size-3.5 text-zinc-500 group-hover:text-zinc-700" />
                            </button>
                            <button type="button" className="p-1.5 rounded-lg hover:bg-zinc-200 transition-colors" aria-label="Mensagem" onClick={(e) => { e.stopPropagation(); openModalCobranca(c); }}>
                              <MessageSquare className="size-3.5 text-zinc-500 group-hover:text-zinc-700" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {([
              { v: cobrancasSemanaisFiltradas.length, l: 'Total', c: 'text-japhub-black' },
              { v: formatCurrency(cobrancasSemanaisFiltradas.reduce((s, c) => s + c.valor, 0)), l: 'Valor Total', c: 'text-japhub-black' },
              { v: cobrancasSemanaisFiltradas.filter((c) => c.diasAtraso >= 30).length, l: 'Atraso > 30d', c: 'text-warning-700' },
              { v: cobrancasSemanaisFiltradas.filter((c) => c.situacaoTitulo === 'spc').length, l: 'SPC', c: 'text-error-700' },
            ] as const).map(({ v, l, c }) => (
              <div key={l} className="bg-white border border-japhub-gray-medium/15 rounded-lg p-2.5">
                <p className={clsx('text-sm font-bold tabular-nums truncate', c)}>{v}</p>
                <p className="text-[11px] text-japhub-gray-medium">{l}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'ligacoes-reativas' && (
        <div className="space-y-3">
          {showLigFiltersPanel && (
            <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 mb-1">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-0.5">
                  <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Status</label>
                  <select
                    value={filtroStatusLig}
                    onChange={(e) => setFiltroStatusLig(e.target.value as 'todos' | StatusReativa)}
                    className={INPUT_FILTER}
                  >
                    <option value="todos">Todos</option>
                    <option value="pendente">Pendente</option>
                    <option value="atendido">Atendido</option>
                    <option value="resolvido">Resolvido</option>
                    <option value="fila-espera">Fila de espera</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setFiltroStatusLig('todos')}
                  className="h-9 px-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors"
                >
                  Limpar
                </button>
              </div>
            </div>
          )}
          {erroLigacoes && (
            <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
              {erroLigacoes}
            </div>
          )}
          {loadingLigacoes ? (
            <p className="text-japhub-gray-medium py-12 text-center">Carregando ligações reativas...</p>
          ) : ligacoesReativasFiltradas.length === 0 ? (
            <p className="text-japhub-gray-medium py-12 text-center">Nenhuma ligação reativa no momento.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-japhub-gray-medium/15 bg-white">
              <table className="w-full text-left min-w-[800px]">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-200/80">
                    <SortThLig label="Cliente" sortKey="cliente" />
                    <SortThLig label="Data" sortKey="dataLigacao" />
                    <SortThLig label="Tipo Solicitação" sortKey="tipoSolicitacao" />
                    <SortThLig label="Status" sortKey="status" />
                    <SortThLig label="Descrição" sortKey="descricao" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-japhub-gray-light">
                  {ligacoesReativasFiltradas.map((ligacao) => (
                    <tr key={ligacao.id} onClick={() => { setLigacaoSelecionada(ligacao); setModalLigacaoViewOpen(true); }} className="group hover:bg-japhub-gray-light/50 transition-colors cursor-pointer">
                      <td className="px-3 py-2 max-w-[200px]">
                        <p className="text-sm font-medium text-japhub-black truncate" title={ligacao.cliente}>{ligacao.cliente}</p>
                        {ligacao.doc && <p className="text-xs text-japhub-gray-medium truncate" title={ligacao.doc}>{ligacao.doc}</p>}
                      </td>
                      <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">
                        {formatDateTimeBR(ligacao.dataLigacao)}
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold bg-zinc-100 text-zinc-700 border-zinc-200">
                          {tipoSolicitacaoMap[ligacao.tipoSolicitacao] || ligacao.tipoSolicitacao}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold', statusReativaMap[ligacao.status]?.color || 'bg-japhub-gray-light text-japhub-gray-medium')}>
                          {statusReativaMap[ligacao.status]?.label || ligacao.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-sm text-japhub-gray-medium max-w-[250px]">
                        <p className="truncate" title={ligacao.descricao}>{ligacao.descricao}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {([
              { v: ligacoesReativasFiltradas.length, l: 'Total', c: 'text-japhub-black' },
              { v: ligacoesReativasFiltradas.filter((l) => l.status === 'pendente').length, l: 'Pendentes', c: 'text-warning-700' },
              { v: ligacoesReativasFiltradas.filter((l) => l.status === 'resolvido').length, l: 'Resolvidas', c: 'text-success-700' },
              { v: ligacoesReativasFiltradas.filter((l) => l.status === 'fila-espera').length, l: 'Fila Espera', c: 'text-info-700' },
            ] as const).map(({ v, l, c }) => (
              <div key={l} className="bg-white border border-japhub-gray-medium/15 rounded-lg p-2.5">
                <p className={clsx('text-sm font-bold tabular-nums truncate', c)}>{v}</p>
                <p className="text-[11px] text-japhub-gray-medium">{l}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'regua-automatica' && (
        <div className="space-y-3">
          {reguaFiltersPanel}
          {erroTitulos && (
            <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
              {erroTitulos}
            </div>
          )}
          {loadingTitulos ? (
            <div className="text-center py-12">
              <p className="text-japhub-gray-medium">Carregando títulos...</p>
            </div>
          ) : titulosFiltrados.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-japhub-gray-medium">Nenhum título encontrado com os filtros aplicados</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-japhub-gray-medium/15 bg-white">
              <table className="w-full text-left min-w-[900px]">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-200/80">
                    <SortThReg label="Cliente" sortKey="cliente" />
                    <SortThReg label="Régua" sortKey="regraAtual" />
                    <SortThReg label="Canal" sortKey="canalEnvio" />
                    <SortThReg label="Status" sortKey="statusEnvio" />
                    <SortThReg label="Vencimento" sortKey="vencimento" />
                    <SortThReg label="Valor" sortKey="valor" align="text-right" />
                    <SortThReg label="Situação" sortKey="situacaoTitulo" align="text-center" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-japhub-gray-light">
                  {titulosFiltrados.map((titulo) => (
                    <tr key={titulo.id} className="group hover:bg-japhub-gray-light/50 transition-colors cursor-pointer">
                      <td className="px-3 py-2 max-w-[200px]">
                        <p className="text-sm font-medium text-japhub-black truncate" title={titulo.cliente}>{titulo.cliente}</p>
                        <p className="text-xs text-japhub-gray-medium truncate">{titulo.doc ?? '—'}</p>
                      </td>
                      <td className="px-3 py-2">
                        <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold', getRegraColor(titulo.regraAtual))}>
                          {titulo.regraAtual}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className={clsx('inline-flex items-center gap-1 text-xs font-medium', titulo.canalEnvio === 'WhatsApp' ? 'text-success-600' : 'text-info-600')}>
                          {titulo.canalEnvio === 'WhatsApp' ? <MessageCircle className="size-3" /> : <Mail className="size-3" />}
                          {titulo.canalEnvio}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold', getStatusColor(titulo.statusEnvio))}>
                          {titulo.statusEnvio}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">{formatDateBR(titulo.vencimento)}</td>
                      <td className="px-3 py-2 text-sm font-medium text-japhub-black text-right tabular-nums whitespace-nowrap">{formatCurrency(titulo.valor)}</td>
                      <td className="px-3 py-2 text-center">
                        {titulo.situacaoTitulo === 'spc' ? (
                          <span className="inline-flex items-center gap-1 rounded border border-error-200 bg-error-100 px-1.5 py-0.5 text-xs font-semibold text-error-800">
                            <AlertTriangle className="size-3" /> SPC
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded border border-success-200 bg-success-50 px-1.5 py-0.5 text-xs font-semibold text-success-700">Normal</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            {([
              { v: titulosFiltrados.length, l: 'Total', c: 'text-japhub-black' },
              { v: titulosFiltrados.filter((t) => t.statusEnvio === 'Enviado').length, l: 'Enviados', c: 'text-success-600' },
              { v: formatCurrency(titulosFiltrados.reduce((sum, t) => sum + t.valor, 0)), l: 'Valor Total', c: 'text-japhub-black' },
              { v: titulosFiltrados.filter((t) => t.canalEnvio === 'WhatsApp').length, l: 'Via WhatsApp', c: 'text-info-600' },
            ] as const).map(({ v, l, c }) => (
              <div key={l} className="bg-white border border-japhub-gray-medium/15 rounded-lg p-2.5">
                <p className={clsx('text-sm font-bold tabular-nums truncate', c)}>{v}</p>
                <p className="text-[11px] text-japhub-gray-medium">{l}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'historicos' && (
        <div className="space-y-3">
          {filtrosHistOpen && (
          <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 mb-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Status</label>
                <select value={filtroStatusHist} onChange={(e) => setFiltroStatusHist(e.target.value)} className={INPUT_FILTER}>
                  <option value="todos">Todos</option>
                  <option value="Em Andamento">Em Andamento</option>
                  <option value="Pago">Pago</option>
                  <option value="Negativado">Negativado</option>
                  <option value="Juridico">Jurídico</option>
                  <option value="Aguardando">Aguardando</option>
                </select>
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Situação</label>
                <select value={filtroSituacaoHist} onChange={(e) => setFiltroSituacaoHist(e.target.value)} className={INPUT_FILTER}>
                  <option value="todos">Todas</option>
                  <option value="normal">Normal</option>
                  <option value="spc">SPC</option>
                </select>
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Fonte</label>
                <select value={filtroFonteHist} onChange={(e) => setFiltroFonteHist(e.target.value as 'todos' | 'goto' | 'interno')} className={INPUT_FILTER}>
                  <option value="todos">Todas</option>
                  <option value="goto">GoTo</option>
                  <option value="interno">Interno</option>
                </select>
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Cobrador</label>
                <select value={filtroCobradorHist} onChange={(e) => setFiltroCobradorHist(e.target.value)} className={INPUT_FILTER}>
                  <option value="todos">Todos</option>
                  {cobradoresHist.map((c) => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Régua</label>
                <select value={filtroReguaHist} onChange={(e) => setFiltroReguaHist(e.target.value)} className={INPUT_FILTER}>
                  <option value="todos">Todas</option>
                  {['D+15', 'D+20', 'D+27', 'D+33', 'D+48', 'D+60', 'D+90', 'Finalizado'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Valor</label>
                <select value={filtroValorHist} onChange={(e) => setFiltroValorHist(e.target.value)} className={INPUT_FILTER}>
                  <option value="todos">Todos</option>
                  <option value="acima20k">&gt; R$ 20k</option>
                  <option value="abaixo20k">&lt; R$ 20k</option>
                </select>
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">De</label>
                <input type="date" value={dataInicioHist} onChange={(e) => setDataInicioHist(e.target.value)} className={INPUT_FILTER} />
              </div>
              <div className="flex flex-col gap-0.5">
                <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Até</label>
                <input type="date" value={dataFimHist} onChange={(e) => setDataFimHist(e.target.value)} className={INPUT_FILTER} />
              </div>
              <button type="button" onClick={handleLimparFiltrosHist} className="h-9 px-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors">
                Limpar
              </button>
            </div>
          </div>
          )}
          {erroHistoricos && (
            <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
              {erroHistoricos}
            </div>
          )}
          {loadingHistoricos ? (
            <p className="text-japhub-gray-medium py-12 text-center">Carregando histórico...</p>
          ) : historicosFiltrados.length === 0 ? (
            <p className="text-japhub-gray-medium py-12 text-center">Nenhum histórico encontrado com os filtros aplicados</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-japhub-gray-medium/15 bg-white">
              <table className="w-full text-left min-w-[1000px]">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-200/80">
                    <SortThHist label="Cliente" sortKey="cliente" />
                    <SortThHist label="Cobrador" sortKey="cobrador" />
                    <SortThHist label="Status" sortKey="statusCobranca" />
                    <SortThHist label="Régua" sortKey="reguaAtual" />
                    <SortThHist label="Vencimento" sortKey="vencimento" />
                    <SortThHist label="Atraso" sortKey="diasAtraso" align="text-center" />
                    <SortThHist label="Valor" sortKey="valor" align="text-right" />
                    <SortThHist label="Fonte" sortKey="fonte" align="text-center" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-japhub-gray-light">
                  {historicosFiltrados.map((h) => {
                    const isGo = isGoToRawHistorico(h);
                    const hAtrasoBadge = h.diasAtraso >= 30
                      ? { cls: 'text-error-700 bg-error-50', label: `${h.diasAtraso}d` }
                      : h.diasAtraso >= 15
                        ? { cls: 'text-warning-700 bg-warning-50', label: `${h.diasAtraso}d` }
                        : h.diasAtraso > 0
                          ? { cls: 'text-japhub-gray-dark bg-japhub-gray-light', label: `${h.diasAtraso}d` }
                          : null;
                    return (
                      <tr key={h.id} onClick={() => handleOpenHistoricoDetalhe(h)} className="group hover:bg-japhub-gray-light/50 cursor-pointer transition-colors">
                        <td className="px-3 py-2 max-w-[200px]">
                          <p className="text-sm font-medium text-japhub-black truncate" title={isGo ? (h.peerLabel?.trim() || h.cliente || '—') : h.cliente}>{isGo ? (h.peerLabel?.trim() || h.cliente || '—') : h.cliente}</p>
                          <p className="text-xs text-japhub-gray-medium truncate">{h.empresa || h.estabelecimento || '—'}</p>
                        </td>
                        <td className="px-3 py-2 text-sm text-japhub-black truncate max-w-[120px]">{h.cobrador !== '—' ? h.cobrador : '—'}</td>
                        <td className="px-3 py-2">
                          <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold', getStatusColorHist(String(h.statusCobranca)))}>
                            {String(h.statusCobranca)}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          {h.reguaAtual ? (
                            <span className="inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold bg-zinc-100 text-zinc-700 border-zinc-200">{h.reguaAtual}</span>
                          ) : <span className="text-xs text-japhub-gray-medium">—</span>}
                        </td>
                        <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">{safeFormatDateBR(h.vencimento)}</td>
                        <td className="px-3 py-2 text-center">
                          {hAtrasoBadge ? (
                            <span className={clsx('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold tabular-nums', hAtrasoBadge.cls)}>
                              {hAtrasoBadge.label}
                            </span>
                          ) : <span className="text-xs text-japhub-gray-medium">—</span>}
                        </td>
                        <td className="px-3 py-2 text-sm font-medium text-japhub-black text-right tabular-nums whitespace-nowrap">{formatCurrency(h.valor)}</td>
                        <td className="px-3 py-2 text-center">
                          {isGo ? (
                            <span className="inline-flex items-center gap-1 rounded border border-info-200 bg-info-50 px-1.5 py-0.5 text-xs font-semibold text-info-700"><Phone className="size-3" /> GoTo</span>
                          ) : (
                            <span className="inline-flex items-center rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 text-xs font-semibold text-zinc-600">Interno</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
            {([
              { v: historicosFiltrados.length, l: 'Total', c: 'text-japhub-black' },
              { v: historicosFiltrados.filter((h) => ['ABERTO', 'PARCIAL'].includes(String(h.statusCobranca))).length, l: 'Em Andamento', c: 'text-info-600' },
              { v: historicosFiltrados.filter((h) => String(h.statusCobranca) === 'PAGO').length, l: 'Pagos', c: 'text-success-600' },
              { v: historicosFiltrados.filter((h) => String(h.statusCobranca) === 'CANCELADO').length, l: 'Negativados', c: 'text-error-600' },
              { v: historicosFiltrados.filter((h) => String(h.statusCobranca) === 'RENEGOCIADO').length, l: 'Jurídico', c: 'text-japhub-gray-medium' },
              { v: formatCurrency(historicosFiltrados.reduce((sum, h) => sum + h.valor, 0)), l: 'Valor Total', c: 'text-japhub-black' },
            ] as const).map(({ v, l, c }) => (
              <div key={l} className="bg-white border border-japhub-gray-medium/15 rounded-lg p-2.5">
                <p className={clsx('text-sm font-bold tabular-nums truncate', c)}>{v}</p>
                <p className="text-[11px] text-japhub-gray-medium">{l}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'revisitas' && (
        <div className="space-y-3">
          {showRevFiltersPanel && (
            <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 mb-1">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-0.5">
                  <label className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider">Status cobrança</label>
                  <select value={filtroStatusRev} onChange={(e) => setFiltroStatusRev(e.target.value)} className={INPUT_FILTER}>
                    <option value="todos">Todos</option>
                    <option value="Em Andamento">Em Andamento</option>
                    <option value="Aguardando">Aguardando</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setFiltroStatusRev('todos')}
                  className="h-9 px-3 text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors"
                >
                  Limpar
                </button>
              </div>
            </div>
          )}
          {erroRevisitas && (
            <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
              {erroRevisitas}
            </div>
          )}
          {loadingRevisitas ? (
            <p className="text-japhub-gray-medium py-12 text-center">Carregando revisitas...</p>
          ) : revisitas.length === 0 ? (
            <p className="text-japhub-gray-medium py-12 text-center">Nenhum título em revisita no momento.</p>
          ) : revisitasOrdenadas.length === 0 ? (
            <p className="text-japhub-gray-medium py-12 text-center">Nenhum título com os filtros ou busca atuais. Ajuste e tente novamente.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-japhub-gray-medium/15 bg-white">
              <table className="w-full text-left min-w-[800px]">
                <thead>
                  <tr className="border-b border-zinc-300 bg-zinc-200/80">
                    <SortThRev label="Cliente" sortKey="cliente" />
                    <SortThRev label="Empresa" sortKey="empresa" />
                    <SortThRev label="Vencimento" sortKey="vencimento" />
                    <SortThRev label="Atraso" sortKey="diasAtraso" align="text-center" />
                    <SortThRev label="Valor" sortKey="valor" align="text-right" />
                    <SortThRev label="Status" sortKey="statusCobranca" align="text-center" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-japhub-gray-light">
                  {revisitasOrdenadas.map((r) => {
                    const rAtrasoBadge = r.diasAtraso >= 30
                      ? { cls: 'text-error-700 bg-error-50', label: `${r.diasAtraso}d` }
                      : r.diasAtraso >= 15
                        ? { cls: 'text-warning-700 bg-warning-50', label: `${r.diasAtraso}d` }
                        : r.diasAtraso > 0
                          ? { cls: 'text-japhub-gray-dark bg-japhub-gray-light', label: `${r.diasAtraso}d` }
                          : null;
                    return (
                      <tr key={r.id} className="group hover:bg-japhub-gray-light/50 transition-colors cursor-pointer">
                        <td className="px-3 py-2 max-w-[200px]">
                          <p className="text-sm font-medium text-japhub-black truncate" title={r.cliente}>{r.cliente}</p>
                          {r.doc && <p className="text-xs text-japhub-gray-medium truncate" title={r.doc}>{r.doc}</p>}
                        </td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold bg-zinc-100 text-zinc-700 border-zinc-200">
                            {r.empresa}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-sm text-japhub-black tabular-nums whitespace-nowrap">{formatDateBR(r.vencimento)}</td>
                        <td className="px-3 py-2 text-center">
                          {rAtrasoBadge ? (
                            <span className={clsx('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold tabular-nums', rAtrasoBadge.cls)}>
                              {rAtrasoBadge.label}
                            </span>
                          ) : <span className="text-xs text-japhub-gray-medium">—</span>}
                        </td>
                        <td className="px-3 py-2 text-sm font-medium text-japhub-black text-right tabular-nums whitespace-nowrap">{formatCurrency(r.valor)}</td>
                        <td className="px-3 py-2 text-center">
                          {r.statusCobranca ? (
                            <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold',
                              r.statusCobranca === 'Em Andamento' ? 'bg-warning-100 text-warning-800 border-warning-200' :
                              r.statusCobranca === 'Aguardando' ? 'bg-info-100 text-info-800 border-info-200' :
                              'bg-zinc-100 text-zinc-700 border-zinc-200'
                            )}>
                              {r.statusCobranca}
                            </span>
                          ) : <span className="text-xs text-japhub-gray-medium">—</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {revisitas.length > 0 && (
            <div className="grid grid-cols-3 gap-2 text-center">
              {([
                { v: revisitasFiltradas.length, l: 'Total (visão atual)', c: 'text-japhub-black' },
                { v: formatCurrency(revisitasFiltradas.reduce((s, r) => s + r.valor, 0)), l: 'Valor Total', c: 'text-warning-600' },
                {
                  v:
                    revisitasFiltradas.length > 0
                      ? Math.round(revisitasFiltradas.reduce((s, r) => s + r.diasAtraso, 0) / revisitasFiltradas.length)
                      : 0,
                  l: 'Média Dias Atraso',
                  c: 'text-error-600',
                },
              ] as const).map(({ v, l, c }) => (
                <div key={l} className="bg-white border border-japhub-gray-medium/15 rounded-lg p-2.5">
                  <p className={clsx('text-sm font-bold tabular-nums truncate', c)}>{v}</p>
                  <p className="text-[11px] text-japhub-gray-medium">{l}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );

  const modals = (
    <>
      <OverlayModal
        isOpen={modalLigacaoViewOpen && !!ligacaoSelecionada}
        onClose={() => { setModalLigacaoViewOpen(false); setLigacaoSelecionada(null); }}
        title="Detalhes da Ligação Reativa"
        description="Cliente entrou em contato solicitando atendimento"
        size="lg"
      >
        {ligacaoSelecionada && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className={clsx('inline-flex rounded border px-1.5 py-0.5 text-xs font-semibold', statusReativaMap[ligacaoSelecionada.status]?.color || '')}>
                {statusReativaMap[ligacaoSelecionada.status]?.label || ligacaoSelecionada.status}
              </span>
              <p className="text-xs text-japhub-gray-medium tabular-nums">
                {new Date(ligacaoSelecionada.dataLigacao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <div className="rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/50 p-3">
              <p className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium mb-2">Informações do Cliente</p>
              <div className="grid grid-cols-2 gap-3">
                {([
                  ['Cliente', ligacaoSelecionada.cliente],
                  ...(ligacaoSelecionada.doc?.trim() ? [['CPF/CNPJ', ligacaoSelecionada.doc]] : []),
                  ...(ligacaoSelecionada.telefoneOrigem?.trim() ? [['Telefone', ligacaoSelecionada.telefoneOrigem]] : []),
                  ...(ligacaoSelecionada.email?.trim() ? [['E-mail', ligacaoSelecionada.email]] : []),
                ] as [string, string][]).map(([label, value]) => (
                  <div key={label}>
                    <p className="text-[11px] text-japhub-gray-medium">{label}</p>
                    <p className="text-xs font-medium text-japhub-black break-all mt-0.5">{value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-japhub-gray-medium/15 p-3">
              <p className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium mb-1">Motivo do Contato</p>
              <p className="text-xs font-semibold text-japhub-black">{tipoSolicitacaoMap[ligacaoSelecionada.tipoSolicitacao] || ligacaoSelecionada.tipoSolicitacao}</p>
              <p className="text-xs text-japhub-gray-medium mt-1">{ligacaoSelecionada.descricao}</p>
            </div>
            <div className="pt-2 border-t border-japhub-gray-light">
              {ligacaoSelecionada.status === 'fila-espera' ? (
                <button type="button" className="w-full inline-flex items-center justify-center gap-1.5 h-9 bg-japhub-gray-dark hover:bg-japhub-black text-white text-sm font-medium rounded-lg transition-colors" onClick={() => handleRetornarOuAtenderLigacao(ligacaoSelecionada.id)}>
                  <Phone className="size-3.5" /> Retornar Ligação
                </button>
              ) : ligacaoSelecionada.status === 'pendente' ? (
                <button type="button" className="w-full inline-flex items-center justify-center gap-1.5 h-9 bg-japhub-gray-dark hover:bg-japhub-black text-white text-sm font-medium rounded-lg transition-colors" onClick={() => handleRetornarOuAtenderLigacao(ligacaoSelecionada.id)}>
                  <CheckCircle className="size-3.5" /> Registrar
                </button>
              ) : (
                <div className="px-3 py-2 bg-success-50 border border-success-200 rounded-lg text-center">
                  <p className="text-xs font-medium text-success-800">
                    Ligação {ligacaoSelecionada.status === 'atendido' ? 'atendida' : 'resolvida'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </OverlayModal>

      {/* Modal: Registrar Nova Ligação (LigacoesReativasModal) */}
      <OverlayModal
        isOpen={modalNovaLigacaoOpen}
        onClose={() => {
          setModalNovaLigacaoOpen(false);
          setFormNovaLigacao({ dataLigacao: '', nomeCliente: '', doc: '', email: '', telefoneOrigem: '', tipoSolicitacao: '', descricao: '' });
        }}
        title="Registrar Ligação Reativa"
        description="Cliente entrou em contato. Preencha os dados abaixo para registrar a ligação."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalNovaLigacaoOpen(false)} className="border-japhub-gray-light">Cancelar</Button>
            <Button onClick={handleSalvarNovaLigacao} className="bg-japhub-gray-dark hover:bg-japhub-black text-white" disabled={!formNovaLigacao.nomeCliente.trim() || !formNovaLigacao.tipoSolicitacao}>Salvar Registro</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm sm:text-sm font-medium text-japhub-gray-medium block mb-1">Data da Ligação *</label>
            <input type="datetime-local" value={formNovaLigacao.dataLigacao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, dataLigacao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light bg-white text-sm" />
          </div>
          <div>
            <label className="text-sm sm:text-sm font-medium text-japhub-gray-medium block mb-1">Nome do Cliente *</label>
            <input type="text" placeholder="Digite o nome completo do cliente" value={formNovaLigacao.nomeCliente} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, nomeCliente: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light bg-white text-sm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm sm:text-sm font-medium text-japhub-gray-medium block mb-1">CPF ou CNPJ</label>
              <input type="text" placeholder="000.000.000-00" value={formNovaLigacao.doc} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, doc: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light bg-white text-sm" />
            </div>
            <div>
              <label className="text-sm sm:text-sm font-medium text-japhub-gray-medium block mb-1">E-mail</label>
              <input type="email" placeholder="cliente@email.com" value={formNovaLigacao.email} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, email: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light bg-white text-sm" />
            </div>
            <div>
              <label className="text-sm sm:text-sm font-medium text-japhub-gray-medium block mb-1">Telefone de origem</label>
              <input
                type="tel"
                placeholder="(00) 00000-0000"
                value={formNovaLigacao.telefoneOrigem}
                onChange={(e) => setFormNovaLigacao((f) => ({ ...f, telefoneOrigem: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light bg-white text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-sm sm:text-sm font-medium text-japhub-gray-medium block mb-1">Tipo de Solicitação *</label>
            <select value={formNovaLigacao.tipoSolicitacao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, tipoSolicitacao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light bg-white text-sm">
              <option value="">Selecione o motivo da ligação</option>
              <option value="informacao-divida">Informação sobre Dívida</option>
              <option value="boleto">Solicitação de Boleto</option>
              <option value="spc-serasa">Informações SPC/SERASA</option>
              <option value="negociacao">Negociação</option>
              <option value="reclamacao">Reclamação</option>
              <option value="comprovante">Comprovante de Pagamento</option>
              <option value="outros">Outros</option>
            </select>
          </div>
          <div>
            <label className="text-sm sm:text-sm font-medium text-japhub-gray-medium block mb-1">Descrição / Motivo da Ligação *</label>
            <textarea placeholder="Descreva detalhadamente o motivo da ligação e as ações tomadas..." rows={4} value={formNovaLigacao.descricao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, descricao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light bg-white text-sm resize-y" />
          </div>
        </div>
      </OverlayModal>

      {/* Modal: Resumo (ResumoModal) – ao clicar nos 4 cards de resumo */}
      <OverlayModal
        isOpen={resumoModalOpen && !!tipoResumo}
        onClose={() => { setResumoModalOpen(false); setTipoResumo(null); }}
        title={tipoResumo === 'semanais' ? 'Cobranças Semanais' : tipoResumo === 'resgatar' ? 'Valor a Resgatar' : tipoResumo === 'realizadas' ? 'Cobranças Realizadas' : tipoResumo === 'pendentes' ? 'Cobranças Pendentes' : ''}
        description={tipoResumo === 'semanais' ? 'Cobranças atribuídas para esta semana' : tipoResumo === 'resgatar' ? 'Meta de recuperação e progresso' : tipoResumo === 'realizadas' ? 'Cobranças concluídas com sucesso' : tipoResumo === 'pendentes' ? 'Cobranças que precisam ser realizadas' : ''}
        size="lg"
      >
        {tipoResumo && (
          <div className="space-y-4">
            {tipoResumo === 'semanais' && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { l: 'Total', v: cobrancasSemanais.length, c: 'text-japhub-black' },
                    { l: 'Realizadas', v: cobrancasRealizadas, c: 'text-success-700' },
                    { l: 'Pendentes', v: cobrancasPendentes, c: 'text-warning-700' },
                  ] as const).map(({ l, v, c }) => (
                    <div key={l} className="bg-white rounded-lg border border-japhub-gray-medium/15 p-3 text-center">
                      <p className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium">{l}</p>
                      <p className={clsx('text-lg font-bold tabular-nums mt-0.5', c)}>{v}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-japhub-gray-medium">Taxa de Conclusão</span>
                    <span className="font-bold text-japhub-black tabular-nums">{cobrancasSemanais.length ? Math.round((cobrancasRealizadas / cobrancasSemanais.length) * 100) : 0}%</span>
                  </div>
                  <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden">
                    <div className="h-full bg-japhub-gray-dark rounded-full transition-all" style={{ width: `${cobrancasSemanais.length ? (cobrancasRealizadas / cobrancasSemanais.length) * 100 : 0}%` }} />
                  </div>
                </div>
                {cobrancasSemanais.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-japhub-gray-medium/15">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-zinc-200/80 border-b border-zinc-300">
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-left">Cliente</th>
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-right">Valor</th>
                      </tr></thead>
                      <tbody className="divide-y divide-japhub-gray-light">
                        {cobrancasSemanais.map((c) => (
                          <tr key={c.id} className="hover:bg-japhub-gray-light/50">
                            <td className="px-3 py-2 text-sm text-japhub-black">{c.cliente}</td>
                            <td className="px-3 py-2 text-sm text-right font-semibold text-japhub-black tabular-nums">{formatCurrency(c.valor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
            {tipoResumo === 'resgatar' && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { l: 'Meta Semanal', v: formatCurrency(valorAResgatar), c: 'text-japhub-black' },
                    { l: 'Recuperado', v: formatCurrency(valorRecuperadoTotal), c: 'text-success-700' },
                    { l: 'Faltante', v: formatCurrency(Math.max(valorAResgatar - valorRecuperadoTotal, 0)), c: 'text-error-700' },
                  ] as const).map(({ l, v, c }) => (
                    <div key={l} className="bg-white rounded-lg border border-japhub-gray-medium/15 p-3 text-center">
                      <p className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium">{l}</p>
                      <p className={clsx('text-sm font-bold tabular-nums mt-0.5 truncate', c)}>{v}</p>
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-japhub-gray-medium">Percentual Atingido</span>
                    <span className="font-bold text-japhub-black tabular-nums">{(valorAResgatar > 0 ? (valorRecuperadoTotal / valorAResgatar) * 100 : 0).toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden">
                    <div className="h-full bg-japhub-gray-dark rounded-full transition-all" style={{ width: `${valorAResgatar > 0 ? (valorRecuperadoTotal / valorAResgatar) * 100 : 0}%` }} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  {([
                    { l: 'Recuperado', sub: 'Cobranças com êxito', v: formatCurrency(valorRecuperadoTotal), border: 'border-success-200', bg: 'bg-success-50', tc: 'text-success-800' },
                    { l: 'Em Negociação', sub: 'Promessas de pagamento', v: formatCurrency(valorEmNegociacao), border: 'border-warning-200', bg: 'bg-warning-50', tc: 'text-warning-800' },
                    { l: 'Pendente', sub: 'Aguardando contato', v: formatCurrency(valorPendenteTotal), border: 'border-error-200', bg: 'bg-error-50', tc: 'text-error-800' },
                  ] as const).map(({ l, sub, v, border, bg, tc }) => (
                    <div key={l} className={clsx('flex items-center justify-between px-3 py-2 rounded-lg border', border, bg)}>
                      <div>
                        <p className={clsx('text-xs font-semibold', tc)}>{l}</p>
                        <p className="text-[11px] text-japhub-gray-medium">{sub}</p>
                      </div>
                      <p className={clsx('text-sm font-bold tabular-nums', tc)}>{v}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
            {tipoResumo === 'realizadas' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    { l: 'Realizadas', v: String(cobrancasRealizadas), c: 'text-success-700' },
                    { l: 'Taxa de Sucesso', v: `${taxaSucessoReal}%`, c: 'text-japhub-black' },
                  ] as const).map(({ l, v, c }) => (
                    <div key={l} className="bg-white rounded-lg border border-japhub-gray-medium/15 p-3 text-center">
                      <p className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium">{l}</p>
                      <p className={clsx('text-lg font-bold tabular-nums mt-0.5', c)}>{v}</p>
                    </div>
                  ))}
                </div>
                {historicosRecentes.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-japhub-gray-medium/15">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-zinc-200/80 border-b border-zinc-300">
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-left">Cliente</th>
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-left">Data</th>
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-left">Status</th>
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-right">Valor</th>
                      </tr></thead>
                      <tbody className="divide-y divide-japhub-gray-light">
                        {historicosRecentes.map((item) => (
                          <tr key={item.id} className="hover:bg-japhub-gray-light/50">
                            <td className="px-3 py-2 text-sm font-medium text-japhub-black truncate max-w-[160px]">{item.cliente}</td>
                            <td className="px-3 py-2 text-sm text-japhub-gray-medium tabular-nums">{formatDateBR(item.dataUltimaAcao)}</td>
                            <td className="px-3 py-2">
                              <span className={clsx('inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-semibold', statusHistLabel(item.statusCobranca) === 'Pago' ? 'bg-success-100 text-success-800 border-success-200' : 'bg-info-100 text-info-800 border-info-200')}>
                                {statusHistLabel(item.statusCobranca)}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-sm text-right font-semibold text-japhub-black tabular-nums">{formatCurrency(item.valor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
            {tipoResumo === 'pendentes' && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { l: 'Crítico (>30d)', v: urgenciaCritica.length, c: 'text-error-700' },
                    { l: 'Alto (15-30d)', v: urgenciaAlta.length, c: 'text-warning-700' },
                    { l: 'Médio (<15d)', v: urgenciaMedia.length, c: 'text-japhub-black' },
                  ] as const).map(({ l, v, c }) => (
                    <div key={l} className="bg-white rounded-lg border border-japhub-gray-medium/15 p-3 text-center">
                      <p className="text-[11px] text-japhub-gray-medium uppercase tracking-wider font-medium">{l}</p>
                      <p className={clsx('text-lg font-bold tabular-nums mt-0.5', c)}>{v}</p>
                    </div>
                  ))}
                </div>
                {cobrancasSemanais.length > 0 && (
                  <div className="overflow-x-auto rounded-lg border border-japhub-gray-medium/15">
                    <table className="w-full text-sm">
                      <thead><tr className="bg-zinc-200/80 border-b border-zinc-300">
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-left">Cliente</th>
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-left">Empresa</th>
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-right">Dias Atraso</th>
                        <th className="px-3 py-2 text-xs font-bold text-zinc-600 uppercase tracking-wider text-right">Valor</th>
                      </tr></thead>
                      <tbody className="divide-y divide-japhub-gray-light">
                        {cobrancasSemanais.map((c) => (
                          <tr key={c.id} className="hover:bg-japhub-gray-light/50">
                            <td className="px-3 py-2 text-sm font-medium text-japhub-black truncate max-w-[160px]">{c.cliente}</td>
                            <td className="px-3 py-2 text-sm text-japhub-gray-medium">{c.empresa}</td>
                            <td className="px-3 py-2 text-sm text-right tabular-nums">
                              <span className={clsx('font-bold', c.diasAtraso >= 30 ? 'text-error-700' : c.diasAtraso >= 15 ? 'text-warning-700' : 'text-japhub-black')}>{c.diasAtraso}d</span>
                            </td>
                            <td className="px-3 py-2 text-sm text-right font-semibold text-japhub-black tabular-nums">{formatCurrency(c.valor)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </OverlayModal>

      {/* Modal: Cobrança - Contato e Informações (CobrancaModal) */}
      <OverlayModal
        isOpen={modalCobrancaOpen && !!cobrancaSelecionada}
        onClose={() => { setModalCobrancaOpen(false); setCobrancaSelecionada(null); }}
        title={cobrancaSelecionada ? `Cobrança - ${cobrancaSelecionada.cliente}` : 'Cobrança'}
        description={cobrancaSelecionada ? `Valor: ${formatCurrency(cobrancaSelecionada.valor)} • Empresa: ${cobrancaSelecionada.empresa}` : ''}
        size="xl"
      >
        {cobrancaSelecionada && (
          <div className="space-y-4">
            <div className="flex gap-2 border-b border-japhub-gray-light pb-2">
              <button type="button" onClick={() => setCobrancaModalTab('contato')} className={`px-4 py-2 rounded-lg text-sm font-medium ${cobrancaModalTab === 'contato' ? 'bg-japhub-gray-dark text-white' : 'bg-japhub-gray-light text-japhub-gray-medium'}`}>Contato</button>
              <button type="button" onClick={() => setCobrancaModalTab('informacoes')} className={`px-4 py-2 rounded-lg text-sm font-medium ${cobrancaModalTab === 'informacoes' ? 'bg-japhub-gray-dark text-white' : 'bg-japhub-gray-light text-japhub-gray-medium'}`}>Informações</button>
            </div>

            {cobrancaModalTab === 'contato' && (
              <div className="space-y-4 lg:flex lg:items-start lg:gap-4">
                <div className="flex-1 min-w-0 space-y-4">
                  {mostrarAlertaTelefone && (
                    <div className="flex items-start gap-2 p-3 bg-error-50 border border-error-200 rounded-lg">
                      <AlertCircle className="size-4 text-error-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-error-800">Número de telefone não encontrado no sistema. Por favor, digite o número manualmente.</p>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    className="flex-1 bg-japhub-gray-dark hover:bg-japhub-black text-white"
                    disabled={!gotoEnabled || loadingCall}
                    onClick={async () => {
                      if (!gotoEnabled) {
                        toast.error('Integração GoTo não configurada.');
                        return;
                      }
                      if (!cobrancaSelecionada.telefone) {
                        setMostrarAlertaTelefone(true);
                        return;
                      }
                      setMostrarAlertaTelefone(false);
                      try {
                        setLoadingCall(true);
                        const result = await japreceiveApi.postCall(cobrancaSelecionada.id);
                        if (result.success && result.data?.dialNumber) {
                          window.open(`tel:${result.data.dialNumber}`, '_self');
                        }
                        toast.success(`Chamada iniciada para ${cobrancaSelecionada.cliente}.`);
                      } catch (e: any) {
                        toast.error(e?.response?.data?.message || e?.message || 'Erro ao iniciar chamada.');
                      } finally {
                        setLoadingCall(false);
                      }
                    }}
                  >
                    <Phone className="size-4 mr-2" /> {loadingCall ? 'Conectando...' : 'Ligar'}
                  </Button>
                  <Button
                    className="flex-1 bg-japhub-gray-dark hover:bg-japhub-black text-white"
                    disabled={!gotoEnabled || loadingMessage}
                    onClick={async () => {
                      if (!gotoEnabled) {
                        toast.error('Integração GoTo não configurada.');
                        return;
                      }
                      if (!cobrancaSelecionada.telefone) {
                        setMostrarAlertaTelefone(true);
                        return;
                      }
                      setMostrarAlertaTelefone(false);
                      try {
                        setLoadingMessage(true);
                        await japreceiveApi.postSendMessage(cobrancaSelecionada.id, { canal: 'WHATSAPP' });
                        toast.success(`Mensagem enviada para ${cobrancaSelecionada.cliente}.`);
                      } catch (e: any) {
                        toast.error(e?.response?.data?.message || e?.message || 'Erro ao enviar mensagem.');
                      } finally {
                        setLoadingMessage(false);
                      }
                    }}
                  >
                    <MessageSquare className="size-4 mr-2" /> {loadingMessage ? 'Enviando...' : 'WhatsApp'}
                  </Button>
                  <Button
                    className="flex-1 bg-japhub-gray-dark hover:bg-japhub-black text-white"
                    type="button"
                    onClick={() => {
                      setMostrarAlertaTelefone(false);
                      setShowDialer(true);
                    }}
                  >
                    Discar
                  </Button>
                  </div>
                  {cobrancaSelecionada.telefone && (
                    <div className="p-3 sm:p-4 bg-japhub-gray-light rounded-lg">
                      <label className="text-sm sm:text-sm text-japhub-gray-medium">Telefone do Cliente</label>
                      <p className="text-base font-semibold text-japhub-black mt-1">{cobrancaSelecionada.telefone}</p>
                    </div>
                  )}
                  <div className="p-3 sm:p-4 bg-japhub-gray-light rounded-lg space-y-2">
                    <h4 className="font-semibold text-sm text-japhub-black">Detalhes do Título</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div><span className="text-japhub-gray-medium">Cliente</span><p className="font-medium text-japhub-black">{cobrancaSelecionada.cliente}</p></div>
                      <div><span className="text-japhub-gray-medium">Empresa</span><p className="font-medium text-japhub-black">{cobrancaSelecionada.empresa}</p></div>
                      <div><span className="text-japhub-gray-medium">Valor</span><p className="font-medium text-japhub-black">{formatCurrency(cobrancaSelecionada.valor)}</p></div>
                      <div><span className="text-japhub-gray-medium">Dias em Atraso</span><p className="font-medium text-error-600">{cobrancaSelecionada.diasAtraso} dias</p></div>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => setExibirMaisDetalhes(!exibirMaisDetalhes)} className="w-full mt-2 text-japhub-black hover:bg-japhub-gray-light border-japhub-gray-light">
                      {exibirMaisDetalhes ? <><ChevronUp className="size-4 mr-2" /> Exibir menos</> : <><ChevronDown className="size-4 mr-2" /> Exibir mais</>}
                    </Button>
                    {exibirMaisDetalhes && (
                      <div className="mt-3 pt-3 border-t border-japhub-gray-light max-h-48 overflow-y-auto">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                          {cobrancaSelecionada.emissao && <div><span className="text-japhub-gray-medium">Emissão</span><p className="font-medium text-japhub-black">{formatDateBR(cobrancaSelecionada.emissao)}</p></div>}
                          <div><span className="text-japhub-gray-medium">Vencimento</span><p className="font-medium text-japhub-black">{formatDateBR(cobrancaSelecionada.vencimento)}</p></div>
                          {cobrancaSelecionada.situacaoTitulo && <div><span className="text-japhub-gray-medium">Situação</span><p className={`font-medium ${cobrancaSelecionada.situacaoTitulo === 'spc' ? 'text-error-600' : 'text-success-600'}`}>{cobrancaSelecionada.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}</p></div>}
                          {cobrancaSelecionada.estabelecimento && <div><span className="text-japhub-gray-medium">Estabelecimento</span><p className="font-medium text-japhub-black">{cobrancaSelecionada.estabelecimento}</p></div>}
                          {cobrancaSelecionada.doc && <div className="sm:col-span-2"><span className="text-japhub-gray-medium">CPF/CNPJ</span><p className="font-medium text-japhub-black">{cobrancaSelecionada.doc}</p></div>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {showDialer && (
                  <div className="mt-4 lg:mt-0 w-full max-w-xs lg:w-80 bg-japhub-gray-light rounded-xl p-3 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <p className="text-sm sm:text-sm text-japhub-gray-medium">Número para discar</p>
                        <p className="text-xl sm:text-xl font-semibold text-japhub-black mt-1">
                          {telefoneManual ? (telefoneManual.startsWith('+') ? telefoneManual : `+${telefoneManual}`) : 'Digite o número'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="ml-2 text-japhub-gray-medium hover:text-japhub-black"
                        onClick={() => { setShowDialer(false); setTelefoneManual(''); }}
                      >
                        ✕
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 mb-2">
                      {['1','2','3','4','5','6','7','8','9','*','0','#'].map((n) => (
                        <button
                          key={n}
                          type="button"
                          className="py-2 rounded-full bg-white border border-japhub-gray-light text-base font-semibold text-japhub-black hover:bg-japhub-gray-light transition-colors"
                          onClick={() => handleDialerKey(n)}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 mb-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 border-japhub-gray-light text-japhub-gray-medium"
                        onClick={handleDialerBackspace}
                      >
                        Apagar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 border-japhub-gray-light text-japhub-gray-medium"
                        onClick={handleDialerClear}
                      >
                        Limpar
                      </Button>
                    </div>
                    <Button
                      type="button"
                      className="w-full bg-japhub-gray-dark hover:bg-japhub-black text-white"
                      disabled={!gotoEnabled || loadingCall}
                      onClick={async () => {
                        if (!gotoEnabled) {
                          toast.error('Integração GoTo não configurada.');
                          return;
                        }
                        if (!telefoneManual) {
                          setMostrarAlertaTelefone(true);
                          return;
                        }
                        setMostrarAlertaTelefone(false);
                        try {
                          setLoadingCall(true);
                          const result = await japreceiveApi.postCall(cobrancaSelecionada.id);
                          if (result.success && result.data?.dialNumber) {
                            window.open(`tel:${result.data.dialNumber}`, '_self');
                          }
                          toast.success('Chamada iniciada.');
                        } catch (e: any) {
                          toast.error(e?.response?.data?.message || e?.message || 'Erro ao iniciar chamada.');
                        } finally {
                          setLoadingCall(false);
                        }
                      }}
                    >
                      <Phone className="size-4 mr-2" />
                      Ligar para este número
                    </Button>
                  </div>
                )}
              </div>
            )}

            {cobrancaModalTab === 'informacoes' && (
              <div className="space-y-4">
                <div>
                  <label className="text-sm sm:text-sm text-japhub-gray-medium block mb-1">Telefone Atualizado</label>
                  <input type="text" placeholder="(00) 00000-0000" value={formCobranca.telefoneAtualizado} onChange={(e) => setFormCobranca((f) => ({ ...f, telefoneAtualizado: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light text-sm" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm sm:text-sm text-japhub-gray-medium block mb-1">Tipo de Cobrança</label>
                    <select value={formCobranca.tipoCobranca} onChange={(e) => setFormCobranca((f) => ({ ...f, tipoCobranca: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light text-sm">
                      <option value="">Selecione</option>
                      <option value="ligacao">Ligação</option>
                      <option value="mensagem">Mensagem</option>
                      <option value="email">E-mail</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm sm:text-sm text-japhub-gray-medium block mb-1">Situação</label>
                    <select value={formCobranca.situacao} onChange={(e) => setFormCobranca((f) => ({ ...f, situacao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light text-sm">
                      <option value="">Selecione</option>
                      <option value="Em Andamento">Em Andamento</option>
                      <option value="Pago">Pago</option>
                      <option value="Negativado">Negativado</option>
                      <option value="Juridico">Jurídico</option>
                      <option value="Aguardando">Aguardando</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm sm:text-sm text-japhub-gray-medium block mb-1">Valor Recuperado (R$)</label>
                    <input type="number" placeholder="0,00" value={formCobranca.valorRecuperado} onChange={(e) => setFormCobranca((f) => ({ ...f, valorRecuperado: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light text-sm" />
                  </div>
                  <div>
                    <label className="text-sm sm:text-sm text-japhub-gray-medium block mb-1">Data da Cobrança</label>
                    <input type="date" value={formCobranca.dataCobranca} onChange={(e) => setFormCobranca((f) => ({ ...f, dataCobranca: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light text-sm" />
                  </div>
                </div>
                <div>
                  <label className="text-sm sm:text-sm text-japhub-gray-medium block mb-1">Data de Previsão do Cliente</label>
                  <input type="date" value={formCobranca.dataPrevisao} onChange={(e) => setFormCobranca((f) => ({ ...f, dataPrevisao: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light text-sm" />
                </div>
                <div>
                  <label className="text-sm sm:text-sm text-japhub-gray-medium block mb-1">Histórico</label>
                  <textarea placeholder="Registre as informações da conversa com o cliente..." rows={4} value={formCobranca.historico} onChange={(e) => setFormCobranca((f) => ({ ...f, historico: e.target.value }))} className="w-full px-4 py-2 rounded-lg border border-japhub-gray-light text-sm resize-y" />
                </div>
                <Button onClick={handleSalvarInformacoesCobranca} className="w-full bg-japhub-gray-dark hover:bg-japhub-black text-white">Salvar Informações</Button>
              </div>
            )}
          </div>
        )}
      </OverlayModal>

      <OverlayModal
        isOpen={historicoDetalheOpen}
        onClose={() => {
          setHistoricoDetalheOpen(false);
          setHistoricoDetalheData(null);
          setHistoricoDetalheErro(null);
          setGotoRawHistoricoModal(null);
        }}
        title={
          gotoRawHistoricoModal
            ? `Detalhes da ligação GoTo — ${gotoRawHistoricoModal.peerLabel?.trim() || gotoRawHistoricoModal.cliente || '—'}`
            : historicoDetalheData
              ? `Detalhes da Cobrança - ${historicoDetalheData.cliente}`
              : 'Detalhes da Cobrança'
        }
        description={
          gotoRawHistoricoModal
            ? 'Informações da chamada na GoTo Connect'
            : 'Informações completas do título e histórico de interações'
        }
        size="xl"
      >
        {gotoRawHistoricoModal ? (
          <GoToHistoricoDetalheModalBody
            h={gotoRawHistoricoModal}
            formatDateTime={safeFormatDateTimeBR}
            formatCurrency={formatCurrency}
            statusLabel={statusHistLabel(gotoRawHistoricoModal.statusCobranca)}
            statusChipClassName={`inline-flex items-center rounded-lg border px-2 py-0.5 text-sm font-medium ${getStatusColorHist(gotoRawHistoricoModal.statusCobranca)}`}
          />
        ) : loadingHistoricoDetalhe ? (
          <p className="text-japhub-gray-medium py-6 text-center">Carregando detalhes...</p>
        ) : historicoDetalheErro ? (
          <div className="rounded-lg border border-warning-200 bg-warning-50 p-3 text-sm text-warning-800">
            {historicoDetalheErro}
          </div>
        ) : !historicoDetalheData ? (
          <p className="text-japhub-gray-medium py-6 text-center">Nenhum detalhe encontrado.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Cliente</span><p className="font-semibold text-japhub-black">{historicoDetalheData.cliente}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">CPF/CNPJ</span><p className="font-semibold text-japhub-black">{historicoDetalheData.doc ?? '—'}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Cobrador</span><p className="font-semibold text-japhub-black">{historicoDetalheData.cobrador}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Valor</span><p className="font-semibold text-japhub-black">{formatCurrency(historicoDetalheData.valor)}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Saldo</span><p className="font-semibold text-japhub-black">{formatCurrency(historicoDetalheData.saldo)}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Status</span><p className="font-semibold text-japhub-black">{historicoDetalheData.statusCobranca}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Vencimento</span><p className="font-semibold text-japhub-black">{formatDateBR(historicoDetalheData.vencimento)}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Dias em Atraso</span><p className="font-semibold text-error-600">{historicoDetalheData.diasAtraso} dias</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Empresa</span><p className="font-semibold text-japhub-black">{historicoDetalheData.empresa}</p></div>
            </div>

            <div>
              <h4 className="font-semibold text-japhub-black mb-2">Histórico de Cobrança (Interações)</h4>
              {historicoDetalheData.interacoes.length === 0 ? (
                <p className="text-japhub-gray-medium">Sem interações registradas.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {historicoDetalheData.interacoes.map((i) => (
                    <div key={i.id} className="rounded-lg border border-japhub-gray-light p-3">
                      <div className="flex flex-wrap items-center gap-2 text-sm mb-1">
                        <span className="inline-flex rounded-full bg-japhub-gray-light px-2 py-0.5 text-japhub-gray-dark">{i.canal}</span>
                        <span className="inline-flex rounded-full bg-japhub-gray-light px-2 py-0.5 text-japhub-gray-dark">{i.origem}</span>
                        {i.providerId && <span className="inline-flex rounded-full bg-info-50 border border-info-100 px-2 py-0.5 text-info-700">providerId: {i.providerId}</span>}
                      </div>
                      <p className="text-sm text-japhub-black">{i.status}</p>
                      <p className="text-sm text-japhub-gray-medium mt-1">
                        {new Date(i.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </OverlayModal>
    </>
  );

  if (embedded) {
    return (
      <div className="space-y-3">
        {kpiCards}
        {tabContent}
        {modals}
      </div>
    );
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={tabFilters}
          activeFilter={activeTab}
          onFilterChange={(id) => setActiveTab(id as TabValue)}
          searchPlaceholder="Buscar cliente..."
          searchValue={busca}
          onSearchChange={setBusca}
          rightActions={
            <button type="button" onClick={toggleToolbarFilters} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
              <Filter className={jappayToolbarIconClass} strokeWidth={2} />
              <span className="hidden sm:inline">Filtros</span>
              {toolbarActiveFiltersCount > 0 && (
                <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-4 rounded-full bg-japhub-gray-dark text-white text-[10px] font-bold px-1">{toolbarActiveFiltersCount}</span>
              )}
            </button>
          }
        />
      }
      metrics={kpiCards}
    >
      {tabContent}
      {modals}
    </JappayPageScaffold>
  );
});
