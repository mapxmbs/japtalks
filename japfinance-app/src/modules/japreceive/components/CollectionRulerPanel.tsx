import { useState, useEffect, useCallback } from 'react';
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
  Eye,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Building2,
  DollarSign,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { JAPRECEIVE_PAGE_BG } from '../theme';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import toast from 'react-hot-toast';
import type { JapReceiveHistoricoDetalhe, JapReceiveTituloListItem, RevisitaItem } from '../../../services/japreceive/types';

interface CollectionRulerPanelProps {
  onBack: () => void;
  /** Quando true, oculta o botão com seta no cabeçalho (voltar só pelo link superior da página). */
  hideHeaderBack?: boolean;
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
  card: 'bg-white border border-[#F0EFEE]',
  text: 'text-black',
  muted: 'text-[#827F7F]',
  tabActive: 'bg-[#3E3F40] text-white',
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
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  atendido: { label: 'Atendido', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  resolvido: { label: 'Resolvido', color: 'bg-green-100 text-green-800 border-green-200' },
  'fila-espera': { label: 'Fila de Espera', color: 'bg-orange-100 text-orange-800 border-orange-200' },
};

// Atribuir Títulos – cobradores e títulos (designer AtribuirTitulosInterface)
interface CobradorCard {
  id: string;
  nome: string;
  nivel: string;
  cobrancasAtivas: number;
  taxaSucesso: number;
  valorRecuperado: number;
}
interface TituloAtribuir {
  id: string;
  cliente: string;
  doc?: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  empresa: string;
  estabelecimento: string;
  situacaoTitulo: 'normal' | 'spc';
  /** Carteira/regra (ex.: 50_MAIORES). Removido do banco; exibição opcional. */
  regraCobranca?: string;
  atribuido: boolean;
  cobradorId?: string;
}
const EMPTY_TITULOS_DISPONIVEIS: TituloAtribuir[] = [];

function resumoToCobradorCard(r: import('../../../services/japreceive/types').CobradorResumoItem): CobradorCard {
  return {
    id: r.id,
    nome: r.name,
    nivel: r.performanceLevel ?? '—',
    cobrancasAtivas: r.pendingTitles ?? 0,
    taxaSucesso: r.successRate ?? 0,
    valorRecuperado: r.collected ?? 0,
  };
}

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
}
const EMPTY_LIGACOES_REATIVAS: LigacaoReativa[] = [];

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 }).format(value);
}

function formatDateBR(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR');
}

