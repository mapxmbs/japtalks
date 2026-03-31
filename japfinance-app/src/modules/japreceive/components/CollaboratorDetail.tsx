import { useState, useEffect } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  CheckCircle,
  CheckCircle2,
  Calendar,
  Clock,
  DollarSign,
  Download,
  Edit,
  Phone,
  PhoneIncoming,
  Save,
  StickyNote,
  Target,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';
import type { MonthlyPerformanceItem, SemanaMetaItem } from '../../../services/japreceive/types';
import type { JapReceiveNotaItem } from '../../../services/japreceive/japreceiveApi';
import { PageToolbar } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';

/** Compatível com CobradorResumoItem e CobradorDetalhe da API */
export interface CollaboratorDetailData {
  id: string;
  name: string;
  avatar: string;
  meta: number;
  collected: number;
  performance: number;
  performanceLevel: 'Ruim' | 'Bom' | 'Ótimo' | 'Excelente';
  totalCalls: number;
  successRate: number;
  pendingTitles: number;
  notes?: string;
  metaCumprida?: boolean;
}

interface CollaboratorDetailProps {
  collaborator: CollaboratorDetailData;
  onBack: () => void;
}

/** Dados de uma semana para a tela de metas por semana (cobranças são semanais) */
export interface SemanaMetaData {
  semanaLabel: string;
  periodo: string;
  clientesCobrados: number;
  clientesPendentes: number;
  ligacoesReativas: number;
  metaValor: number;
  valorArrecadado: number;
  metaCumprida: boolean;
  notas: string;
}

const recentActivitiesData = [
  { date: '28/01/2026', action: 'Ligação realizada', client: 'Transportadora XYZ', result: 'Acordo fechado - R$ 5.420' },
  { date: '28/01/2026', action: 'WhatsApp enviado', client: 'Frota Rápida Ltda', result: 'Aguardando resposta' },
  { date: '27/01/2026', action: 'Promessa de pagamento', client: 'Auto Peças Brasil', result: 'Vencimento 30/01' },
  { date: '27/01/2026', action: 'Título negativado', client: 'Logistics Express', result: 'Enviado ao SPC' },
];

const DEFAULT_PERFORMANCE_RULES = { ruim: 20, bom: 60, otimo: 80, excelente: 100 };

