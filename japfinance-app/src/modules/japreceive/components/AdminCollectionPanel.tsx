import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users,
  User,
  Target,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Trash2,
  Zap,
  LayoutGrid,
  List,
  TrendingUp,
  DollarSign,
  Phone,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
  Filter,
  FileSpreadsheet,
  Table,
  BarChart3,
  UserPlus,
  Plus,
  Pencil,
  Trash2 as Trash2Icon,
  FileText,
  Bell,
  Clock,
  History,
  RotateCcw,
} from 'lucide-react';
import clsx from 'clsx';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { PageToolbar, DesignTokens, type PageToolbarFilterOption } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayToolbarIconClass } from '../../jappay/jappayUi';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { AdminCollectionDashboard } from './AdminCollectionDashboard';
import { CollaboratorsPanel } from './CollaboratorsPanel';
import { RelatorioPanel, type RelatorioRef } from './RelatorioPanel';
import { type CollaboratorsRef } from './CollaboratorsPanel';
import { NoticeBoard, type NoticeBoardRef } from './NoticeBoard';
import { CollectionRulerPanel, type CollectionRulerRef, type ReguaSubTab } from './CollectionRulerPanel';
import { SoluteCobCloudPanel } from './SoluteCobCloudPanel';
import { LoadingView } from '../../../components/ui/LoadingView';

interface CollectorData {
  id: string;
  name: string;
  avatar: string;
  meta: number;
  collected: number;
  lastUpdate: string;
  focoDia: {
    tipoCobranca: string;
    metaLigacoes: number;
    revisitasPendentes: number;
    acordosConfirmar: number;
  };
  agendaDia: Array<{ horario: string; atividade: string }>;
  pontosAtencao: string;
  acoesAmanha: string;
}

const defaultFocoDia = {
  tipoCobranca: '—',
  metaLigacoes: 0,
  revisitasPendentes: 0,
  acordosConfirmar: 0,
};

