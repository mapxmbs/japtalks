import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bell,
  Users,
  User,
  FileText,
  Scale,
  Target,
  Phone,
  Calendar,
  AlertTriangle,
  CheckSquare,
  CheckCircle,
  Trash2,
  Zap,
  LayoutDashboard,
} from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import { AdminCollectionDashboard } from './AdminCollectionDashboard';
import { CollaboratorsPanel } from './CollaboratorsPanel';
import { RelatorioPanel } from './RelatorioPanel';
import { NoticeBoard } from './NoticeBoard';
import { CollectionRulerPanel } from './CollectionRulerPanel';
import { SoluteIntegrationCard } from './SoluteIntegrationCard';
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
    lastUpdate: '—',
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

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getCobradoresResumo()
      .then((data) => {
        if (!cancelled) {
          setCollectors(data.map(resumoToCollectorData));
          setError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message || e?.message || 'Erro ao carregar cobradores');
          setCollectors([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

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
    for (const c of collectors) {
      try {
        await japreceiveApi.patchCobradorMeta(c.id, {
          metaValor: metaVal,
          notas: pontos || undefined,
          focoDia: foco,
          agendaDia: agenda,
          acoesAmanha: acoes || undefined,
        });
      } catch {
        // segue para próximo cobrador
      }
    }
    setShowEPTModal(false);
    setEptFocoDia({ tipoCobranca: '', metaLigacoes: 20, revisitasPendentes: 0, acordosConfirmar: 0 });
    setEptAgendaDia([]);
    setEptPontosAtencao('');
    setEptAcoesAmanha('');
    setEptMeta(0);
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

  if (collectionView === 'admin-relatorios') {
    return <RelatorioPanel onBack={clearAdminSubview} hideInlineBack />;
  }

  if (collectionView === 'admin-colaboradores') {
    return (
      <div className="px-6 sm:px-8 pb-8 pt-0">
        <CollaboratorsPanel />
      </div>
    );
  }

  if (collectionView === 'admin-regua') {
    return <CollectionRulerPanel onBack={clearAdminSubview} hideHeaderBack />;
  }

  if (collectionView === 'solute-cobcloud') {
    return <SoluteCobCloudPanel onBack={clearAdminSubview} hideInlineBack />;
  }

  if (collectionView === 'avisos') {
    return <NoticeBoard mode="admin" />;
  }

  if (collectionView === 'admin-dashboard') {
    return (
      <div className="px-6 sm:px-8 pb-8 pt-0">
        <AdminCollectionDashboard />
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-start gap-4">
          <div>
            <h2 className="text-3xl font-semibold text-japhub-black">Painel do Admin</h2>
            <p className="text-japhub-gray-medium mt-2">Gerencie as regras para cada cobrador</p>
          </div>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => openAdminSubview('avisos')}
            className="px-4 py-2.5 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black flex items-center gap-2 font-medium shadow-sm transition-colors"
          >
            <Bell className="w-5 h-5" />
            Avisos
          </button>
          <button
            type="button"
            onClick={() => setShowEPTModal(true)}
            className="px-4 py-2.5 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black flex items-center gap-2 font-medium shadow-sm transition-colors"
          >
            <Users className="w-5 h-5" />
            EPT - Editar Para Todos
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCollector(null);
              setShowEPUModal(true);
            }}
            className="px-4 py-2.5 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black flex items-center gap-2 font-medium shadow-sm transition-colors"
          >
            <User className="w-5 h-5" />
            EPU - Editar Por Usuário
          </button>
        </div>
      </div>

      {/* Grid de cobradores - 4 cards (items-start evita que o card colapsado estique quando o vizinho expande) */}
      {loading && (
        <div className="py-12 text-center text-japhub-gray-medium">Carregando cobradores...</div>
      )}
      {error && (
        <div className="py-4 px-4 rounded-lg bg-error-50 text-error-700 mb-6">{error}</div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 items-start">
        {!loading && collectors.map((collector) => {
          const percentage = collector.meta > 0 ? (collector.collected / collector.meta) * 100 : 0;
          const isExpanded = false;
          return (
            <div
              key={collector.id}
              className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-lg flex-shrink-0">
                    {collector.avatar}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg text-japhub-black">{collector.name}</h3>
                    <p className="text-sm text-japhub-gray-medium">Última atualização: {collector.lastUpdate}</p>
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-japhub-gray-medium">Meta de Cobrança</span>
                  <span className="text-sm font-semibold text-japhub-black">{percentage.toFixed(0)}%</span>
                </div>
                <div className="h-2 bg-japhub-gray-light rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      percentage >= 100 ? 'bg-success-500' : percentage >= 70 ? 'bg-info-500' : 'bg-warning-500'
                    }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-xs text-japhub-gray-medium">R$ {collector.collected.toLocaleString('pt-BR')}</span>
                  <span className="text-xs text-japhub-gray-medium">R$ {collector.meta.toLocaleString('pt-BR')}</span>
                </div>
              </div>

              <div className="flex gap-2 mb-2">
                <button
                  type="button"
                  onClick={() => viewCollectorDetails(collector)}
                  className="flex-1 py-2 bg-japhub-gray-light hover:bg-japhub-black hover:text-white rounded-lg flex items-center justify-center gap-2 text-japhub-gray-medium font-medium transition-colors text-sm"
                >
                  <CheckSquare className="w-4 h-4" />
                  Ver Detalhes
                </button>
              </div>

              {isExpanded && (
                <div className="mt-4 space-y-4 pt-4 border-t border-japhub-gray-light">
                  <div className="bg-success-50 rounded-lg p-3 border border-success-200">
                    <h4 className="font-semibold text-sm text-success-900 mb-2 flex items-center gap-2">
                      <Target className="w-4 h-4" />
                      Foco do Dia
                    </h4>
                    <div className="space-y-1 text-xs text-success-800">
                      <div className="flex items-center gap-2">
                        <CheckSquare className="w-3 h-3" />
                        <span>Tipo de cobrança: <strong>{collector.focoDia.tipoCobranca}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3 h-3" />
                        <span>Meta de ligações: <strong>{collector.focoDia.metaLigacoes} clientes</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Revisitas pendentes: <strong>{collector.focoDia.revisitasPendentes}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span>Acordos a confirmar: <strong>{collector.focoDia.acordosConfirmar}</strong></span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-japhub-black mb-2 flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      Agenda do Dia
                    </h4>
                    <div className="text-xs text-japhub-gray-medium space-y-1">
                      {collector.agendaDia.map((item, idx) => (
                        <div key={idx} className="flex gap-2">
                          <span className="font-medium text-info-600">{item.horario}</span>
                          <span>→ {item.atividade}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-warning-50 rounded-lg p-3 border border-warning-200">
                    <h4 className="font-semibold text-sm text-warning-900 mb-1 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4" />
                      Pontos de Atenção / Gargalos
                    </h4>
                    <p className="text-xs text-warning-800">{collector.pontosAtencao}</p>
                  </div>
                  <div className="bg-neutral-50 rounded-lg p-3 border border-neutral-200">
                    <h4 className="font-semibold text-sm text-neutral-900 mb-1">Ações para Amanhã</h4>
                    <p className="text-xs text-neutral-800">{collector.acoesAmanha}</p>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Integração assessoria — faixa única acima dos 4 atalhos (não entra na grelha 4 colunas) */}
      <div className="mb-6">
        <SoluteIntegrationCard onOpenPanel={() => openAdminSubview('solute-cobcloud')} />
      </div>

      {/* Cartões: Dashboard, Relatórios, Colaboradores e Fila do Cobrador (admin-regua) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <button
          type="button"
          onClick={() => openAdminSubview('admin-dashboard')}
          className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <LayoutDashboard className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Dashboard</h3>
          <p className="text-japhub-gray-medium text-sm">
            Visão geral do sistema de cobrança e desempenho da equipe.
          </p>
        </button>

        <button
          type="button"
          onClick={() => openAdminSubview('admin-relatorios')}
          className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Relatórios</h3>
          <p className="text-japhub-gray-medium text-sm">
            Visualize relatórios detalhados de cobranças e desempenho da equipe.
          </p>
        </button>

        <button
          type="button"
          onClick={() => openAdminSubview('admin-colaboradores')}
          className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Colaboradores</h3>
          <p className="text-japhub-gray-medium text-sm">
            Gerencie todos os colaboradores e suas permissões no sistema.
          </p>
        </button>

        <button
          type="button"
          onClick={() => openAdminSubview('admin-regua')}
          className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 text-center hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer group shadow-sm"
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <Scale className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Fila do Cobrador</h3>
          <p className="text-japhub-gray-medium text-sm">
            Visão administrativa: fila operacional, régua automática e títulos por cliente.
          </p>
        </button>
      </div>

      {/* Modal Visualização Detalhada das Atividades */}
      {showViewModal && viewedCollector && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => { setShowViewModal(false); setViewedCollector(null); }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-japhub-gray-dark text-white px-5 py-4 rounded-t-xl flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                  {viewedCollector.avatar}
                </div>
                <div>
                  <h2 className="text-base font-bold">{viewedCollector.name}</h2>
                  <p className="text-white/70 text-xs">Visualização Detalhada das Atividades</p>
                </div>
              </div>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
              {/* Foco do Dia — container único com divisores internos */}
              <div>
                <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5" />
                  Foco do Dia
                </h3>
                <div className="rounded-lg border border-gray-200 overflow-hidden">
                  <div className="grid grid-cols-2">
                    <div className="p-3 border-r border-b border-gray-200">
                      <div className="text-[11px] text-japhub-gray-medium">Tipo de Cobrança</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.tipoCobranca || '—'}</div>
                    </div>
                    <div className="p-3 border-b border-gray-200">
                      <div className="text-[11px] text-japhub-gray-medium">Meta de Ligações</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.metaLigacoes} clientes</div>
                    </div>
                    <div className="p-3 border-r border-gray-200">
                      <div className="text-[11px] text-japhub-gray-medium">Revisitas Pendentes</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.revisitasPendentes}</div>
                    </div>
                    <div className="p-3">
                      <div className="text-[11px] text-japhub-gray-medium">Acordos a Confirmar</div>
                      <div className="text-sm font-semibold text-japhub-black mt-0.5">{viewedCollector.focoDia.acordosConfirmar}</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Agenda do Dia */}
              <div>
                <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Agenda do Dia
                </h3>
                {viewedCollector.agendaDia.length === 0 ? (
                  <p className="text-xs text-japhub-gray-medium py-1">Nenhum item na agenda.</p>
                ) : (
                  <div className="rounded-lg border border-gray-200 overflow-hidden divide-y divide-gray-200">
                    {viewedCollector.agendaDia.map((item, idx) => (
                      <div key={idx} className="px-3 py-2 flex items-center gap-2">
                        <span className="bg-japhub-gray-dark text-white px-2 py-0.5 rounded text-xs font-medium min-w-[90px] text-center">
                          {item.horario}
                        </span>
                        <span className="text-sm text-japhub-black">{item.atividade}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Pontos de Atenção + Ações — agrupados em container único */}
              <div className="rounded-lg border border-gray-200 overflow-hidden divide-y divide-gray-200">
                <div className="p-3">
                  <div className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wide flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-3 h-3" />
                    Pontos de Atenção / Gargalos
                  </div>
                  <p className="text-sm text-japhub-black">{viewedCollector.pontosAtencao || '—'}</p>
                </div>
                <div className="p-3">
                  <div className="text-[11px] font-semibold text-japhub-gray-medium uppercase tracking-wide flex items-center gap-1.5 mb-1">
                    <Zap className="w-3 h-3" />
                    Ações para Amanhã
                  </div>
                  <p className="text-sm text-japhub-black">{viewedCollector.acoesAmanha || '—'}</p>
                </div>
              </div>

              {/* Meta de Cobrança */}
              <div className="rounded-lg border border-gray-200 p-4">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide">Meta de Cobrança</h3>
                  <span className="text-lg font-bold text-japhub-black">
                    {viewedCollector.meta > 0 ? ((viewedCollector.collected / viewedCollector.meta) * 100).toFixed(0) : 0}%
                  </span>
                </div>
                <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden mb-2">
                  <div
                    className="h-full bg-japhub-gray-dark rounded-full transition-all"
                    style={{ width: `${viewedCollector.meta > 0 ? Math.min((viewedCollector.collected / viewedCollector.meta) * 100, 100) : 0}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs text-japhub-gray-medium">
                  <span>R$ {viewedCollector.collected.toLocaleString('pt-BR')}</span>
                  <span>R$ {viewedCollector.meta.toLocaleString('pt-BR')}</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 border-t border-gray-200 flex justify-end flex-shrink-0 rounded-b-xl">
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

      {/* Modal EPT - Editar Para Todos */}
      {showEPTModal && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setShowEPTModal(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-japhub-gray-dark text-white px-5 py-4 rounded-t-xl flex-shrink-0">
              <h2 className="text-base font-bold">EPT - Editar Para Todos</h2>
              <p className="text-white/70 text-xs">Aplique configurações gerais para todos os cobradores</p>
            </div>
            <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
              <div>
                <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Foco do Dia</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-japhub-gray-medium mb-1">Tipo de Cobrança</label>
                    <input type="text" value={eptFocoDia.tipoCobranca} onChange={(e) => setEptFocoDia((f) => ({ ...f, tipoCobranca: e.target.value }))} placeholder="Ex: Proativa" className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                  </div>
                  <div>
                    <label className="block text-xs text-japhub-gray-medium mb-1">Meta de Ligações</label>
                    <input type="number" value={eptFocoDia.metaLigacoes} onChange={(e) => setEptFocoDia((f) => ({ ...f, metaLigacoes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                  </div>
                  <div>
                    <label className="block text-xs text-japhub-gray-medium mb-1">Revisitas Pendentes</label>
                    <input type="number" value={eptFocoDia.revisitasPendentes} onChange={(e) => setEptFocoDia((f) => ({ ...f, revisitasPendentes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                  </div>
                  <div>
                    <label className="block text-xs text-japhub-gray-medium mb-1">Acordos a Confirmar</label>
                    <input type="number" value={eptFocoDia.acordosConfirmar} onChange={(e) => setEptFocoDia((f) => ({ ...f, acordosConfirmar: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Agenda do Dia</h3>
                <div className="space-y-2">
                  {eptAgendaDia.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                      <input type="text" value={item.horario} onChange={(e) => updateEptAgendaSlot(idx, 'horario', applyDateMask(e.target.value))} placeholder="dd/mm/aaaa" inputMode="numeric" maxLength={10} className="h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                      <input type="text" value={item.atividade} onChange={(e) => updateEptAgendaSlot(idx, 'atividade', e.target.value)} placeholder="Atividade" className="h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                      <button type="button" onClick={() => removeEptAgendaSlot(idx)} className="p-1.5 text-error-600 hover:bg-error-50 rounded" title="Remover"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  ))}
                  <button type="button" onClick={addEptAgendaSlot} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-gray-200 bg-white text-xs font-medium text-japhub-gray-dark hover:bg-japhub-gray-light">+ Adicionar horário</button>
                </div>
              </div>
              <div>
                <label className="block text-xs text-japhub-gray-medium mb-1">Pontos de Atenção / Gargalos</label>
                <textarea rows={3} value={eptPontosAtencao} onChange={(e) => setEptPontosAtencao(e.target.value)} placeholder="Descreva situações gerais..." className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark resize-y" />
              </div>
              <div>
                <label className="block text-xs text-japhub-gray-medium mb-1">Ações para Amanhã</label>
                <textarea rows={3} value={eptAcoesAmanha} onChange={(e) => setEptAcoesAmanha(e.target.value)} placeholder="Planeje o foco do próximo dia..." className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark resize-y" />
              </div>
              <div>
                <label className="block text-xs text-japhub-gray-medium mb-1">Meta Mensal (R$) — aplicada a todos</label>
                <input type="number" value={eptMeta} onChange={(e) => setEptMeta(Number(e.target.value) || 0)} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
              </div>
            </div>
            <div className="flex-shrink-0 border-t border-gray-200 px-4 py-3 flex items-center justify-between gap-3 rounded-b-xl">
              <p className="text-[11px] text-japhub-gray-medium hidden sm:block">Revise e clique em <strong>Aplicar Para Todos</strong>.</p>
              <div className="flex gap-2 w-full sm:w-auto">
                <button type="button" onClick={applyEPT} className="flex-1 sm:flex-none px-4 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black text-sm font-medium flex items-center justify-center gap-1.5">
                  <CheckCircle className="w-4 h-4" />
                  Aplicar Para Todos
                </button>
                <button type="button" onClick={() => setShowEPTModal(false)} className="px-4 py-2 bg-gray-100 text-japhub-gray-medium rounded-lg hover:bg-gray-200 text-sm font-medium">Fechar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal EPU - Editar Por Usuário */}
      {showEPUModal && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => { setShowEPUModal(false); setSelectedCollector(null); }}
        >
          <div
            className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-japhub-gray-dark text-white px-5 py-4 rounded-t-xl flex-shrink-0">
              <h2 className="text-base font-bold">EPU - Editar Por Usuário</h2>
              <p className="text-white/70 text-xs">
                {selectedCollector ? `Editando ${selectedCollector.name}` : 'Selecione um cobrador para editar'}
              </p>
            </div>
            <div className="p-4 overflow-y-auto flex-1 min-h-0">
              {!selectedCollector ? (
                <div className="space-y-1">
                  <p className="text-xs text-japhub-gray-medium mb-2">Selecione um cobrador:</p>
                  {collectors.map((collector) => (
                    <button
                      key={collector.id}
                      type="button"
                      onClick={() => openEPUForCollector(collector)}
                      className="w-full px-3 py-2.5 border border-gray-200 rounded-lg hover:bg-japhub-gray-light hover:border-japhub-gray-medium flex items-center gap-2.5 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                        {collector.avatar}
                      </div>
                      <span className="text-sm font-medium text-japhub-black">{collector.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Foco do Dia</h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-japhub-gray-medium mb-1">Tipo de Cobrança</label>
                        <input type="text" value={epuFocoDia.tipoCobranca} onChange={(e) => setEpuFocoDia((f) => ({ ...f, tipoCobranca: e.target.value }))} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                      </div>
                      <div>
                        <label className="block text-xs text-japhub-gray-medium mb-1">Meta de Ligações</label>
                        <input type="number" value={epuFocoDia.metaLigacoes} onChange={(e) => setEpuFocoDia((f) => ({ ...f, metaLigacoes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                      </div>
                      <div>
                        <label className="block text-xs text-japhub-gray-medium mb-1">Revisitas Pendentes</label>
                        <input type="number" value={epuFocoDia.revisitasPendentes} onChange={(e) => setEpuFocoDia((f) => ({ ...f, revisitasPendentes: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                      </div>
                      <div>
                        <label className="block text-xs text-japhub-gray-medium mb-1">Acordos a Confirmar</label>
                        <input type="number" value={epuFocoDia.acordosConfirmar} onChange={(e) => setEpuFocoDia((f) => ({ ...f, acordosConfirmar: Number(e.target.value) || 0 }))} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-japhub-gray-medium uppercase tracking-wide mb-2">Agenda do Dia</h3>
                    <div className="space-y-2">
                      {epuAgendaDia.map((item, idx) => (
                        <div key={idx} className="grid grid-cols-[1fr_2fr_auto] gap-2 items-center">
                          <input type="text" value={item.horario} onChange={(e) => updateEpuAgendaSlot(idx, 'horario', applyDateMask(e.target.value))} placeholder="dd/mm/aaaa" inputMode="numeric" maxLength={10} className="h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                          <input type="text" value={item.atividade} onChange={(e) => updateEpuAgendaSlot(idx, 'atividade', e.target.value)} placeholder="Atividade" className="h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
                          <button type="button" onClick={() => removeEpuAgendaSlot(idx)} className="p-1.5 text-error-600 hover:bg-error-50 rounded" title="Remover"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      ))}
                      <button type="button" onClick={addEpuAgendaSlot} className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-gray-200 bg-white text-xs font-medium text-japhub-gray-dark hover:bg-japhub-gray-light">+ Adicionar horário</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-japhub-gray-medium mb-1">Pontos de Atenção / Gargalos</label>
                    <textarea rows={3} value={epuPontosAtencao} onChange={(e) => setEpuPontosAtencao(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark resize-y" />
                  </div>
                  <div>
                    <label className="block text-xs text-japhub-gray-medium mb-1">Ações para Amanhã</label>
                    <textarea rows={3} value={epuAcoesAmanha} onChange={(e) => setEpuAcoesAmanha(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark resize-y" />
                  </div>
                  <div>
                    <label className="block text-xs text-japhub-gray-medium mb-1">Meta Mensal (R$)</label>
                    <input type="number" value={epuMeta} onChange={(e) => setEpuMeta(Number(e.target.value) || 0)} className="w-full h-9 px-3 text-sm border border-gray-200 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/20 focus-visible:border-japhub-gray-dark" />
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
                <button type="button" onClick={() => { setShowEPUModal(false); setSelectedCollector(null); }} className="px-4 py-2 bg-gray-100 text-japhub-gray-medium rounded-lg hover:bg-gray-200 text-sm font-medium">
                  {selectedCollector ? 'Cancelar' : 'Fechar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
