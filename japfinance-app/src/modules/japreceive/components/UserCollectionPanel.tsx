import { useState, useEffect, useCallback } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Bell, Eye, Users, FileText, Target, AlertTriangle, Clock, StickyNote, LayoutDashboard, Calendar, ListTodo } from 'lucide-react';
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

  if (collectionView === 'fila') {
    return <CollectorQueue onBack={clearCollectionSubview} compactTop={!location.pathname.includes('/japreceive/user/')} />;
  }
  if (collectionView === 'relatorios') {
    return (
      <RelatorioPanel
        onBack={clearCollectionSubview}
        variant="user"
        hideInlineBack={hideSubpanelInlineBack}
      />
    );
  }
  if (collectionView === 'metas') {
    return <MetasPanel onBack={clearCollectionSubview} hideInlineBack={hideSubpanelInlineBack} />;
  }
  if (collectionView === 'notas') {
    return <NotasPanel onBack={clearCollectionSubview} hideInlineBack={hideSubpanelInlineBack} />;
  }
  if (collectionView === 'dashboard') {
    return (
      <div className="px-6 sm:px-8 pb-8 pt-0">
        <UserDashboard />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 flex items-start gap-4">
          <h2 className="text-3xl font-semibold text-japhub-black">
            {viewingUserId ? 'Regras de Cobrança do Cobrador' : 'Painel do Usuário'}
          </h2>
        </div>
        <div className="py-12 text-center text-japhub-gray-medium">Carregando...</div>
      </div>
    );
  }

  if (error || !cobradorDetalhe) {
    return (
      <div className="p-8">
        <div className="mb-8 flex items-start gap-4">
          <h2 className="text-3xl font-semibold text-japhub-black">
            {viewingUserId ? 'Regras de Cobrança do Cobrador' : 'Painel do Usuário'}
          </h2>
        </div>
        <div className="py-4 px-4 rounded-lg bg-error-50 text-error-700">{error ?? 'Cobrador não encontrado'}</div>
      </div>
    );
  }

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
            className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-xl bg-white shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto flex-1 scrollbar-aviso-card">
              <NoticeBoard mode="user" onClose={() => setShowNoticeBoard(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="p-8">
        <div className="mb-8 flex items-start gap-4">
          <div>
            {viewingUserId && (
              <p className="text-sm text-japhub-gray-medium mb-1">Visualizando cobrador (modo administrador)</p>
            )}
            <h2 className="text-3xl font-semibold text-japhub-black">
              {viewingUserId ? 'Regras de Cobrança do Cobrador' : 'Painel do Usuário'}
            </h2>
            <p className="text-japhub-gray-medium mt-2">
              {viewingUserId ? 'Metas e atividades atribuídas ao cobrador' : 'Suas metas e atividades atribuídas pelo administrador'}
            </p>
          </div>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          {/* Template inicial: só resumo, meta e foco do dia. Resto em "Visualizar Tudo". */}
          <div className="bg-white rounded-xl border border-japhub-gray-light p-6 shadow-sm">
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
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowNoticeBoard(true)}
                  className="px-3 py-2 h-10 rounded-lg border border-japhub-gray-dark bg-japhub-gray-dark text-sm font-medium text-white hover:bg-japhub-black hover:border-japhub-black flex items-center gap-1.5 transition-colors [&_svg]:text-white shadow-sm"
                >
                  <Bell className="w-4 h-4 shrink-0 text-white" strokeWidth={2} />
                  Avisos
                </button>
                <button
                  type="button"
                  onClick={() => setShowRulesModal(true)}
                  className="px-3 py-2 h-10 rounded-lg border border-japhub-gray-dark bg-japhub-gray-dark text-sm font-medium text-white hover:bg-japhub-black hover:border-japhub-black flex items-center gap-1.5 transition-colors [&_svg]:text-white shadow-sm"
                >
                  <Eye className="w-4 h-4 shrink-0 text-white" strokeWidth={2} />
                  Visualizar Tudo
                </button>
              </div>
            </div>

            <div className="mb-4 bg-white rounded-lg p-4 shadow-sm">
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
              <div className="flex justify-between mt-1.5 text-xs text-japhub-gray-medium">
                <span>Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</span>
                <span>Meta: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')}</span>
              </div>
            </div>

            {(cobradorDetalhe.focoDia && (cobradorDetalhe.focoDia.tipoCobranca || cobradorDetalhe.focoDia.metaLigacoes != null || cobradorDetalhe.focoDia.revisitasPendentes != null || cobradorDetalhe.focoDia.acordosConfirmar != null)) && (
              <div className="rounded-lg border border-japhub-gray-light bg-japhub-gray-light p-3">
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
        </div>

        <div>
          <button
            type="button"
            onClick={() => openCollectionSubview('fila')}
            className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 shadow-sm hover:shadow-md transition-shadow cursor-pointer hover:border-japhub-gray-medium h-full flex flex-col justify-center items-center w-full text-center"
          >
            <div className="flex justify-center mb-8">
              <div className="w-32 h-32 bg-japhub-gray-dark rounded-xl flex items-center justify-center shadow-md">
                <Users className="w-16 h-16 text-white" />
              </div>
            </div>
            <h3 className="font-semibold text-3xl text-japhub-black mb-4">Fila do Cobrador</h3>
            <p className="text-lg text-japhub-gray-medium leading-relaxed">Visualize suas cobranças pendentes e em andamento.</p>
          </button>
        </div>
      </div>

      {/* Dashboard, Relatórios, Metas e Notas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <button type="button" onClick={() => openCollectionSubview('dashboard')} className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-japhub-gray-medium group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <LayoutDashboard className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Dashboard</h3>
          <p className="text-japhub-gray-medium text-sm">Visão geral do seu desempenho de cobranças.</p>
        </button>

        <button type="button" onClick={() => openCollectionSubview('relatorios')} className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-japhub-gray-medium group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Relatórios</h3>
          <p className="text-japhub-gray-medium text-sm">Acesse relatórios detalhados do seu desempenho.</p>
        </button>

        <button type="button" onClick={() => openCollectionSubview('metas')} className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-japhub-gray-medium group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <Target className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Metas</h3>
          <p className="text-japhub-gray-medium text-sm">Acompanhe o progresso das suas metas mensais.</p>
        </button>

        <button type="button" onClick={() => openCollectionSubview('notas')} className="bg-white rounded-xl border-2 border-japhub-gray-light p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-japhub-gray-medium group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-japhub-gray-dark flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <StickyNote className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-semibold text-japhub-black mb-2">Notas</h3>
          <p className="text-japhub-gray-medium text-sm">Registre anotações e observações importantes.</p>
        </button>
      </div>

      {showRulesModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowRulesModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="bg-japhub-gray-dark text-white p-8 rounded-t-[24px] sticky top-0 z-10 shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)]">
              <div className="flex items-center gap-4 mb-3">
                <div className="w-16 h-16 rounded-full bg-white/12 ring-1 ring-white/10 flex items-center justify-center text-white font-semibold text-2xl">
                  {cobradorDetalhe.avatar}
                </div>
                <div>
                  <h2 className="text-3xl font-semibold tracking-tight">{cobradorDetalhe.name}</h2>
                  <p className="text-white/75 mt-1 text-[15px]">Meta: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')} · Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')} ({cobradorDetalhe.performance}%)</p>
                </div>
              </div>
            </div>
            <div className="p-8 space-y-6">
              <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-light p-6 shadow-sm">
                <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                  <Target className="w-6 h-6 text-japhub-gray-dark" />
                  Desempenho do mês
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white rounded-lg p-4 border border-japhub-gray-light shadow-sm border-l-[3px] border-l-japhub-gray-dark">
                    <p className="text-xs text-japhub-gray-medium mb-1 uppercase tracking-wide">Meta</p>
                    <p className="font-semibold text-japhub-gray-dark">R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-japhub-gray-light shadow-sm border-l-[3px] border-l-japhub-gray-dark">
                    <p className="text-xs text-japhub-gray-medium mb-1 uppercase tracking-wide">Arrecadado</p>
                    <p className="font-semibold text-japhub-gray-dark">R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-japhub-gray-light shadow-sm border-l-[3px] border-l-japhub-gray-dark">
                    <p className="text-xs text-japhub-gray-medium mb-1 uppercase tracking-wide">Performance</p>
                    <p className="font-semibold text-japhub-gray-dark">{cobradorDetalhe.performance}%</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-japhub-gray-light shadow-sm border-l-[3px] border-l-japhub-gray-dark">
                    <p className="text-xs text-japhub-gray-medium mb-1 uppercase tracking-wide">Títulos pendentes</p>
                    <p className="font-semibold text-japhub-gray-dark">{cobradorDetalhe.pendingTitles}</p>
                  </div>
                </div>
              </div>

              {(cobradorDetalhe.focoDia && (cobradorDetalhe.focoDia.tipoCobranca || cobradorDetalhe.focoDia.metaLigacoes != null || cobradorDetalhe.focoDia.revisitasPendentes != null || cobradorDetalhe.focoDia.acordosConfirmar != null)) && (
                <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-light p-6 shadow-sm">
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

              <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-light p-6 shadow-sm">
                <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-japhub-gray-dark" />
                  Pontos de Atenção / Notas
                </h3>
                <div className="bg-white rounded-lg p-4 border border-japhub-gray-light shadow-sm">
                  <p className="text-japhub-gray-dark leading-relaxed">{cobradorDetalhe.notes || '—'}</p>
                </div>
              </div>

              {Array.isArray(cobradorDetalhe.agendaDia) && cobradorDetalhe.agendaDia.length > 0 && (
                <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-light p-6 shadow-sm">
                  <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                    <Calendar className="w-6 h-6 text-japhub-gray-dark" />
                    Agenda do Dia
                  </h3>
                  <ul className="space-y-2">
                    {cobradorDetalhe.agendaDia.map((item, idx) => (
                      <li key={idx} className="flex gap-3 bg-white rounded-lg p-3 border border-japhub-gray-light shadow-sm items-center">
                        <span className="font-semibold shrink-0 text-japhub-gray-dark text-sm tabular-nums min-w-[8.5rem]">{item.horario || '—'}</span>
                        <span className="text-japhub-gray-medium">{item.atividade || '—'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {cobradorDetalhe.acoesAmanha != null && cobradorDetalhe.acoesAmanha.trim() !== '' && (
                <div className="bg-japhub-gray-light rounded-xl border border-japhub-gray-light p-6 shadow-sm">
                  <h3 className="font-semibold text-xl text-japhub-black mb-4 flex items-center gap-2">
                    <ListTodo className="w-6 h-6 text-japhub-gray-dark" />
                    Ações para Amanhã
                  </h3>
                  <div className="bg-white rounded-lg p-4 border border-japhub-gray-light shadow-sm">
                    <p className="text-japhub-gray-dark whitespace-pre-wrap leading-relaxed">{cobradorDetalhe.acoesAmanha}</p>
                  </div>
                </div>
              )}

              <div className="mt-8 bg-japhub-gray-light border border-japhub-gray-light rounded-lg p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-japhub-gray-medium">
                    <Clock className="w-4 h-4 inline mr-2" />
                    Nível: {cobradorDetalhe.performanceLevel} · Taxa sucesso: {cobradorDetalhe.successRate}%
                  </span>
                  <button type="button" onClick={() => setShowRulesModal(false)} className="px-6 py-2 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black font-semibold transition-colors shadow-sm">
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
}
