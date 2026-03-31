import { useState, useEffect, useCallback, useMemo } from 'react';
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
} from 'lucide-react';
import { PageToolbar, type PageToolbarFilterOption } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { AdminCollectionDashboard } from './AdminCollectionDashboard';
import { CollaboratorsPanel } from './CollaboratorsPanel';
import { RelatorioPanel } from './RelatorioPanel';
import { NoticeBoard } from './NoticeBoard';
import { CollectionRulerPanel } from './CollectionRulerPanel';
import { SoluteCobCloudPanel } from './SoluteCobCloudPanel';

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
      setCollectors(data.map(resumoToCollectorData));
      setError(null);
    } catch (e: any) {
      if (e?.name === 'CanceledError' || e?.name === 'AbortError') return;
      setError(e?.response?.data?.message || e?.message || 'Erro ao carregar cobradores');
      setCollectors([]);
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

  const handleTabChange = useCallback((tabId: string) => {
    if (tabId === 'cobradores') {
      clearAdminSubview();
    } else {
      openAdminSubview(tabId);
    }
  }, [clearAdminSubview, openAdminSubview]);

  const eptEpuActions = (
    <div className="flex gap-2 flex-wrap">
      <button
        type="button"
        onClick={() => setShowEPTModal(true)}
        className="h-10 px-4 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black inline-flex items-center gap-2 font-medium transition-colors"
      >
        <Users className="w-5 h-5" />
        EPT
      </button>
      <button
        type="button"
        onClick={() => {
          setSelectedCollector(null);
          setShowEPUModal(true);
        }}
        className="h-10 px-4 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black inline-flex items-center gap-2 font-medium transition-colors"
      >
        <User className="w-5 h-5" />
        EPU
      </button>
    </div>
  );

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={adminFilters}
          activeFilter={activeTab}
          onFilterChange={handleTabChange}
          searchPlaceholder="Buscar cobrador..."
          searchValue={search}
          onSearchChange={setSearch}
          rightActions={eptEpuActions}
        />
      }
    >

      {activeTab === 'cobradores' && (
        <>
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-japhub-gray-light px-4 py-3.5 animate-pulse">
                  <div className="flex items-center gap-3 mb-2.5">
                    <div className="w-9 h-9 rounded-full bg-japhub-gray-light" />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="h-3.5 bg-japhub-gray-light rounded w-24" />
                      <div className="h-2.5 bg-japhub-gray-light rounded w-36" />
                    </div>
                    <div className="h-5 bg-japhub-gray-light rounded w-10" />
                  </div>
                  <div className="h-1 bg-japhub-gray-light rounded-full mb-3" />
                  <div className="flex gap-4 pt-2.5 border-t border-japhub-gray-light">
                    <div className="h-3 bg-japhub-gray-light rounded w-16" />
                    <div className="h-3 bg-japhub-gray-light rounded w-16" />
                    <div className="h-3 bg-japhub-gray-light rounded w-16" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {error && (
            <div className="py-4 px-4 rounded-lg bg-error-50 text-error-700">{error}</div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 items-start">
            {!loading && filteredCobradores.map((collector) => {
              const percentage = collector.meta > 0 ? (collector.collected / collector.meta) * 100 : null;
              const pctClamped = percentage !== null ? Math.min(percentage, 100) : 0;
              const displayPct = percentage !== null
                ? (percentage > 200 ? '200%+' : `${percentage.toFixed(0)}%`)
                : (collector.collected > 0 ? 'Sem meta' : '—');
              const foco = collector.focoDia;
              const fmtCurrency = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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
                      <p className="text-sm text-japhub-gray-medium">
                        Última atualização: {collector.lastUpdate}
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-japhub-gray-medium">Meta de Cobrança</span>
                    <span className={`text-sm font-bold tabular-nums flex-shrink-0 ${percentage !== null && percentage >= 100 ? 'text-success-500' : 'text-japhub-black'}`}>
                      {displayPct}
                    </span>
                  </div>

                  <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden mb-1.5">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        percentage !== null && percentage >= 100 ? 'bg-success-500' : percentage !== null && percentage >= 70 ? 'bg-japhub-gray-dark' : 'bg-warning-500'
                      }`}
                      style={{ width: `${pctClamped}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-sm text-japhub-gray-medium mb-3">
                    <span>R$ {fmtCurrency(collector.collected)}</span>
                    <span>R$ {fmtCurrency(collector.meta)}</span>
                  </div>

                  <div className="flex items-center gap-4 pt-2.5 border-t border-japhub-gray-light text-sm">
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
        </>
      )}

      {activeTab === 'admin-dashboard' && (
        <div className="pb-6">
          <AdminCollectionDashboard />
        </div>
      )}

      {activeTab === 'admin-relatorios' && (
        <RelatorioPanel onBack={() => handleTabChange('cobradores')} hideInlineBack />
      )}

      {activeTab === 'admin-colaboradores' && (
        <div className="pb-6">
          <CollaboratorsPanel />
        </div>
      )}

      {activeTab === 'admin-regua' && (
        <CollectionRulerPanel onBack={() => handleTabChange('cobradores')} hideHeaderBack />
      )}

      {activeTab === 'solute-cobcloud' && (
        <SoluteCobCloudPanel onBack={() => handleTabChange('cobradores')} hideInlineBack />
      )}

      {activeTab === 'avisos' && (
        <NoticeBoard mode="admin" />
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

            <div className="px-5 py-3 border-t border-japhub-gray-medium/15 flex justify-end flex-shrink-0 rounded-b-xl">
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
      )}

      {showEPTModal && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowEPTModal(false)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark px-5 py-4 rounded-t-xl flex-shrink-0">
              <h2 className="text-base font-bold">EPT - Editar Para Todos</h2>
              <p className="text-japhub-gray-medium text-sm">Aplique configurações gerais para todos os cobradores</p>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
              <div>
                <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Foco do Dia</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-japhub-gray-medium mb-1">Tipo de Cobrança</label>
                    <input type="text" value={eptFocoDia.tipoCobranca} onChange={(e) => setEptFocoDia((f) => ({ ...f, tipoCobranca: e.target.value }))} placeholder="Ex: Proativa" className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                  </div>
                  <div>
                    <label className="block text-sm text-japhub-gray-medium mb-1">Meta de Ligações</label>
                    <input type="number" value={eptFocoDia.metaLigacoes} onChange={(e) => setEptFocoDia((f) => ({ ...f, metaLigacoes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                  </div>
                  <div>
                    <label className="block text-sm text-japhub-gray-medium mb-1">Revisitas Pendentes</label>
                    <input type="number" value={eptFocoDia.revisitasPendentes} onChange={(e) => setEptFocoDia((f) => ({ ...f, revisitasPendentes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                  </div>
                  <div>
                    <label className="block text-sm text-japhub-gray-medium mb-1">Acordos a Confirmar</label>
                    <input type="number" value={eptFocoDia.acordosConfirmar} onChange={(e) => setEptFocoDia((f) => ({ ...f, acordosConfirmar: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Agenda do Dia</h3>
                <div className="space-y-2">
                  {eptAgendaDia.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                      <input type="text" value={item.horario} onChange={(e) => updateEptAgendaSlot(idx, 'horario', applyDateMask(e.target.value))} placeholder="dd/mm/aaaa" inputMode="numeric" maxLength={10} className="h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                      <input type="text" value={item.atividade} onChange={(e) => updateEptAgendaSlot(idx, 'atividade', e.target.value)} placeholder="Atividade" className="h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                      <button type="button" onClick={() => removeEptAgendaSlot(idx)} className="p-1.5 text-error-600 hover:bg-error-50 rounded" title="Remover"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={addEptAgendaSlot} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-japhub-gray-medium/15 bg-white text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light">+ Adicionar horário</button>
                </div>
              </div>
              <div>
                <label className="block text-sm text-japhub-gray-medium mb-1">Pontos de Atenção / Gargalos</label>
                <textarea rows={3} value={eptPontosAtencao} onChange={(e) => setEptPontosAtencao(e.target.value)} placeholder="Descreva situações gerais..." className="w-full px-3 py-2 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
              </div>
              <div>
                <label className="block text-sm text-japhub-gray-medium mb-1">Ações para Amanhã</label>
                <textarea rows={3} value={eptAcoesAmanha} onChange={(e) => setEptAcoesAmanha(e.target.value)} placeholder="Planeje o foco do próximo dia..." className="w-full px-3 py-2 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
              </div>
              <div>
                <label className="block text-sm text-japhub-gray-medium mb-1">Meta Mensal (R$) — aplicada a todos</label>
                <input type="number" value={eptMeta} onChange={(e) => setEptMeta(Number(e.target.value) || 0)} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
              </div>
            </div>
            <div className="flex-shrink-0 border-t border-japhub-gray-medium/15 px-4 py-3 flex items-center justify-between gap-3 rounded-b-xl">
              <p className="text-sm text-japhub-gray-medium hidden sm:block">Revise e clique em <strong>Aplicar Para Todos</strong>.</p>
              <div className="flex gap-2 w-full sm:w-auto">
                <button type="button" onClick={applyEPT} className="flex-1 sm:flex-none px-4 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black text-sm font-medium flex items-center justify-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  Aplicar Para Todos
                </button>
                <button type="button" onClick={() => setShowEPTModal(false)} className="px-4 py-2 bg-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light/80 text-sm font-medium">Fechar</button>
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
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark px-5 py-4 rounded-t-xl flex-shrink-0">
              <h2 className="text-base font-bold">EPU - Editar Por Usuário</h2>
              <p className="text-japhub-gray-medium text-sm">
                {selectedCollector ? `Editando ${selectedCollector.name}` : 'Selecione um cobrador para editar'}
              </p>
            </div>
            <div className="p-4 overflow-y-auto flex-1 min-h-0">
              {!selectedCollector ? (
                <div className="space-y-1">
                  <p className="text-sm text-japhub-gray-medium mb-2">Selecione um cobrador:</p>
                  {collectors.map((collector) => (
                    <button
                      key={collector.id}
                      type="button"
                      onClick={() => openEPUForCollector(collector)}
                      className="w-full px-3 py-2.5 border border-japhub-gray-medium/15 rounded-lg hover:bg-japhub-gray-light hover:border-japhub-gray-medium/30 flex items-center gap-2.5 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                        {collector.avatar}
                      </div>
                      <span className="text-sm font-medium text-japhub-black">{collector.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Foco do Dia</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm text-japhub-gray-medium mb-1">Tipo de Cobrança</label>
                        <input type="text" value={epuFocoDia.tipoCobranca} onChange={(e) => setEpuFocoDia((f) => ({ ...f, tipoCobranca: e.target.value }))} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                      </div>
                      <div>
                        <label className="block text-sm text-japhub-gray-medium mb-1">Meta de Ligações</label>
                        <input type="number" value={epuFocoDia.metaLigacoes} onChange={(e) => setEpuFocoDia((f) => ({ ...f, metaLigacoes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                      </div>
                      <div>
                        <label className="block text-sm text-japhub-gray-medium mb-1">Revisitas Pendentes</label>
                        <input type="number" value={epuFocoDia.revisitasPendentes} onChange={(e) => setEpuFocoDia((f) => ({ ...f, revisitasPendentes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                      </div>
                      <div>
                        <label className="block text-sm text-japhub-gray-medium mb-1">Acordos a Confirmar</label>
                        <input type="number" value={epuFocoDia.acordosConfirmar} onChange={(e) => setEpuFocoDia((f) => ({ ...f, acordosConfirmar: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Agenda do Dia</h3>
                    <div className="space-y-2">
                      {epuAgendaDia.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                          <input type="text" value={item.horario} onChange={(e) => updateEpuAgendaSlot(idx, 'horario', applyDateMask(e.target.value))} placeholder="dd/mm/aaaa" inputMode="numeric" maxLength={10} className="h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                          <input type="text" value={item.atividade} onChange={(e) => updateEpuAgendaSlot(idx, 'atividade', e.target.value)} placeholder="Atividade" className="h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                          <button type="button" onClick={() => removeEpuAgendaSlot(idx)} className="p-1.5 text-error-600 hover:bg-error-50 rounded" title="Remover"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                      <button type="button" onClick={addEpuAgendaSlot} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-japhub-gray-medium/15 bg-white text-sm font-medium text-japhub-gray-dark hover:bg-japhub-gray-light">+ Adicionar horário</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-japhub-gray-medium mb-1">Pontos de Atenção / Gargalos</label>
                    <textarea rows={3} value={epuPontosAtencao} onChange={(e) => setEpuPontosAtencao(e.target.value)} className="w-full px-3 py-2 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
                  </div>
                  <div>
                    <label className="block text-sm text-japhub-gray-medium mb-1">Ações para Amanhã</label>
                    <textarea rows={3} value={epuAcoesAmanha} onChange={(e) => setEpuAcoesAmanha(e.target.value)} className="w-full px-3 py-2 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark resize-y" />
                  </div>
                  <div>
                    <label className="block text-sm text-japhub-gray-medium mb-1">Meta Mensal (R$)</label>
                    <input type="number" value={epuMeta} onChange={(e) => setEpuMeta(Number(e.target.value) || 0)} className="w-full h-9 px-3 text-sm border border-japhub-gray-medium/15 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-japhub-gray-dark" />
                  </div>
                </div>
              )}
              <div className="flex gap-2 mt-4">
                {selectedCollector && (
                  <button type="button" onClick={saveEPU} className="flex-1 px-4 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black text-sm font-medium flex items-center justify-center gap-1.5">
                    <CheckCircle className="w-4 h-4" />
                    Salvar Alterações
                  </button>
                )}
                <button type="button" onClick={() => { setShowEPUModal(false); setSelectedCollector(null); }} className="px-4 py-2 bg-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light/80 text-sm font-medium">
                  {selectedCollector ? 'Cancelar' : 'Fechar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
