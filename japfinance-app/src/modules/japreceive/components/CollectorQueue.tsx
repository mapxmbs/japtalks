import { useState, useEffect } from 'react';
import {
  FileText,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Bell,
  Phone,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  User,
  Building2,
  History,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { OverlayModal } from '../../../components/ui/OverlayModal';
import { Button } from '../../../components/ui/Button';
import { JAPRECEIVE_PAGE_BG } from '../theme';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { useJapReceiveConfig } from '../hooks/useJapReceiveConfig';
import type {
  CobrancaSemanalItem,
  JapReceiveGoToCallEvent,
  JapReceiveHistoricoDetalhe,
  JapReceiveHistoricoItem,
  JapReceiveLigacaoReativaItem,
  RevisitaItem
} from '../../../services/japreceive/types';
import { FilaCompactListRow } from './FilaCompactListRow';
import { GoToHistoricoDetalheModalBody } from './GoToHistoricoDetalheModalBody';

// --- Tipos (design Cobrança Manual Interface) ---
export interface CobrancaFila {
  id: string;
  cliente: string;
  empresa: string;
  valor: number;
  vencimento: string;
  diasAtraso: number;
  telefone?: string;
  emissao?: string;
  situacaoTitulo?: 'normal' | 'spc';
  estabelecimento?: string;
  doc?: string;
}

export interface LigacaoReativaFila {
  id: string;
  cliente: string;
  doc?: string;
  telefoneOrigem?: string;
  email?: string;
  dataLigacao: string;
  tipoSolicitacao: string;
  status: 'pendente' | 'atendido' | 'resolvido' | 'fila-espera';
  descricao: string;
}

const palette = {
  bg: JAPRECEIVE_PAGE_BG,
  card: 'bg-white border border-japhub-gray-light',
  text: 'text-japhub-black',
  muted: 'text-japhub-gray-medium',
  primary: 'bg-japhub-gray-dark hover:bg-japhub-black text-white',
  primaryOutline: 'border border-black text-japhub-black hover:bg-japhub-black hover:text-white',
  inputBg: 'bg-japhub-gray-light',
  tabActive: 'bg-japhub-gray-dark text-white',
  tabList: 'bg-white border border-japhub-gray-light',
};

function cobrancaSemanalToFila(c: CobrancaSemanalItem): CobrancaFila {
  return {
    id: c.id,
    cliente: c.cliente,
    empresa: c.empresa,
    valor: c.valor,
    vencimento: c.vencimento,
    diasAtraso: c.diasAtraso,
    situacaoTitulo: 'normal',
    estabelecimento: c.estabelecimento,
    doc: c.doc,
    telefone: c.telefone?.trim() || undefined,
  };
}

function reativaToFila(l: JapReceiveLigacaoReativaItem): LigacaoReativaFila {
  const statusMap: Record<string, 'pendente' | 'atendido' | 'resolvido' | 'fila-espera'> = {
    PENDENTE: 'pendente',
    EM_ATENDIMENTO: 'atendido',
    CONCLUIDA: 'resolvido',
    PERDIDA: 'fila-espera',
  };
  return {
    id: l.id,
    cliente: l.cliente,
    doc: l.doc?.trim() || undefined,
    email: l.email?.trim() || undefined,
    telefoneOrigem: l.telefoneOrigem?.trim() || undefined,
    dataLigacao: l.dataInicio,
    tipoSolicitacao: l.tipoSolicitacao?.trim() || 'outros',
    status: statusMap[l.status] ?? 'pendente',
    descricao:
      (l.descricao?.trim() || '') ||
      (l.telefoneOrigem ? `Origem: ${l.telefoneOrigem}` : ''),
  };
}

const tipoSolicitacaoMap: Record<string, string> = {
  'informacao-divida': 'Informação sobre Dívida',
  boleto: 'Solicitação de Boleto',
  'spc-serasa': 'SPC/SERASA',
  negociacao: 'Negociação',
  reclamacao: 'Reclamação',
  comprovante: 'Comprovante',
  outros: 'Outros',
};

const statusReativaMap: Record<string, { label: string; color: string }> = {
  pendente: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  atendido: { label: 'Atendido', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  resolvido: { label: 'Resolvido', color: 'bg-green-100 text-green-800 border-green-200' },
  'fila-espera': { label: 'Fila de Espera', color: 'bg-orange-100 text-orange-800 border-orange-200' },
};

interface CollectorQueueProps {
  onBack: () => void;
  /** Menos padding no topo quando o voltar está só no link da página (landing). */
  compactTop?: boolean;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('pt-BR');
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** GoTo sem título JAP: linha do usuário, itens raw do merge ou flag explícita. */
function isHistoricoGoToSemTitulo(h: JapReceiveHistoricoItem): boolean {
  return h.id.startsWith('goto-linha-') || h.id.startsWith('goto-raw-') || h.rawGoTo === true;
}

/** Converte evento GoTo da linha do cobrador em item exibível na mesma lista do histórico. */
function goToLinhaEventToHistoricoItem(g: JapReceiveGoToCallEvent): JapReceiveHistoricoItem {
  const when = g.startedAt || g.endedAt || new Date().toISOString();
  const label = g.peerLabel || (g.remoteDigits ? `Tel. ${g.remoteDigits}` : 'Ligação GoTo');
  const dur =
    g.durationHms != null && g.durationHms !== ''
      ? ` • ${g.durationHms}`
      : g.durationSeconds != null
        ? ` • ${g.durationSeconds}s`
        : '';
  const qual =
    g.qualityLabel != null && g.qualityLabel !== ''
      ? ` • ${g.qualityLabel}${g.qualityScore != null ? ` (${g.qualityScore})` : ''}`
      : '';
  const agente =
    g.userName != null && String(g.userName).trim() !== '' ? String(g.userName).trim() : 'Você';
  return {
    id: `goto-linha-${g.callId}`,
    tituloId: undefined,
    cliente: label,
    valor: 0,
    vencimento: '—',
    diasAtraso: 0,
    empresa: 'GoTo — sua linha',
    estabelecimento: g.extensionNumber ? `Ramal ${g.extensionNumber}` : (g.directionLabel || g.direction || '—'),
    situacaoTitulo: 'normal',
    statusCobranca: g.directionLabel || g.direction || 'Ligação',
    cobrador: agente,
    cobradorId: 'goto-linha',
    ultimaAcao: `GoTo${dur}${qual}`,
    dataUltimaAcao: when,
    reguaAtual: '—',
    tentativasContato: 1,
    canalUltimoContato: 'LIGACAO_GOTO',
    fonteHistorico: 'GOTO',
    directionLabel: g.directionLabel,
    durationHms: g.durationHms,
    peerLabel: g.peerLabel,
    extensionNumber: g.extensionNumber,
  };
}

export function CollectorQueue({ onBack, compactTop = false }: CollectorQueueProps) {
  const { config } = useJapReceiveConfig();
  const gotoEnabled = config?.integrations?.goto?.enabled === true;
  const [cobrancas, setCobrancas] = useState<CobrancaFila[]>([]);
  const [ligacoesReativas, setLigacoesReativas] = useState<LigacaoReativaFila[]>([]);
  const [loadingCobrancas, setLoadingCobrancas] = useState(true);
  const [loadingReativas, setLoadingReativas] = useState(true);
  const [historicos, setHistoricos] = useState<JapReceiveHistoricoItem[]>([]);
  const [loadingHistoricos, setLoadingHistoricos] = useState(true);
  const [erroHistoricos, setErroHistoricos] = useState<string | null>(null);
  const [filtroFonteHistorico, setFiltroFonteHistorico] = useState<'todos' | 'goto' | 'interno'>('todos');
  const [historicoDetalheOpen, setHistoricoDetalheOpen] = useState(false);
  const [historicoDetalheLoading, setHistoricoDetalheLoading] = useState(false);
  const [historicoDetalheError, setHistoricoDetalheError] = useState<string | null>(null);
  const [historicoDetalheData, setHistoricoDetalheData] = useState<JapReceiveHistoricoDetalhe | null>(null);
  /** Ligação GoTo sem título JAP: detalhes só no modal (sem fetch). */
  const [gotoHistoricoModalItem, setGotoHistoricoModalItem] = useState<JapReceiveHistoricoItem | null>(null);
  const [revisitas, setRevisitas] = useState<RevisitaItem[]>([]);
  const [loadingRevisitas, setLoadingRevisitas] = useState(false);
  const [erroRevisitas, setErroRevisitas] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'cobrancas' | 'ligacoes' | 'historico' | 'revisitas'>('cobrancas');

  useEffect(() => {
    japreceiveApi
      .getCobrancasSemanais()
      .then((list) => setCobrancas(list.map(cobrancaSemanalToFila)))
      .catch(() => setCobrancas([]))
      .finally(() => setLoadingCobrancas(false));
  }, []);

  useEffect(() => {
    japreceiveApi.getLigacoesReativas()
      .then((list) => setLigacoesReativas(list.map(reativaToFila)))
      .catch(() => setLigacoesReativas([]))
      .finally(() => setLoadingReativas(false));
  }, []);

  useEffect(() => {
    if (activeTab === 'historico') {
      setErroHistoricos(null);
      setLoadingHistoricos(true);
      const fonte = filtroFonteHistorico;
      (async () => {
        try {
          const porTitulo = await japreceiveApi.getHistoricos({
            fonte: fonte === 'interno' ? 'interno' : fonte,
          });
          let merged: JapReceiveHistoricoItem[] = Array.isArray(porTitulo) ? [...porTitulo] : [];

          if (gotoEnabled && (fonte === 'goto' || fonte === 'todos')) {
            try {
              const linha = await japreceiveApi.getMeGoToHistorico(150);
              const extras = (Array.isArray(linha) ? linha : []).map(goToLinhaEventToHistoricoItem);
              if (fonte === 'goto') {
                merged = [
                  ...merged.filter((h) => h.fonteHistorico === 'GOTO'),
                  ...extras,
                ];
              } else {
                merged = [...merged, ...extras];
              }
            } catch {
              /* sem mapa lineId ou GoTo off — mantém só histórico por título */
            }
          }

          merged.sort((a, b) => {
            const ta = new Date(a.dataUltimaAcao).getTime();
            const tb = new Date(b.dataUltimaAcao).getTime();
            const na = Number.isFinite(ta);
            const nb = Number.isFinite(tb);
            if (!na && !nb) return 0;
            if (!na) return 1;
            if (!nb) return -1;
            return tb - ta;
          });

          setHistoricos(merged);
        } catch (err: any) {
          setHistoricos([]);
          setErroHistoricos(err?.response?.data?.message || err?.message || 'Erro ao carregar histórico.');
        } finally {
          setLoadingHistoricos(false);
        }
      })();
    }
    if (activeTab === 'revisitas' && revisitas.length === 0) {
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
  }, [activeTab, filtroFonteHistorico, gotoEnabled]);

  const [selectedCobranca, setSelectedCobranca] = useState<CobrancaFila | null>(null);
  const [selectedLigacao, setSelectedLigacao] = useState<LigacaoReativaFila | null>(null);
  const [resumoOpen, setResumoOpen] = useState(false);
  const [resumoTipo, setResumoTipo] = useState<'semanais' | 'resgatar' | 'realizadas' | 'pendentes' | null>(null);
  const [registrarReativaOpen, setRegistrarReativaOpen] = useState(false);
  const [cobrancaModalTab, setCobrancaModalTab] = useState<'contato' | 'informacoes'>('contato');
  const [exibirMaisDetalhes, setExibirMaisDetalhes] = useState(false);
  const [telefoneManual, setTelefoneManual] = useState('');
  const [showDialer, setShowDialer] = useState(false);
  const [mostrarAlertaTelefone, setMostrarAlertaTelefone] = useState(false);
  const [formCobranca, setFormCobranca] = useState({
    telefoneAtualizado: '',
    tipoCobranca: '',
    situacao: '',
    valorRecuperado: '',
    dataCobranca: '',
    historico: '',
    dataPrevisao: '',
  });
  const [formReativa, setFormReativa] = useState({
    dataLigacao: '',
    nomeCliente: '',
    doc: '',
    email: '',
    telefoneOrigem: '',
    tipoSolicitacao: '',
    descricao: '',
  });

  const [loadingCall, setLoadingCall] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(false);
  // (PoC WebRTC removido por enquanto)

  const valorAResgatar = cobrancas.reduce((s, c) => s + c.valor, 0);
  const cobrancasRealizadas = historicos.filter((h) => ['Pago', 'Negativado', 'Juridico', 'PAGO', 'CANCELADO', 'RENEGOCIADO'].includes(h.statusCobranca)).length;
  const cobrancasPendentes = cobrancas.length;
  const notificacoesReativas = ligacoesReativas.filter((l) => l.status === 'pendente').length;

  const handleOpenResumo = (tipo: 'semanais' | 'resgatar' | 'realizadas' | 'pendentes') => {
    setResumoTipo(tipo);
    setResumoOpen(true);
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

  const handleSelectCobranca = (c: CobrancaFila) => {
    setSelectedCobranca(c);
    setFormCobranca({
      telefoneAtualizado: c.telefone ?? '',
      tipoCobranca: '',
      situacao: 'Em Andamento',
      valorRecuperado: '',
      dataCobranca: '',
      historico: '',
      dataPrevisao: '',
    });
    setCobrancaModalTab('contato');
    setExibirMaisDetalhes(false);
    setTelefoneManual('');
    setShowDialer(false);
    setMostrarAlertaTelefone(false);
  };

  const handleLigar = async () => {
    if (!gotoEnabled) {
      toast.error('Integração GoTo não configurada.');
      return;
    }
    if (!selectedCobranca) return;
    const tel = selectedCobranca.telefone || telefoneManual;
    if (!tel) {
      setMostrarAlertaTelefone(true);
      return;
    }
    setMostrarAlertaTelefone(false);
    try {
      setLoadingCall(true);
      const result = await japreceiveApi.postCall(selectedCobranca.id);
      if (result.success && result.data?.dialNumber) {
        window.open(`tel:${result.data.dialNumber}`, '_self');
      }
      toast.success(`Chamada iniciada para ${selectedCobranca.cliente}.`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Erro ao iniciar chamada.');
    } finally {
      setLoadingCall(false);
    }
  };

  // (PoC WebRTC removido por enquanto)

  const handleWhatsApp = async () => {
    if (!gotoEnabled) {
      toast.error('Integração GoTo não configurada.');
      return;
    }
    if (!selectedCobranca) return;
    const tel = selectedCobranca.telefone || telefoneManual;
    if (!tel) {
      setMostrarAlertaTelefone(true);
      return;
    }
    setMostrarAlertaTelefone(false);
    try {
      setLoadingMessage(true);
      await japreceiveApi.postSendMessage(selectedCobranca.id, { canal: 'WHATSAPP' });
      toast.success(`Mensagem enviada para ${selectedCobranca.cliente}.`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || e?.message || 'Erro ao enviar mensagem.');
    } finally {
      setLoadingMessage(false);
    }
  };

  const handleSalvarCobranca = async () => {
    if (!selectedCobranca) return;
    try {
      await japreceiveApi.postHistoricoCobranca({
        tituloId: selectedCobranca.id,
        statusCobranca: (formCobranca.situacao as 'Em Andamento' | 'Pago' | 'Negativado' | 'Juridico' | 'Aguardando') || 'Em Andamento',
        tipoCobranca: formCobranca.tipoCobranca || undefined,
        historico: formCobranca.historico || undefined,
        valorRecuperado: Number(formCobranca.valorRecuperado) > 0 ? Number(formCobranca.valorRecuperado) : undefined,
      });
      toast.success('Informações salvas com sucesso.');
      setSelectedCobranca(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Erro ao salvar histórico de cobrança.');
    }
  };

  const handleRegistrarReativa = () => {
    if (!formReativa.nomeCliente || !formReativa.tipoSolicitacao) {
      toast.error('Preencha nome do cliente e tipo de solicitação.');
      return;
    }
    const nova: LigacaoReativaFila = {
      id: String(Date.now()),
      cliente: formReativa.nomeCliente,
      doc: formReativa.doc || undefined,
      email: formReativa.email?.trim() || undefined,
      telefoneOrigem: formReativa.telefoneOrigem?.trim() || undefined,
      dataLigacao: formReativa.dataLigacao ? new Date(formReativa.dataLigacao).toISOString() : new Date().toISOString(),
      tipoSolicitacao: formReativa.tipoSolicitacao,
      status: 'pendente',
      descricao: formReativa.descricao || '',
    };
    setLigacoesReativas((prev) => [nova, ...prev]);
    setFormReativa({ dataLigacao: '', nomeCliente: '', doc: '', email: '', telefoneOrigem: '', tipoSolicitacao: '', descricao: '' });
    setRegistrarReativaOpen(false);
    toast.success('Ligação reativa registrada.');
  };

  const handleRetornarLigacao = (id: string) => {
    setLigacoesReativas((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: 'atendido' as const } : l))
    );
    toast.success('Retornando ligação...');
    setSelectedLigacao(null);
  };

  const handleRegistrarLigacaoReativa = (ligacao: LigacaoReativaFila) => {
    toast.success('Ligação reativa registrada como atendida.');
    setLigacoesReativas((prev) =>
      prev.map((l) => (l.id === ligacao.id ? { ...l, status: 'atendido' as const } : l))
    );
    setSelectedLigacao(null);
  };

  const handleOpenHistoricoDetalhe = async (h: JapReceiveHistoricoItem) => {
    if (isHistoricoGoToSemTitulo(h)) {
      setGotoHistoricoModalItem(h);
      setHistoricoDetalheData(null);
      setHistoricoDetalheError(null);
      setHistoricoDetalheLoading(false);
      setHistoricoDetalheOpen(true);
      return;
    }
    setGotoHistoricoModalItem(null);
    setHistoricoDetalheOpen(true);
    setHistoricoDetalheLoading(true);
    setHistoricoDetalheError(null);
    setHistoricoDetalheData(null);
    try {
      const detalhe = await japreceiveApi.getHistoricoDetalhe(h.tituloId ?? h.id);
      setHistoricoDetalheData(detalhe);
    } catch (err: any) {
      setHistoricoDetalheError(err?.response?.data?.message || err?.message || 'Erro ao carregar detalhes.');
    } finally {
      setHistoricoDetalheLoading(false);
    }
  };

  return (
    <div
      className={`min-h-screen ${palette.bg} ${
        compactTop
          ? 'pt-2 sm:pt-3 pb-4 sm:pb-6 lg:pb-8 px-4 sm:px-6 lg:px-8'
          : 'p-4 sm:p-6 lg:p-8'
      }`}
    >
      <div className={compactTop ? 'mb-4 sm:mb-5' : 'mb-6'}>
        <h2 className="text-2xl sm:text-3xl font-semibold text-japhub-black">Fila do Cobrador</h2>
        <p className="mt-1 text-sm text-japhub-gray-medium">Títulos e ligações reativas para cobrança manual</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
        <button
          type="button"
          onClick={() => handleOpenResumo('semanais')}
          className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-xl p-4 sm:p-6`}
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-japhub-gray-dark p-2 sm:p-3">
              <FileText className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Cobranças Semanais</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-japhub-black mt-1">{cobrancas.length}</p>
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => handleOpenResumo('resgatar')}
          className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-xl p-4 sm:p-6`}
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-japhub-gray-dark p-2 sm:p-3">
              <TrendingUp className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Valor a Resgatar</p>
              <p className="text-xl sm:text-2xl font-semibold text-japhub-black mt-1 truncate">{formatCurrency(valorAResgatar)}</p>
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => handleOpenResumo('realizadas')}
          className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-xl p-4 sm:p-6`}
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-japhub-gray-dark p-2 sm:p-3">
              <CheckCircle className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Cobranças Realizadas</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-green-600 mt-1">{cobrancasRealizadas}</p>
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={() => handleOpenResumo('pendentes')}
          className={`${palette.card} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer text-left rounded-xl p-4 sm:p-6`}
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="rounded-lg bg-japhub-gray-dark p-2 sm:p-3">
              <AlertCircle className="size-4 sm:size-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className={`text-xs sm:text-sm ${palette.muted}`}>Cobranças Pendentes</p>
              <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-red-600 mt-1">{cobrancasPendentes}</p>
            </div>
          </div>
        </button>
      </div>

      {/* Tabs */}
      <div className={`${palette.card} rounded-lg p-1 shadow-sm w-full grid grid-cols-4 mb-4`}>
        <button
          type="button"
          onClick={() => setActiveTab('cobrancas')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            activeTab === 'cobrancas' ? palette.tabActive : 'text-japhub-gray-medium hover:bg-japhub-gray-light'
          }`}
        >
          <FileText className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Cobranças Semanais</span>
          <span className="sm:hidden">Cobranças</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ligacoes')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-medium transition-colors relative ${
            activeTab === 'ligacoes' ? palette.tabActive : 'text-japhub-gray-medium hover:bg-japhub-gray-light'
          }`}
        >
          <Bell className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Ligações Reativas</span>
          <span className="sm:hidden">Ligações</span>
          {notificacoesReativas > 0 && (
            <span className="ml-1 bg-red-600 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
              {notificacoesReativas}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('historico')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
            activeTab === 'historico' ? palette.tabActive : 'text-japhub-gray-medium hover:bg-japhub-gray-light'
          }`}
        >
          <History className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Histórico</span>
          <span className="sm:hidden">Histórico</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('revisitas')}
          className={`flex items-center justify-center gap-1 sm:gap-2 py-2.5 px-2 rounded-lg text-xs sm:text-sm font-medium transition-colors relative ${
            activeTab === 'revisitas' ? palette.tabActive : 'text-japhub-gray-medium hover:bg-japhub-gray-light'
          }`}
        >
          <RotateCcw className="size-3 sm:size-4" />
          <span className="hidden sm:inline">Revisitas</span>
          <span className="sm:hidden">Revisitas</span>
          {revisitas.length > 0 && (
            <span className="ml-1 bg-orange-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
              {revisitas.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab: Cobranças Semanais */}
      {activeTab === 'cobrancas' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-japhub-gray-light bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-lg sm:text-xl font-semibold text-japhub-black">Títulos para Cobrança</h2>
            <p className="text-xs sm:text-sm text-japhub-gray-medium mt-1">Lista de clientes atribuídos para cobrança esta semana</p>
          </div>
          <div className="space-y-3">
            {loadingCobrancas && <p className="text-sm text-japhub-gray-medium py-4">Carregando títulos...</p>}
            {!loadingCobrancas && cobrancas.length === 0 && (
              <p className="text-sm text-japhub-gray-medium py-4">Nenhum título na sua fila de cobrança no momento.</p>
            )}
            {!loadingCobrancas &&
              cobrancas.map((cobranca) => (
                <FilaCompactListRow
                  key={cobranca.id}
                  icon={<FileText className="size-4 sm:size-5 text-black" />}
                  title={cobranca.cliente}
                  badge={cobranca.empresa}
                  subtitle={
                    <>
                      <span>Vencimento: {formatDate(cobranca.vencimento)}</span>
                      <span className="text-red-600"> • {cobranca.diasAtraso} dias em atraso</span>
                    </>
                  }
                  valorLabel={formatCurrency(cobranca.valor)}
                  onActivate={() => handleSelectCobranca(cobranca)}
                  rowAriaLabel={`Cobrança ${cobranca.cliente}`}
                />
              ))}
          </div>
        </div>
      )}

      {/* Tab: Ligações Reativas */}
      {activeTab === 'ligacoes' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 pb-3 border-b border-japhub-gray-light bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-japhub-black">Ligações Reativas</h2>
              <p className="text-xs sm:text-sm text-japhub-gray-medium mt-1">Clientes que entraram em contato solicitando atendimento</p>
            </div>
            <Button variant="outline" size="sm" className="border-japhub-gray-light text-japhub-gray-medium w-full sm:w-auto" onClick={() => setRegistrarReativaOpen(true)}>
              <Bell className="size-4 mr-2" />
              Registrar Reativa
            </Button>
          </div>
          <div className="space-y-3">
            {loadingReativas && <p className="text-sm text-japhub-gray-medium py-4">Carregando ligações reativas...</p>}
            {!loadingReativas && ligacoesReativas.length === 0 && (
              <p className="text-sm text-japhub-gray-medium py-4">Nenhuma ligação reativa no momento.</p>
            )}
            {!loadingReativas && ligacoesReativas.map((ligacao) => (
              <div
                key={ligacao.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedLigacao(ligacao)}
                onKeyDown={(e) => e.key === 'Enter' && setSelectedLigacao(ligacao)}
                className={`${palette.card} shadow-sm hover:shadow-md transition-shadow cursor-pointer rounded-lg p-3 sm:p-4`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                    <div className={`rounded-lg ${palette.inputBg} p-2 sm:p-3 flex-shrink-0`}>
                      <Phone className="size-4 sm:size-5 text-japhub-black" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 mb-1">
                        <h3 className="font-semibold text-sm sm:text-base text-japhub-black truncate">{ligacao.cliente}</h3>
                        {ligacao.doc && <span className="text-xs text-japhub-gray-medium truncate">• {ligacao.doc}</span>}
                      </div>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs sm:text-sm text-japhub-gray-medium">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3 flex-shrink-0" />
                          {formatDateTime(ligacao.dataLigacao)}
                        </span>
                        <span>• {tipoSolicitacaoMap[ligacao.tipoSolicitacao] || ligacao.tipoSolicitacao}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-japhub-gray-medium mt-2 line-clamp-2">{ligacao.descricao}</p>
                    </div>
                  </div>
                  <div className="self-start lg:self-center">
                    <span className={`inline-flex items-center rounded-lg border px-2 py-1 text-xs font-medium ${statusReativaMap[ligacao.status]?.color || ''}`}>
                      {statusReativaMap[ligacao.status]?.label || ligacao.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab: Histórico de Cobranças */}
      {activeTab === 'historico' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-japhub-gray-light bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-lg sm:text-xl font-semibold text-japhub-black">Histórico de Cobranças</h2>
            <p className="text-xs sm:text-sm text-japhub-gray-medium mt-1">
              Títulos atribuídos a você + ligações na sua linha GoTo (quando o ramal está no mapa). Entradas que não batem com telefone de título aparecem como &quot;GoTo — sua linha&quot;.
            </p>
            <div className="mt-3 w-full sm:w-64">
              <select
                value={filtroFonteHistorico}
                onChange={(e) => setFiltroFonteHistorico(e.target.value as 'todos' | 'goto' | 'interno')}
                className="w-full rounded-lg border border-japhub-gray-light bg-white px-3 py-2 text-xs sm:text-sm text-japhub-black"
              >
                <option value="todos">Todas as fontes</option>
                <option value="goto">Somente GoTo</option>
                <option value="interno">Somente interno</option>
              </select>
            </div>
          </div>
          <div className="space-y-3">
            {erroHistoricos && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                {erroHistoricos}
              </div>
            )}
            {loadingHistoricos ? (
              <p className="text-japhub-gray-medium py-8 text-center">Carregando histórico...</p>
            ) : historicos.length === 0 ? (
              <p className="text-japhub-gray-medium py-8 text-center">Nenhum registro de histórico no momento.</p>
            ) : (
              historicos.map((h) =>
                isHistoricoGoToSemTitulo(h) ? (
                  <FilaCompactListRow
                    key={h.id}
                    icon={<Phone className="size-4 sm:size-5 text-black" />}
                    title={h.peerLabel?.trim() || h.cliente || '—'}
                    badge={h.extensionNumber ? `Ramal ${h.extensionNumber}` : 'GoTo'}
                    subtitle={
                      <>
                        <span className="font-medium text-black">{h.cobrador}</span>
                        <span className="mx-1 text-japhub-gray-medium">•</span>
                        <span>{formatDateTime(h.dataUltimaAcao)}</span>
                      </>
                    }
                    valorLabel={formatCurrency(h.valor)}
                    onActivate={() => handleOpenHistoricoDetalhe(h)}
                    rowAriaLabel={`Ligação GoTo, ${h.peerLabel?.trim() || h.cliente || '—'}`}
                  />
                ) : (
                  <FilaCompactListRow
                    key={h.id}
                    icon={<FileText className="size-4 sm:size-5 text-black" />}
                    title={h.cliente}
                    badge={h.empresa || h.estabelecimento}
                    subtitle={
                      <>
                        <span>Vencimento: {formatDate(h.vencimento)}</span>
                        <span className="text-red-600"> • {h.diasAtraso} dias em atraso</span>
                      </>
                    }
                    valorLabel={formatCurrency(h.valor)}
                    onActivate={() => handleOpenHistoricoDetalhe(h)}
                    rowAriaLabel={`Histórico ${h.cliente}`}
                  />
                )
              )
            )}
          </div>
        </div>
      )}

      {/* Tab: Revisitas */}
      {activeTab === 'revisitas' && (
        <div className={`${palette.card} rounded-lg p-4 sm:p-6 shadow-sm`}>
          <div className="mb-4 pb-3 border-b border-japhub-gray-light bg-gradient-to-r from-[#F0EFEE] to-white -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 sm:py-4">
            <h2 className="text-lg sm:text-xl font-semibold text-japhub-black">Revisitas</h2>
            <p className="text-xs sm:text-sm text-japhub-gray-medium mt-1">Títulos que saíram da carteira semanal e aguardam retomada de contato</p>
          </div>
          <div className="space-y-3">
            {erroRevisitas && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                {erroRevisitas}
              </div>
            )}
            {loadingRevisitas ? (
              <p className="text-japhub-gray-medium py-8 text-center">Carregando revisitas...</p>
            ) : revisitas.length === 0 ? (
              <p className="text-japhub-gray-medium py-8 text-center">Nenhum título em revisita no momento.</p>
            ) : (
              revisitas.map((r) => (
                <div
                  key={r.id}
                  className="border border-japhub-gray-light rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4">
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 min-w-0">
                      <div className={`rounded-lg ${palette.inputBg} p-2 sm:p-3 flex-shrink-0`}>
                        <RotateCcw className="size-4 sm:size-5 text-japhub-black" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-1">
                          <h3 className="font-semibold text-sm sm:text-base text-japhub-black truncate">{r.cliente}</h3>
                          <span className="text-xs border border-japhub-gray-light rounded px-2 py-0.5 w-fit truncate">{r.empresa}</span>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs sm:text-sm text-japhub-gray-medium">
                          <span>Vencimento: {formatDate(r.vencimento)}</span>
                          <span className="text-orange-600">• {r.diasAtraso} dias em atraso</span>
                          {r.dataMovido && (
                            <span className="text-japhub-gray-medium">• Movido em: {formatDate(r.dataMovido)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between lg:justify-end gap-3 lg:gap-4 flex-shrink-0">
                      <p className="text-base sm:text-lg font-semibold text-japhub-black">{formatCurrency(r.valor)}</p>
                      {r.statusCobranca && (
                        <span className="inline-flex items-center rounded-lg border border-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-medium">
                          {r.statusCobranca}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal: Cobrança (Contato + Informações) */}
      <OverlayModal
        isOpen={!!selectedCobranca}
        onClose={() => setSelectedCobranca(null)}
        title={selectedCobranca ? `Cobrança - ${selectedCobranca.cliente}` : ''}
        description={selectedCobranca ? `Valor: ${formatCurrency(selectedCobranca.valor)} • ${selectedCobranca.empresa}` : ''}
        size="xl"
        footer={
          selectedCobranca && cobrancaModalTab === 'informacoes' ? (
            <Button className={palette.primary} onClick={handleSalvarCobranca}>
              Salvar Informações
            </Button>
          ) : undefined
        }
      >
        {selectedCobranca && (
          <>
            <div className="flex gap-2 mb-4 border-b border-japhub-gray-light pb-2">
              <button
                type="button"
                onClick={() => setCobrancaModalTab('contato')}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${cobrancaModalTab === 'contato' ? palette.tabActive : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-light'}`}
              >
                Contato
              </button>
              <button
                type="button"
                onClick={() => setCobrancaModalTab('informacoes')}
                className={`px-4 py-2 rounded-lg text-sm font-medium ${cobrancaModalTab === 'informacoes' ? palette.tabActive : 'bg-japhub-gray-light text-japhub-gray-medium hover:bg-japhub-gray-light'}`}
              >
                Informações
              </button>
            </div>
            {cobrancaModalTab === 'contato' && (
              <div className="space-y-4 lg:flex lg:items-start lg:gap-4">
                <div className="flex-1 space-y-4">
                  {mostrarAlertaTelefone && (
                    <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <AlertCircle className="size-4 text-red-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-red-800">
                        Número de telefone não encontrado no sistema. Por favor, digite o número manualmente.
                      </p>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      className={`flex-1 ${palette.primary}`}
                      size="lg"
                      onClick={handleLigar}
                      disabled={!gotoEnabled || loadingCall}
                    >
                      <Phone className="size-4 mr-2" />
                      {loadingCall ? 'Conectando...' : 'Ligar'}
                    </Button>
                    <Button
                      className="flex-1 bg-japhub-gray-dark hover:bg-japhub-black text-white"
                      size="lg"
                      onClick={handleWhatsApp}
                      disabled={!gotoEnabled || loadingMessage}
                    >
                      <MessageSquare className="size-4 mr-2" />
                      {loadingMessage ? 'Enviando...' : 'WhatsApp'}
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

                  {selectedCobranca.telefone && (
                    <div className={`p-3 sm:p-4 ${palette.inputBg} rounded-lg`}>
                      <label className="text-xs sm:text-sm text-japhub-gray-medium">Telefone do Cliente</label>
                      <p className="text-base sm:text-lg font-semibold text-japhub-black mt-1">{selectedCobranca.telefone}</p>
                    </div>
                  )}
                <div className={`p-3 sm:p-4 ${palette.inputBg} rounded-lg space-y-2`}>
                  <h4 className="font-semibold text-sm sm:text-base text-japhub-black">Detalhes do Título</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs sm:text-sm">
                    <div>
                      <span className="text-japhub-gray-medium">Cliente</span>
                      <p className="text-japhub-black font-medium">{selectedCobranca.cliente}</p>
                    </div>
                    <div>
                      <span className="text-japhub-gray-medium">Empresa</span>
                      <p className="text-japhub-black font-medium">{selectedCobranca.empresa}</p>
                    </div>
                    <div>
                      <span className="text-japhub-gray-medium">Valor</span>
                      <p className="text-japhub-black font-medium">{formatCurrency(selectedCobranca.valor)}</p>
                    </div>
                    <div>
                      <span className="text-japhub-gray-medium">Dias em Atraso</span>
                      <p className="text-red-600 font-medium">{selectedCobranca.diasAtraso} dias</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full mt-2 text-japhub-black hover:bg-japhub-gray-light"
                    onClick={() => setExibirMaisDetalhes(!exibirMaisDetalhes)}
                  >
                    {exibirMaisDetalhes ? <><ChevronUp className="size-4 mr-2" /> Exibir menos</> : <><ChevronDown className="size-4 mr-2" /> Exibir mais</>}
                  </Button>
                  {exibirMaisDetalhes && (
                    <div className="mt-3 pt-3 border-t border-japhub-gray-light max-h-48 overflow-y-auto">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                        {selectedCobranca.emissao && (
                          <div>
                            <span className="text-japhub-gray-medium">Emissão</span>
                            <p className="text-japhub-black font-medium">{formatDate(selectedCobranca.emissao)}</p>
                          </div>
                        )}
                        <div>
                          <span className="text-japhub-gray-medium">Vencimento</span>
                          <p className="text-japhub-black font-medium">{formatDate(selectedCobranca.vencimento)}</p>
                        </div>
                        {selectedCobranca.situacaoTitulo && (
                          <div>
                            <span className="text-japhub-gray-medium">Situação</span>
                            <p className={selectedCobranca.situacaoTitulo === 'spc' ? 'text-red-600 font-medium' : 'text-green-600 font-medium'}>
                              {selectedCobranca.situacaoTitulo === 'spc' ? 'SPC' : 'Normal'}
                            </p>
                          </div>
                        )}
                        {selectedCobranca.estabelecimento && (
                          <div>
                            <span className="text-japhub-gray-medium">Estabelecimento</span>
                            <p className="text-japhub-black font-medium">{selectedCobranca.estabelecimento}</p>
                          </div>
                        )}
                        {selectedCobranca.doc && (
                          <div className="sm:col-span-2">
                            <span className="text-japhub-gray-medium">CPF/CNPJ</span>
                            <p className="text-japhub-black font-medium">{selectedCobranca.doc}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                </div>
                {showDialer && (
                  <div className="mt-4 lg:mt-0 w-full max-w-xs lg:w-80 bg-japhub-gray-light rounded-xl shadow-md p-3 sm:p-4 space-y-3">
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <p className="text-xs sm:text-sm text-japhub-gray-medium">Número para discar</p>
                        <p className="text-lg sm:text-xl font-semibold text-japhub-black mt-1">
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
                      onClick={() => {
                        setMostrarAlertaTelefone(false);
                        // aqui você pluga a integração real de chamada usando telefoneManual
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
                  <label className="block text-xs sm:text-sm mb-1">Telefone Atualizado</label>
                  <input
                    type="text"
                    placeholder="(00) 00000-0000"
                    value={formCobranca.telefoneAtualizado}
                    onChange={(e) => setFormCobranca({ ...formCobranca, telefoneAtualizado: e.target.value })}
                    className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs sm:text-sm mb-1">Tipo de Cobrança</label>
                    <select
                      value={formCobranca.tipoCobranca}
                      onChange={(e) => setFormCobranca({ ...formCobranca, tipoCobranca: e.target.value })}
                      className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
                    >
                      <option value="">Selecione</option>
                      <option value="ligacao">Ligação</option>
                      <option value="mensagem">Mensagem</option>
                      <option value="email">E-mail</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm mb-1">Situação</label>
                    <select
                      value={formCobranca.situacao}
                      onChange={(e) => setFormCobranca({ ...formCobranca, situacao: e.target.value })}
                      className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
                    >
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
                    <label className="block text-xs sm:text-sm mb-1">Valor Recuperado (R$)</label>
                    <input
                      type="number"
                      placeholder="0,00"
                      value={formCobranca.valorRecuperado}
                      onChange={(e) => setFormCobranca({ ...formCobranca, valorRecuperado: e.target.value })}
                      className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm mb-1">Data da Cobrança</label>
                    <input
                      type="date"
                      value={formCobranca.dataCobranca}
                      onChange={(e) => setFormCobranca({ ...formCobranca, dataCobranca: e.target.value })}
                      className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs sm:text-sm mb-1">Data de Previsão do Cliente</label>
                  <input
                    type="date"
                    value={formCobranca.dataPrevisao}
                    onChange={(e) => setFormCobranca({ ...formCobranca, dataPrevisao: e.target.value })}
                    className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs sm:text-sm mb-1">Histórico</label>
                  <textarea
                    placeholder="Registre as informações da conversa com o cliente..."
                    rows={5}
                    value={formCobranca.historico}
                    onChange={(e) => setFormCobranca({ ...formCobranca, historico: e.target.value })}
                    className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </OverlayModal>

      <OverlayModal
        isOpen={historicoDetalheOpen}
        onClose={() => {
          setHistoricoDetalheOpen(false);
          setHistoricoDetalheData(null);
          setHistoricoDetalheError(null);
          setGotoHistoricoModalItem(null);
        }}
        title={
          gotoHistoricoModalItem
            ? `Detalhes da ligação GoTo — ${gotoHistoricoModalItem.peerLabel?.trim() || gotoHistoricoModalItem.cliente || '—'}`
            : historicoDetalheData
              ? `Detalhes - ${historicoDetalheData.cliente}`
              : 'Detalhes da Cobrança'
        }
        description={
          gotoHistoricoModalItem
            ? 'Informações da chamada na GoTo Connect'
            : 'Detalhes completos e histórico de interações da cobrança'
        }
        size="xl"
      >
        {gotoHistoricoModalItem ? (
          <GoToHistoricoDetalheModalBody
            h={gotoHistoricoModalItem}
            formatDateTime={formatDateTime}
            formatCurrency={formatCurrency}
            statusLabel={gotoHistoricoModalItem.statusCobranca}
          />
        ) : historicoDetalheLoading ? (
          <p className="text-japhub-gray-medium py-8 text-center">Carregando detalhes...</p>
        ) : historicoDetalheError ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
            {historicoDetalheError}
          </div>
        ) : !historicoDetalheData ? (
          <p className="text-japhub-gray-medium py-8 text-center">Nenhum detalhe disponível.</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Cliente</span><p className="font-semibold text-japhub-black">{historicoDetalheData.cliente}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">CPF/CNPJ</span><p className="font-semibold text-japhub-black">{historicoDetalheData.doc ?? '—'}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Cobrador</span><p className="font-semibold text-japhub-black">{historicoDetalheData.cobrador}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Valor</span><p className="font-semibold text-japhub-black">{formatCurrency(historicoDetalheData.valor)}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Saldo</span><p className="font-semibold text-japhub-black">{formatCurrency(historicoDetalheData.saldo)}</p></div>
              <div className="rounded-lg bg-japhub-gray-light p-3"><span className="text-japhub-gray-medium">Status</span><p className="font-semibold text-japhub-black">{historicoDetalheData.statusCobranca}</p></div>
            </div>
            <div>
              <h4 className="font-semibold text-japhub-black mb-2">Histórico de Cobrança</h4>
              {historicoDetalheData.interacoes.length === 0 ? (
                <p className="text-japhub-gray-medium">Sem interações registradas.</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {historicoDetalheData.interacoes.map((i) => (
                    <div key={i.id} className="rounded-lg border border-japhub-gray-light p-3">
                      <div className="flex flex-wrap gap-2 text-xs mb-1">
                        <span className="inline-flex rounded-full bg-japhub-gray-light px-2 py-0.5 text-japhub-gray-dark">{i.canal}</span>
                        <span className="inline-flex rounded-full bg-japhub-gray-light px-2 py-0.5 text-japhub-gray-dark">{i.origem}</span>
                      </div>
                      <p className="text-sm text-japhub-black">{i.status}</p>
                      <p className="text-xs text-japhub-gray-medium mt-1">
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

      {/* Modal: Ver Ligação Reativa */}
      <OverlayModal
        isOpen={!!selectedLigacao}
        onClose={() => setSelectedLigacao(null)}
        title="Detalhes da Ligação Reativa"
        description="Cliente entrou em contato solicitando atendimento"
        size="lg"
      >
        {selectedLigacao && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className={`inline-flex items-center rounded-lg border px-2 py-1 text-sm font-medium ${statusReativaMap[selectedLigacao.status]?.color || ''}`}>
                {statusReativaMap[selectedLigacao.status]?.label || selectedLigacao.status}
              </span>
              <p className="text-xs sm:text-sm text-japhub-gray-medium">{formatDateTime(selectedLigacao.dataLigacao)}</p>
            </div>
            <div>
              <h3 className="font-semibold text-japhub-black mb-3 flex items-center gap-2">
                <User className="size-4" />
                Informações do Cliente
              </h3>
              <div className="bg-japhub-gray-light border border-japhub-gray-light rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-japhub-gray-medium mb-1">Nome do Cliente</p>
                    <p className="font-semibold text-japhub-black">{selectedLigacao.cliente}</p>
                  </div>
                  {(selectedLigacao.doc ?? '').trim() !== '' && (
                    <div>
                      <p className="text-xs text-japhub-gray-medium mb-1">CPF/CNPJ</p>
                      <p className="font-semibold text-japhub-black">{selectedLigacao.doc}</p>
                    </div>
                  )}
                  {(selectedLigacao.telefoneOrigem ?? '').trim() !== '' && (
                    <div>
                      <p className="text-xs text-japhub-gray-medium mb-1">Telefone de origem</p>
                      <p className="font-semibold text-japhub-black break-all">{selectedLigacao.telefoneOrigem}</p>
                    </div>
                  )}
                  {(selectedLigacao.email ?? '').trim() !== '' && (
                    <div>
                      <p className="text-xs text-japhub-gray-medium mb-1">E-mail</p>
                      <p className="font-semibold text-japhub-black break-all">{selectedLigacao.email}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-japhub-black mb-3 flex items-center gap-2">
                <FileText className="size-4" />
                Motivo do Contato
              </h3>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm font-semibold text-blue-900 mb-2">
                  {tipoSolicitacaoMap[selectedLigacao.tipoSolicitacao] || selectedLigacao.tipoSolicitacao}
                </p>
                <p className="text-sm text-blue-800">{selectedLigacao.descricao}</p>
              </div>
            </div>
            <div className="space-y-3">
              {selectedLigacao.status === 'fila-espera' ? (
                <Button className={`w-full ${palette.primary}`} size="lg" onClick={() => handleRetornarLigacao(selectedLigacao.id)}>
                  <Phone className="size-4 mr-2" />
                  Retornar Ligação
                </Button>
              ) : selectedLigacao.status === 'pendente' ? (
                <Button className={`w-full ${palette.primary}`} size="lg" onClick={() => handleRegistrarLigacaoReativa(selectedLigacao)}>
                  <CheckCircle className="size-4 mr-2" />
                  Registrar
                </Button>
              ) : (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-center">
                  <p className="text-sm font-medium text-green-800">
                    Esta ligação já foi {selectedLigacao.status === 'atendido' ? 'atendida' : 'resolvida'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </OverlayModal>

      {/* Modal: Registrar Ligação Reativa */}
      <OverlayModal
        isOpen={registrarReativaOpen}
        onClose={() => setRegistrarReativaOpen(false)}
        title="Registrar Ligação Reativa"
        description="Cliente entrou em contato. Preencha os dados abaixo."
        size="lg"
        footer={
          <>
            <Button variant="outline" className="border-japhub-gray-light" onClick={() => setRegistrarReativaOpen(false)}>
              Cancelar
            </Button>
            <Button className={palette.primary} onClick={handleRegistrarReativa}>
              Salvar Registro
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs sm:text-sm mb-1">Data da Ligação *</label>
            <input
              type="datetime-local"
              value={formReativa.dataLigacao}
              onChange={(e) => setFormReativa({ ...formReativa, dataLigacao: e.target.value })}
              className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
            />
          </div>
          <div>
            <label className="block text-xs sm:text-sm mb-1">Nome do Cliente *</label>
            <input
              type="text"
              placeholder="Digite o nome completo do cliente"
              value={formReativa.nomeCliente}
              onChange={(e) => setFormReativa({ ...formReativa, nomeCliente: e.target.value })}
              className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs sm:text-sm mb-1">CPF ou CNPJ</label>
              <input
                type="text"
                placeholder="000.000.000-00"
                value={formReativa.doc}
                onChange={(e) => setFormReativa({ ...formReativa, doc: e.target.value })}
                className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm mb-1">E-mail</label>
              <input
                type="email"
                placeholder="cliente@email.com"
                value={formReativa.email}
                onChange={(e) => setFormReativa({ ...formReativa, email: e.target.value })}
                className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
              />
            </div>
            <div>
              <label className="block text-xs sm:text-sm mb-1">Telefone de origem</label>
              <input
                type="tel"
                placeholder="(00) 00000-0000"
                value={formReativa.telefoneOrigem}
                onChange={(e) => setFormReativa({ ...formReativa, telefoneOrigem: e.target.value })}
                className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs sm:text-sm mb-1">Tipo de Solicitação *</label>
            <select
              value={formReativa.tipoSolicitacao}
              onChange={(e) => setFormReativa({ ...formReativa, tipoSolicitacao: e.target.value })}
              className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
            >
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
            <label className="block text-xs sm:text-sm mb-1">Descrição / Motivo da Ligação *</label>
            <textarea
              placeholder="Descreva detalhadamente o motivo da ligação e as ações tomadas..."
              rows={6}
              value={formReativa.descricao}
              onChange={(e) => setFormReativa({ ...formReativa, descricao: e.target.value })}
              className="w-full rounded-lg border border-japhub-gray-light px-4 py-2"
            />
          </div>
        </div>
      </OverlayModal>

      {/* Modal: Resumo (por tipo) */}
      <OverlayModal
        isOpen={resumoOpen}
        onClose={() => {
          setResumoOpen(false);
          setResumoTipo(null);
        }}
        title={
          resumoTipo === 'semanais'
            ? 'Resumo - Cobranças Semanais'
            : resumoTipo === 'resgatar'
              ? 'Resumo - Valor a Resgatar'
              : resumoTipo === 'realizadas'
                ? 'Resumo - Cobranças Realizadas'
                : resumoTipo === 'pendentes'
                  ? 'Resumo - Cobranças Pendentes'
                  : ''
        }
        description={
          resumoTipo === 'semanais'
            ? 'Visão geral de todas as cobranças atribuídas para esta semana'
            : resumoTipo === 'resgatar'
              ? 'Detalhamento da meta de recuperação e progresso atual'
              : resumoTipo === 'realizadas'
                ? 'Histórico e estatísticas das cobranças concluídas com sucesso'
                : resumoTipo === 'pendentes'
                  ? 'Análise das cobranças que ainda precisam ser realizadas'
                  : ''
        }
        size="xl"
      >
        {resumoTipo === 'semanais' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
                <p className="text-xs text-blue-600 font-medium mb-1">Total de Títulos</p>
                <p className="text-2xl font-bold text-blue-900">{cobrancas.length}</p>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-4">
                <p className="text-xs text-green-600 font-medium mb-1">Realizadas</p>
                <p className="text-2xl font-bold text-green-900">{cobrancasRealizadas}</p>
              </div>
              <div className="bg-gradient-to-br from-orange-50 to-orange-100 border border-orange-200 rounded-lg p-4">
                <p className="text-xs text-orange-600 font-medium mb-1">Pendentes</p>
                <p className="text-2xl font-bold text-orange-900">{cobrancasPendentes}</p>
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-japhub-black mb-3 flex items-center gap-2">
                <TrendingUp className="size-4" />
                Progresso da Semana
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-japhub-gray-medium">Taxa de Conclusão</span>
                  <span className="font-semibold text-japhub-black">
                    {cobrancas.length > 0 ? Math.round((cobrancasRealizadas / cobrancas.length) * 100) : 0}%
                  </span>
                </div>
                <div className="h-3 bg-japhub-gray-light rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{ width: `${cobrancas.length > 0 ? Math.min((cobrancasRealizadas / cobrancas.length) * 100, 100) : 0}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
        {resumoTipo === 'resgatar' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-sm text-purple-600 font-medium mb-1">Meta Semanal</p>
                  <p className="text-3xl font-bold text-purple-900">{formatCurrency(1500000)}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-purple-600 font-medium mb-1">Valor a Resgatar</p>
                  <p className="text-xl font-bold text-purple-900">{formatCurrency(valorAResgatar)}</p>
                </div>
              </div>
            </div>
          </div>
        )}
        {resumoTipo === 'realizadas' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-600 font-medium mb-1">Total de Cobranças Realizadas</p>
                  <p className="text-[36px] font-bold text-green-900">{cobrancasRealizadas}</p>
                </div>
                <CheckCircle className="size-12 text-green-400" />
              </div>
            </div>
          </div>
        )}
        {resumoTipo === 'pendentes' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-lg p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-600 font-medium mb-1">Total de Cobranças Pendentes</p>
                  <p className="text-[36px] font-bold text-red-900">{cobrancasPendentes}</p>
                </div>
                <AlertCircle className="size-12 text-red-400" />
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-japhub-black mb-3 flex items-center gap-2">
                <Building2 className="size-4" />
                Títulos Pendentes
              </h3>
              <div className="space-y-3">
                {cobrancas.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3 bg-japhub-gray-light rounded-lg">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="min-w-0">
                        <p className="font-medium text-japhub-black text-sm truncate">{item.cliente}</p>
                        <p className="text-xs text-japhub-gray-medium">{item.empresa}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="font-semibold text-japhub-black text-sm">{formatCurrency(item.valor)}</p>
                        <p className="text-xs text-red-600">{item.diasAtraso} dias</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </OverlayModal>
    </div>
  );
}