function formatDateTimeBR(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

type TabValue = 'cobrancas-semanais' | 'ligacoes-reativas' | 'regua-automatica' | 'atribuir-titulos' | 'historicos' | 'revisitas';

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

function apiTituloToTituloAtribuir(item: JapReceiveTituloListItem): TituloAtribuir {
  const venc = typeof item.vencimento === 'string' ? item.vencimento : new Date(item.vencimento).toISOString().slice(0, 10);
  return {
    id: item.id,
    cliente: item.cliente?.nome ?? '—',
    doc: item.doc ?? item.cliente?.doc ?? undefined,
    valor: item.valor,
    vencimento: venc,
    diasAtraso: item.diasAtraso ?? 0,
    empresa: item.nomeEmpresa ?? item.estabelecimento ?? '—',
    estabelecimento: item.estabelecimento ?? '—',
    situacaoTitulo: 'normal',
    regraCobranca: '—',
    atribuido: false,
  };
}

export function CollectionRulerPanel({ onBack, hideHeaderBack = false }: CollectionRulerPanelProps) {
  const { config } = useJapReceiveConfig();
  const gotoEnabled = config?.integrations?.goto?.enabled === true;

  const [titulos, setTitulos] = useState<ReguaTitulo[]>([]);
  const [loadingTitulos, setLoadingTitulos] = useState(true);
  const [activeTab, setActiveTab] = useState<TabValue>('regua-automatica');

  const [cobradores, setCobradores] = useState<CobradorCard[]>([]);
  const [loadingCobradores, setLoadingCobradores] = useState(true);
  const [cobrancasSemanais, setCobrancasSemanais] = useState<CobrancaSemanal[]>([]);
  const [erroTitulos, setErroTitulos] = useState<string | null>(null);
  const [erroCobradores, setErroCobradores] = useState<string | null>(null);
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
        setTitulos(items.map(apiTituloToReguaTitulo));
        setTitulosAtribuir(items.map(apiTituloToTituloAtribuir));
      })
      .catch((err) => {
        if (!cancelled) {
          setTitulos([]);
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
        setCobrancasSemanais(list.map((c) => ({ ...c, situacaoTitulo: 'normal' as const })));
      })
      .catch((err) => {
        setCobrancasSemanais([]);
        setErroCobrancasSemanais(err?.response?.data?.message || err?.message || 'Erro ao carregar cobranças semanais.');
      })
      .finally(() => setLoadingCobrancasSemanais(false));
  }, []);

  useEffect(() => {
    fetchCobrancasSemanais();
  }, [fetchCobrancasSemanais]);

  useEffect(() => {
    let cancelled = false;
    setErroCobradores(null);
    setLoadingCobradores(true);
    japreceiveApi
      .getCobradoresResumo()
      .then((list) => {
        if (!cancelled) setCobradores(Array.isArray(list) ? list.map(resumoToCobradorCard) : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setCobradores([]);
          setErroCobradores(err?.response?.data?.message || err?.message || 'Erro ao carregar cobradores.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCobradores(false);
      });
    return () => { cancelled = true; };
  }, []);

  const [loadingLigacoes, setLoadingLigacoes] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setErroLigacoes(null);
    setLoadingLigacoes(true);
    japreceiveApi
      .getLigacoesReativas()
      .then((list) => {
        if (!cancelled) setLigacoesReativas(Array.isArray(list) ? list.map(ligacaoReativaApiToLocal) : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setLigacoesReativas([]);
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

  const titulosFiltrados = titulos.filter((titulo) => {
    const matchBusca = !busca.trim() ||
      titulo.cliente.toLowerCase().includes(busca.toLowerCase()) ||
      (titulo.doc ?? '').includes(busca);
    const matchRegra = filtroRegra === 'todos' || titulo.regraAtual === filtroRegra;
    const matchCanal = filtroCanal === 'todos' || titulo.canalEnvio === filtroCanal;
    const matchStatus = filtroStatus === 'todos' || titulo.statusEnvio === filtroStatus;
    const matchSituacaoTitulo = filtroSituacaoTitulo === 'todos' || titulo.situacaoTitulo === filtroSituacaoTitulo;
    return matchBusca && matchRegra && matchCanal && matchStatus && matchSituacaoTitulo;
  });

  const [ligacoesReativas, setLigacoesReativas] = useState<LigacaoReativa[]>(EMPTY_LIGACOES_REATIVAS);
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
  const [revisitas, setRevisitas] = useState<RevisitaItem[]>([]);
  const [loadingRevisitas, setLoadingRevisitas] = useState(false);
  const [erroRevisitas, setErroRevisitas] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'revisitas') {
      setErroRevisitas(null);
      setLoadingRevisitas(true);
      japreceiveApi
        .getRevisitas()
        .then((list) => setRevisitas(Array.isArray(list) ? list : []))
        .catch((err) => {
          setRevisitas([]);
          setErroRevisitas(err?.response?.data?.message || err?.message || 'Erro ao carregar revisitas.');
        })
        .finally(() => setLoadingRevisitas(false));
    }
  }, [activeTab]);

  // Históricos – filtros e regras de negócio (HistoricosInterface)
  const [historicos, setHistoricos] = useState<HistoricoTitulo[]>([]);
  const [loadingHistoricos, setLoadingHistoricos] = useState(false);
  const [historicoDetalheOpen, setHistoricoDetalheOpen] = useState(false);
  const [loadingHistoricoDetalhe, setLoadingHistoricoDetalhe] = useState(false);
  const [historicoDetalheErro, setHistoricoDetalheErro] = useState<string | null>(null);
  const [historicoDetalheData, setHistoricoDetalheData] = useState<JapReceiveHistoricoDetalhe | null>(null);

  const fetchHistoricos = useCallback((cobradorId?: string) => {
    setErroHistoricos(null);
    setLoadingHistoricos(true);
    japreceiveApi
      .getHistoricos(cobradorId && cobradorId !== 'todos' ? { cobradorId } : undefined)
      .then((list) => setHistoricos(Array.isArray(list) ? (list as HistoricoTitulo[]) : []))
      .catch((err) => {
        setHistoricos([]);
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
  const [filtrosHistOpen, setFiltrosHistOpen] = useState(true);

  useEffect(() => {
    if (activeTab === 'historicos') {
      const params: { cobradorId?: string; fonte?: 'todos' | 'goto' | 'interno' } = { fonte: filtroFonteHist };
      if (filtroCobradorHist !== 'todos') params.cobradorId = filtroCobradorHist;
      setErroHistoricos(null);
      setLoadingHistoricos(true);
      japreceiveApi
        .getHistoricos(params)
        .then((list) => setHistoricos(Array.isArray(list) ? (list as HistoricoTitulo[]) : []))
        .catch((err) => {
          setHistoricos([]);
          setErroHistoricos(err?.response?.data?.message || err?.message || 'Erro ao carregar histórico.');
        })
        .finally(() => setLoadingHistoricos(false));
    }
  }, [activeTab, filtroCobradorHist, filtroFonteHist]);

  // Mapeamento: opções do filtro (UI) → valores que vêm da API (status do título)
  const statusHistFilterToApi: Record<string, string[]> = {
    'Em Andamento': ['Em Andamento', 'ABERTO', 'PARCIAL'],
    'Pago': ['Pago', 'PAGO'],
    'Negativado': ['Negativado', 'CANCELADO'],
    'Juridico': ['Juridico', 'Jurídico', 'RENEGOCIADO'],
    'Aguardando': ['Aguardando'],
  };

  const historicosFiltrados = historicos.filter((historico) => {
    const matchBusca = !buscaHist.trim() ||
      historico.cliente.toLowerCase().includes(buscaHist.toLowerCase()) ||
      (historico.doc ?? '').includes(buscaHist);
    const statusMatch =
      filtroStatusHist === 'todos' ||
      historico.statusCobranca === filtroStatusHist ||
      (statusHistFilterToApi[filtroStatusHist]?.includes(historico.statusCobranca) ?? false);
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
      'Em Andamento': 'bg-blue-100 text-blue-800 border-blue-200',
      'Pago': 'bg-green-100 text-green-800 border-green-200',
      'Negativado': 'bg-red-100 text-red-800 border-red-200',
      'Juridico': 'bg-purple-100 text-purple-800 border-purple-200',
      'Jurídico': 'bg-purple-100 text-purple-800 border-purple-200',
      'Aguardando': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    };
    return colors[label] || colors[status] || 'bg-[#F0EFEE] text-[#827F7F] border-[#F0EFEE]';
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
      setHistoricoDetalheOpen(true);
      setLoadingHistoricoDetalhe(false);
      setHistoricoDetalheData(null);
      setHistoricoDetalheErro('Este registro veio da GoTo sem vínculo com título do JAP.');
      return;
    }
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

  // Atribuir Títulos – segunda tela (cobrador selecionado + títulos em lote)
  const [cobradorSelecionado, setCobradorSelecionado] = useState<CobradorCard | null>(null);
  const [titulosAtribuir, setTitulosAtribuir] = useState<TituloAtribuir[]>(EMPTY_TITULOS_DISPONIVEIS);
  const [titulosSelecionados, setTitulosSelecionados] = useState<string[]>([]);
  const [buscaAtrib, setBuscaAtrib] = useState('');
  const [filtroValorAtrib, setFiltroValorAtrib] = useState<string>('todos');
  const [filtroSituacaoAtrib, setFiltroSituacaoAtrib] = useState<string>('todos');
  const [filtroRegraAtrib, setFiltroRegraAtrib] = useState<string>('todos');

  const titulosDisponiveisAtrib = titulosAtribuir.filter((t) => !t.atribuido);
  const titulosFiltradosAtrib = titulosDisponiveisAtrib.filter((titulo) => {
    const matchBusca = !buscaAtrib.trim() || titulo.cliente.toLowerCase().includes(buscaAtrib.toLowerCase()) || (titulo.doc ?? '').includes(buscaAtrib);
    let matchValor = true;
    if (filtroValorAtrib === 'acima20k') matchValor = titulo.valor >= 20000;
    else if (filtroValorAtrib === 'abaixo20k') matchValor = titulo.valor < 20000;
    const matchSituacao = filtroSituacaoAtrib === 'todos' || titulo.situacaoTitulo === filtroSituacaoAtrib;
    const matchRegra = filtroRegraAtrib === 'todos' || (titulo.regraCobranca ?? '—') === filtroRegraAtrib;
    return matchBusca && matchValor && matchSituacao && matchRegra;
  });

  const handleToggleTituloAtrib = (tituloId: string) => {
    setTitulosSelecionados((prev) => (prev.includes(tituloId) ? prev.filter((id) => id !== tituloId) : [...prev, tituloId]));
  };
  const handleToggleTodosAtrib = () => {
    if (titulosSelecionados.length === titulosFiltradosAtrib.length) setTitulosSelecionados([]);
    else setTitulosSelecionados(titulosFiltradosAtrib.map((t) => t.id));
  };
  const [mensagemAtribuicaoSucesso, setMensagemAtribuicaoSucesso] = useState<string | null>(null);
  const [erroAtribuicao, setErroAtribuicao] = useState<string | null>(null);

  const handleAtribuirTitulos = async () => {
    if (!cobradorSelecionado || titulosSelecionados.length === 0) return;
    setErroAtribuicao(null);
    setMensagemAtribuicaoSucesso(null);
    try {
      const { attributed } = await japreceiveApi.postAtribuirTitulos(cobradorSelecionado.id, titulosSelecionados);
      setTitulosAtribuir((prev) =>
        prev.map((t) => (titulosSelecionados.includes(t.id) ? { ...t, atribuido: true, cobradorId: cobradorSelecionado.id } : t))
      );
      setTitulosSelecionados([]);
      setMensagemAtribuicaoSucesso(
        `${attributed} título(s) atribuído(s) a ${cobradorSelecionado.nome}. Quando ${cobradorSelecionado.nome} acessar a aba Cobranças Semanais (com o login dele), os títulos aparecerão lá.`
      );
      fetchCobrancasSemanais();
      setTimeout(() => setMensagemAtribuicaoSucesso(null), 8000);
    } catch {
      setErroAtribuicao('Erro ao salvar atribuição. Verifique a conexão e tente novamente.');
    }
  };
  const handleVoltarCobrador = () => {
    setCobradorSelecionado(null);
    setTitulosSelecionados([]);
  };
  const handleLimparFiltrosAtrib = () => {
    setBuscaAtrib('');
    setFiltroValorAtrib('todos');
    setFiltroSituacaoAtrib('todos');
    setFiltroRegraAtrib('todos');
  };

  const getRegraColor = (regra: string) => {
    const colors: Record<string, string> = {
      'D-7': 'bg-blue-100 text-blue-800 border-blue-200',
      'D-3': 'bg-cyan-100 text-cyan-800 border-cyan-200',
      'D-0': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'D+1': 'bg-orange-100 text-orange-800 border-orange-200',
      'D+5': 'bg-red-100 text-red-800 border-red-200',
      'D+10': 'bg-purple-100 text-purple-800 border-purple-200',
    };
    return colors[regra] || 'bg-[#F0EFEE] text-[#827F7F] border-[#F0EFEE]';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      Enviado: 'bg-green-100 text-green-800 border-green-200',
      Pendente: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      Erro: 'bg-red-100 text-red-800 border-red-200',
    };
    return colors[status] || 'bg-[#F0EFEE] text-[#827F7F] border-[#F0EFEE]';
  };

  const handleClearFilters = () => {
    setBusca('');
    setFiltroRegra('todos');
    setFiltroCanal('todos');
    setFiltroStatus('todos');
    setFiltroSituacaoTitulo('todos');
  };

  return (
    <div
      className={`min-h-screen ${palette.bg} ${
        hideHeaderBack
          ? 'pt-2 sm:pt-3 pb-4 sm:pb-6 lg:pb-8 px-4 sm:px-6 lg:px-8'
          : 'p-4 sm:p-6 lg:p-8'
      }`}
    >
      {/* Cabeçalho – igual Fila do Cobrador */}
      <div className={`flex items-center gap-4 ${hideHeaderBack ? 'mb-4 sm:mb-5' : 'mb-6'}`}>
        {!hideHeaderBack && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-[12px] p-2 transition-colors hover:bg-white/80"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-6 w-6 text-black" />
          </button>
        )}
        <div>
          <h2 className="text-[24px] sm:text-[30px] font-semibold text-black">Fila do Cobrador</h2>
          <p className="mt-1 text-[14px] text-[#827F7F]">Resumo, réguas automáticas e gestão de títulos</p>
        </div>
      </div>

      {/* Summary Cards – 4 cards clicáveis abrem ResumoModal (designer) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
        <button type="button" onClick={() => { setTipoResumo('semanais'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-[20px] p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-[12px] bg-black p-2 sm:p-3">
              <FileText className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[12px] sm:text-[14px] ${palette.muted}`}>Cobranças Semanais</p>
              <p className="text-[20px] sm:text-[24px] lg:text-[30px] font-semibold text-black mt-1">{cobrancasSemanais.length}</p>
            </div>
          </div>
        </button>
        <button type="button" onClick={() => { setTipoResumo('resgatar'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-[20px] p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-[12px] bg-black p-2 sm:p-3">
              <TrendingUp className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[12px] sm:text-[14px] ${palette.muted}`}>Valor a Resgatar</p>
              <p className="text-[20px] sm:text-[24px] font-semibold text-black mt-1 truncate">{formatCurrency(valorAResgatar)}</p>
            </div>
          </div>
        </button>
        <button type="button" onClick={() => { setTipoResumo('realizadas'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-[20px] p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-[12px] bg-black p-2 sm:p-3">
              <CheckCircle className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[12px] sm:text-[14px] ${palette.muted}`}>Cobranças Realizadas</p>
              <p className="text-[20px] sm:text-[24px] lg:text-[30px] font-semibold text-green-600 mt-1">{cobrancasRealizadas}</p>
            </div>
          </div>
        </button>
        <button type="button" onClick={() => { setTipoResumo('pendentes'); setResumoModalOpen(true); }} className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-[20px] p-4 sm:p-6`}>
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-[12px] bg-black p-2 sm:p-3">
              <AlertCircle className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-[12px] sm:text-[14px] ${palette.muted}`}>Cobranças Pendentes</p>
              <p className="text-[20px] sm:text-[24px] lg:text-[30px] font-semibold text-red-600 mt-1">{cobrancasPendentes}</p>
            </div>
          </div>
        </button>
      </div>

      {/* Tabs – 5 abas como na imagem (designer) */}
      <div className={`${palette.card} rounded-[12px] p-1 shadow-sm w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1 mb-4`}>
        <button
          type="button"
          onClick={() => setActiveTab('cobrancas-semanais')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-[12px] text-[12px] sm:text-[14px] font-medium transition-colors ${
            activeTab === 'cobrancas-semanais' ? palette.tabActive : 'text-[#827F7F] hover:bg-[#F0EFEE]'
          }`}
        >
          <FileText className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Cobranças Semanais</span>
          <span className="sm:hidden">Cobranças</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ligacoes-reativas')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-[12px] text-[12px] sm:text-[14px] font-medium transition-colors relative ${
            activeTab === 'ligacoes-reativas' ? palette.tabActive : 'text-[#827F7F] hover:bg-[#F0EFEE]'
          }`}
        >
          <Bell className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Ligações Reativas</span>
          <span className="sm:hidden">Ligações</span>
          {notificacoesReativas > 0 && (
            <span className="ml-1 bg-red-600 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
              {notificacoesReativas}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('regua-automatica')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-[12px] text-[12px] sm:text-[14px] font-medium transition-colors ${
            activeTab === 'regua-automatica' ? palette.tabActive : 'text-[#827F7F] hover:bg-[#F0EFEE]'
          }`}
        >
          <Clock className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Régua Automática</span>
          <span className="sm:hidden">Régua</span>
        </button>
        {/* Aba "Atribuir Títulos" removida: atribuição é automática (carteira semanal + régua). */}
        <button
          type="button"
          onClick={() => setActiveTab('historicos')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-[12px] text-[12px] sm:text-[14px] font-medium transition-colors ${
            activeTab === 'historicos' ? palette.tabActive : 'text-[#827F7F] hover:bg-[#F0EFEE]'
          }`}
        >
          <History className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Históricos</span>
          <span className="sm:hidden">Histórico</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('revisitas')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-3 rounded-[12px] text-[12px] sm:text-[14px] font-medium transition-colors relative ${
            activeTab === 'revisitas' ? palette.tabActive : 'text-[#827F7F] hover:bg-[#F0EFEE]'
          }`}
        >
          <RotateCcw className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Revisitas</span>
          <span className="sm:hidden">Revisitas</span>
          {revisitas.length > 0 && (
            <span className="ml-1 bg-orange-500 text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
              {revisitas.length}
            </span>
          )}
        </button>
      </div>

      {/* Conteúdo: Cobranças Semanais – lista em cards (designer CobrancasList) */}
      {activeTab === 'cobrancas-semanais' && (
        <div className={`${palette.card} rounded-[12px] p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#F0EFEE] bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-[18px] sm:text-[20px] font-semibold text-black">Títulos para Cobrança</h2>
            <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">
              {cobrancasSemanais.length > 0
                ? `${cobrancasSemanais.length} título(s) atribuído(s) a você para cobrança`
                : 'Lista de clientes atribuídos para cobrança esta semana'}
            </p>
          </div>
          <div className="space-y-3">
            {erroCobrancasSemanais && (
              <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800">
                {erroCobrancasSemanais}
              </div>
            )}
            {loadingCobrancasSemanais ? (
              <p className="text-[#827F7F] py-12 text-center">Carregando cobranças semanais...</p>
            ) : cobrancasSemanais.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <p className="text-[#827F7F]">Nenhum título atribuído a você esta semana.</p>
                <p className="text-[14px] text-[#827F7F]">Os títulos são atribuídos automaticamente: todo sábado a <strong>carteira semanal</strong> distribui os vencidos na semana anterior; a <strong>régua de cobrança</strong> atribui por etapa (50 maiores → Joane, Convênio → Kamilla, padrão por etapa → Aprendiz, Rebeca, André). Cada cobrador vê só os títulos atribuídos a ele.</p>
              </div>
            ) : (
            cobrancasSemanais.map((c) => (
              <div
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => openModalCobranca(c)}
                onKeyDown={(e) => e.key === 'Enter' && openModalCobranca(c)}
                className="border border-[#F0EFEE] rounded-[12px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                  <div className="rounded-[12px] bg-[#F0EFEE] p-2.5 flex-shrink-0">
                    <FileText className="size-5 text-[#827F7F]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-black">{c.cliente}</h3>
                    <span className="inline-flex mt-1 rounded-full bg-[#F0EFEE] px-2 py-0.5 text-[12px] text-[#827F7F]">{c.empresa}</span>
                    <p className="text-[14px] text-[#827F7F] mt-1">
                      Vencimento: {formatDateBR(c.vencimento)}
                      <span className="text-red-600 font-medium ml-1">• {c.diasAtraso} dias em atraso</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="font-semibold text-black">{formatCurrency(c.valor)}</span>
                  <div className="flex gap-2">
                    <button type="button" className="p-2 rounded-[12px] border border-[#F0EFEE] hover:bg-[#F0EFEE]" aria-label="Ligar" onClick={(e) => { e.stopPropagation(); openModalCobranca(c); }}>
                      <Phone className="size-4 text-[#827F7F]" />
                    </button>
                    <button type="button" className="p-2 rounded-[12px] border border-[#F0EFEE] hover:bg-[#F0EFEE]" aria-label="Mensagem" onClick={(e) => { e.stopPropagation(); openModalCobranca(c); }}>
                      <MessageSquare className="size-4 text-[#827F7F]" />
                    </button>
                  </div>
                </div>
              </div>
            ))
            )}
          </div>
        </div>
      )}

      {/* Conteúdo: Ligações Reativas – lista em cards (designer LigacoesReativasList) */}
      {activeTab === 'ligacoes-reativas' && (
        <div className={`${palette.card} rounded-[12px] p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#F0EFEE] bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-[18px] sm:text-[20px] font-semibold text-black">Ligações Reativas</h2>
              <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">Clientes que entraram em contato solicitando atendimento</p>
            </div>
            <Button className="bg-[#3E3F40] hover:bg-black text-white flex-shrink-0" onClick={handleAbrirNovaLigacao}>
              <Bell className="size-4 mr-2" />
              Registrar Reativa
            </Button>
          </div>
          <div className="space-y-3">
            {erroLigacoes && (
              <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800">
                {erroLigacoes}
              </div>
            )}
            {loadingLigacoes ? (
              <p className="text-[#827F7F] py-12 text-center">Carregando ligações reativas...</p>
            ) : ligacoesReativas.length === 0 ? (
              <p className="text-[#827F7F] py-12 text-center">Nenhuma ligação reativa no momento.</p>
            ) : (
            ligacoesReativas.map((ligacao) => (
              <div
                key={ligacao.id}
                role="button"
                tabIndex={0}
                onClick={() => { setLigacaoSelecionada(ligacao); setModalLigacaoViewOpen(true); }}
                onKeyDown={(e) => e.key === 'Enter' && (setLigacaoSelecionada(ligacao), setModalLigacaoViewOpen(true))}
                className="border border-[#F0EFEE] rounded-[12px] p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="rounded-[12px] bg-[#F0EFEE] p-2 flex-shrink-0">
                    <Phone className="size-4 text-black" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1">
                      <h3 className="font-semibold text-black">{ligacao.cliente}</h3>
                      {ligacao.doc && <span className="text-[12px] text-[#827F7F]">• {ligacao.doc}</span>}
                    </div>
                    <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">
                      {new Date(ligacao.dataLigacao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      {' • '}{tipoSolicitacaoMap[ligacao.tipoSolicitacao] || ligacao.tipoSolicitacao}
                    </p>
                    <p className="text-[14px] text-[#827F7F] mt-2 line-clamp-2">{ligacao.descricao}</p>
                  </div>
                </div>
                <span className={`self-start lg:self-center inline-flex items-center rounded-[12px] border px-2 py-1 text-[12px] font-medium ${statusReativaMap[ligacao.status]?.color || 'bg-[#F0EFEE] text-[#827F7F]'}`}>
                  {statusReativaMap[ligacao.status]?.label || ligacao.status}
                </span>
              </div>
            ))
            )}
          </div>
        </div>
      )}

      {/* Conteúdo: Régua Automática – interface completa do designer */}
      {activeTab === 'regua-automatica' && (
        <div className={`${palette.card} rounded-[12px] p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#F0EFEE] bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4 shadow-sm">
            <h2 className="text-[18px] sm:text-[20px] font-semibold text-black">Régua Automática de Cobrança</h2>
            <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">
              Visualização de títulos em cobrança automática (D-7 até D+10) via Marketing Cloud
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#827F7F]" />
              <input
                type="text"
                placeholder="Buscar cliente..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-[12px] border border-[#F0EFEE] focus:ring-2 focus:ring-black focus:border-transparent text-[14px] bg-white"
              />
            </div>
            <select
              value={filtroRegra}
              onChange={(e) => setFiltroRegra(e.target.value)}
              className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black"
            >
              <option value="todos">Todas as Réguas</option>
              {(['D-7', 'D-3', 'D-0', 'D+1', 'D+5', 'D+10'] as const).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={filtroCanal}
              onChange={(e) => setFiltroCanal(e.target.value)}
              className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black"
            >
              <option value="todos">Todos os Canais</option>
              <option value="Email">Email</option>
              <option value="WhatsApp">WhatsApp</option>
            </select>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black"
            >
              <option value="todos">Todos os Status</option>
              <option value="Enviado">Enviado</option>
              <option value="Pendente">Pendente</option>
              <option value="Erro">Erro</option>
            </select>
            <select
              value={filtroSituacaoTitulo}
              onChange={(e) => setFiltroSituacaoTitulo(e.target.value)}
              className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black"
            >
              <option value="todos">Situação Título</option>
              <option value="normal">Normal</option>
              <option value="spc">SPC / Negativado</option>
            </select>
            <Button variant="outline" className="w-full border-[#F0EFEE] text-[#827F7F]" onClick={handleClearFilters}>
              <Filter className="size-4 mr-2" />
              Limpar Filtros
            </Button>
          </div>

          <div className="space-y-3">
            {erroTitulos && (
              <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800">
                {erroTitulos}
              </div>
            )}
            {loadingTitulos ? (
              <div className="text-center py-12">
                <p className="text-[#827F7F]">Carregando títulos...</p>
              </div>
            ) : titulosFiltrados.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-[#827F7F]">Nenhum título encontrado com os filtros aplicados</p>
              </div>
            ) : (
              titulosFiltrados.map((titulo) => (
                <div key={titulo.id} className="border border-[#F0EFEE] rounded-[12px] p-4 hover:shadow-md transition-shadow">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-black">{titulo.cliente}</h3>
                      <span className={`inline-flex items-center rounded-[12px] border px-2 py-0.5 text-[12px] font-medium ${getRegraColor(titulo.regraAtual)}`}>
                        {titulo.regraAtual}
                      </span>
                      <span className={`inline-flex items-center rounded-[12px] border px-2 py-0.5 text-[12px] font-medium ${getStatusColor(titulo.statusEnvio)}`}>
                        {titulo.statusEnvio}
                      </span>
                      {titulo.situacaoTitulo === 'spc' && (
                        <span className="inline-flex items-center gap-1 rounded-[12px] border border-red-300 bg-red-50 px-2 py-0.5 text-[12px] font-medium text-red-800">
                          <AlertTriangle className="size-3" />
                          SPC
                        </span>
                      )}
                      {titulo.canalEnvio === 'WhatsApp' ? (
                        <div className="flex items-center gap-1 text-[12px] text-green-600">
                          <MessageCircle className="size-3" />
                          WhatsApp
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-[12px] text-blue-600">
                          <Mail className="size-3" />
                          Email
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[14px]">
                      <div><span className="text-[#827F7F]">CPF/CNPJ: </span><span className="text-black font-medium">{titulo.doc ?? '—'}</span></div>
                      <div><span className="text-[#827F7F]">Valor: </span><span className="text-black font-semibold">{formatCurrency(titulo.valor)}</span></div>
                      <div><span className="text-[#827F7F]">Vencimento: </span><span className="text-black">{formatDateBR(titulo.vencimento)}</span></div>
                      <div><span className="text-[#827F7F]">Último Envio: </span><span className="text-black">{formatDateTimeBR(titulo.dataUltimoEnvio)}</span></div>
                    </div>
                    <div className="text-[12px] text-[#827F7F]">
                      <span className="font-medium">{titulo.estabelecimento}</span> • {titulo.empresa}
                    </div>
                    <div className="flex items-start gap-2 bg-[#F0EFEE] p-2 rounded border border-[#F0EFEE]">
                      <Info className="size-4 text-[#827F7F] mt-0.5 flex-shrink-0" />
                      <div className="text-[12px]">
                        <p className="font-medium text-black">{regrasInfo[titulo.regraAtual].nome}</p>
                        <p className="text-[#827F7F]">{regrasInfo[titulo.regraAtual].descricao}</p>
                        <p className="text-[#827F7F] mt-1">
                          <strong>Critério de Canal:</strong>{' '}
                          {titulo.valor >= 20000 ? 'Valor ≥ R$ 20.000 → WhatsApp' : 'Valor < R$ 20.000 → Email'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-[#F0EFEE]">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-black">{titulosFiltrados.length}</p>
                <p className="text-[12px] text-[#827F7F]">Títulos Total</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-green-600">{titulosFiltrados.filter((t) => t.statusEnvio === 'Enviado').length}</p>
                <p className="text-[12px] text-[#827F7F]">Enviados</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-black">{formatCurrency(titulosFiltrados.reduce((sum, t) => sum + t.valor, 0))}</p>
                <p className="text-[12px] text-[#827F7F]">Valor Total</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-blue-600">{titulosFiltrados.filter((t) => t.canalEnvio === 'WhatsApp').length}</p>
                <p className="text-[12px] text-[#827F7F]">Via WhatsApp</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo: Atribuir Títulos – duas telas (designer AtribuirTitulosInterface) */}
      {activeTab === 'atribuir-titulos' && (
        <div className={`${palette.card} rounded-[12px] p-4 sm:p-6 shadow-sm`}>
          {!cobradorSelecionado ? (
            <>
              <div className="mb-4 pb-3 border-b border-[#F0EFEE] bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
                <h2 className="text-[18px] sm:text-[20px] font-semibold text-black">Atribuir Títulos aos Cobradores</h2>
                <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">Selecione um cobrador para atribuir títulos em lote</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {erroCobradores && (
                  <div className="col-span-full rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800">
                    {erroCobradores}
                  </div>
                )}
                {loadingCobradores ? (
                  <p className="text-[#827F7F] col-span-full py-8 text-center">Carregando cobradores...</p>
                ) : cobradores.length === 0 ? (
                  <p className="text-[#827F7F] col-span-full py-8 text-center">Nenhum cobrador encontrado.</p>
                ) : (
                cobradores.map((cob) => (
                  <div
                    key={cob.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setCobradorSelecionado(cob)}
                    onKeyDown={(e) => e.key === 'Enter' && setCobradorSelecionado(cob)}
                    className="border border-[#F0EFEE] rounded-[12px] p-4 hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="size-12 rounded-full bg-[#F0EFEE] flex items-center justify-center flex-shrink-0">
                        <User className="size-6 text-[#827F7F]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-black">{cob.nome}</h3>
                        <p className="text-[12px] text-[#827F7F]">Cobrador {cob.nivel}</p>
                      </div>
                    </div>
                    <div className="space-y-2 text-[14px]">
                      <div className="flex justify-between">
                        <span className="text-[#827F7F]">Cobranças Ativas:</span>
                        <span className="font-semibold text-black">{cob.cobrancasAtivas}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#827F7F]">Taxa Sucesso:</span>
                        <span className="font-semibold text-green-600">{cob.taxaSucesso}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#827F7F]">Recuperado:</span>
                        <span className="font-semibold text-black">{formatCurrency(cob.valorRecuperado)}</span>
                      </div>
                    </div>
                    <Button className="w-full mt-3 bg-[#3E3F40] hover:bg-black text-white" size="sm" onClick={(e) => { e.stopPropagation(); setCobradorSelecionado(cob); }}>
                      Atribuir Títulos
                    </Button>
                  </div>
                ))
                )}
              </div>
            </>
          ) : (
            <>
              <div className="mb-4 pb-3 border-b border-[#F0EFEE] bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h2 className="text-[18px] sm:text-[20px] font-semibold text-black">Atribuir Títulos para {cobradorSelecionado.nome}</h2>
                    <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">Selecione os títulos e o cobrador. Os títulos atribuídos aparecerão na aba Cobranças Semanais do cobrador escolhido quando ele fizer login.</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleVoltarCobrador} className="border-[#F0EFEE] text-[#827F7F]">
                    <ArrowLeft className="size-4 mr-2" />
                    Voltar
                  </Button>
                </div>
              </div>

              {mensagemAtribuicaoSucesso && (
                <div className="mb-4 rounded-[12px] border border-green-200 bg-green-50 p-3 text-[14px] text-green-800">
                  {mensagemAtribuicaoSucesso}
                </div>
              )}
              {erroAtribuicao && (
                <div className="mb-4 rounded-[12px] border border-red-200 bg-red-50 p-3 text-[14px] text-red-800">
                  {erroAtribuicao}
                </div>
              )}

              {/* Filtros */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#827F7F]" />
                  <input
                    type="text"
                    placeholder="Buscar cliente..."
                    value={buscaAtrib}
                    onChange={(e) => setBuscaAtrib(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-[12px] border border-[#F0EFEE] focus:ring-2 focus:ring-black focus:border-transparent text-[14px] bg-white"
                  />
                </div>
                <select value={filtroValorAtrib} onChange={(e) => setFiltroValorAtrib(e.target.value)} className="px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black text-black">
                  <option value="todos">Todos os Valores</option>
                  <option value="acima20k">Acima de R$ 20.000</option>
                  <option value="abaixo20k">Abaixo de R$ 20.000</option>
                </select>
                <select value={filtroSituacaoAtrib} onChange={(e) => setFiltroSituacaoAtrib(e.target.value)} className="px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black text-black">
                  <option value="todos">Todas as Situações</option>
                  <option value="normal">Normal</option>
                  <option value="spc">SPC</option>
                </select>
                <select value={filtroRegraAtrib} onChange={(e) => setFiltroRegraAtrib(e.target.value)} className="px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black text-black">
                  <option value="todos">Todas as Réguas</option>
                  <option value="D+15">D+15</option>
                  <option value="D+20">D+20</option>
                  <option value="D+27">D+27</option>
                </select>
                <Button variant="outline" className="border-[#F0EFEE] text-[#827F7F]" onClick={handleLimparFiltrosAtrib}>
                  <Filter className="size-4 mr-2" />
                  Limpar Filtros
                </Button>
              </div>

              {/* Ações em lote */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 p-3 bg-[#F0EFEE] rounded-[12px] border border-[#F0EFEE]">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="select-all-atrib"
                    checked={titulosFiltradosAtrib.length > 0 && titulosSelecionados.length === titulosFiltradosAtrib.length}
                    onChange={handleToggleTodosAtrib}
                    className="rounded border-[#F0EFEE] text-black focus:ring-black"
                  />
                  <label htmlFor="select-all-atrib" className="text-[14px] font-medium text-black cursor-pointer">
                    Selecionar Todos ({titulosFiltradosAtrib.length})
                  </label>
                  {titulosSelecionados.length > 0 && (
                    <span className="inline-flex items-center rounded-[12px] bg-black px-2 py-0.5 text-[12px] font-medium text-white">
                      {titulosSelecionados.length} selecionado(s)
                    </span>
                  )}
                </div>
                <Button
                  onClick={handleAtribuirTitulos}
                  disabled={titulosSelecionados.length === 0}
                  className="bg-[#3E3F40] hover:bg-black text-white"
                  size="sm"
                >
                  <Check className="size-4 mr-2" />
                  Atribuir Títulos ({titulosSelecionados.length})
                </Button>
              </div>

              {/* Lista de títulos */}
              <div className="space-y-3">
                {erroTitulos && (
                  <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800">
                    {erroTitulos}
                  </div>
                )}
                {loadingTitulos ? (
                  <div className="text-center py-12">
                    <p className="text-[#827F7F]">Carregando títulos...</p>
                  </div>
                ) : titulosFiltradosAtrib.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-[#827F7F]">Nenhum título disponível para atribuição</p>
                  </div>
                ) : (
                  titulosFiltradosAtrib.map((titulo) => (
                    <div
                      key={titulo.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleToggleTituloAtrib(titulo.id)}
                      onKeyDown={(e) => e.key === 'Enter' && handleToggleTituloAtrib(titulo.id)}
                      className={`border rounded-[12px] p-4 transition-all cursor-pointer ${
                        titulosSelecionados.includes(titulo.id) ? 'border-black bg-[#F0EFEE] shadow-md' : 'border-[#F0EFEE] hover:shadow-md'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={titulosSelecionados.includes(titulo.id)}
                          onChange={() => handleToggleTituloAtrib(titulo.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1 rounded border-[#F0EFEE] text-black focus:ring-black"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <h3 className="font-semibold text-black">{titulo.cliente}</h3>
                            <span className={`inline-flex rounded-[12px] border px-2 py-0.5 text-[12px] font-medium ${titulo.situacaoTitulo === 'spc' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-green-100 text-green-800 border-green-200'}`}>
                              {titulo.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}
                            </span>
                            <span className="inline-flex rounded-[12px] border px-2 py-0.5 text-[12px] font-medium bg-purple-100 text-purple-800 border-purple-200">
                              {titulo.regraCobranca ?? '—'}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[14px]">
                            <div><span className="text-[#827F7F]">CPF/CNPJ: </span><span className="text-black font-medium">{titulo.doc ?? '—'}</span></div>
                            <div><span className="text-[#827F7F]">Valor: </span><span className="text-black font-semibold">{formatCurrency(titulo.valor)}</span></div>
                            <div><span className="text-[#827F7F]">Dias Atraso: </span><span className="text-red-600 font-semibold">{titulo.diasAtraso} dias</span></div>
                            <div><span className="text-[#827F7F]">Vencimento: </span><span className="text-black">{formatDateBR(titulo.vencimento)}</span></div>
                          </div>
                          <div className="text-[12px] text-[#827F7F] mt-2">
                            <span className="font-medium">{titulo.estabelecimento}</span> • {titulo.empresa}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Resumo */}
              <div className="mt-6 pt-4 border-t border-[#F0EFEE]">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                  <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                    <p className="text-[24px] font-bold text-black">{titulosDisponiveisAtrib.length}</p>
                    <p className="text-[12px] text-[#827F7F]">Disponíveis</p>
                  </div>
                  <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                    <p className="text-[24px] font-bold text-blue-600">{titulosSelecionados.length}</p>
                    <p className="text-[12px] text-[#827F7F]">Selecionados</p>
                  </div>
                  <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                    <p className="text-[24px] font-bold text-black">
                      {formatCurrency(titulosFiltradosAtrib.filter((t) => titulosSelecionados.includes(t.id)).reduce((sum, t) => sum + t.valor, 0))}
                    </p>
                    <p className="text-[12px] text-[#827F7F]">Valor Selecionado</p>
                  </div>
                  <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                    <p className="text-[24px] font-bold text-green-600">{titulosAtribuir.filter((t) => t.atribuido).length}</p>
                    <p className="text-[12px] text-[#827F7F]">Já Atribuídos</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Conteúdo: Históricos – regras de negócio e interface (HistoricosInterface) */}
      {activeTab === 'historicos' && (
        <div className={`${palette.card} rounded-[12px] p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#F0EFEE] bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-[18px] sm:text-[20px] font-semibold text-black">Histórico de Cobranças</h2>
            <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">Visualize todos os títulos e histórico de ações de cada cobrador</p>
          </div>

          <div className="rounded-[16px] border border-[#F0EFEE] bg-white mb-4">
            <div className="px-4 sm:px-5 py-4 border-b border-[#F0EFEE] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-[10px] bg-[#1D1D1D] p-2">
                  <Filter className="size-4 text-white" />
                </div>
                <div>
                  <h3 className="text-[20px] font-semibold text-black leading-none">Central de Filtros</h3>
                  <p className="text-[13px] text-[#827F7F] mt-1">Refine seus resultados em tempo real</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full border border-[#F0EFEE] text-[12px] text-[#827F7F]">
                  {filtrosAtivosHist} ativos
                </span>
                <button
                  type="button"
                  onClick={() => setFiltrosHistOpen((v) => !v)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[12px] border border-[#F0EFEE] text-[13px] text-[#3E3F40] hover:bg-[#F8F8F8]"
                >
                  {filtrosHistOpen ? 'Recolher' : 'Expandir'}
                  {filtrosHistOpen ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                </button>
              </div>
            </div>

            {filtrosHistOpen && (
              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex justify-end">
                  <Button variant="outline" className="border-[#F0EFEE] text-[#827F7F]" onClick={handleLimparFiltrosHist}>
                    <Filter className="size-4 mr-2" />
                    Limpar filtros
                  </Button>
                </div>

                <div>
                  <p className="text-[12px] font-semibold text-[#827F7F] mb-2">Status e Situação</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <select value={filtroStatusHist} onChange={(e) => setFiltroStatusHist(e.target.value)} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black">
                      <option value="todos">Todos os Status</option>
                      <option value="Em Andamento">Em Andamento</option>
                      <option value="Pago">Pago</option>
                      <option value="Negativado">Negativado</option>
                      <option value="Juridico">Jurídico</option>
                      <option value="Aguardando">Aguardando</option>
                    </select>
                    <select value={filtroSituacaoHist} onChange={(e) => setFiltroSituacaoHist(e.target.value)} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black">
                      <option value="todos">Todas as Situações</option>
                      <option value="normal">Normal</option>
                      <option value="spc">SPC</option>
                    </select>
                    <select value={filtroFonteHist} onChange={(e) => setFiltroFonteHist(e.target.value as 'todos' | 'goto' | 'interno')} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black">
                      <option value="todos">Todas as Fontes</option>
                      <option value="goto">Somente GoTo</option>
                      <option value="interno">Somente Interno</option>
                    </select>
                    <select value={filtroCobradorHist} onChange={(e) => setFiltroCobradorHist(e.target.value)} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black">
                      <option value="todos">Todos os Cobradores</option>
                      {cobradoresHist.map((c) => (
                        <option key={c.id} value={c.id}>{c.nome}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <p className="text-[12px] font-semibold text-[#827F7F] mb-2">Identificação do Cliente</p>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-[#827F7F]" />
                      <input
                        type="text"
                        placeholder="Buscar cliente ou CPF/CNPJ..."
                        value={buscaHist}
                        onChange={(e) => setBuscaHist(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 rounded-[12px] border border-[#F0EFEE] focus:ring-2 focus:ring-black focus:border-transparent text-[14px] bg-white"
                      />
                    </div>
                    <select value={filtroReguaHist} onChange={(e) => setFiltroReguaHist(e.target.value)} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black">
                      <option value="todos">Todas as Réguas</option>
                      <option value="D+15">D+15</option>
                      <option value="D+20">D+20</option>
                      <option value="D+27">D+27</option>
                      <option value="D+33">D+33</option>
                      <option value="D+48">D+48</option>
                      <option value="D+60">D+60</option>
                      <option value="D+90">D+90</option>
                      <option value="Finalizado">Finalizado</option>
                    </select>
                  </div>
                </div>

                <div>
                  <p className="text-[12px] font-semibold text-[#827F7F] mb-2">Período e Faixa de Valor</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <select value={filtroValorHist} onChange={(e) => setFiltroValorHist(e.target.value)} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black focus:border-transparent text-black">
                      <option value="todos">Todos os Valores</option>
                      <option value="acima20k">Acima de R$ 20.000</option>
                      <option value="abaixo20k">Abaixo de R$ 20.000</option>
                    </select>
                    <input type="date" value={dataInicioHist} onChange={(e) => setDataInicioHist(e.target.value)} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black text-black" />
                    <input type="date" value={dataFimHist} onChange={(e) => setDataFimHist(e.target.value)} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] focus:ring-2 focus:ring-black text-black" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Lista de históricos em cards */}
          <div className="space-y-3">
            {erroHistoricos && (
              <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800 mb-4">
                {erroHistoricos}
              </div>
            )}
            {loadingHistoricos ? (
              <div className="text-center py-12">
                <p className="text-[#827F7F]">Carregando histórico...</p>
              </div>
            ) : historicosFiltrados.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-[#827F7F]">Nenhum histórico encontrado com os filtros aplicados</p>
              </div>
            ) : (
              historicosFiltrados.map((historico) => {
                const isRawGoTo = isGoToRawHistorico(historico);
                return (
                <div key={historico.id} className="border border-[#F0EFEE] rounded-[12px] p-4 hover:shadow-md transition-shadow">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-semibold text-black">{historico.cliente}</h3>
                        <span className={`inline-flex items-center rounded-[12px] border px-2 py-0.5 text-[12px] font-medium ${getStatusColorHist(historico.statusCobranca)}`}>
                          {statusHistLabel(historico.statusCobranca)}
                        </span>
                        {!isRawGoTo ? (
                          <span className={`inline-flex items-center rounded-[12px] border px-2 py-0.5 text-[12px] font-medium ${historico.situacaoTitulo === 'spc' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-green-100 text-green-800 border-green-200'}`}>
                            {historico.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}
                          </span>
                        ) : null}
                        <span className={`inline-flex items-center rounded-[12px] border px-2 py-0.5 text-[12px] font-medium ${historico.fonteHistorico === 'GOTO' ? 'bg-indigo-100 text-indigo-800 border-indigo-200' : 'bg-gray-100 text-gray-700 border-gray-200'}`}>
                          {historico.fonteHistorico === 'GOTO' ? 'GoTo' : 'Interno'}
                        </span>
                        {!isRawGoTo ? (
                          <span className="inline-flex items-center rounded-[12px] border px-2 py-0.5 text-[12px] font-medium bg-purple-100 text-purple-800 border-purple-200">
                            {historico.reguaAtual}
                          </span>
                        ) : null}
                      </div>
                      {!isRawGoTo ? (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[14px]">
                            <div><span className="text-[#827F7F]">CPF/CNPJ: </span><span className="text-black font-medium">{historico.doc ?? '—'}</span></div>
                            <div><span className="text-[#827F7F]">Valor: </span><span className="text-black font-semibold">{formatCurrency(historico.valor)}</span></div>
                            <div><span className="text-[#827F7F]">Dias Atraso: </span><span className="text-red-600 font-semibold">{historico.diasAtraso} dias</span></div>
                            <div><span className="text-[#827F7F]">Vencimento: </span><span className="text-black">{safeFormatDateBR(historico.vencimento)}</span></div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[14px]">
                            <div><span className="text-[#827F7F]">Cobrador: </span><span className="text-black font-medium">{historico.cobrador}</span></div>
                            <div><span className="text-[#827F7F]">Tentativas: </span><span className="text-black font-medium">{historico.tentativasContato}x</span></div>
                            <div><span className="text-[#827F7F]">Último Canal: </span><span className="text-black font-medium">{historico.canalUltimoContato}</span></div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[14px]">
                            <div><span className="text-[#827F7F]">ID: </span><span className="text-black font-medium">{historico.id.replace(/^goto-raw-/, '')}</span></div>
                            <div><span className="text-[#827F7F]">Direção: </span><span className="text-black font-medium">{historico.directionLabel ?? historico.statusCobranca}</span></div>
                            <div><span className="text-[#827F7F]">Início: </span><span className="text-black font-medium">{safeFormatDateTimeBR(historico.dataUltimaAcao)}</span></div>
                            <div><span className="text-[#827F7F]">Duração: </span><span className="text-black font-medium">{historico.durationHms ?? '—'}</span></div>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[14px]">
                            <div><span className="text-[#827F7F]">Qualidade: </span><span className="text-black font-medium">{historico.qualityLabel ?? '—'}{typeof historico.qualityScore === 'number' ? ` (${historico.qualityScore})` : ''}</span></div>
                            <div><span className="text-[#827F7F]">Ramal: </span><span className="text-black font-medium">{historico.extensionNumber ?? '—'}</span></div>
                            <div><span className="text-[#827F7F]">Canal: </span><span className="text-black font-medium">GoTo Connect</span></div>
                          </div>
                        </>
                      )}
                      <div className="text-[12px] text-[#827F7F]">
                        <span className="font-medium">{historico.estabelecimento}</span> • {historico.empresa}
                      </div>
                      <div className="flex items-start gap-2 bg-[#F0EFEE] p-2 rounded border border-[#F0EFEE]">
                        <Calendar className="size-4 text-[#827F7F] mt-0.5 flex-shrink-0" />
                        <div className="text-[12px] flex-1">
                          <p className="font-medium text-black">Última Ação:</p>
                          <p className="text-[#827F7F]">{historico.ultimaAcao}</p>
                          <p className="text-[#827F7F] mt-1">
                            {safeFormatDateTimeBR(historico.dataUltimaAcao)}
                          </p>
                        </div>
                        {!isGoToRawHistorico(historico) ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-[#F0EFEE] text-[#827F7F]"
                            onClick={() => handleOpenHistoricoDetalhe(historico)}
                          >
                            <Eye className="size-4 mr-1" />
                            Detalhes
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
              })
            )}
          </div>

          {/* Resumo */}
          <div className="mt-6 pt-4 border-t border-[#F0EFEE]">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 text-center">
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-black">{historicosFiltrados.length}</p>
                <p className="text-[12px] text-[#827F7F]">Total</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-blue-600">{historicosFiltrados.filter((h) => ['ABERTO', 'PARCIAL'].includes(String(h.statusCobranca))).length}</p>
                <p className="text-[12px] text-[#827F7F]">Em Andamento</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-green-600">{historicosFiltrados.filter((h) => String(h.statusCobranca) === 'PAGO').length}</p>
                <p className="text-[12px] text-[#827F7F]">Pagos</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-red-600">{historicosFiltrados.filter((h) => String(h.statusCobranca) === 'CANCELADO').length}</p>
                <p className="text-[12px] text-[#827F7F]">Negativados</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-purple-600">{historicosFiltrados.filter((h) => String(h.statusCobranca) === 'RENEGOCIADO').length}</p>
                <p className="text-[12px] text-[#827F7F]">Jurídico</p>
              </div>
              <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                <p className="text-[24px] font-bold text-black">{formatCurrency(historicosFiltrados.reduce((sum, h) => sum + h.valor, 0))}</p>
                <p className="text-[12px] text-[#827F7F]">Valor Total</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo: Revisitas */}
      {activeTab === 'revisitas' && (
        <div className={`${palette.card} rounded-[12px] p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-[#F0EFEE] bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-[18px] sm:text-[20px] font-semibold text-black">Revisitas</h2>
            <p className="text-[12px] sm:text-[14px] text-[#827F7F] mt-1">Títulos que saíram da carteira semanal e aguardam retomada de contato</p>
          </div>
          <div className="space-y-3">
            {erroRevisitas && (
              <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800">
                {erroRevisitas}
              </div>
            )}
            {loadingRevisitas ? (
              <p className="text-[#827F7F] py-12 text-center">Carregando revisitas...</p>
            ) : revisitas.length === 0 ? (
              <p className="text-[#827F7F] py-12 text-center">Nenhum título em revisita no momento.</p>
            ) : (
              revisitas.map((r) => (
                <div
                  key={r.id}
                  className="border border-[#F0EFEE] rounded-[12px] p-3 sm:p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                      <div className={`rounded-[12px] bg-[#F0EFEE] p-2 sm:p-3 flex-shrink-0`}>
                        <RotateCcw className="size-4 sm:size-5 text-black" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-1">
                          <h3 className="font-semibold text-[14px] sm:text-[16px] text-black truncate">{r.cliente}</h3>
                          {r.doc && <span className="text-[12px] text-[#827F7F]">• {r.doc}</span>}
                          <span className="text-[12px] border border-[#F0EFEE] rounded px-2 py-0.5 w-fit truncate">{r.empresa}</span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-[12px] sm:text-[14px] text-[#827F7F]">
                          <span>Venc.: {new Date(r.vencimento).toLocaleDateString('pt-BR')}</span>
                          <span className="text-orange-600">• {r.diasAtraso} dias em atraso</span>
                          {r.estabelecimento && <span>• {r.estabelecimento}</span>}
                          {r.dataMovido && <span>• Movido: {new Date(r.dataMovido).toLocaleDateString('pt-BR')}</span>}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between lg:justify-end gap-3 flex-shrink-0">
                      <p className="text-[16px] sm:text-[18px] font-semibold text-black">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(r.valor)}
                      </p>
                      {r.statusCobranca && (
                        <span className="inline-flex items-center rounded-[12px] border border-[#F0EFEE] px-2 py-0.5 text-[12px] text-[#827F7F]">
                          {r.statusCobranca}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          {revisitas.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[#F0EFEE]">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-center">
                <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                  <p className="text-[24px] font-bold text-black">{revisitas.length}</p>
                  <p className="text-[12px] text-[#827F7F]">Total em Revisita</p>
                </div>
                <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                  <p className="text-[24px] font-bold text-orange-600">
                    {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                      revisitas.reduce((s, r) => s + r.valor, 0)
                    )}
                  </p>
                  <p className="text-[12px] text-[#827F7F]">Valor Total</p>
                </div>
                <div className="bg-[#F0EFEE] rounded-[12px] p-3">
                  <p className="text-[24px] font-bold text-red-600">
                    {Math.round(revisitas.reduce((s, r) => s + r.diasAtraso, 0) / revisitas.length)}
                  </p>
                  <p className="text-[12px] text-[#827F7F]">Média de Dias Atraso</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal: Detalhes da Ligação Reativa (LigacaoReativaViewModal) */}
      <OverlayModal
        isOpen={modalLigacaoViewOpen && !!ligacaoSelecionada}
        onClose={() => { setModalLigacaoViewOpen(false); setLigacaoSelecionada(null); }}
        title="Detalhes da Ligação Reativa"
        description="Cliente entrou em contato solicitando atendimento"
        size="lg"
      >
        {ligacaoSelecionada && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className={`inline-flex rounded-[12px] border px-2 py-1 text-[14px] font-medium ${statusReativaMap[ligacaoSelecionada.status]?.color || ''}`}>
                {statusReativaMap[ligacaoSelecionada.status]?.label || ligacaoSelecionada.status}
              </span>
              <p className="text-[14px] text-[#827F7F]">
                {new Date(ligacaoSelecionada.dataLigacao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <div className="border-t border-[#F0EFEE] pt-4">
              <h3 className="font-semibold text-black mb-3 flex items-center gap-2"><User className="size-4" /> Informações do Cliente</h3>
              <div className="bg-[#F0EFEE] border border-[#F0EFEE] rounded-[12px] p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-[12px] text-[#827F7F] mb-1">Nome do Cliente</p>
                    <p className="font-semibold text-black">{ligacaoSelecionada.cliente}</p>
                  </div>
                  {(ligacaoSelecionada.doc ?? '').trim() !== '' && (
                    <div>
                      <p className="text-[12px] text-[#827F7F] mb-1">CPF/CNPJ</p>
                      <p className="font-semibold text-black">{ligacaoSelecionada.doc}</p>
                    </div>
                  )}
                  {(ligacaoSelecionada.telefoneOrigem ?? '').trim() !== '' && (
                    <div>
                      <p className="text-[12px] text-[#827F7F] mb-1">Telefone de origem</p>
                      <p className="font-semibold text-black break-all">{ligacaoSelecionada.telefoneOrigem}</p>
                    </div>
                  )}
                  {(ligacaoSelecionada.email ?? '').trim() !== '' && (
                    <div>
                      <p className="text-[12px] text-[#827F7F] mb-1">E-mail</p>
                      <p className="font-semibold text-black break-all">{ligacaoSelecionada.email}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-black mb-3 flex items-center gap-2"><FileText className="size-4" /> Motivo do Contato</h3>
              <div className="bg-blue-50 border border-blue-200 rounded-[12px] p-4">
                <p className="text-[14px] font-semibold text-blue-900 mb-2">{tipoSolicitacaoMap[ligacaoSelecionada.tipoSolicitacao] || ligacaoSelecionada.tipoSolicitacao}</p>
                <p className="text-[14px] text-blue-800">{ligacaoSelecionada.descricao}</p>
              </div>
            </div>
            <div className="border-t border-[#F0EFEE] pt-4 space-y-3">
              {ligacaoSelecionada.status === 'fila-espera' ? (
                <Button className="w-full bg-[#3E3F40] hover:bg-black text-white" onClick={() => handleRetornarOuAtenderLigacao(ligacaoSelecionada.id)}>
                  <Phone className="size-4 mr-2" /> Retornar Ligação
                </Button>
              ) : ligacaoSelecionada.status === 'pendente' ? (
                <Button className="w-full bg-[#3E3F40] hover:bg-black text-white" onClick={() => handleRetornarOuAtenderLigacao(ligacaoSelecionada.id)}>
                  <CheckCircle className="size-4 mr-2" /> Registrar
                </Button>
              ) : (
                <div className="p-4 bg-green-50 border border-green-200 rounded-[12px] text-center">
                  <p className="text-[14px] font-medium text-green-800">
                    Esta ligação já foi {ligacaoSelecionada.status === 'atendido' ? 'atendida' : 'resolvida'}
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
            <Button variant="outline" onClick={() => setModalNovaLigacaoOpen(false)} className="border-[#F0EFEE]">Cancelar</Button>
            <Button onClick={handleSalvarNovaLigacao} className="bg-[#3E3F40] hover:bg-black text-white" disabled={!formNovaLigacao.nomeCliente.trim() || !formNovaLigacao.tipoSolicitacao}>Salvar Registro</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-[12px] sm:text-[14px] font-medium text-[#827F7F] block mb-1">Data da Ligação *</label>
            <input type="datetime-local" value={formNovaLigacao.dataLigacao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, dataLigacao: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px]" />
          </div>
          <div>
            <label className="text-[12px] sm:text-[14px] font-medium text-[#827F7F] block mb-1">Nome do Cliente *</label>
            <input type="text" placeholder="Digite o nome completo do cliente" value={formNovaLigacao.nomeCliente} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, nomeCliente: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px]" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-[12px] sm:text-[14px] font-medium text-[#827F7F] block mb-1">CPF ou CNPJ</label>
              <input type="text" placeholder="000.000.000-00" value={formNovaLigacao.doc} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, doc: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px]" />
            </div>
            <div>
              <label className="text-[12px] sm:text-[14px] font-medium text-[#827F7F] block mb-1">E-mail</label>
              <input type="email" placeholder="cliente@email.com" value={formNovaLigacao.email} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, email: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px]" />
            </div>
            <div>
              <label className="text-[12px] sm:text-[14px] font-medium text-[#827F7F] block mb-1">Telefone de origem</label>
              <input
                type="tel"
                placeholder="(00) 00000-0000"
                value={formNovaLigacao.telefoneOrigem}
                onChange={(e) => setFormNovaLigacao((f) => ({ ...f, telefoneOrigem: e.target.value }))}
                className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px]"
              />
            </div>
          </div>
          <div>
            <label className="text-[12px] sm:text-[14px] font-medium text-[#827F7F] block mb-1">Tipo de Solicitação *</label>
            <select value={formNovaLigacao.tipoSolicitacao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, tipoSolicitacao: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px]">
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
            <label className="text-[12px] sm:text-[14px] font-medium text-[#827F7F] block mb-1">Descrição / Motivo da Ligação *</label>
            <textarea placeholder="Descreva detalhadamente o motivo da ligação e as ações tomadas..." rows={4} value={formNovaLigacao.descricao} onChange={(e) => setFormNovaLigacao((f) => ({ ...f, descricao: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] bg-white text-[14px] resize-y" />
          </div>
        </div>
      </OverlayModal>

      {/* Modal: Resumo (ResumoModal) – ao clicar nos 4 cards de resumo */}
      <OverlayModal
        isOpen={resumoModalOpen && !!tipoResumo}
        onClose={() => { setResumoModalOpen(false); setTipoResumo(null); }}
        title={tipoResumo === 'semanais' ? 'Resumo - Cobranças Semanais' : tipoResumo === 'resgatar' ? 'Resumo - Valor a Resgatar' : tipoResumo === 'realizadas' ? 'Resumo - Cobranças Realizadas' : tipoResumo === 'pendentes' ? 'Resumo - Cobranças Pendentes' : ''}
        description={tipoResumo === 'semanais' ? 'Visão geral de todas as cobranças atribuídas para esta semana' : tipoResumo === 'resgatar' ? 'Detalhamento da meta de recuperação e progresso atual' : tipoResumo === 'realizadas' ? 'Histórico e estatísticas das cobranças concluídas com sucesso' : tipoResumo === 'pendentes' ? 'Análise das cobranças que ainda precisam ser realizadas' : ''}
        size="xl"
      >
        {tipoResumo && (
          <div className="space-y-6">
            {tipoResumo === 'semanais' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-[12px] p-4">
                    <p className="text-[12px] text-blue-600 font-medium mb-1">Total de Títulos</p>
                    <p className="text-[24px] font-bold text-blue-900">{cobrancasSemanais.length}</p>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-[12px] p-4">
                    <p className="text-[12px] text-green-600 font-medium mb-1">Realizadas</p>
                    <p className="text-[24px] font-bold text-green-900">{cobrancasRealizadas}</p>
                  </div>
                  <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-[12px] p-4">
                    <p className="text-[12px] text-orange-600 font-medium mb-1">Pendentes</p>
                    <p className="text-[24px] font-bold text-orange-900">{cobrancasPendentes}</p>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-black mb-3 flex items-center gap-2"><TrendingUp className="size-4" /> Progresso da Semana</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[14px] mb-1">
                      <span className="text-[#827F7F]">Taxa de Conclusão</span>
                      <span className="font-semibold text-black">{cobrancasSemanais.length ? Math.round((cobrancasRealizadas / cobrancasSemanais.length) * 100) : 0}%</span>
                    </div>
                    <div className="h-3 bg-[#F0EFEE] rounded-full overflow-hidden">
                      <div className="h-full bg-black rounded-full transition-all" style={{ width: `${cobrancasSemanais.length ? (cobrancasRealizadas / cobrancasSemanais.length) * 100 : 0}%` }} />
                    </div>
                  </div>
                </div>
                <div className="border-t border-[#F0EFEE] pt-4">
                  <h3 className="font-semibold text-black mb-3">Distribuição por Empresa</h3>
                  <div className="space-y-3">
                    {cobrancasSemanais.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 bg-[#F0EFEE] rounded-[12px]">
                        <div className="flex items-center gap-3">
                          <Building2 className="size-4 text-[#827F7F]" />
                          <div>
                            <p className="font-medium text-black text-[14px]">{c.cliente}</p>
                            <p className="text-[12px] text-[#827F7F]">1 título(s)</p>
                          </div>
                        </div>
                        <p className="font-semibold text-black">{formatCurrency(c.valor)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
            {tipoResumo === 'resgatar' && (
              <>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-[12px] p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-[14px] text-purple-600 font-medium mb-1">Meta Semanal</p>
                      <p className="text-[30px] font-bold text-purple-900">{formatCurrency(valorAResgatar)}</p>
                    </div>
                    <DollarSign className="size-12 text-purple-400" />
                  </div>
                  <div className="border-t border-purple-200 my-4" />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-[12px] text-purple-600 font-medium mb-1">Recuperado</p>
                      <p className="text-[20px] font-bold text-purple-900">{formatCurrency(valorRecuperadoTotal)}</p>
                    </div>
                    <div>
                      <p className="text-[12px] text-purple-600 font-medium mb-1">Faltante</p>
                      <p className="text-[20px] font-bold text-purple-900">{formatCurrency(Math.max(valorAResgatar - valorRecuperadoTotal, 0))}</p>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-black mb-3 flex items-center gap-2"><TrendingUp className="size-4" /> Progresso da Meta</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-[14px] mb-1">
                      <span className="text-[#827F7F]">Percentual Atingido</span>
                      <span className="font-semibold text-black">{(valorAResgatar > 0 ? (valorRecuperadoTotal / valorAResgatar) * 100 : 0).toFixed(1)}%</span>
                    </div>
                    <div className="h-3 bg-[#F0EFEE] rounded-full overflow-hidden">
                      <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${valorAResgatar > 0 ? (valorRecuperadoTotal / valorAResgatar) * 100 : 0}%` }} />
                    </div>
                  </div>
                </div>
                <div className="border-t border-[#F0EFEE] pt-4">
                  <h3 className="font-semibold text-black mb-3">Valores por Status</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-[12px]">
                      <div className="flex items-center gap-3">
                        <CheckCircle className="size-4 text-green-600" />
                        <div>
                          <p className="font-medium text-green-900 text-[14px]">Recuperado</p>
                          <p className="text-[12px] text-green-600">Cobranças com êxito</p>
                        </div>
                      </div>
                      <p className="font-semibold text-green-900">{formatCurrency(valorRecuperadoTotal)}</p>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-200 rounded-[12px]">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="size-4 text-yellow-600" />
                        <div>
                          <p className="font-medium text-yellow-900 text-[14px]">Em Negociação</p>
                          <p className="text-[12px] text-yellow-600">Promessas de pagamento</p>
                        </div>
                      </div>
                      <p className="font-semibold text-yellow-900">{formatCurrency(valorEmNegociacao)}</p>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-[12px]">
                      <div className="flex items-center gap-3">
                        <AlertCircle className="size-4 text-red-600" />
                        <div>
                          <p className="font-medium text-red-900 text-[14px]">Pendente</p>
                          <p className="text-[12px] text-red-600">Aguardando contato</p>
                        </div>
                      </div>
                      <p className="font-semibold text-red-900">{formatCurrency(valorPendenteTotal)}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
            {tipoResumo === 'realizadas' && (
              <>
                <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-[12px] p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[14px] text-green-600 font-medium mb-1">Total de Cobranças Realizadas</p>
                      <p className="text-[36px] font-bold text-green-900">{cobrancasRealizadas}</p>
                    </div>
                    <CheckCircle className="size-12 text-green-400" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-black mb-3 flex items-center gap-2"><Calendar className="size-4" /> Histórico Recente</h3>
                  <div className="space-y-3">
                    {historicosRecentes.map((item) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-[#F0EFEE] rounded-[12px]">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <User className="size-4 text-[#827F7F] flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-black text-[14px] truncate">{item.cliente}</p>
                            <p className="text-[12px] text-[#827F7F]">{formatDateBR(item.dataUltimaAcao)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-semibold text-black text-[14px]">{formatCurrency(item.valor)}</p>
                          <span className={`inline-flex rounded-[12px] border px-2 py-0.5 text-[12px] font-medium ${statusHistLabel(item.statusCobranca) === 'Pago' ? 'bg-green-100 text-green-800 border-green-200' : 'bg-blue-100 text-blue-800 border-blue-200'}`}>{statusHistLabel(item.statusCobranca)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="border-t border-[#F0EFEE] pt-4">
                  <h3 className="font-semibold text-black mb-3">Estatísticas</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border border-[#F0EFEE] rounded-[12px] p-4">
                      <p className="text-[12px] text-[#827F7F] mb-1">Taxa de Sucesso</p>
                      <p className="text-[24px] font-bold text-green-600">{taxaSucessoReal}%</p>
                    </div>
                    <div className="border border-[#F0EFEE] rounded-[12px] p-4">
                      <p className="text-[12px] text-[#827F7F] mb-1">Valor Médio</p>
                      <p className="text-[24px] font-bold text-black">{formatCurrency(valorMedioReal)}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
            {tipoResumo === 'pendentes' && (
              <>
                <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-[12px] p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[14px] text-red-600 font-medium mb-1">Total de Cobranças Pendentes</p>
                      <p className="text-[36px] font-bold text-red-900">{cobrancasPendentes}</p>
                    </div>
                    <AlertCircle className="size-12 text-red-400" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold text-black mb-3 flex items-center gap-2"><AlertCircle className="size-4" /> Urgência por Atraso</h3>
                  <div className="space-y-3">
                    <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-red-900">Crítico (&gt; 30 dias)</p>
                        <span className="bg-red-600 text-white text-[12px] font-medium px-2 py-0.5 rounded">{urgenciaCritica.length} título(s)</span>
                      </div>
                      <p className="text-[14px] text-red-700">Valor total: {formatCurrency(urgenciaCritica.reduce((s, c) => s + c.valor, 0))}</p>
                    </div>
                    <div className="p-4 bg-orange-50 border-l-4 border-orange-500 rounded-r-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-orange-900">Alto (15-30 dias)</p>
                        <span className="bg-orange-600 text-white text-[12px] font-medium px-2 py-0.5 rounded">{urgenciaAlta.length} título(s)</span>
                      </div>
                      <p className="text-[14px] text-orange-700">Valor total: {formatCurrency(urgenciaAlta.reduce((s, c) => s + c.valor, 0))}</p>
                    </div>
                    <div className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded-r-lg">
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-semibold text-yellow-900">Médio (7-14 dias)</p>
                        <span className="bg-yellow-600 text-white text-[12px] font-medium px-2 py-0.5 rounded">{urgenciaMedia.length} título(s)</span>
                      </div>
                      <p className="text-[14px] text-yellow-700">Valor total: {formatCurrency(urgenciaMedia.reduce((s, c) => s + c.valor, 0))}</p>
                    </div>
                  </div>
                </div>
                <div className="border-t border-[#F0EFEE] pt-4">
                  <h3 className="font-semibold text-black mb-3">Títulos Pendentes</h3>
                  <div className="space-y-3">
                    {cobrancasSemanais.map((c) => (
                      <div key={c.id} className="flex items-center justify-between p-3 bg-[#F0EFEE] rounded-[12px]">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <Building2 className="size-4 text-[#827F7F] flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-black text-[14px] truncate">{c.cliente}</p>
                            <p className="text-[12px] text-[#827F7F]">{c.empresa}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-black text-[14px]">{formatCurrency(c.valor)}</p>
                          <p className="text-[12px] text-red-600">{c.diasAtraso} dias</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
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
            <div className="flex gap-2 border-b border-[#F0EFEE] pb-2">
              <button type="button" onClick={() => setCobrancaModalTab('contato')} className={`px-4 py-2 rounded-[12px] text-[14px] font-medium ${cobrancaModalTab === 'contato' ? 'bg-black text-white' : 'bg-[#F0EFEE] text-[#827F7F]'}`}>Contato</button>
              <button type="button" onClick={() => setCobrancaModalTab('informacoes')} className={`px-4 py-2 rounded-[12px] text-[14px] font-medium ${cobrancaModalTab === 'informacoes' ? 'bg-black text-white' : 'bg-[#F0EFEE] text-[#827F7F]'}`}>Informações</button>
            </div>

            {cobrancaModalTab === 'contato' && (
              <div className="space-y-4 lg:flex lg:items-start lg:gap-4">
                <div className="flex-1 space-y-4">
                  {mostrarAlertaTelefone && (
                    <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-[12px]">
                      <AlertCircle className="size-4 text-red-600 flex-shrink-0 mt-0.5" />
                      <p className="text-[14px] text-red-800">Número de telefone não encontrado no sistema. Por favor, digite o número manualmente.</p>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    className="flex-1 bg-[#3E3F40] hover:bg-black text-white"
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
                    className="flex-1 bg-[#3E3F40] hover:bg-black text-white"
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
                    className="flex-1 bg-[#3E3F40] hover:bg-black text-white"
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
                    <div className="p-3 sm:p-4 bg-[#F0EFEE] rounded-[12px]">
                      <label className="text-[12px] sm:text-[14px] text-[#827F7F]">Telefone do Cliente</label>
                      <p className="text-[16px] font-semibold text-black mt-1">{cobrancaSelecionada.telefone}</p>
                    </div>
                  )}
                  <div className="p-3 sm:p-4 bg-[#F0EFEE] rounded-[12px] space-y-2">
                    <h4 className="font-semibold text-[14px] text-black">Detalhes do Título</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                      <div><span className="text-[#827F7F]">Cliente</span><p className="font-medium text-black">{cobrancaSelecionada.cliente}</p></div>
                      <div><span className="text-[#827F7F]">Empresa</span><p className="font-medium text-black">{cobrancaSelecionada.empresa}</p></div>
                      <div><span className="text-[#827F7F]">Valor</span><p className="font-medium text-black">{formatCurrency(cobrancaSelecionada.valor)}</p></div>
                      <div><span className="text-[#827F7F]">Dias em Atraso</span><p className="font-medium text-red-600">{cobrancaSelecionada.diasAtraso} dias</p></div>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => setExibirMaisDetalhes(!exibirMaisDetalhes)} className="w-full mt-2 text-black hover:bg-[#F0EFEE] border-[#F0EFEE]">
                      {exibirMaisDetalhes ? <><ChevronUp className="size-4 mr-2" /> Exibir menos</> : <><ChevronDown className="size-4 mr-2" /> Exibir mais</>}
                    </Button>
                    {exibirMaisDetalhes && (
                      <div className="mt-3 pt-3 border-t border-[#F0EFEE] max-h-48 overflow-y-auto">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[14px]">
                          {cobrancaSelecionada.emissao && <div><span className="text-[#827F7F]">Emissão</span><p className="font-medium text-black">{formatDateBR(cobrancaSelecionada.emissao)}</p></div>}
                          <div><span className="text-[#827F7F]">Vencimento</span><p className="font-medium text-black">{formatDateBR(cobrancaSelecionada.vencimento)}</p></div>
                          {cobrancaSelecionada.situacaoTitulo && <div><span className="text-[#827F7F]">Situação</span><p className={`font-medium ${cobrancaSelecionada.situacaoTitulo === 'spc' ? 'text-red-600' : 'text-green-600'}`}>{cobrancaSelecionada.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}</p></div>}
                          {cobrancaSelecionada.estabelecimento && <div><span className="text-[#827F7F]">Estabelecimento</span><p className="font-medium text-black">{cobrancaSelecionada.estabelecimento}</p></div>}
                          {cobrancaSelecionada.doc && <div className="sm:col-span-2"><span className="text-[#827F7F]">CPF/CNPJ</span><p className="font-medium text-black">{cobrancaSelecionada.doc}</p></div>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {showDialer && (
                  <div className="mt-4 lg:mt-0 w-full max-w-xs lg:w-80 bg-[#F0EFEE] rounded-[20px] shadow-md p-3 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <p className="text-[12px] sm:text-[14px] text-[#827F7F]">Número para discar</p>
                        <p className="text-[18px] sm:text-[20px] font-semibold text-black mt-1">
                          {telefoneManual ? (telefoneManual.startsWith('+') ? telefoneManual : `+${telefoneManual}`) : 'Digite o número'}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="ml-2 text-[#827F7F] hover:text-black"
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
                          className="py-2 rounded-full bg-white border border-[#F0EFEE] text-[16px] font-semibold text-black hover:bg-[#F0EFEE] transition-colors"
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
                        className="flex-1 border-[#F0EFEE] text-[#827F7F]"
                        onClick={handleDialerBackspace}
                      >
                        Apagar
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 border-[#F0EFEE] text-[#827F7F]"
                        onClick={handleDialerClear}
                      >
                        Limpar
                      </Button>
                    </div>
                    <Button
                      type="button"
                      className="w-full bg-[#3E3F40] hover:bg-black text-white"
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
                  <label className="text-[12px] sm:text-[14px] text-[#827F7F] block mb-1">Telefone Atualizado</label>
                  <input type="text" placeholder="(00) 00000-0000" value={formCobranca.telefoneAtualizado} onChange={(e) => setFormCobranca((f) => ({ ...f, telefoneAtualizado: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] text-[14px]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[12px] sm:text-[14px] text-[#827F7F] block mb-1">Tipo de Cobrança</label>
                    <select value={formCobranca.tipoCobranca} onChange={(e) => setFormCobranca((f) => ({ ...f, tipoCobranca: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] text-[14px]">
                      <option value="">Selecione</option>
                      <option value="ligacao">Ligação</option>
                      <option value="mensagem">Mensagem</option>
                      <option value="email">E-mail</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[12px] sm:text-[14px] text-[#827F7F] block mb-1">Situação</label>
                    <select value={formCobranca.situacao} onChange={(e) => setFormCobranca((f) => ({ ...f, situacao: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] text-[14px]">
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
                    <label className="text-[12px] sm:text-[14px] text-[#827F7F] block mb-1">Valor Recuperado (R$)</label>
                    <input type="number" placeholder="0,00" value={formCobranca.valorRecuperado} onChange={(e) => setFormCobranca((f) => ({ ...f, valorRecuperado: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] text-[14px]" />
                  </div>
                  <div>
                    <label className="text-[12px] sm:text-[14px] text-[#827F7F] block mb-1">Data da Cobrança</label>
                    <input type="date" value={formCobranca.dataCobranca} onChange={(e) => setFormCobranca((f) => ({ ...f, dataCobranca: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] text-[14px]" />
                  </div>
                </div>
                <div>
                  <label className="text-[12px] sm:text-[14px] text-[#827F7F] block mb-1">Data de Previsão do Cliente</label>
                  <input type="date" value={formCobranca.dataPrevisao} onChange={(e) => setFormCobranca((f) => ({ ...f, dataPrevisao: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] text-[14px]" />
                </div>
                <div>
                  <label className="text-[12px] sm:text-[14px] text-[#827F7F] block mb-1">Histórico</label>
                  <textarea placeholder="Registre as informações da conversa com o cliente..." rows={4} value={formCobranca.historico} onChange={(e) => setFormCobranca((f) => ({ ...f, historico: e.target.value }))} className="w-full px-4 py-2 rounded-[12px] border border-[#F0EFEE] text-[14px] resize-y" />
                </div>
                <Button onClick={handleSalvarInformacoesCobranca} className="w-full bg-[#3E3F40] hover:bg-black text-white">Salvar Informações</Button>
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
        }}
        title={historicoDetalheData ? `Detalhes da Cobrança - ${historicoDetalheData.cliente}` : 'Detalhes da Cobrança'}
        description="Informações completas do título e histórico de interações"
        size="xl"
      >
        {loadingHistoricoDetalhe ? (
          <p className="text-[#827F7F] py-8 text-center">Carregando detalhes...</p>
        ) : historicoDetalheErro ? (
          <div className="rounded-[12px] border border-amber-200 bg-amber-50 p-3 text-[14px] text-amber-800">
            {historicoDetalheErro}
          </div>
        ) : !historicoDetalheData ? (
          <p className="text-[#827F7F] py-8 text-center">Nenhum detalhe encontrado.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[14px]">
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Cliente</span><p className="font-semibold text-black">{historicoDetalheData.cliente}</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">CPF/CNPJ</span><p className="font-semibold text-black">{historicoDetalheData.doc ?? '—'}</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Cobrador</span><p className="font-semibold text-black">{historicoDetalheData.cobrador}</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Valor</span><p className="font-semibold text-black">{formatCurrency(historicoDetalheData.valor)}</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Saldo</span><p className="font-semibold text-black">{formatCurrency(historicoDetalheData.saldo)}</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Status</span><p className="font-semibold text-black">{historicoDetalheData.statusCobranca}</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Vencimento</span><p className="font-semibold text-black">{formatDateBR(historicoDetalheData.vencimento)}</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Dias em Atraso</span><p className="font-semibold text-red-600">{historicoDetalheData.diasAtraso} dias</p></div>
              <div className="rounded-[12px] bg-[#F0EFEE] p-3"><span className="text-[#827F7F]">Empresa</span><p className="font-semibold text-black">{historicoDetalheData.empresa}</p></div>
            </div>

            <div>
              <h4 className="font-semibold text-black mb-2">Histórico de Cobrança (Interações)</h4>
              {historicoDetalheData.interacoes.length === 0 ? (
                <p className="text-[#827F7F]">Sem interações registradas.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {historicoDetalheData.interacoes.map((i) => (
                    <div key={i.id} className="rounded-[12px] border border-[#F0EFEE] p-3">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] mb-1">
                        <span className="inline-flex rounded-full bg-[#F0EFEE] px-2 py-0.5 text-[#3E3F40]">{i.canal}</span>
                        <span className="inline-flex rounded-full bg-[#F0EFEE] px-2 py-0.5 text-[#3E3F40]">{i.origem}</span>
                        {i.providerId && <span className="inline-flex rounded-full bg-indigo-50 border border-indigo-100 px-2 py-0.5 text-indigo-700">providerId: {i.providerId}</span>}
                      </div>
                      <p className="text-[14px] text-black">{i.status}</p>
                      <p className="text-[12px] text-[#827F7F] mt-1">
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

    </div>
  );
}