export function CollaboratorDetail({ collaborator, onBack }: CollaboratorDetailProps) {
  const [isEditingRules, setIsEditingRules] = useState(false);
  const [performanceRules, setPerformanceRules] = useState(DEFAULT_PERFORMANCE_RULES);
  const [selectedMonthWeeks, setSelectedMonthWeeks] = useState<string | null>(null);
  const [monthlyPerformance, setMonthlyPerformance] = useState<MonthlyPerformanceItem[]>([]);
  const [semanalPorMes, setSemanalPorMes] = useState<Record<string, SemanaMetaItem[]>>({});
  const [loadingDetalhe, setLoadingDetalhe] = useState(true);
  const [notasEnviadas, setNotasEnviadas] = useState<JapReceiveNotaItem[]>([]);
  const [loadingNotas, setLoadingNotas] = useState(true);
  const [searchActivity, setSearchActivity] = useState('');

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getCobradorDetalhe(collaborator.id).then((detalhe) => {
      if (cancelled || !detalhe) return;
      setMonthlyPerformance(detalhe.monthlyPerformance ?? []);
      setSemanalPorMes(detalhe.semanalPorMes ?? {});
    }).catch(() => {}).finally(() => { if (!cancelled) setLoadingDetalhe(false); });
    return () => { cancelled = true; };
  }, [collaborator.id]);

  useEffect(() => {
    let cancelled = false;
    japreceiveApi.getCobradorNotas(collaborator.id).then((list) => {
      if (!cancelled) setNotasEnviadas(list);
    }).catch(() => { if (!cancelled) setNotasEnviadas([]); }).finally(() => { if (!cancelled) setLoadingNotas(false); });
    return () => { cancelled = true; };
  }, [collaborator.id]);

  const getPerformanceLevel = (percentage: number): string => {
    if (percentage >= performanceRules.excelente) return 'Excelente';
    if (percentage >= performanceRules.otimo) return 'Ótimo';
    if (percentage >= performanceRules.bom) return 'Bom';
    return 'Ruim';
  };

  const getPerformanceColor = (level: string) => {
    switch (level) {
      case 'Excelente':
        return 'bg-success-500';
      case 'Ótimo':
        return 'bg-info-500';
      case 'Bom':
        return 'bg-warning-500';
      case 'Ruim':
        return 'bg-error-500';
      default:
        return 'bg-japhub-gray-medium';
    }
  };

  const currentLevel = getPerformanceLevel(collaborator.performance);
  const metaCumprida = collaborator.metaCumprida ?? collaborator.collected >= collaborator.meta;

  const filteredActivities = searchActivity.trim()
    ? recentActivitiesData.filter(a => {
        const term = searchActivity.toLowerCase();
        return a.action.toLowerCase().includes(term) || a.client.toLowerCase().includes(term) || a.result.toLowerCase().includes(term);
      })
    : recentActivitiesData;

  const handleExportReport = () => {
    const rows = [
      ['Campo', 'Valor'],
      ['Cobrador', collaborator.name],
      ['Performance', `${collaborator.performance}%`],
      ['Nível', currentLevel],
      ['Meta', String(collaborator.meta)],
      ['Arrecadado', String(collaborator.collected)],
      ['Total de Ligações', String(collaborator.totalCalls)],
      ['Taxa de Sucesso', `${collaborator.successRate}%`],
      ['Títulos Pendentes', String(collaborator.pendingTitles)],
      ['', ''],
      ['Atividade Recente', ''],
      ['Data', 'Ação', 'Cliente', 'Resultado'],
      ...recentActivitiesData.map(a => [a.date, a.action, a.client, a.result]),
    ];
    const csv = rows.map(r => r.join(';')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-cobrador-${collaborator.name.replace(/\s/g, '_')}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveRules = () => {
    setIsEditingRules(false);
    alert('Regras salvas com sucesso!');
  };

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          leadingSlot={
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-10 items-center gap-2 text-japhub-gray-medium hover:text-japhub-black transition-colors font-medium"
            >
              <ArrowLeft className="w-5 h-5" />
              Voltar ao Painel
            </button>
          }
          searchPlaceholder="Buscar atividade..."
          searchValue={searchActivity}
          onSearchChange={setSearchActivity}
          rightActions={
            <button
              type="button"
              onClick={handleExportReport}
              className="flex h-10 items-center gap-2 px-4 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black transition-colors font-medium"
            >
              <Download className="w-4 h-4" />
              Exportar Relatório
            </button>
          }
        />
      }
    >
      <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 mb-6">
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-bold text-2xl">
            {collaborator.avatar}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-japhub-black mb-2">{collaborator.name}</h1>
            <div className="flex items-center gap-3">
              <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${getPerformanceColor(currentLevel)} text-white`}>
                {currentLevel}
              </span>
              <span className="text-2xl font-bold text-japhub-black">{collaborator.performance}%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <TrendingUp className="w-5 h-5 text-success-500" />
          </div>
          <p className="text-sm text-japhub-gray-medium mb-1">Arrecadado no Mês</p>
          <p className="text-2xl font-bold text-japhub-black">R$ {collaborator.collected.toLocaleString('pt-BR')}</p>
          <p className="text-sm text-japhub-gray-medium mt-1">Meta: R$ {collaborator.meta.toLocaleString('pt-BR')}</p>
        </div>

        <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
              <Phone className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-sm text-japhub-gray-medium mb-1">Total de Ligações</p>
          <p className="text-2xl font-bold text-japhub-black">{collaborator.totalCalls}</p>
          <p className="text-sm text-japhub-gray-medium mt-1">Últimos 30 dias</p>
        </div>

        <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-lg bg-japhub-gray-dark flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-white" />
            </div>
          </div>
          <p className="text-sm text-japhub-gray-medium mb-1">Taxa de Sucesso</p>
          <p className="text-2xl font-bold text-japhub-black">{collaborator.successRate}%</p>
          <p className="text-sm text-japhub-gray-medium mt-1">Acordos fechados</p>
        </div>
      </div>

      {/* Status da Meta */}
      <div className="mb-6">
        <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6">
          <h2 className="text-xl font-bold text-japhub-black mb-4 flex items-center gap-2">
            <Target className="w-5 h-5 text-japhub-gray-medium" />
            Status da Meta
          </h2>
          <div
            className={`rounded-lg border-2 p-4 flex items-center gap-4 ${
              metaCumprida ? 'bg-success-50 border-success-300' : 'bg-error-50 border-error-300'
            }`}
          >
            {metaCumprida ? (
              <>
                <div className="w-12 h-12 rounded-full bg-success-500 flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-bold text-success-900">Meta cumprida</p>
                  <p className="text-sm text-success-800">
                    Arrecadado R$ {collaborator.collected.toLocaleString('pt-BR')} de R$ {collaborator.meta.toLocaleString('pt-BR')} ({collaborator.performance}%)
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-error-500 flex items-center justify-center flex-shrink-0">
                  <XCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="font-bold text-error-900">Meta não cumprida</p>
                  <p className="text-sm text-error-800">
                    Arrecadado R$ {collaborator.collected.toLocaleString('pt-BR')} de R$ {collaborator.meta.toLocaleString('pt-BR')} ({collaborator.performance}%)
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Notas enviadas ao supervisor */}
      <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 mb-6">
        <h2 className="text-xl font-bold text-japhub-black mb-4 flex items-center gap-2">
          <StickyNote className="w-5 h-5 text-japhub-gray-medium" />
          Notas enviadas ao supervisor
        </h2>
        {loadingNotas ? (
          <p className="text-japhub-gray-medium">Carregando...</p>
        ) : notasEnviadas.length === 0 ? (
          <p className="text-japhub-gray-medium italic">Nenhuma nota enviada por este cobrador ainda.</p>
        ) : (
          <div className="space-y-3 max-h-[280px] overflow-y-auto">
            {notasEnviadas.map((nota) => (
              <div key={nota.id} className="rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light p-4">
                <p className="text-sm text-japhub-black whitespace-pre-wrap">{nota.descricao}</p>
                <p className="text-sm text-japhub-gray-medium mt-2">
                  {nota.data} {nota.horario}
                  {nota.dataEnvio && <> • Enviado em {nota.dataEnvio}</>}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Regras de Desempenho */}
      <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 mb-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h2 className="text-xl font-bold text-japhub-black">Regras de Desempenho</h2>
            <p className="text-sm text-japhub-gray-medium mt-1">Configure os critérios de avaliação de desempenho</p>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingRules(!isEditingRules)}
            className="flex items-center gap-2 px-4 py-2.5 h-11 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black transition-colors font-medium"
          >
            {isEditingRules ? (
              <>
                <X className="w-4 h-4" />
                Cancelar
              </>
            ) : (
              <>
                <Edit className="w-4 h-4" />
                Editar Regras
              </>
            )}
          </button>
        </div>

        {isEditingRules ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-error-50 border-2 border-error-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-error-900 mb-2">Ruim (≤ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.ruim}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, ruim: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 h-11 border border-error-300 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-transparent bg-white"
                />
                <p className="text-sm text-error-700 mt-2">Desempenho inferior ou igual a este valor</p>
              </div>

              <div className="bg-warning-50 border-2 border-warning-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-warning-900 mb-2">Bom (≥ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.bom}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, bom: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 h-11 border border-warning-300 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-transparent bg-white"
                />
                <p className="text-sm text-warning-700 mt-2">Desempenho superior ou igual a este valor</p>
              </div>

              <div className="bg-info-50 border-2 border-info-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-info-900 mb-2">Ótimo (≥ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.otimo}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, otimo: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 h-11 border border-info-300 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-transparent bg-white"
                />
                <p className="text-sm text-info-700 mt-2">Desempenho superior ou igual a este valor</p>
              </div>

              <div className="bg-success-50 border-2 border-success-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-success-900 mb-2">Excelente (≥ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.excelente}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, excelente: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 h-11 border border-success-300 rounded-lg focus-visible:ring-1 focus-visible:ring-japhub-gray-dark/15 focus-visible:border-transparent bg-white"
                />
                <p className="text-sm text-success-700 mt-2">Desempenho superior ou igual a este valor</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-japhub-gray-light">
              <button
                type="button"
                onClick={() => setIsEditingRules(false)}
                className="px-6 py-2 h-11 bg-japhub-gray-light text-japhub-gray-medium rounded-lg hover:bg-japhub-gray-light transition-colors font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveRules}
                className="flex items-center gap-2 px-6 py-2 h-11 bg-success-600 text-white rounded-lg hover:bg-success-700 transition-colors font-medium"
              >
                <Save className="w-4 h-4" />
                Salvar Regras
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-error-50 border-2 border-error-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-error-900">Ruim</span>
                <AlertTriangle className="w-5 h-5 text-error-600" />
              </div>
              <p className="text-2xl font-bold text-error-900">≤ {performanceRules.ruim}%</p>
              <p className="text-sm text-error-700 mt-1">Precisa melhorar</p>
            </div>

            <div className="bg-warning-50 border-2 border-warning-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-warning-900">Bom</span>
                <Target className="w-5 h-5 text-warning-600" />
              </div>
              <p className="text-2xl font-bold text-warning-900">≥ {performanceRules.bom}%</p>
              <p className="text-sm text-warning-700 mt-1">No caminho certo</p>
            </div>

            <div className="bg-info-50 border-2 border-info-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-info-900">Ótimo</span>
                <TrendingUp className="w-5 h-5 text-info-600" />
              </div>
              <p className="text-2xl font-bold text-info-900">≥ {performanceRules.otimo}%</p>
              <p className="text-sm text-info-700 mt-1">Acima da média</p>
            </div>

            <div className="bg-success-50 border-2 border-success-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-success-900">Excelente</span>
                <CheckCircle className="w-5 h-5 text-success-600" />
              </div>
              <p className="text-2xl font-bold text-success-900">≥ {performanceRules.excelente}%</p>
              <p className="text-sm text-success-700 mt-1">Performance máxima</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6">
          <h2 className="text-xl font-bold text-japhub-black mb-6 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Desempenho Mensal
          </h2>
          <p className="text-sm text-japhub-gray-medium mb-4">Clique em um mês para ver metas e cobranças por semana.</p>
          <div className="space-y-4">
            {monthlyPerformance.map((month, index) => {
              const level = getPerformanceLevel(month.percentage);
              return (
                <button
                  type="button"
                  key={index}
                  onClick={() => setSelectedMonthWeeks(month.month)}
                  className="w-full text-left border border-japhub-gray-light rounded-lg p-4 hover:border-japhub-gray-light hover:bg-japhub-gray-light transition-colors group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-japhub-black">{month.month}</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-bold ${getPerformanceColor(level)} text-white`}>
                        {level} {month.percentage}%
                      </span>
                      <ChevronRight className="w-4 h-4 text-japhub-gray-medium group-hover:text-japhub-black" />
                    </div>
                  </div>
                  <div className="h-2 bg-japhub-gray-light rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getPerformanceColor(level)} transition-all duration-500`}
                      style={{ width: `${Math.min(month.percentage, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-sm text-japhub-gray-medium mt-2">
                    <span>R$ {month.collected.toLocaleString('pt-BR')}</span>
                    <span>Meta: R$ {month.meta.toLocaleString('pt-BR')}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border-2 border-japhub-gray-light p-6">
          <h2 className="text-xl font-bold text-japhub-black mb-6">Atividades Recentes</h2>
          <div className="space-y-4">
            {filteredActivities.map((activity, index) => (
              <div key={index} className="border-l-4 border-japhub-gray-medium/30 bg-japhub-gray-light rounded-r-[12px] p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-japhub-black">{activity.action}</p>
                    <p className="text-sm text-japhub-gray-medium mt-1 break-words">{activity.client}</p>
                  </div>
                  <span className="text-sm text-japhub-gray-medium whitespace-nowrap ml-2">{activity.date}</span>
                </div>
                <p className="text-sm text-japhub-black font-medium break-words">{activity.result}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal: Metas por Semana (ao clicar em um mês) */}
      {selectedMonthWeeks && semanalPorMes[selectedMonthWeeks] && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border-2 border-japhub-gray-light max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-japhub-gray-light px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-japhub-black flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Metas por Semana — {selectedMonthWeeks}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedMonthWeeks(null)}
                className="p-2 rounded-lg hover:bg-japhub-gray-light text-japhub-gray-medium hover:text-japhub-black"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <p className="text-sm text-japhub-gray-medium">
                Cobranças são semanais; cada semana tem clientes e metas diferentes. Abaixo: clientes cobrados, pendentes, ligações reativas (cliente ligou precisando de apoio), meta e notas.
              </p>
              {semanalPorMes[selectedMonthWeeks].map((semana, idx) => (
                <div
                  key={idx}
                  className="border-2 border-japhub-gray-light rounded-xl p-5 bg-japhub-gray-light/50 hover:bg-japhub-gray-light transition-colors"
                >
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <h3 className="font-bold text-japhub-black">{semana.semanaLabel}</h3>
                    <span className="text-sm text-japhub-gray-medium">{semana.periodo}</span>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-bold ${
                        semana.metaCumprida ? 'bg-success-100 text-success-800' : 'bg-error-100 text-error-800'
                      }`}
                    >
                      {semana.metaCumprida ? 'Meta cumprida' : 'Meta não cumprida'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <CheckCircle className="w-4 h-4 text-success-600" />
                        <span className="text-sm font-medium">Clientes cobrados</span>
                      </div>
                      <p className="text-xl font-bold text-japhub-black">{semana.clientesCobrados}</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <Clock className="w-4 h-4 text-warning-600" />
                        <span className="text-sm font-medium">Pendentes</span>
                      </div>
                      <p className="text-xl font-bold text-japhub-black">{semana.clientesPendentes}</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <PhoneIncoming className="w-4 h-4 text-info-600" />
                        <span className="text-sm font-medium">Ligações reativas</span>
                      </div>
                      <p className="text-xl font-bold text-japhub-black">{semana.ligacoesReativas}</p>
                      <p className="text-sm text-japhub-gray-medium mt-0.5">Cliente ligou precisando de apoio</p>
                    </div>
                    <div className="bg-white rounded-lg p-3 border border-japhub-gray-light">
                      <div className="flex items-center gap-2 text-japhub-gray-medium mb-1">
                        <Target className="w-4 h-4 text-japhub-gray-medium" />
                        <span className="text-sm font-medium">Meta da semana</span>
                      </div>
                      <p className="text-sm font-bold text-japhub-black">R$ {semana.valorArrecadado.toLocaleString('pt-BR')}</p>
                      <p className="text-sm text-japhub-gray-medium">Meta: R$ {semana.metaValor.toLocaleString('pt-BR')}</p>
                    </div>
                  </div>
                  {semana.notas ? (
                    <div className="flex gap-2 rounded-lg bg-warning-50 border border-warning-200 p-3">
                      <StickyNote className="w-4 h-4 text-warning-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-japhub-black whitespace-pre-wrap">{semana.notas}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-japhub-gray-medium italic">Nenhuma nota para esta semana.</p>
                  )}
                </div>
              ))}
            </div>
            <div className="sticky bottom-0 bg-japhub-gray-light border-t border-japhub-gray-light px-6 py-4 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedMonthWeeks(null)}
                className="px-6 py-2.5 h-11 bg-japhub-gray-dark text-white rounded-lg hover:bg-japhub-black font-medium transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </JappayPageScaffold>
  );
}
