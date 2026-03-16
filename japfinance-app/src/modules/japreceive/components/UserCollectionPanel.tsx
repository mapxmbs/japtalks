import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Eye, Users, FileText, Target, AlertTriangle, Clock, ArrowLeft, RotateCcw, StickyNote, LayoutDashboard, Calendar, ListTodo } from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { CobradorDetalhe } from '../../../services/japreceive/types';
import { CollectorQueue } from './CollectorQueue';
import { UserDashboard } from './UserDashboard';
import { RelatorioPanel } from './RelatorioPanel';
import { RevisitaPanel } from './RevisitaPanel';
import { MetasPanel } from './MetasPanel';
import { NotasPanel } from './NotasPanel';
import { NoticeBoard } from './NoticeBoard';

interface UserCollectionPanelProps {
  /** Quando preenchido, indica que o admin está visualizando a tela deste cobrador (view as). */
  viewingUserId?: string;
}

export function UserCollectionPanel({ viewingUserId }: UserCollectionPanelProps) {
  const navigate = useNavigate();
  const [cobradorDetalhe, setCobradorDetalhe] = useState<CobradorDetalhe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showCollectorQueue, setShowCollectorQueue] = useState(false);
  const [showRelatorioPanel, setShowRelatorioPanel] = useState(false);
  const [showRevisitaPanel, setShowRevisitaPanel] = useState(false);
  const [showMetasPanel, setShowMetasPanel] = useState(false);
  const [showNotasPanel, setShowNotasPanel] = useState(false);
  const [showNoticeBoard, setShowNoticeBoard] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);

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

  if (showCollectorQueue) return <CollectorQueue onBack={() => setShowCollectorQueue(false)} />;
  if (showRelatorioPanel) return <RelatorioPanel onBack={() => setShowRelatorioPanel(false)} variant="user" />;
  if (showRevisitaPanel) return <RevisitaPanel onBack={() => setShowRevisitaPanel(false)} />;
  if (showMetasPanel) return <MetasPanel onBack={() => setShowMetasPanel(false)} />;
  if (showNotasPanel) return <NotasPanel onBack={() => setShowNotasPanel(false)} />;
  if (showDashboard) {
    return (
      <div className="p-8">
        <button
          type="button"
          onClick={() => setShowDashboard(false)}
          className="flex items-center gap-2 text-[#827F7F] hover:text-black mb-6 font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar
        </button>
        <UserDashboard />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="mb-8 flex items-start gap-4">
          <h2 className="text-[30px] font-semibold text-black">
            {viewingUserId ? 'Regras de Cobrança do Cobrador' : 'Minhas Regras de Cobrança'}
          </h2>
        </div>
        <div className="py-12 text-center text-[#827F7F]">Carregando...</div>
      </div>
    );
  }

  if (error || !cobradorDetalhe) {
    return (
      <div className="p-8">
        <div className="mb-8 flex items-start gap-4">
          <button
            type="button"
            onClick={() => navigate(viewingUserId ? '/japreceive/user' : '/japreceive')}
            className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-[#F0EFEE] hover:border-[#827F7F] hover:bg-[#F0EFEE] text-[#827F7F] hover:text-black transition-colors shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-[30px] font-semibold text-black">
            {viewingUserId ? 'Regras de Cobrança do Cobrador' : 'Minhas Regras de Cobrança'}
          </h2>
        </div>
        <div className="py-4 px-4 rounded-[12px] bg-red-50 text-red-700">{error ?? 'Cobrador não encontrado'}</div>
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
            className="relative w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-[20px] bg-white shadow-2xl flex flex-col"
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
              <p className="text-[14px] text-[#827F7F] mb-1">Visualizando cobrador (modo administrador)</p>
            )}
            <h2 className="text-[30px] font-semibold text-black">
              {viewingUserId ? 'Regras de Cobrança do Cobrador' : 'Minhas Regras de Cobrança'}
            </h2>
            <p className="text-[#827F7F] mt-2">
              {viewingUserId ? 'Metas e atividades atribuídas ao cobrador' : 'Suas metas e atividades atribuídas pelo administrador'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(viewingUserId ? '/japreceive/user' : '/japreceive')}
            className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-[#F0EFEE] hover:border-[#827F7F] hover:bg-[#F0EFEE] text-[#827F7F] hover:text-black transition-colors shrink-0"
            title={viewingUserId ? 'Voltar para seleção de cobradores' : 'Voltar para seleção Cobrança (Admin / Usuário)'}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          {/* Template inicial: só resumo, meta e foco do dia. Resto em "Visualizar Tudo". */}
          <div className="bg-gradient-to-br from-white to-blue-50 rounded-[20px] border-2 border-blue-200 p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-black flex items-center justify-center text-white font-semibold text-[20px] shrink-0">
                  {cobradorDetalhe.avatar}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-[20px] text-black truncate">{cobradorDetalhe.name}</h3>
                  <p className="text-[14px] text-[#827F7F]">Meta do mês: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')} · Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={() => setShowNoticeBoard(true)} className="px-3 py-2 bg-[#3E3F40] text-white rounded-[12px] hover:bg-black flex items-center gap-1.5 text-[14px] font-medium">
                  <Bell className="w-4 h-4" />
                  Avisos
                </button>
                <button type="button" onClick={() => setShowRulesModal(true)} className="px-3 py-2 bg-[#3E3F40] text-white rounded-[12px] hover:bg-black flex items-center gap-1.5 text-[14px] font-medium">
                  <Eye className="w-4 h-4" />
                  Visualizar Tudo
                </button>
              </div>
            </div>

            <div className="mb-4 bg-white rounded-[12px] p-4 shadow-sm">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[14px] font-semibold text-[#827F7F]">Meta de Cobrança Mensal</span>
                <span className="text-[16px] font-bold text-black">{percentage.toFixed(0)}%</span>
              </div>
              <div className="h-2.5 bg-[#F0EFEE] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${percentage >= 100 ? 'bg-gradient-to-r from-green-500 to-green-600' : percentage >= 70 ? 'bg-gradient-to-r from-blue-500 to-blue-600' : 'bg-gradient-to-r from-orange-500 to-orange-600'}`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
              <div className="flex justify-between mt-1.5 text-[12px] text-[#827F7F]">
                <span>Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</span>
                <span>Meta: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')}</span>
              </div>
            </div>

            {(cobradorDetalhe.focoDia && (cobradorDetalhe.focoDia.tipoCobranca || cobradorDetalhe.focoDia.metaLigacoes != null || cobradorDetalhe.focoDia.revisitasPendentes != null || cobradorDetalhe.focoDia.acordosConfirmar != null)) && (
              <div className="rounded-[12px] border border-green-200 bg-green-50/80 p-3">
                <h4 className="font-semibold text-[14px] text-black mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4 text-green-600" />
                  Foco do Dia
                </h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[14px] text-[#827F7F]">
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
            onClick={() => setShowCollectorQueue(true)}
            className="bg-white rounded-[20px] border-2 border-[#F0EFEE] p-8 shadow-sm hover:shadow-md transition-shadow cursor-pointer hover:border-[#827F7F] h-full flex flex-col justify-center items-center w-full text-center"
          >
            <div className="flex justify-center mb-8">
              <div className="w-32 h-32 bg-black rounded-[20px] flex items-center justify-center shadow-md">
                <Users className="w-16 h-16 text-white" />
              </div>
            </div>
            <h3 className="font-semibold text-[30px] text-black mb-4">Fila do Cobrador</h3>
            <p className="text-[18px] text-[#827F7F] leading-relaxed">Visualize suas cobranças pendentes e em andamento.</p>
          </button>
        </div>
      </div>

      {/* Dashboard, Relatórios, Revisita, Metas e Notas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 mb-6">
        <button type="button" onClick={() => setShowDashboard(true)} className="bg-white rounded-[20px] border-2 border-[#F0EFEE] p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-[#827F7F] group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-[20px] bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <LayoutDashboard className="w-8 h-8" />
          </div>
          <h3 className="text-[20px] font-semibold text-black mb-2">Dashboard</h3>
          <p className="text-[#827F7F] text-[14px]">Visão geral do seu desempenho de cobranças.</p>
        </button>

        <button type="button" onClick={() => setShowRelatorioPanel(true)} className="bg-white rounded-[20px] border-2 border-[#F0EFEE] p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-[#827F7F] group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-[20px] bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-[20px] font-semibold text-black mb-2">Relatórios</h3>
          <p className="text-[#827F7F] text-[14px]">Acesse relatórios detalhados do seu desempenho.</p>
        </button>

        <button type="button" onClick={() => setShowRevisitaPanel(true)} className="bg-white rounded-[20px] border-2 border-[#F0EFEE] p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-[#827F7F] group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-[20px] bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <RotateCcw className="w-8 h-8" />
          </div>
          <h3 className="text-[20px] font-semibold text-black mb-2">Revisita</h3>
          <p className="text-[#827F7F] text-[14px]">Gerencie clientes para retomada de contato.</p>
        </button>

        <button type="button" onClick={() => setShowMetasPanel(true)} className="bg-white rounded-[20px] border-2 border-[#F0EFEE] p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-[#827F7F] group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-[20px] bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <Target className="w-8 h-8" />
          </div>
          <h3 className="text-[20px] font-semibold text-black mb-2">Metas</h3>
          <p className="text-[#827F7F] text-[14px]">Acompanhe o progresso das suas metas mensais.</p>
        </button>

        <button type="button" onClick={() => setShowNotasPanel(true)} className="bg-white rounded-[20px] border-2 border-[#F0EFEE] p-8 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 text-center cursor-pointer hover:border-[#827F7F] group">
          <div className="w-16 h-16 mx-auto mb-4 rounded-[20px] bg-black flex items-center justify-center group-hover:scale-105 transition-transform text-white">
            <StickyNote className="w-8 h-8" />
          </div>
          <h3 className="text-[20px] font-semibold text-black mb-2">Notas</h3>
          <p className="text-[#827F7F] text-[14px]">Registre anotações e observações importantes.</p>
        </button>
      </div>

      {showRulesModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4" onClick={() => setShowRulesModal(false)}>
          <div className="bg-white rounded-[24px] shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto scrollbar-aviso-card" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-8 rounded-t-[24px] sticky top-0 z-10">
              <div className="flex items-center gap-4 mb-3">
                <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-white font-semibold text-[24px]">
                  {cobradorDetalhe.avatar}
                </div>
                <div>
                  <h2 className="text-[30px] font-semibold">{cobradorDetalhe.name}</h2>
                  <p className="text-blue-100 mt-1">Meta: R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')} · Arrecadado: R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')} ({cobradorDetalhe.performance}%)</p>
                </div>
              </div>
            </div>
            <div className="p-8 space-y-6">
              <div className="bg-gradient-to-br from-green-50 to-white rounded-[20px] border-2 border-green-200 p-6 shadow-md">
                <h3 className="font-semibold text-[20px] text-black mb-4 flex items-center gap-2">
                  <Target className="w-6 h-6 text-green-600" />
                  Desempenho do mês
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-[12px] p-4 border border-green-200">
                    <p className="text-[12px] text-[#827F7F] mb-1">Meta</p>
                    <p className="font-semibold text-black">R$ {cobradorDetalhe.meta.toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="bg-white rounded-[12px] p-4 border border-green-200">
                    <p className="text-[12px] text-[#827F7F] mb-1">Arrecadado</p>
                    <p className="font-semibold text-black">R$ {cobradorDetalhe.collected.toLocaleString('pt-BR')}</p>
                  </div>
                  <div className="bg-white rounded-[12px] p-4 border border-green-200">
                    <p className="text-[12px] text-[#827F7F] mb-1">Performance</p>
                    <p className="font-semibold text-black">{cobradorDetalhe.performance}%</p>
                  </div>
                  <div className="bg-white rounded-[12px] p-4 border border-green-200">
                    <p className="text-[12px] text-[#827F7F] mb-1">Títulos pendentes</p>
                    <p className="font-semibold text-black">{cobradorDetalhe.pendingTitles}</p>
                  </div>
                </div>
              </div>

              {(cobradorDetalhe.focoDia && (cobradorDetalhe.focoDia.tipoCobranca || cobradorDetalhe.focoDia.metaLigacoes != null || cobradorDetalhe.focoDia.revisitasPendentes != null || cobradorDetalhe.focoDia.acordosConfirmar != null)) && (
                <div className="bg-gradient-to-br from-green-50 to-white rounded-[20px] border-2 border-green-200 p-6 shadow-md">
                  <h3 className="font-semibold text-[20px] text-black mb-4 flex items-center gap-2">
                    <Target className="w-6 h-6 text-green-600" />
                    Foco do Dia
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[#827F7F]">
                    <div><span className="text-[#827F7F]">Tipo de cobrança:</span> {cobradorDetalhe.focoDia.tipoCobranca || '—'}</div>
                    <div><span className="text-[#827F7F]">Meta de ligações:</span> {cobradorDetalhe.focoDia.metaLigacoes ?? 0} clientes</div>
                    <div><span className="text-[#827F7F]">Revisitas pendentes:</span> {cobradorDetalhe.focoDia.revisitasPendentes ?? 0}</div>
                    <div><span className="text-[#827F7F]">Acordos a confirmar:</span> {cobradorDetalhe.focoDia.acordosConfirmar ?? 0}</div>
                  </div>
                </div>
              )}

              <div className="bg-gradient-to-br from-orange-50 to-white rounded-[20px] border-2 border-orange-200 p-6 shadow-md">
                <h3 className="font-semibold text-[20px] text-black mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-orange-600" />
                  Pontos de Atenção / Notas
                </h3>
                <div className="bg-white rounded-[12px] p-4 border border-orange-200">
                  <p className="text-[#827F7F] leading-relaxed">{cobradorDetalhe.notes || '—'}</p>
                </div>
              </div>

              {Array.isArray(cobradorDetalhe.agendaDia) && cobradorDetalhe.agendaDia.length > 0 && (
                <div className="bg-gradient-to-br from-amber-50 to-white rounded-[20px] border-2 border-amber-200 p-6 shadow-md">
                  <h3 className="font-semibold text-[20px] text-black mb-4 flex items-center gap-2">
                    <Calendar className="w-6 h-6 text-amber-600" />
                    Agenda do Dia
                  </h3>
                  <ul className="space-y-2">
                    {cobradorDetalhe.agendaDia.map((item, idx) => (
                      <li key={idx} className="flex gap-3 bg-white rounded-[12px] p-3 border border-amber-200">
                        <span className="font-medium shrink-0">{item.horario || '—'}</span>
                        <span className="text-[#827F7F]">{item.atividade || '—'}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {cobradorDetalhe.acoesAmanha != null && cobradorDetalhe.acoesAmanha.trim() !== '' && (
                <div className="bg-gradient-to-br from-purple-50 to-white rounded-[20px] border-2 border-purple-200 p-6 shadow-md">
                  <h3 className="font-semibold text-[20px] text-black mb-4 flex items-center gap-2">
                    <ListTodo className="w-6 h-6 text-purple-600" />
                    Ações para Amanhã
                  </h3>
                  <div className="bg-white rounded-[12px] p-4 border border-purple-200">
                    <p className="text-[#827F7F] whitespace-pre-wrap leading-relaxed">{cobradorDetalhe.acoesAmanha}</p>
                  </div>
                </div>
              )}

              <div className="mt-8 bg-[#F0EFEE] border border-[#F0EFEE] rounded-[12px] p-4">
                <div className="flex items-center justify-between text-[14px]">
                  <span className="text-[#827F7F]">
                    <Clock className="w-4 h-4 inline mr-2" />
                    Nível: {cobradorDetalhe.performanceLevel} · Taxa sucesso: {cobradorDetalhe.successRate}%
                  </span>
                  <button type="button" onClick={() => setShowRulesModal(false)} className="px-6 py-2 bg-blue-600 text-white rounded-[12px] hover:bg-blue-700 font-semibold transition-colors">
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
