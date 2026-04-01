import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Bell, Eye, Users, FileText, Target, AlertTriangle, Clock, StickyNote, LayoutDashboard, Calendar, ListTodo } from 'lucide-react';
import { PageToolbar, type PageToolbarFilterOption } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { LoadingView } from '../../../components/ui/LoadingView';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorDetalhe } from '../../../services/japreceive/types';
import { CollectorQueue } from './CollectorQueue';
import { UserDashboard } from './UserDashboard';
import { RelatorioPanel } from './RelatorioPanel';
import { MetasPanel } from './MetasPanel';
import { NotasPanel } from './NotasPanel';
import { NoticeBoard } from './NoticeBoard';

interface UserCollectionPanelProps {
  /** Quando preenchido, indica que o admin está visualizando a tela deste cobrador (view as). */
  viewingUserId?: string;
}

export function UserCollectionPanel({ viewingUserId }: UserCollectionPanelProps) {
  const location = useLocation();
  /** Na landing o voltar fica só no topo; em `.../japreceive/user/:id` (ver como cobrador) mantém seta no painel. */
  const hideSubpanelInlineBack = !location.pathname.includes('/japreceive/user/');

  const [searchParams, setSearchParams] = useSearchParams();
  const collectionView = searchParams.get('collectionView');

  const openCollectionSubview = useCallback(
    (view: string) => {
      const next = new URLSearchParams(searchParams);
      next.set('collectionView', view);
      if (!next.get('section')) next.set('section', 'collection');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const clearCollectionSubview = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    next.delete('collectionView');
    setSearchParams(next);
  }, [searchParams, setSearchParams]);

  const [cobradorDetalhe, setCobradorDetalhe] = useState<CobradorDetalhe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showNoticeBoard, setShowNoticeBoard] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let cancelled = false;
    const fetchDetalhe = viewingUserId
      ? japreceiveApi.getCobradorDetalhe(viewingUserId)
      : japreceiveApi.getCobradorMeDetalhe();
    fetchDetalhe
      .then((data) => {
        if (!cancelled) {
          setCobradorDetalhe(data ?? null);
          setError(data ? null : 'Cobrador não encontrado');
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e?.response?.data?.message || e?.message || 'Erro ao carregar dados do cobrador');
          setCobradorDetalhe(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [viewingUserId]);

  const percentage = cobradorDetalhe && cobradorDetalhe.meta > 0
    ? (cobradorDetalhe.collected / cobradorDetalhe.meta) * 100
    : 0;

  type UserTabId = 'painel' | 'dashboard' | 'relatorios' | 'metas' | 'notas' | 'fila';
  const activeTab: UserTabId = (collectionView as UserTabId) || 'painel';

  const userFilters: PageToolbarFilterOption[] = useMemo(() => [
    { id: 'painel', label: 'Painel', icon: Eye },
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'relatorios', label: 'Relatórios', icon: FileText },
    { id: 'metas', label: 'Metas', icon: Target },
    { id: 'notas', label: 'Notas', icon: StickyNote },
    { id: 'fila', label: 'Fila do Cobrador', icon: Users },
  ], []);

  const handleTabChange = useCallback((tabId: string) => {
    if (tabId === 'painel') {
      clearCollectionSubview();
    } else {
      openCollectionSubview(tabId);
    }
  }, [clearCollectionSubview, openCollectionSubview]);

  if (collectionView === 'fila') {
    return <CollectorQueue onBack={clearCollectionSubview} compactTop={!location.pathname.includes('/japreceive/user/')} />;
  }

  if (loading) {
    return (
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={userFilters}
            activeFilter={activeTab}
            onFilterChange={handleTabChange}
            searchPlaceholder="Buscar..."
            searchValue={search}
            onSearchChange={setSearch}
          />
        }
      >
        <LoadingView inline />
      </JappayPageScaffold>
    );
  }

  if (error || !cobradorDetalhe) {
    return (
      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={userFilters}
            activeFilter={activeTab}
            onFilterChange={handleTabChange}
            searchPlaceholder="Buscar..."
            searchValue={search}
            onSearchChange={setSearch}
          />
        }
      >
        <div className="py-4 px-4 rounded-lg bg-error-50 text-error-700">{error ?? 'Cobrador não encontrado'}</div>
      </JappayPageScaffold>
    );
  }

  const avisosAction = (
    <button
      type="button"
      onClick={() => setShowNoticeBoard(true)}
      className="px-3 py-2 h-10 rounded-lg border border-japhub-gray-dark bg-japhub-gray-dark text-sm font-medium text-white hover:bg-japhub-black hover:border-japhub-black flex items-center gap-1.5 transition-colors"
    >
      <Bell className="w-4 h-4 shrink-0" strokeWidth={2} />
      Avisos
    </button>
  );

  return (
    <>
      {showNoticeBoard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowNoticeBoard(false)}
            aria-hidden
          />
          <div
            className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-xl bg-white flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto flex-1 scrollbar-aviso-card">
              <NoticeBoard mode="user" onClose={() => setShowNoticeBoard(false)} />
            </div>
          </div>
        </div>
      )}

      <JappayPageScaffold
        toolbar={
          <PageToolbar
            filters={userFilters}
            activeFilter={activeTab}
            onFilterChange={handleTabChange}
            searchPlaceholder="Buscar..."
            searchValue={search}
            onSearchChange={setSearch}
            rightActions={avisosAction}
          />
        }
      >
        {activeTab === 'painel' && (
          <>
            <div className="rounded-xl border border-japhub-gray-medium/15 bg-white p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-xl shrink-0">
                    {cobradorDetalhe.avatar}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-xl text-japhub-black truncate">{cobradorDetalhe.name}</h3>
                    <p className="text-sm text-japhub-gray-medium">Meta do mês: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')} · Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRulesModal(true)}
                  className="px-3 py-2 h-10 rounded-lg border border-japhub-gray-dark bg-japhub-gray-dark text-sm font-medium text-white hover:bg-japhub-black hover:border-japhub-black flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <Eye className="w-4 h-4 shrink-0" strokeWidth={2} />
                  Visualizar Tudo
                </button>
              </div>

              <div className="mb-4 rounded-lg border border-japhub-gray-medium/15 p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-japhub-gray-medium">Meta de Cobrança Mensal</span>
                  <span className="text-base font-bold text-japhub-black">{percentage.toFixed(0)}%</span>
                </div>
                <div className="h-2.5 bg-japhub-gray-light rounded-full overflow-hidden">
                  <div
                    className="h-full bg-japhub-gray-dark transition-all duration-500"
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between mt-1.5 text-sm text-japhub-gray-medium">
                  <span>Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</span>
                  <span>Meta: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')}</span>
                </div>
              </div>

              {(cobradorDetalhe.focoDia && (cobradorDetalhe.focoDia.tipoCobranca || cobradorDetalhe.focoDia.metaLigacoes != null || cobradorDetalhe.focoDia.revisitasPendentes != null || cobradorDetalhe.focoDia.acordosConfirmar != null)) && (
                <div className="rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light p-3">
                  <h4 className="font-semibold text-sm text-japhub-black mb-2 flex items-center gap-2">
                    <Target className="w-4 h-4 text-japhub-gray-medium" />
                    Foco do Dia
                  </h4>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-japhub-gray-medium">
                    <span>Tipo de cobrança: {cobradorDetalhe.focoDia.tipoCobranca || '—'}</span>
                    <span>Meta de ligações: {cobradorDetalhe.focoDia.metaLigacoes ?? 0} clientes</span>
                    <span>Revisitas pendentes: {cobradorDetalhe.focoDia.revisitasPendentes ?? 0}</span>
                    <span>Acordos a confirmar: {cobradorDetalhe.focoDia.acordosConfirmar ?? 0}</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'dashboard' && (
          <UserDashboard />
        )}

        {activeTab === 'relatorios' && (
          <RelatorioPanel
            onBack={() => handleTabChange('painel')}
            variant="user"
            hideInlineBack={hideSubpanelInlineBack}
          />
        )}

        {activeTab === 'metas' && (
          <MetasPanel onBack={() => handleTabChange('painel')} hideInlineBack={hideSubpanelInlineBack} />
        )}

        {activeTab === 'notas' && (
          <NotasPanel onBack={() => handleTabChange('painel')} hideInlineBack={hideSubpanelInlineBack} />
        )}

        {showRulesModal && (
          <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowRulesModal(false)}>
            <div className="bg-white rounded-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
              <div className="bg-white border-b border-japhub-gray-medium/15 text-japhub-gray-dark p-6 rounded-t-xl sticky top-0 z-10">
                <div className="flex items-center gap-4 mb-3">
                  <div className="w-16 h-16 rounded-full bg-japhub-gray-dark ring-1 ring-japhub-gray-medium/15 flex items-center justify-center text-white font-semibold text-xl">
                    {cobradorDetalhe.avatar}
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold tracking-tight">{cobradorDetalhe.name}</h2>
                    <p className="text-japhub-gray-medium mt-1 text-base">Meta: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')} · Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')} ({cobradorDetalhe.performance}%)</p>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-6">
                <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-medium/15 p-6">
                  <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                    <Target className="w-6 h-6 text-japhub-gray-dark" />
                    Desempenho do mês
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-white rounded-lg p-4 border border-japhub-gray-medium/15 border-l-[3px] border-l-japhub-gray-dark">
                      <p className="text-sm text-japhub-gray-medium mb-1 uppercase tracking-wide">Meta</p>
                      <p className="font-semibold text-japhub-gray-dark">R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')}</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 border border-japhub-gray-medium/15 border-l-[3px] border-l-japhub-gray-dark">
                      <p className="text-sm text-japhub-gray-medium mb-1 uppercase tracking-wide">Arrecadado</p>
                      <p className="font-semibold text-japhub-gray-dark">R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 border border-japhub-gray-medium/15 border-l-[3px] border-l-japhub-gray-dark">
                      <p className="text-sm text-japhub-gray-medium mb-1 uppercase tracking-wide">Performance</p>
                      <p className="font-semibold text-japhub-gray-dark">{cobradorDetalhe.performance}%</p>
                    </div>
                    <div className="bg-white rounded-lg p-4 border border-japhub-gray-medium/15 border-l-[3px] border-l-japhub-gray-dark">
                      <p className="text-sm text-japhub-gray-medium mb-1 uppercase tracking-wide">Títulos pendentes</p>
                      <p className="font-semibold text-japhub-gray-dark">{cobradorDetalhe.pendingTitles}</p>
                    </div>
                  </div>
                </div>

                {(cobradorDetalhe.focoDia && (cobradorDetalhe.focoDia.tipoCobranca || cobradorDetalhe.focoDia.metaLigacoes != null || cobradorDetalhe.focoDia.revisitasPendentes != null || cobradorDetalhe.focoDia.acordosConfirmar != null)) && (
                  <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-medium/15 p-6">
                    <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                      <Target className="w-6 h-6 text-japhub-gray-dark" />
                      Foco do Dia
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-japhub-gray-medium">
                      <div><span className="text-japhub-gray-medium">Tipo de cobrança:</span> {cobradorDetalhe.focoDia.tipoCobranca || '—'}</div>
                      <div><span className="text-japhub-gray-medium">Meta de ligações:</span> {cobradorDetalhe.focoDia.metaLigacoes ?? 0} clientes</div>
                      <div><span className="text-japhub-gray-medium">Revisitas pendentes:</span> {cobradorDetalhe.focoDia.revisitasPendentes ?? 0}</div>
                      <div><span className="text-japhub-gray-medium">Acordos a confirmar:</span> {cobradorDetalhe.focoDia.acordosConfirmar ?? 0}</div>
                    </div>
                  </div>
                )}

                <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-medium/15 p-6">
                  <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-6 h-6 text-japhub-gray-dark" />
                    Pontos de Atenção / Notas
                  </h3>
                  <div className="bg-white rounded-lg p-4 border border-japhub-gray-medium/15">
                    <p className="text-japhub-gray-dark leading-relaxed">{cobradorDetalhe.notes || '—'}</p>
                  </div>
                </div>

                {Array.isArray(cobradorDetalhe.agendaDia) && cobradorDetalhe.agendaDia.length > 0 && (
                  <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-medium/15 p-6">
                    <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                      <Calendar className="w-6 h-6 text-japhub-gray-dark" />
                      Agenda do Dia
                    </h3>
                    <ul className="space-y-2">
                      {cobradorDetalhe.agendaDia.map((item, idx) => (
                        <li key={idx} className="flex gap-3 bg-white rounded-lg p-3 border border-japhub-gray-medium/15 items-center">
                          <span className="font-semibold shrink-0 text-japhub-gray-dark text-sm tabular-nums min-w-[8.5rem]">{item.horario || '—'}</span>
                          <span className="text-japhub-gray-medium">{item.atividade || '—'}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {cobradorDetalhe.acoesAmanha != null && cobradorDetalhe.acoesAmanha.trim() !== '' && (
                  <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-medium/15 p-6">
                    <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                      <ListTodo className="w-6 h-6 text-japhub-gray-dark" />
                      Ações para Amanhã
                    </h3>
                    <div className="bg-white rounded-lg p-4 border border-japhub-gray-medium/15">
                      <p className="text-japhub-gray-dark whitespace-pre-wrap leading-relaxed">{cobradorDetalhe.acoesAmanha}</p>
                    </div>
                  </div>
                )}

                <div className="bg-japhub-gray-light border border-japhub-gray-medium/15 rounded-lg p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-japhub-gray-medium">
                      <Clock className="w-4 h-4 inline mr-2" />
                      Nível: {cobradorDetalhe.performanceLevel} · Taxa sucesso: {cobradorDetalhe.successRate}%
                    </span>
                    <button type="button" onClick={() => setShowRulesModal(false)} className="px-6 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black font-semibold transition-colors">
                      Fechar
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </JappayPageScaffold>
    </>
  );
}
