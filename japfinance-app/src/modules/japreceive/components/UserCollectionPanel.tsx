import { useState } from 'react';
import { Bell, Clock, Eye, Users, FileText, RotateCcw, Target, AlertTriangle, Calendar, TrendingUp, StickyNote } from 'lucide-react';
import { CollectorQueue } from './CollectorQueue';
import { RevisitaPanel } from './RevisitaPanel';
import { NotasPanel } from './NotasPanel';
import { MetasPanel } from './MetasPanel';
import { RelatorioPanel } from './RelatorioPanel';

interface UpdateHistory {
  id: number;
  action: string;
  date: string;
  user: string;
}

const currentUserData = {
  name: 'João Silva',
  avatar: 'J',
  focoDoDia: {
    tipoCobranca: 'Proativa / Reativas / SPC',
    metaLigacoes: '20 clientes',
    revisitasPendentes: 3,
    acordosConfirmar: 2,
  },
  agendaDoDia: [
    { time: '08h00-08h15', activity: 'Reunião rápida de alinhamento' },
    { time: '08h15-10h30', activity: 'Ligações Proativas' },
    { time: '10h30-11h30', activity: 'Revisitas' },
    { time: '11h30-12h00', activity: 'Atendimento WhatsApp' },
    { time: '13h00-14h30', activity: 'Ligações fora do foco' },
    { time: '14h30-15h30', activity: 'Seleção para SPC / Régua' },
    { time: '15h30-16h30', activity: 'Acompanhamento de acordos' },
    { time: '16h30-17h00', activity: 'Fechamento diário' },
  ],
  pontosAtencao: 'Descreva situações encontradas',
  acoesAmanha: 'Planejar foco do próximo dia',
  meta: 35000,
  collected: 28500,
  lastUpdate: '2 dias atrás',
};

const updateHistory: UpdateHistory[] = [
  { id: 1, action: 'Admin atualizou regras gerais de cobrança', date: '2026-01-25 14:30', user: 'Admin' },
  { id: 2, action: 'Admin atualizou suas regras de cobrança', date: '2026-01-24 10:15', user: 'Admin' },
  { id: 3, action: 'Admin atualizou sua meta mensal', date: '2026-01-23 16:45', user: 'Admin' },
  { id: 4, action: 'Admin criou novas diretrizes de cobrança', date: '2026-01-22 09:20', user: 'Admin' },
];