function applyDateMask(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function resumoToCollectorData(r: import('../../../services/japreceive/types').CobradorResumoItem): CollectorData {
  return {
    id: r.id,
    name: r.name,
    avatar: r.avatar,
    meta: r.meta,
    collected: r.collected,
    lastUpdate: r.lastUpdate
      ? new Date(r.lastUpdate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
      : '—',
    focoDia: r.focoDia ? { ...defaultFocoDia, ...r.focoDia } : { ...defaultFocoDia },
    agendaDia: Array.isArray(r.agendaDia) ? r.agendaDia.map((a) => ({ horario: a.horario ?? '', atividade: a.atividade ?? '' })) : [],
    pontosAtencao: r.notes || '—',
    acoesAmanha: r.acoesAmanha ?? '—',
  };
}

const MOCK_COLLECTORS: CollectorData[] = [
  {
    id: 'mock-c1', name: 'Ricardo Almeida', avatar: 'RA',
    meta: 85000, collected: 62350.80, lastUpdate: '31/03, 14:22',
    focoDia: { tipoCobranca: 'Proativa', metaLigacoes: 25, revisitasPendentes: 4, acordosConfirmar: 3 },
    agendaDia: [
      { horario: '08:30', atividade: 'Ligações prioritárias — vencidos > 30 dias' },
      { horario: '10:00', atividade: 'Revisita: Distribuidora Central Sul' },
      { horario: '14:00', atividade: 'Confirmar acordo: Auto Peças Norte' },
    ],
    pontosAtencao: 'Cliente JR Materiais com 3 títulos protestados; entrar em contato com jurídico.',
    acoesAmanha: 'Revisitar clientes com acordos vencendo na semana.',
  },
  {
    id: 'mock-c2', name: 'Carla Mendes', avatar: 'CM',
    meta: 120000, collected: 118750, lastUpdate: '31/03, 15:10',
    focoDia: { tipoCobranca: 'Receptiva', metaLigacoes: 18, revisitasPendentes: 2, acordosConfirmar: 5 },
    agendaDia: [
      { horario: '09:00', atividade: 'Retorno de e-mails pendentes' },
      { horario: '11:00', atividade: 'Acordo com Construtora Horizonte' },
      { horario: '15:00', atividade: 'Conferência de baixas do dia anterior' },
    ],
    pontosAtencao: 'Meta quase batida — foco em confirmação de acordos pendentes.',
    acoesAmanha: 'Iniciar régua D+5 dos vencidos da semana anterior.',
  },
  {
    id: 'mock-c3', name: 'Fernando Costa', avatar: 'FC',
    meta: 95000, collected: 41200, lastUpdate: '31/03, 11:45',
    focoDia: { tipoCobranca: 'Proativa', metaLigacoes: 30, revisitasPendentes: 7, acordosConfirmar: 1 },
    agendaDia: [
      { horario: '08:00', atividade: 'Ligar para inadimplentes > 60 dias' },
      { horario: '13:30', atividade: 'Visita externa: Supermercados Ideal' },
    ],
    pontosAtencao: 'Meta com desempenho abaixo do esperado — reforçar volume de ligações.',
    acoesAmanha: 'Focar em clientes com saldo > R$ 5.000.',
  },
  {
    id: 'mock-c4', name: 'Juliana Rocha', avatar: 'JR',
    meta: 75000, collected: 75000, lastUpdate: '31/03, 16:02',
    focoDia: { tipoCobranca: 'Mista', metaLigacoes: 15, revisitasPendentes: 0, acordosConfirmar: 2 },
    agendaDia: [
      { horario: '09:30', atividade: 'Confirmar baixas bancárias' },
      { horario: '14:30', atividade: 'Negociação: Eletro Solar LTDA' },
    ],
    pontosAtencao: 'Meta atingida — manter acompanhamento de acordos existentes.',
    acoesAmanha: 'Preparar relatório mensal de desempenho.',
  },
  {
    id: 'mock-c5', name: 'Bruno Tavares', avatar: 'BT',
    meta: 110000, collected: 89400, lastUpdate: '31/03, 13:08',
    focoDia: { tipoCobranca: 'Proativa', metaLigacoes: 22, revisitasPendentes: 5, acordosConfirmar: 4 },
    agendaDia: [
      { horario: '08:00', atividade: 'Régua D+10 — envio automático de boletos' },
      { horario: '10:30', atividade: 'Ligar para acordos próximos do vencimento' },
      { horario: '14:00', atividade: 'Atualizar SPC de clientes irregulares' },
      { horario: '16:00', atividade: 'Revisita: Farmácias Popular' },
    ],
    pontosAtencao: 'Aguardando retorno do financeiro da Construtora Delta sobre parcelamento.',
    acoesAmanha: 'Fechar pelo menos 3 acordos pendentes.',
  },
  {
    id: 'mock-c6', name: 'Patrícia Lima', avatar: 'PL',
    meta: 60000, collected: 23800, lastUpdate: '30/03, 17:30',
    focoDia: { tipoCobranca: 'Receptiva', metaLigacoes: 12, revisitasPendentes: 8, acordosConfirmar: 0 },
    agendaDia: [],
    pontosAtencao: 'Muitos retornos pendentes sem data. Priorizar contatos antigos.',
    acoesAmanha: 'Atualizar base de contatos dos clientes inativos.',
  },
];

const REGUA_SUB_IDS: ReguaSubTab[] = ['cobrancas-semanais', 'ligacoes-reativas', 'regua-automatica', 'historicos', 'revisitas'];

export function AdminCollectionPanel() {
  const [searchParams, setSearchParams] = useSearchParams();
  const collectionView = searchParams.get('collectionView');
  const [collectors, setCollectors] = useState<CollectorData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewedCollector, setViewedCollector] = useState<CollectorData | null>(null);
  const [showEPTModal, setShowEPTModal] = useState(false);
  const [showEPUModal, setShowEPUModal] = useState(false);
  const [search, setSearch] = useState('');
  const [soluteSearch, setSoluteSearch] = useState('');
  const [soluteFiltersOpen, setSoluteFiltersOpen] = useState(false);
  const soluteFilterPopoverRef = useRef<HTMLDivElement>(null);

  const openAdminSubview = useCallback(
    (view: string) => {
      const next = new URLSearchParams(searchParams);
      next.set('collectionView', view);
      if (!next.get('section')) next.set('section', 'collection');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const clearAdminSubview = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete('collectionView');
    setSearchParams(next);
  }, [searchParams, setSearchParams]);

  const fetchCollectors = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const data = await japreceiveApi.getCobradoresResumo(signal);
      const mapped = data.map(resumoToCollectorData);
      setCollectors(mapped.length > 0 ? mapped : MOCK_COLLECTORS);
      setError(null);
    } catch (e: any) {
      if (e?.name === 'CanceledError' || e?.name === 'AbortError') return;
      setCollectors(MOCK_COLLECTORS);
      setError(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchCollectors(controller.signal);
    return () => { controller.abort(); };
  }, [fetchCollectors]);

  // EPT - formulário "Para Todos" (mesmos campos do EPU)
  const [eptFocoDia, setEptFocoDia] = useState({ tipoCobranca: '', metaLigacoes: 20, revisitasPendentes: 0, acordosConfirmar: 0 });
  const [eptAgendaDia, setEptAgendaDia] = useState<Array<{ horario: string; atividade: string }>>([]);
  const [eptPontosAtencao, setEptPontosAtencao] = useState('');
  const [eptAcoesAmanha, setEptAcoesAmanha] = useState('');
  const [eptMeta, setEptMeta] = useState<number>(0);

  // EPU - cobrador selecionado e formulário por usuário
  const [selectedCollector, setSelectedCollector] = useState<CollectorData | null>(null);
  const [epuFocoDia, setEpuFocoDia] = useState({ tipoCobranca: '', metaLigacoes: 0, revisitasPendentes: 0, acordosConfirmar: 0 });
  const [epuAgendaDia, setEpuAgendaDia] = useState<Array<{ horario: string; atividade: string }>>([]);
  const [epuPontosAtencao, setEpuPontosAtencao] = useState('');
  const [epuAcoesAmanha, setEpuAcoesAmanha] = useState('');
  const [epuMeta, setEpuMeta] = useState<number>(0);

  const addEptAgendaSlot = () => {
    setEptAgendaDia((prev) => [...prev, { horario: '', atividade: '' }]);
  };
  const updateEptAgendaSlot = (idx: number, field: 'horario' | 'atividade', value: string) => {
    setEptAgendaDia((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };
  const removeEptAgendaSlot = (idx: number) => {
    setEptAgendaDia((prev) => prev.filter((_, i) => i !== idx));
  };

  const applyEPT = async () => {
    const foco = { ...eptFocoDia };
    const agenda = eptAgendaDia.map((a) => ({ ...a }));
    const pontos = eptPontosAtencao;
    const acoes = eptAcoesAmanha;
    const metaVal = eptMeta;
    setCollectors((prev) =>
      prev.map((c) => ({
        ...c,
        focoDia: foco,
        agendaDia: agenda,
        pontosAtencao: pontos || c.pontosAtencao,
        acoesAmanha: acoes || c.acoesAmanha,
        meta: metaVal,
      }))
    );
    await Promise.allSettled(
      collectors.map((c) =>
        japreceiveApi.patchCobradorMeta(c.id, {
          metaValor: metaVal,
          notas: pontos || undefined,
          focoDia: foco,
          agendaDia: agenda,
          acoesAmanha: acoes || undefined,
        })
      )
    );
    setShowEPTModal(false);
    setEptFocoDia({ tipoCobranca: '', metaLigacoes: 20, revisitasPendentes: 0, acordosConfirmar: 0 });
    setEptAgendaDia([]);
    setEptPontosAtencao('');
    setEptAcoesAmanha('');
    setEptMeta(0);
    fetchCollectors();
  };

  const openEPUForCollector = (collector: CollectorData) => {
    setSelectedCollector(collector);
    setEpuFocoDia({ ...collector.focoDia });
    setEpuAgendaDia(collector.agendaDia.map((a) => ({ ...a })));
    setEpuPontosAtencao(collector.pontosAtencao);
    setEpuAcoesAmanha(collector.acoesAmanha);
    setEpuMeta(collector.meta);
    setShowEPUModal(true);
  };

  const saveEPU = async () => {
    if (!selectedCollector) return;
    try {
      await japreceiveApi.patchCobradorMeta(selectedCollector.id, {
        metaValor: epuMeta,
        notas: epuPontosAtencao || undefined,
        focoDia: epuFocoDia,
        agendaDia: epuAgendaDia,
        acoesAmanha: epuAcoesAmanha || undefined,
      });
    } catch {
      // Erro já tratado pelo interceptor; manter estado local em caso de falha
    }
    setCollectors((prev) =>
      prev.map((c) =>
        c.id === selectedCollector.id
          ? {
              ...c,
              focoDia: epuFocoDia,
              agendaDia: epuAgendaDia,
              pontosAtencao: epuPontosAtencao,
              acoesAmanha: epuAcoesAmanha,
              meta: epuMeta,
            }
          : c
      )
    );
    setShowEPUModal(false);
    setSelectedCollector(null);
    fetchCollectors();
  };

  const addEpuAgendaSlot = () => {
    setEpuAgendaDia((prev) => [...prev, { horario: '', atividade: '' }]);
  };

  const updateEpuAgendaSlot = (idx: number, field: 'horario' | 'atividade', value: string) => {
    setEpuAgendaDia((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item)));
  };

  const removeEpuAgendaSlot = (idx: number) => {
    setEpuAgendaDia((prev) => prev.filter((_, i) => i !== idx));
  };

  const viewCollectorDetails = (collector: CollectorData) => {
    setViewedCollector(collector);
    setShowViewModal(true);
  };

  type AdminTabId = 'cobradores' | 'admin-dashboard' | 'admin-relatorios' | 'admin-colaboradores' | 'admin-regua' | 'solute-cobcloud' | 'avisos';

  const activeTab: AdminTabId = (collectionView as AdminTabId) || 'cobradores';
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [relViewMode, setRelViewMode] = useState<'table' | 'chart'>('table');
  const [collabViewMode, setCollabViewMode] = useState<'grid' | 'list'>('grid');
  const [collabDetailView, setCollabDetailView] = useState(false);
  const [reguaSubTab, setReguaSubTab] = useState<ReguaSubTab>('cobrancas-semanais');
  const relatorioRef = useRef<RelatorioRef>(null);
  const collabRef = useRef<CollaboratorsRef>(null);
  const noticeBoardRef = useRef<NoticeBoardRef>(null);
  const reguaRef = useRef<CollectionRulerRef>(null);
  const [reguaToolbarFilterCount, setReguaToolbarFilterCount] = useState(0);
  const [/* relTick */, setRelTick] = useState(0);
  const [listSortKey, setListSortKey] = useState<'name' | 'collected' | 'meta' | 'pct' | 'ligacoes' | null>(null);
  const [listSortDir, setListSortDir] = useState<'asc' | 'desc'>('asc');

  const adminFilters: PageToolbarFilterOption[] = useMemo(() => [
    { id: 'cobradores', label: 'Cobradores', badge: collectors.length || undefined },
    { id: 'admin-dashboard', label: 'Dashboard' },
    { id: 'admin-relatorios', label: 'Relatórios' },
    { id: 'admin-colaboradores', label: 'Colaboradores' },
    { id: 'admin-regua', label: 'Fila do Cobrador' },
    { id: 'solute-cobcloud', label: 'Solute' },
    { id: 'avisos', label: 'Avisos' },
  ], [collectors.length]);

  const filteredCobradores = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return collectors;
    return collectors.filter((c) => c.name.toLowerCase().includes(q));
  }, [collectors, search]);

  const sortedCobradores = useMemo(() => {
    if (!listSortKey) return filteredCobradores;
    return [...filteredCobradores].sort((a, b) => {
      let cmp = 0;
      const pctA = a.meta > 0 ? (a.collected / a.meta) * 100 : 0;
      const pctB = b.meta > 0 ? (b.collected / b.meta) * 100 : 0;
      switch (listSortKey) {
        case 'name': cmp = a.name.localeCompare(b.name, 'pt-BR'); break;
        case 'collected': cmp = a.collected - b.collected; break;
        case 'meta': cmp = a.meta - b.meta; break;
        case 'pct': cmp = pctA - pctB; break;
        case 'ligacoes': cmp = a.focoDia.metaLigacoes - b.focoDia.metaLigacoes; break;
      }
      return listSortDir === 'desc' ? -cmp : cmp;
    });
  }, [filteredCobradores, listSortKey, listSortDir]);

  const toggleListSort = (key: typeof listSortKey) => {
    if (listSortKey === key) {
      if (listSortDir === 'asc') setListSortDir('desc');
      else { setListSortKey(null); setListSortDir('asc'); }
    } else { setListSortKey(key); setListSortDir('asc'); }
  };

  const handleTabChange = useCallback((tabId: string) => {
    if (tabId === 'cobradores') {
      clearAdminSubview();
    } else {
      openAdminSubview(tabId);
    }
  }, [clearAdminSubview, openAdminSubview]);

  const applyReguaSubTab = useCallback(
    (id: ReguaSubTab) => {
      setReguaSubTab(id);
      reguaRef.current?.setActiveSubTab(id);
      const next = new URLSearchParams(searchParams);
      next.set('section', 'collection');
      next.set('collectionView', 'admin-regua');
      next.set('reguaSub', id);
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const handleReguaToolbarMetrics = useCallback((m: { activeFilterCount: number }) => {
    setReguaToolbarFilterCount(m.activeFilterCount);
  }, []);

  useEffect(() => {
    if (activeTab === 'admin-regua') return;
    if (!searchParams.get('reguaSub')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('reguaSub');
    setSearchParams(next, { replace: true });
  }, [activeTab, searchParams, setSearchParams]);

  useEffect(() => {
    if (activeTab !== 'admin-regua') return;
    if (searchParams.get('reguaSub')) return;
    const next = new URLSearchParams(searchParams);
    next.set('reguaSub', reguaSubTab);
    setSearchParams(next, { replace: true });
  }, [activeTab, reguaSubTab, searchParams, setSearchParams]);

  useEffect(() => {
    if (activeTab !== 'admin-regua') return;
    const sub = searchParams.get('reguaSub');
    if (!sub || !REGUA_SUB_IDS.includes(sub as ReguaSubTab)) return;
    if (sub === reguaSubTab) return;
    setReguaSubTab(sub as ReguaSubTab);
    const id = sub as ReguaSubTab;
    queueMicrotask(() => reguaRef.current?.setActiveSubTab(id));
  }, [activeTab, searchParams, reguaSubTab]);

  useEffect(() => {
    if (activeTab !== 'admin-regua') setReguaToolbarFilterCount(0);
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'solute-cobcloud') setSoluteFiltersOpen(false);
  }, [activeTab]);

  useEffect(() => {
    if (!soluteFiltersOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (soluteFilterPopoverRef.current?.contains(e.target as Node)) return;
      setSoluteFiltersOpen(false);
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [soluteFiltersOpen]);

  useEffect(() => {
    if (activeTab === 'admin-relatorios' || activeTab === 'admin-colaboradores' || activeTab === 'avisos' || activeTab === 'admin-regua') {
      const t = setTimeout(() => setRelTick(n => n + 1), 0);
      return () => clearTimeout(t);
    }
  }, [activeTab, reguaSubTab]);

  const fmtCurrency = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const summary = useMemo(() => {
    const totalMeta = collectors.reduce((s, c) => s + c.meta, 0);
    const totalCollected = collectors.reduce((s, c) => s + c.collected, 0);
    const totalLigacoes = collectors.reduce((s, c) => s + c.focoDia.metaLigacoes, 0);
    const totalAcordos = collectors.reduce((s, c) => s + c.focoDia.acordosConfirmar, 0);
    const totalRevisitas = collectors.reduce((s, c) => s + c.focoDia.revisitasPendentes, 0);
    const avgPct = totalMeta > 0 ? (totalCollected / totalMeta) * 100 : 0;
    const metaBatida = collectors.filter(c => c.meta > 0 && c.collected >= c.meta).length;
    return { totalMeta, totalCollected, totalLigacoes, totalAcordos, totalRevisitas, avgPct, metaBatida };
  }, [collectors]);

  const chartData = useMemo(() =>
    collectors.map(c => ({
      name: c.name.split(' ')[0],
      cobrado: c.collected,
      meta: c.meta,
      pct: c.meta > 0 ? Math.round((c.collected / c.meta) * 100) : 0,
    }))
  , [collectors]);

  const pillBtn = clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive);

  const adminToolbarSearchEnabled =
    activeTab === 'cobradores' ||
    activeTab === 'admin-relatorios' ||
    activeTab === 'admin-colaboradores' ||
    activeTab === 'admin-regua' ||
    activeTab === 'avisos';

  const rRef = relatorioRef.current;
  const cRef = collabRef.current;

  const toolbarActions = activeTab === 'cobradores' ? (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center rounded-lg border border-japhub-gray-medium/15 overflow-hidden">
        <button
          type="button"
          onClick={() => setViewMode('grid')}
          className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', viewMode === 'grid' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')}
          title="Visualização em blocos"
        >
          <LayoutGrid className="w-4 h-4" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => setViewMode('list')}
          className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', viewMode === 'list' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')}
          title="Visualização em lista"
        >
          <List className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>
      <button type="button" onClick={() => setShowEPTModal(true)} className={pillBtn}>
        <Users className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">EPT</span>
      </button>
      <button
        type="button"
        onClick={() => { setSelectedCollector(null); setShowEPUModal(true); }}
        className={pillBtn}
      >
        <User className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">EPU</span>
      </button>
    </div>
  ) : activeTab === 'admin-colaboradores' ? (
    collabDetailView ? null : (
      <div className="flex items-center gap-1.5">
        <div className="flex items-center rounded-lg border border-japhub-gray-medium/15 overflow-hidden">
          <button type="button" onClick={() => setCollabViewMode('grid')} className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', collabViewMode === 'grid' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')} title="Grid"><LayoutGrid className="w-4 h-4" strokeWidth={2} /></button>
          <button type="button" onClick={() => setCollabViewMode('list')} className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', collabViewMode === 'list' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')} title="Lista"><List className="w-4 h-4" strokeWidth={2} /></button>
        </div>
        <button type="button" onClick={() => cRef?.openAdd()} className={pillBtn}>
          <UserPlus className={jappayToolbarIconClass} strokeWidth={2} />
          <span className="hidden sm:inline">Adicionar</span>
        </button>
      </div>
    )
  ) : activeTab === 'avisos' ? (
    <div className="flex items-center gap-1.5">
      <button type="button" onClick={() => noticeBoardRef.current?.openAdd()} className={pillBtn}>
        <Plus className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">Novo Aviso</span>
      </button>
    </div>
  ) : activeTab === 'admin-relatorios' ? (
    <div className="flex items-center gap-1.5">
      <div className="flex items-center rounded-lg border border-japhub-gray-medium/15 overflow-hidden">
        <button type="button" onClick={() => setRelViewMode('table')} className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', relViewMode === 'table' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')} title="Tabela">
          <Table className="w-4 h-4" strokeWidth={2} />
        </button>
        <button type="button" onClick={() => setRelViewMode('chart')} className={clsx('h-10 w-10 inline-flex items-center justify-center transition-colors', relViewMode === 'chart' ? 'bg-japhub-gray-dark text-white' : 'bg-white text-japhub-gray-medium hover:bg-japhub-gray-light')} title="Gráfico">
          <BarChart3 className="w-4 h-4" strokeWidth={2} />
        </button>
      </div>
      <button type="button" onClick={() => { rRef?.toggleFilters(); setRelTick(n => n + 1); }} className={pillBtn}>
        <Filter className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">Filtros</span>
        {(rRef?.activeFiltersCount ?? 0) > 0 && (
          <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-4 rounded-full bg-japhub-gray-dark text-white text-[10px] font-bold px-1">{rRef!.activeFiltersCount}</span>
        )}
      </button>
      <button type="button" onClick={() => rRef?.handleExport()} className={pillBtn} title="Exportar CSV">
        <FileSpreadsheet className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">Exportar</span>
      </button>
    </div>
  ) : activeTab === 'admin-regua' ? (
    <div className="flex items-center gap-1.5">
      {([
        { id: 'cobrancas-semanais' as ReguaSubTab, label: 'Semanais', Icon: null as unknown as typeof FileText, iconOnly: false },
        { id: 'ligacoes-reativas' as ReguaSubTab, label: 'Reativas', Icon: Bell, iconOnly: true },
        { id: 'regua-automatica' as ReguaSubTab, label: 'Régua', Icon: Clock, iconOnly: true },
        { id: 'historicos' as ReguaSubTab, label: 'Históricos', Icon: History, iconOnly: true },
        { id: 'revisitas' as ReguaSubTab, label: 'Revisitas', Icon: RotateCcw, iconOnly: true },
      ] as const).map(({ id, label, Icon, iconOnly }) => {
        const badge = reguaRef.current?.subTabBadges?.[id];
        const isActive = reguaSubTab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => applyReguaSubTab(id)}
            className={clsx(pillBtn, isActive && '!bg-japhub-gray-dark !text-white !border-japhub-gray-dark', iconOnly && '!px-2.5')}
            title={label}
            aria-current={isActive ? 'page' : undefined}
          >
            {Icon && (
              <Icon
                className={clsx('h-4 w-4 flex-shrink-0', isActive ? '!text-white' : 'text-japhub-gray-dark')}
                strokeWidth={2}
              />
            )}
            {!iconOnly && <span className={clsx(isActive && '!text-white')}>{label}</span>}
            {badge != null && badge > 0 && (
              <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-4 rounded-full bg-error-500 text-white text-[10px] font-bold px-1">{badge}</span>
            )}
          </button>
        );
      })}
      <div className="w-px h-6 bg-japhub-gray-medium/20 mx-0.5" />
      {reguaSubTab === 'ligacoes-reativas' && (
        <button
          type="button"
          onClick={() => reguaRef.current?.openNovaLigacao()}
          className={pillBtn}
          title="Registrar nova ligação reativa"
        >
          <Plus className={jappayToolbarIconClass} strokeWidth={2} />
          <span className="hidden sm:inline">Nova ligação</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          reguaRef.current?.toggleFilters();
          setRelTick((n) => n + 1);
        }}
        className={pillBtn}
        title="Filtros"
      >
        <Filter className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">Filtros</span>
        {reguaToolbarFilterCount > 0 && (
          <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-4 rounded-full bg-japhub-gray-dark text-white text-[10px] font-bold px-1">{reguaToolbarFilterCount}</span>
        )}
      </button>
    </div>
  ) : activeTab === 'solute-cobcloud' ? (
    <div className="relative" ref={soluteFilterPopoverRef}>
      <button
        type="button"
        onClick={() => setSoluteFiltersOpen((p) => !p)}
        className={clsx(
          pillBtn,
          soluteFiltersOpen || soluteSearch.trim()
            ? '!bg-japhub-gray-dark !text-white !border-japhub-gray-dark'
            : ''
        )}
        title="Filtros nesta página"
        aria-expanded={soluteFiltersOpen}
        aria-haspopup="dialog"
      >
        <Filter className={jappayToolbarIconClass} strokeWidth={2} />
        <span className="hidden sm:inline">Filtros</span>
        {soluteSearch.trim() ? (
          <span
            className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white/20 px-1 text-[10px] font-bold"
            aria-hidden
          >
            ·
          </span>
        ) : null}
      </button>
      {soluteFiltersOpen ? (
        <div
          className="absolute right-0 top-full z-[100] mt-1.5 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-zinc-200/90 bg-white p-3 shadow-lg"
          role="dialog"
          aria-label="Filtros da lista Solute"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Filtrar nesta página</p>
          <input
            type="search"
            autoFocus
            value={soluteSearch}
            onChange={(e) => setSoluteSearch(e.target.value)}
            placeholder="Título, devedor, documento, status…"
            className={clsx(
              DesignTokens.typography.body,
              'mb-2 h-10 w-full rounded-lg border border-japhub-gray-medium/20 bg-japhub-gray-light/40 px-3 text-sm text-japhub-black',
              'placeholder:text-japhub-gray-medium/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20'
            )}
          />
          <button
            type="button"
            onClick={() => setSoluteSearch('')}
            className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive, 'h-9 w-full text-xs font-medium')}
          >
            Limpar filtro
          </button>
        </div>
      ) : null}
    </div>
  ) : undefined;

  const SortTh = ({ label, sortKey, align }: { label: string; sortKey: typeof listSortKey; align?: string }) => (
    <th
      className={clsx('px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider whitespace-nowrap select-none cursor-pointer hover:text-zinc-900 transition-colors', align)}
      onClick={() => toggleListSort(sortKey)}
    >
      <span className={clsx('inline-flex items-center gap-1', align === 'text-right' ? 'justify-end' : align === 'text-center' ? 'justify-center' : '')}>
        {label}
        {listSortKey === sortKey ? (
          listSortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
        ) : (
          <ArrowUpDown className="w-3 h-3 opacity-30" />
        )}
      </span>
    </th>
  );

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={adminFilters}
          activeFilter={activeTab}
          onFilterChange={handleTabChange}
          searchPlaceholder={
            activeTab === 'solute-cobcloud'
              ? 'Buscar nesta página…'
              : activeTab === 'cobradores'
                ? 'Buscar cobrador...'
                : activeTab === 'admin-colaboradores'
                  ? 'Buscar colaborador...'
                  : activeTab === 'avisos'
                    ? 'Buscar avisos...'
                    : 'Buscar...'
          }
          searchValue={
            activeTab === 'solute-cobcloud' ? soluteSearch : adminToolbarSearchEnabled ? search : ''
          }
          onSearchChange={
            activeTab === 'solute-cobcloud' ? setSoluteSearch : adminToolbarSearchEnabled ? setSearch : undefined
          }
          rightActions={toolbarActions}
        />
      }
    >
      {activeTab === 'cobradores' && (
        <>
          {loading && <LoadingView inline />}
          {error && (
            <div className="py-4 px-4 rounded-lg bg-error-50 text-error-700">{error}</div>
          )}

          {!loading && !error && collectors.length > 0 && (
            <>
              {/* KPIs resumo */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
                <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-info-50">
                    <Users className="w-4 h-4 text-info-700" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{collectors.length}</p>
                    <p className="text-xs text-japhub-gray-medium truncate">Cobradores</p>
                  </div>
                </div>
                <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-success-50">
                    <DollarSign className="w-4 h-4 text-success-700" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">R$ {fmtCurrency(summary.totalCollected)}</p>
                    <p className="text-xs text-japhub-gray-medium truncate">Total cobrado</p>
                  </div>
                </div>
                <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warning-50">
                    <TrendingUp className="w-4 h-4 text-warning-700" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{summary.avgPct.toFixed(0)}%</p>
                    <p className="text-xs text-japhub-gray-medium truncate">Meta geral</p>
                  </div>
                </div>
                <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-3 flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-50">
                    <Phone className="w-4 h-4 text-violet-700" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tabular-nums text-japhub-black leading-tight">{summary.totalLigacoes}</p>
                    <p className="text-xs text-japhub-gray-medium truncate">Meta de ligações</p>
                  </div>
                </div>
              </div>

              {/* Gráfico de desempenho */}
              <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-4 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-japhub-black">Desempenho por cobrador</h3>
                  <span className="text-xs text-japhub-gray-medium">{summary.metaBatida} de {collectors.length} com meta batida</span>
                </div>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} barCategoryGap="20%">
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip
                        contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,.08)' }}
                        formatter={(v: number, name: string) => [`R$ ${fmtCurrency(v)}`, name === 'cobrado' ? 'Cobrado' : 'Meta']}
                      />
                      <Bar dataKey="meta" radius={[4, 4, 0, 0]} fill="#e5e7eb" name="Meta" />
                      <Bar dataKey="cobrado" radius={[4, 4, 0, 0]} name="Cobrado">
                        {chartData.map((entry, i) => (
                          <Cell key={i} fill={entry.pct >= 100 ? '#22c55e' : entry.pct >= 70 ? '#3f3f46' : '#f59e0b'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {!loading && !error && collectors.length === 0 && (
            <div className="py-12 text-center text-japhub-gray-medium">
              <Users className="w-10 h-10 mx-auto mb-2 text-japhub-gray-medium/30" />
              <p>Nenhum cobrador encontrado.</p>
            </div>
          )}
          {!loading && !error && collectors.length > 0 && filteredCobradores.length === 0 && (
            <div className="py-12 text-center text-japhub-gray-medium">
              <Users className="w-10 h-10 mx-auto mb-2 text-japhub-gray-medium/30" />
              <p>Nenhum cobrador corresponde à busca.</p>
            </div>
          )}

          {/* View: Grid (blocos) */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
              {!loading && sortedCobradores.map((collector) => {
                const percentage = collector.meta > 0 ? (collector.collected / collector.meta) * 100 : null;
                const pctClamped = percentage !== null ? Math.min(percentage, 100) : 0;
                const displayPct = percentage !== null
                  ? (percentage > 200 ? '200%+' : `${percentage.toFixed(0)}%`)
                  : (collector.collected > 0 ? 'Sem meta' : '—');
                const foco = collector.focoDia;
                return (
                  <button
                    type="button"
                    key={collector.id}
                    onClick={() => viewCollectorDetails(collector)}
                    className="bg-white rounded-xl border border-japhub-gray-medium/15 px-4 py-3.5 hover:border-japhub-gray-medium/30 transition-all duration-150 cursor-pointer group text-left w-full"
                  >
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-9 h-9 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                        {collector.avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-japhub-black truncate">{collector.name}</h3>
                        <p className="text-xs text-japhub-gray-medium">
                          Atualizado: {collector.lastUpdate}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center mb-1">
                      <span className="text-xs text-japhub-gray-medium">Meta de Cobrança</span>
                      <span className={clsx('text-sm font-bold tabular-nums flex-shrink-0', percentage !== null && percentage >= 100 ? 'text-success-500' : 'text-japhub-black')}>
                        {displayPct}
                      </span>
                    </div>

                    <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden mb-1.5">
                      <div
                        className={clsx('h-full rounded-full transition-all duration-500',
                          percentage !== null && percentage >= 100 ? 'bg-success-500' : percentage !== null && percentage >= 70 ? 'bg-japhub-gray-dark' : 'bg-warning-500'
                        )}
                        style={{ width: `${pctClamped}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-japhub-gray-medium mb-3 tabular-nums">
                      <span>R$ {fmtCurrency(collector.collected)}</span>
                      <span>R$ {fmtCurrency(collector.meta)}</span>
                    </div>

                    <div className="flex items-center gap-4 pt-2.5 border-t border-japhub-gray-light text-xs">
                      <div>
                        <span className="text-japhub-gray-medium">Ligações</span>
                        <span className="ml-1 font-semibold text-japhub-black tabular-nums">{foco.metaLigacoes}</span>
                      </div>
                      <div>
                        <span className="text-japhub-gray-medium">Revisitas</span>
                        <span className="ml-1 font-semibold text-japhub-black tabular-nums">{foco.revisitasPendentes}</span>
                      </div>
                      <div>
                        <span className="text-japhub-gray-medium">Acordos</span>
                        <span className="ml-1 font-semibold text-japhub-black tabular-nums">{foco.acordosConfirmar}</span>
                      </div>
                      <span className="ml-auto text-japhub-gray-medium/30 group-hover:text-japhub-gray-medium transition-colors">→</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* View: List (tabela) */}
          {viewMode === 'list' && !loading && sortedCobradores.length > 0 && (
            <div className="bg-white rounded-xl border border-japhub-gray-medium/15 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left min-w-[800px]">
                  <thead>
                    <tr className="border-b border-zinc-300 bg-zinc-200/80">
                      <SortTh label="Cobrador" sortKey="name" />
                      <SortTh label="Cobrado" sortKey="collected" align="text-right" />
                      <SortTh label="Meta" sortKey="meta" align="text-right" />
                      <SortTh label="%" sortKey="pct" align="text-center" />
                      <th className="px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider text-center">Progresso</th>
                      <SortTh label="Ligações" sortKey="ligacoes" align="text-center" />
                      <th className="px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider text-center">Revisitas</th>
                      <th className="px-3 py-2.5 text-xs font-bold text-zinc-600 uppercase tracking-wider text-center">Acordos</th>
                      <th className="px-3 py-2.5 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-japhub-gray-light">
                    {sortedCobradores.map((collector) => {
                      const pct = collector.meta > 0 ? (collector.collected / collector.meta) * 100 : 0;
                      const pctClamped = Math.min(pct, 100);
                      return (
                        <tr
                          key={collector.id}
                          className="group hover:bg-japhub-gray-light/50 transition-colors cursor-pointer"
                          onClick={() => viewCollectorDetails(collector)}
                        >
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                                {collector.avatar}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-japhub-black truncate">{collector.name}</p>
                                <p className="text-xs text-japhub-gray-medium">{collector.lastUpdate}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-sm font-medium text-japhub-black text-right tabular-nums whitespace-nowrap">
                            R$ {fmtCurrency(collector.collected)}
                          </td>
                          <td className="px-3 py-2 text-sm text-japhub-gray-medium text-right tabular-nums whitespace-nowrap">
                            R$ {fmtCurrency(collector.meta)}
                          </td>
                          <td className="px-3 py-2 text-center">
                            <span className={clsx('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-bold tabular-nums',
                              pct >= 100 ? 'bg-success-100 text-success-800' : pct >= 70 ? 'bg-zinc-200 text-zinc-800' : 'bg-warning-100 text-warning-800'
                            )}>
                              {pct.toFixed(0)}%
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <div className="w-24 mx-auto">
                              <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden">
                                <div
                                  className={clsx('h-full rounded-full transition-all',
                                    pct >= 100 ? 'bg-success-500' : pct >= 70 ? 'bg-japhub-gray-dark' : 'bg-warning-500'
                                  )}
                                  style={{ width: `${pctClamped}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2 text-sm font-semibold text-japhub-black text-center tabular-nums">{collector.focoDia.metaLigacoes}</td>
                          <td className="px-3 py-2 text-sm text-japhub-black text-center tabular-nums">{collector.focoDia.revisitasPendentes}</td>
                          <td className="px-3 py-2 text-sm text-japhub-black text-center tabular-nums">{collector.focoDia.acordosConfirmar}</td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); viewCollectorDetails(collector); }}
                              className="inline-flex items-center justify-center w-7 h-7 rounded-lg border border-japhub-gray-medium/15 bg-white hover:bg-japhub-gray-light transition-colors opacity-0 group-hover:opacity-100"
                              title="Ver detalhes"
                            >
                              <Eye className="w-3.5 h-3.5 text-japhub-gray-medium" strokeWidth={2} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'admin-dashboard' && (
        <div className="pb-6">
          <AdminCollectionDashboard onNavigate={handleTabChange} />
        </div>
      )}

      {activeTab === 'admin-relatorios' && (
        <RelatorioPanel
          ref={relatorioRef}
          onBack={() => handleTabChange('cobradores')}
          hideInlineBack
          embedded
          parentSearch={search}
          parentViewMode={relViewMode}
        />
      )}

      {activeTab === 'admin-colaboradores' && (
        <div className="pb-6">
          <CollaboratorsPanel ref={collabRef} embedded parentSearch={search} parentViewMode={collabViewMode} onDetailViewChange={setCollabDetailView} />
        </div>
      )}

      {activeTab === 'admin-regua' && (
        <CollectionRulerPanel
          ref={reguaRef}
          onBack={() => handleTabChange('cobradores')}
          hideHeaderBack
          embedded
          parentSearch={search}
          parentSubTab={reguaSubTab}
          onToolbarMetricsChange={handleReguaToolbarMetrics}
        />
      )}

      {activeTab === 'solute-cobcloud' && (
        <SoluteCobCloudPanel
          onBack={() => handleTabChange('cobradores')}
          hideInlineBack
          embedded
          toolbarSearch={soluteSearch}
          onToolbarSearchChange={setSoluteSearch}
        />
      )}

      {activeTab === 'avisos' && (
        <NoticeBoard ref={noticeBoardRef} mode="admin" embedded parentSearch={search} />
      )}

      {showViewModal && viewedCollector && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => { setShowViewModal(false); setViewedCollector(null); }}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark px-5 py-4 rounded-t-xl flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-japhub-gray-dark flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                  {viewedCollector.avatar}
                </div>
                <div>
                  <h2 className="text-base font-bold">{viewedCollector.name}</h2>
                  <p className="text-japhub-gray-medium text-sm">Visualização Detalhada das Atividades</p>
                </div>
              </div>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
              <div>
                <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Foco do Dia
                </h3>
                <div className="rounded-lg border border-japhub-gray-medium/15 overflow-hidden">
                  <div className="grid grid-cols-2">
                    <div className="p-3 border-r border-b border-japhub-gray-medium/15">
                      <div className="text-sm text-japhub-gray-medium">Tipo de Cobrança</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.tipoCobranca || '—'}</div>
                    </div>
                    <div className="p-3 border-b border-japhub-gray-medium/15">
                      <div className="text-sm text-japhub-gray-medium">Meta de Ligações</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.metaLigacoes} clientes</div>
                    </div>
                    <div className="p-3 border-r border-japhub-gray-medium/15">
                      <div className="text-sm text-japhub-gray-medium">Revisitas Pendentes</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.revisitasPendentes}</div>
                    </div>
                    <div className="p-3">
                      <div className="text-sm text-japhub-gray-medium">Acordos a Confirmar</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.acordosConfirmar}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Agenda do Dia
                </h3>
                {viewedCollector.agendaDia.length === 0 ? (
                  <p className="text-sm text-japhub-gray-medium py-1">Nenhum item na agenda.</p>
                ) : (
                  <div className="rounded-lg border border-japhub-gray-medium/15 overflow-hidden divide-y divide-japhub-gray-medium/15">
                    {viewedCollector.agendaDia.map((item, idx) => (
                      <div key={idx} className="px-3 py-2 flex items-center gap-2">
                        <span className="bg-japhub-gray-dark text-white px-2 py-0.5 rounded text-sm font-medium min-w-[90px] text-center">
                          {item.horario}
                        </span>
                        <span className="text-sm text-japhub-black">{item.atividade}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-japhub-gray-medium/15 overflow-hidden divide-y divide-japhub-gray-medium/15">
                <div className="p-3">
                  <div className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-3 h-3" />
                    Pontos de Atenção / Gargalos
                  </div>
                  <p className="text-sm text-japhub-black">{viewedCollector.pontosAtencao || '—'}</p>
                </div>
                <div className="p-3">
                  <div className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide flex items-center gap-1.5 mb-1">
                    <Zap className="w-3 h-3" />
                    Ações para Amanhã
                  </div>
                  <p className="text-sm text-japhub-black">{viewedCollector.acoesAmanha || '—'}</p>
                </div>
              </div>

              <div className="rounded-lg border border-japhub-gray-medium/15 p-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide">Meta de Cobrança</h3>
                  <span className="text-xl font-bold text-japhub-black">
                    {viewedCollector.meta > 0 ? `${Math.min(((viewedCollector.collected / viewedCollector.meta) * 100), 999).toFixed(0)}%` : (viewedCollector.collected > 0 ? 'Sem meta' : '—')}
                  </span>
                </div>
                <div className="h-2.5 bg-japhub-gray-light rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-japhub-gray-dark rounded-full transition-all"
                    style={{ width: `${viewedCollector.meta > 0 ? Math.min((viewedCollector.collected / viewedCollector.meta) * 100, 100) : 0}%` }}
                  />
                </div>
                <div className="flex justify-between text-sm text-japhub-gray-medium">
                  <span>R$ {viewedCollector.collected.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  <span>R$ {viewedCollector.meta.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-japhub-gray-medium/15 flex items-center justify-between flex-shrink-0 rounded-b-xl">
              <button
                type="button"
                onClick={() => {
                  if (viewedCollector) {
                    setCollectors(prev => prev.filter(c => c.id !== viewedCollector.id));
                    setShowViewModal(false);
                    setViewedCollector(null);
                  }
                }}
                className="px-3 py-2 text-sm font-medium text-error-600 border border-error-200 rounded-lg hover:bg-error-50 flex items-center gap-1.5"
              >
                <Trash2Icon className="w-3.5 h-3.5" />Excluir
              </button>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (viewedCollector) {
                      setSelectedCollector(viewedCollector);
                      setShowViewModal(false);
                      setViewedCollector(null);
                      setShowEPUModal(true);
                    }
                  }}
                  className="px-3 py-2 text-sm font-medium text-japhub-gray-dark border border-japhub-gray-light rounded-lg hover:bg-japhub-gray-light flex items-center gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />Editar
                </button>
                <button
                  type="button"
                  onClick={() => { setShowViewModal(false); setViewedCollector(null); }}
                  className="px-4 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black text-sm font-medium"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEPTModal && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowEPTModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="border-b border-japhub-gray-medium/15 px-6 py-5 rounded-t-xl flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-info-50">
                  <Users className="w-5 h-5 text-info-700" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-japhub-black">Editar Para Todos</h2>
                  <p className="text-sm text-japhub-gray-medium">
                    As configurações abaixo serão aplicadas a <strong className="text-japhub-black">{collectors.length} cobradores</strong>
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1 min-h-0">
              {/* Resumo de impacto */}
              <div className="rounded-xl bg-info-50/50 border border-info-200 p-4">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-info-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-info-900">Esta ação sobrescreve as configurações individuais</p>
                    <p className="text-sm text-info-700 mt-0.5">Todos os cobradores receberão o mesmo foco, agenda e meta definidos aqui.</p>
                  </div>
                </div>
              </div>

              {/* Meta Mensal */}
              <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                <h3 className="text-sm font-semibold text-japhub-black mb-3 flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-success-600" />
                  Meta Mensal
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-japhub-gray-medium whitespace-nowrap">R$</span>
                  <input type="number" value={eptMeta} onChange={(e) => setEptMeta(Number(e.target.value) || 0)} placeholder="0,00" className="flex-1 h-10 px-3 text-sm font-medium border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                  <span className="text-xs text-japhub-gray-medium whitespace-nowrap">por cobrador</span>
                </div>
              </div>

              {/* Foco do Dia */}
              <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                <h3 className="text-sm font-semibold text-japhub-black mb-3 flex items-center gap-2">
                  <Target className="w-4 h-4 text-warning-600" />
                  Foco do Dia
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Tipo de Cobrança</label>
                    <input type="text" value={eptFocoDia.tipoCobranca} onChange={(e) => setEptFocoDia((f) => ({ ...f, tipoCobranca: e.target.value }))} placeholder="Ex: Proativa, Receptiva, Mista..." className="w-full h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Meta de Ligações</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-japhub-gray-medium/50" />
                      <input type="number" value={eptFocoDia.metaLigacoes} onChange={(e) => setEptFocoDia((f) => ({ ...f, metaLigacoes: Number(e.target.value) || 0 }))} className="w-full h-10 pl-9 pr-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Revisitas Pendentes</label>
                    <input type="number" value={eptFocoDia.revisitasPendentes} onChange={(e) => setEptFocoDia((f) => ({ ...f, revisitasPendentes: Number(e.target.value) || 0 }))} className="w-full h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Acordos a Confirmar</label>
                    <input type="number" value={eptFocoDia.acordosConfirmar} onChange={(e) => setEptFocoDia((f) => ({ ...f, acordosConfirmar: Number(e.target.value) || 0 }))} className="w-full h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                  </div>
                </div>
              </div>

              {/* Agenda do Dia */}
              <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-japhub-black flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-violet-600" />
                    Agenda do Dia
                  </h3>
                  <button type="button" onClick={addEptAgendaSlot} className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-japhub-gray-dark text-white text-xs font-medium hover:bg-japhub-black transition-colors">
                    + Horário
                  </button>
                </div>
                {eptAgendaDia.length === 0 ? (
                  <div className="rounded-lg bg-japhub-gray-light/40 border border-dashed border-japhub-gray-medium/20 py-6 text-center">
                    <Calendar className="w-6 h-6 text-japhub-gray-medium/30 mx-auto mb-1.5" />
                    <p className="text-sm text-japhub-gray-medium">Nenhum horário adicionado</p>
                    <p className="text-xs text-japhub-gray-medium/70 mt-0.5">Clique em "+ Horário" para criar itens na agenda</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {eptAgendaDia.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-[120px_1fr_auto] gap-2 items-center">
                        <input type="text" value={item.horario} onChange={(e) => updateEptAgendaSlot(idx, 'horario', applyDateMask(e.target.value))} placeholder="HH:MM" inputMode="numeric" maxLength={10} className="h-10 px-3 text-sm font-medium border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark text-center tabular-nums" />
                        <input type="text" value={item.atividade} onChange={(e) => updateEptAgendaSlot(idx, 'atividade', e.target.value)} placeholder="Descreva a atividade..." className="h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                        <button type="button" onClick={() => removeEptAgendaSlot(idx)} className="h-10 w-10 inline-flex items-center justify-center text-error-500 hover:bg-error-50 rounded-lg transition-colors" title="Remover"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Observações */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                  <h3 className="text-sm font-semibold text-japhub-black mb-2 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-error-500" />
                    Pontos de Atenção
                  </h3>
                  <textarea rows={4} value={eptPontosAtencao} onChange={(e) => setEptPontosAtencao(e.target.value)} placeholder="Descreva gargalos, riscos ou situações que exigem atenção especial..." className="w-full px-3 py-2.5 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
                </div>
                <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                  <h3 className="text-sm font-semibold text-japhub-black mb-2 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-warning-500" />
                    Ações para Amanhã
                  </h3>
                  <textarea rows={4} value={eptAcoesAmanha} onChange={(e) => setEptAcoesAmanha(e.target.value)} placeholder="Planeje as prioridades e foco do próximo dia..." className="w-full px-3 py-2.5 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex-shrink-0 border-t border-japhub-gray-medium/15 px-6 py-4 flex items-center justify-between gap-4 rounded-b-xl bg-japhub-gray-light/30">
              <p className="text-xs text-japhub-gray-medium hidden sm:block">
                Aplicar a <strong>{collectors.length}</strong> cobradores
              </p>
              <div className="flex gap-2 w-full sm:w-auto">
                <button type="button" onClick={() => setShowEPTModal(false)} className="px-4 py-2.5 border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark rounded-lg hover:bg-japhub-gray-light text-sm font-medium transition-colors">Cancelar</button>
                <button type="button" onClick={applyEPT} className="flex-1 sm:flex-none px-5 py-2.5 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black text-sm font-medium flex items-center justify-center gap-2 transition-colors">
                  <CheckCircle className="w-4 h-4" />
                  Aplicar Para Todos
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showEPUModal && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => { setShowEPUModal(false); setSelectedCollector(null); }}
        >
          <div
            className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="border-b border-japhub-gray-medium/15 px-6 py-5 rounded-t-xl flex-shrink-0">
              <div className="flex items-center gap-3">
                {selectedCollector ? (
                  <div className="w-10 h-10 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {selectedCollector.avatar}
                  </div>
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-50">
                    <User className="w-5 h-5 text-violet-700" strokeWidth={1.5} />
                  </div>
                )}
                <div>
                  <h2 className="text-lg font-bold text-japhub-black">
                    {selectedCollector ? selectedCollector.name : 'Editar Por Usuário'}
                  </h2>
                  <p className="text-sm text-japhub-gray-medium">
                    {selectedCollector ? 'Configuração individual do cobrador' : 'Selecione um cobrador para configurar'}
                  </p>
                </div>
                {selectedCollector && (
                  <button
                    type="button"
                    onClick={() => setSelectedCollector(null)}
                    className="ml-auto text-xs font-medium text-japhub-gray-medium hover:text-japhub-black transition-colors underline underline-offset-2"
                  >
                    Trocar cobrador
                  </button>
                )}
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1 min-h-0">
              {!selectedCollector ? (
                <div className="space-y-2">
                  <p className="text-sm text-japhub-gray-medium mb-3">Selecione um cobrador para editar suas configurações individuais:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {collectors.map((collector) => {
                      const pct = collector.meta > 0 ? (collector.collected / collector.meta) * 100 : 0;
                      return (
                        <button
                          key={collector.id}
                          type="button"
                          onClick={() => openEPUForCollector(collector)}
                          className="px-4 py-3 border border-japhub-gray-medium/15 rounded-xl hover:bg-japhub-gray-light/50 hover:border-japhub-gray-medium/30 flex items-center gap-3 transition-all group text-left"
                        >
                          <div className="w-9 h-9 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                            {collector.avatar}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-japhub-black truncate">{collector.name}</p>
                            <p className="text-xs text-japhub-gray-medium tabular-nums">
                              Meta: {pct.toFixed(0)}% · R$ {fmtCurrency(collector.collected)}
                            </p>
                          </div>
                          <span className="text-japhub-gray-medium/30 group-hover:text-japhub-gray-medium transition-colors">→</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Resumo atual */}
                  <div className="rounded-xl bg-japhub-gray-light/40 border border-japhub-gray-medium/10 p-4">
                    <p className="text-xs font-medium text-japhub-gray-medium uppercase tracking-wider mb-2">Situação atual</p>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <p className="text-lg font-bold text-japhub-black tabular-nums">R$ {fmtCurrency(selectedCollector.collected)}</p>
                        <p className="text-xs text-japhub-gray-medium">Cobrado</p>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-japhub-black tabular-nums">R$ {fmtCurrency(selectedCollector.meta)}</p>
                        <p className="text-xs text-japhub-gray-medium">Meta atual</p>
                      </div>
                      <div>
                        <p className={clsx('text-lg font-bold tabular-nums', selectedCollector.meta > 0 && (selectedCollector.collected / selectedCollector.meta) >= 1 ? 'text-success-600' : 'text-japhub-black')}>
                          {selectedCollector.meta > 0 ? `${((selectedCollector.collected / selectedCollector.meta) * 100).toFixed(0)}%` : '—'}
                        </p>
                        <p className="text-xs text-japhub-gray-medium">Atingimento</p>
                      </div>
                    </div>
                  </div>

                  {/* Meta Mensal */}
                  <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                    <h3 className="text-sm font-semibold text-japhub-black mb-3 flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-success-600" />
                      Nova Meta Mensal
                    </h3>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-japhub-gray-medium whitespace-nowrap">R$</span>
                      <input type="number" value={epuMeta} onChange={(e) => setEpuMeta(Number(e.target.value) || 0)} placeholder="0,00" className="flex-1 h-10 px-3 text-sm font-medium border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                    </div>
                  </div>

                  {/* Foco do Dia */}
                  <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                    <h3 className="text-sm font-semibold text-japhub-black mb-3 flex items-center gap-2">
                      <Target className="w-4 h-4 text-warning-600" />
                      Foco do Dia
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Tipo de Cobrança</label>
                        <input type="text" value={epuFocoDia.tipoCobranca} onChange={(e) => setEpuFocoDia((f) => ({ ...f, tipoCobranca: e.target.value }))} placeholder="Ex: Proativa, Receptiva, Mista..." className="w-full h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Meta de Ligações</label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-japhub-gray-medium/50" />
                          <input type="number" value={epuFocoDia.metaLigacoes} onChange={(e) => setEpuFocoDia((f) => ({ ...f, metaLigacoes: Number(e.target.value) || 0 }))} className="w-full h-10 pl-9 pr-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Revisitas Pendentes</label>
                        <input type="number" value={epuFocoDia.revisitasPendentes} onChange={(e) => setEpuFocoDia((f) => ({ ...f, revisitasPendentes: Number(e.target.value) || 0 }))} className="w-full h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-japhub-gray-medium mb-1.5 uppercase tracking-wider">Acordos a Confirmar</label>
                        <input type="number" value={epuFocoDia.acordosConfirmar} onChange={(e) => setEpuFocoDia((f) => ({ ...f, acordosConfirmar: Number(e.target.value) || 0 }))} className="w-full h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark tabular-nums" />
                      </div>
                    </div>
                  </div>

                  {/* Agenda do Dia */}
                  <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-semibold text-japhub-black flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-violet-600" />
                        Agenda do Dia
                      </h3>
                      <button type="button" onClick={addEpuAgendaSlot} className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md bg-japhub-gray-dark text-white text-xs font-medium hover:bg-japhub-black transition-colors">
                        + Horário
                      </button>
                    </div>
                    {epuAgendaDia.length === 0 ? (
                      <div className="rounded-lg bg-japhub-gray-light/40 border border-dashed border-japhub-gray-medium/20 py-6 text-center">
                        <Calendar className="w-6 h-6 text-japhub-gray-medium/30 mx-auto mb-1.5" />
                        <p className="text-sm text-japhub-gray-medium">Nenhum horário na agenda</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {epuAgendaDia.map((item, idx) => (
                          <div key={idx} className="grid grid-cols-[120px_1fr_auto] gap-2 items-center">
                            <input type="text" value={item.horario} onChange={(e) => updateEpuAgendaSlot(idx, 'horario', applyDateMask(e.target.value))} placeholder="HH:MM" inputMode="numeric" maxLength={10} className="h-10 px-3 text-sm font-medium border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark text-center tabular-nums" />
                            <input type="text" value={item.atividade} onChange={(e) => updateEpuAgendaSlot(idx, 'atividade', e.target.value)} placeholder="Descreva a atividade..." className="h-10 px-3 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                            <button type="button" onClick={() => removeEpuAgendaSlot(idx)} className="h-10 w-10 inline-flex items-center justify-center text-error-500 hover:bg-error-50 rounded-lg transition-colors" title="Remover"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Observações */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                      <h3 className="text-sm font-semibold text-japhub-black mb-2 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-error-500" />
                        Pontos de Atenção
                      </h3>
                      <textarea rows={4} value={epuPontosAtencao} onChange={(e) => setEpuPontosAtencao(e.target.value)} placeholder="Gargalos, riscos ou situações específicas deste cobrador..." className="w-full px-3 py-2.5 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
                    </div>
                    <div className="rounded-xl border border-japhub-gray-medium/15 p-4">
                      <h3 className="text-sm font-semibold text-japhub-black mb-2 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-warning-500" />
                        Ações para Amanhã
                      </h3>
                      <textarea rows={4} value={epuAcoesAmanha} onChange={(e) => setEpuAcoesAmanha(e.target.value)} placeholder="Prioridades e foco para o próximo dia..." className="w-full px-3 py-2.5 text-sm border border-japhub-gray-medium/20 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex-shrink-0 border-t border-japhub-gray-medium/15 px-6 py-4 flex items-center justify-end gap-2 rounded-b-xl bg-japhub-gray-light/30">
              <button type="button" onClick={() => { setShowEPUModal(false); setSelectedCollector(null); }} className="px-4 py-2.5 border border-japhub-gray-medium/20 bg-white text-japhub-gray-dark rounded-lg hover:bg-japhub-gray-light text-sm font-medium transition-colors">
                {selectedCollector ? 'Cancelar' : 'Fechar'}
              </button>
              {selectedCollector && (
                <button type="button" onClick={saveEPU} className="px-5 py-2.5 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black text-sm font-medium flex items-center justify-center gap-2 transition-colors">
                  <CheckCircle className="w-4 h-4" />
                  Salvar Alterações
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