export function UserCollectionPanel() {
  const [showAvisosModal, setShowAvisosModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showCollectorQueue, setShowCollectorQueue] = useState(false);
  const [showRevisitaPanel, setShowRevisitaPanel] = useState(false);
  const [showNotasPanel, setShowNotasPanel] = useState(false);
  const [showMetasPanel, setShowMetasPanel] = useState(false);
  const [showRelatorioPanel, setShowRelatorioPanel] = useState(false);

  const lastAdminUpdate = '2 dias atrás';
  const percentage = (currentUserData.collected / currentUserData.meta) * 100;

  if (showCollectorQueue) return <CollectorQueue onBack={() => setShowCollectorQueue(false)} />;
  if (showRevisitaPanel) return <RevisitaPanel onBack={() => setShowRevisitaPanel(false)} />;
  if (showNotasPanel) return <NotasPanel onBack={() => setShowNotasPanel(false)} />;
  if (showMetasPanel) return <MetasPanel onBack={() => setShowMetasPanel(false)} />;
  if (showRelatorioPanel) return <RelatorioPanel onBack={() => setShowRelatorioPanel(false)} />;

  return (
    <div className="p-8">
      <div className="mb-8">
        <h2 className="text-3xl font-semibold text-gray-900">Minhas Regras de Cobrança</h2>
        <p className="text-gray-600 mt-2">Suas metas e atividades atribuídas pelo administrador</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2">
          <div className="bg-gradient-to-br from-white to-blue-50 rounded-xl border-2 border-blue-200 p-8 shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-black flex items-center justify-center text-white font-semibold text-2xl shadow-md">
                  {currentUserData.avatar}
                </div>
                <div>
                  <h3 className="font-semibold text-2xl text-gray-900">{currentUserData.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">Última atualização: {currentUserData.lastUpdate}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => setShowAvisosModal(true)} className="px-4 py-2.5 bg-black text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 font-medium shadow-sm transition-colors">
                  <Bell className="w-5 h-5" />
                  Avisos
                </button>
                <button type="button" onClick={() => setShowRulesModal(true)} className="px-5 py-2.5 bg-black text-white rounded-lg hover:bg-gray-800 flex items-center gap-2 font-medium shadow-sm transition-colors">
                  <Eye className="w-5 h-5" />
                  Visualizar Tudo
                </button>
              </div>
            </div>

            <div className="mb-6 bg-white rounded-lg p-5 shadow-sm">
              <div className="flex justify-between items-center mb-3">
                <span className="text-base font-semibold text-gray-700">Meta de Cobrança Mensal</span>
                <span className="text-lg font-bold text-gray-900">{percentage.toFixed(0)}%</span>
              </div>
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden shadow-inner">
                <div
                  className={`h-full transition-all duration-500 ${percentage >= 100 ? 'bg-gradient-to-r from-green-500 to-green-600' : percentage >= 70 ? 'bg-gradient-to-r from-blue-500 to-blue-600' : 'bg-gradient-to-r from-orange-500 to-orange-600'}`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-sm font-medium text-gray-600">Arrecadado: R$ {currentUserData.collected.toLocaleString('pt-BR')}</span>
                <span className="text-sm font-medium text-gray-600">Meta: R$ {currentUserData.meta.toLocaleString('pt-BR')}</span>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-lg text-gray-900 mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
                Pontos de Atenção / Gargalos
              </h4>
              <div className="bg-white rounded-lg p-5 shadow-sm">
                <p className="text-base text-gray-700 leading-relaxed">{currentUserData.pontosAtencao}</p>
              </div>
            </div>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowCollectorQueue(true)}
            className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-xl transition-shadow cursor-pointer hover:border-gray-300 h-full flex flex-col justify-center items-center w-full text-center"
          >
            <div className="flex justify-center mb-8">
              <div className="w-32 h-32 bg-black rounded-2xl flex items-center justify-center shadow-md">
                <Users className="w-16 h-16 text-white" />
              </div>
            </div>
            <h3 className="font-semibold text-3xl text-gray-900 mb-4">Fila do Cobrador</h3>
            <p className="text-lg text-gray-600 leading-relaxed">Visualize suas cobranças pendentes e em andamento.</p>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <button type="button" onClick={() => setShowRelatorioPanel(true)} className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-xl transition-shadow text-center cursor-pointer hover:border-gray-300">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center shadow-md mx-auto">
              <FileText className="w-10 h-10 text-white" />
            </div>
          </div>
          <h3 className="font-semibold text-xl text-gray-900 mb-3">Relatório</h3>
          <p className="text-base text-gray-600 leading-relaxed">Acesse relatórios detalhados do seu desempenho.</p>
        </button>

        <button type="button" onClick={() => setShowRevisitaPanel(true)} className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-xl transition-shadow text-center cursor-pointer hover:border-gray-300">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center shadow-md mx-auto">
              <RotateCcw className="w-10 h-10 text-white" />
            </div>
          </div>
          <h3 className="font-semibold text-xl text-gray-900 mb-3">Revisita</h3>
          <p className="text-base text-gray-600 leading-relaxed">Gerencie clientes para retomada de contato.</p>
        </button>

        <button type="button" onClick={() => setShowMetasPanel(true)} className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-xl transition-shadow text-center cursor-pointer hover:border-gray-300">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center shadow-md mx-auto">
              <Target className="w-10 h-10 text-white" />
            </div>
          </div>
          <h3 className="font-semibold text-xl text-gray-900 mb-3">Metas</h3>
          <p className="text-base text-gray-600 leading-relaxed">Acompanhe o progresso das suas metas mensais.</p>
        </button>

        <button type="button" onClick={() => setShowNotasPanel(true)} className="bg-white rounded-xl border-2 border-gray-200 p-8 shadow-lg hover:shadow-xl transition-shadow text-center cursor-pointer hover:border-gray-300">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-black rounded-2xl flex items-center justify-center shadow-md mx-auto">
              <StickyNote className="w-10 h-10 text-white" />
            </div>
          </div>
          <h3 className="font-semibold text-xl text-gray-900 mb-3">Notas</h3>
          <p className="text-base text-gray-600 leading-relaxed">Registre anotações e observações importantes.</p>
        </button>
      </div>

      {showAvisosModal && (
        <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 p-4" onClick={() => setShowAvisosModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-orange-600 text-white p-6 rounded-t-xl sticky top-0">
              <h2 className="text-2xl font-semibold">Avisos & Histórico de Atualizações</h2>
              <div className="flex items-center gap-2 mt-2 text-orange-100">
                <Clock className="w-5 h-5" />
                <span>Última atualização do Admin: {lastAdminUpdate}</span>
              </div>
            </div>
            <div className="p-6">
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                <div className="flex items-start gap-3">
                  <Bell className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-yellow-900">Atenção!</p>
                    <p className="text-sm text-yellow-800 mt-1">Faz {lastAdminUpdate} desde a última atualização das regras. Considere revisar e atualizar as configurações.</p>
                  </div>
                </div>
              </div>
              <h3 className="font-semibold text-lg text-gray-900 mb-4">Histórico de Atualizações</h3>
              <div className="space-y-3">
                {updateHistory.map((update) => (
                  <div key={update.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                    <p className="text-gray-900 font-medium">{update.action}</p>
                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                      <span>{update.user}</span>
                      <span>•</span>
                      <span>{update.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showRulesModal && (
        <div className="fixed inset-0 bg-gray-900/50 flex items-center justify-center z-50 p-4" onClick={() => setShowRulesModal(false)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-8 rounded-t-xl sticky top-0 z-10">
              <div className="flex items-center gap-4 mb-3">
                <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center text-white font-semibold text-2xl">
                  {currentUserData.avatar}
                </div>
                <div>
                  <h2 className="text-3xl font-semibold">{currentUserData.name}</h2>
                  <p className="text-blue-100 mt-1">Planejamento e Metas Completas</p>
                </div>
              </div>
            </div>
            <div className="p-8 space-y-6">
              <div className="bg-gradient-to-br from-green-50 to-white rounded-xl border-2 border-green-200 p-6 shadow-md">
                <h3 className="font-semibold text-xl text-gray-900 mb-4 flex items-center gap-2">
                  <Target className="w-6 h-6 text-green-600" />
                  Foco do Dia
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <p className="text-xs text-gray-600 mb-1">Tipo de Cobrança</p>
                    <p className="font-semibold text-gray-900">{currentUserData.focoDoDia.tipoCobranca}</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <p className="text-xs text-gray-600 mb-1">Meta de Ligações</p>
                    <p className="font-semibold text-gray-900">{currentUserData.focoDoDia.metaLigacoes}</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <p className="text-xs text-gray-600 mb-1">Revisitas Pendentes</p>
                    <p className="font-semibold text-gray-900">{currentUserData.focoDoDia.revisitasPendentes}</p>
                  </div>
                  <div className="bg-white rounded-lg p-4 border border-green-200">
                    <p className="text-xs text-gray-600 mb-1">Acordos a Confirmar</p>
                    <p className="font-semibold text-gray-900">{currentUserData.focoDoDia.acordosConfirmar}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl border-2 border-purple-200 p-6 shadow-md">
                <h3 className="font-semibold text-xl text-gray-900 mb-4 flex items-center gap-2">
                  <Calendar className="w-6 h-6 text-purple-600" />
                  Agenda do Dia
                </h3>
                <div className="space-y-2">
                  {currentUserData.agendaDoDia.map((item, index) => (
                    <div key={index} className="flex items-start gap-3 bg-white rounded-lg p-3 border border-purple-100 hover:border-purple-300 transition-colors">
                      <div className="bg-purple-100 rounded px-3 py-1 text-sm font-semibold text-purple-700 whitespace-nowrap">{item.time}</div>
                      <div className="text-gray-700 leading-relaxed">{item.activity}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-white rounded-xl border-2 border-orange-200 p-6 shadow-md">
                <h3 className="font-semibold text-xl text-gray-900 mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-6 h-6 text-orange-600" />
                  Pontos de Atenção / Gargalos
                </h3>
                <div className="bg-white rounded-lg p-4 border border-orange-200">
                  <p className="text-gray-700 leading-relaxed">{currentUserData.pontosAtencao}</p>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl border-2 border-blue-200 p-6 shadow-md">
                <h3 className="font-semibold text-xl text-gray-900 mb-4 flex items-center gap-2">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                  Ações para Amanhã
                </h3>
                <div className="bg-white rounded-lg p-4 border border-blue-200">
                  <p className="text-gray-700 leading-relaxed">{currentUserData.acoesAmanha}</p>
                </div>
              </div>

              <div className="mt-8 bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">
                    <Clock className="w-4 h-4 inline mr-2" />
                    Última atualização: {currentUserData.lastUpdate}
                  </span>
                  <button type="button" onClick={() => setShowRulesModal(false)} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors">
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
