import { useState } from 'react';
import {
  ArrowLeft,
  Download,
  Edit,
  Save,
  X,
  TrendingUp,
  Phone,
  CheckCircle,
  AlertTriangle,
  Calendar,
  DollarSign,
  Target,
} from 'lucide-react';

export interface CollaboratorDetailData {
  id: number;
  name: string;
  avatar: string;
  meta: number;
  collected: number;
  performance: number;
  performanceLevel: 'Ruim' | 'Bom' | 'Ótimo' | 'Excelente';
  totalCalls: number;
  successRate: number;
  pendingTitles: number;
}

interface CollaboratorDetailProps {
  collaborator: CollaboratorDetailData;
  onBack: () => void;
}

const monthlyPerformanceData = [
  { month: 'Janeiro', collected: 42000, meta: 50000, percentage: 84 },
  { month: 'Fevereiro', collected: 38500, meta: 50000, percentage: 77 },
  { month: 'Março', collected: 45200, meta: 50000, percentage: 90 },
  { month: 'Abril', collected: 39800, meta: 50000, percentage: 80 },
];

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

  const getPerformanceLevel = (percentage: number): string => {
    if (percentage >= performanceRules.excelente) return 'Excelente';
    if (percentage >= performanceRules.otimo) return 'Ótimo';
    if (percentage >= performanceRules.bom) return 'Bom';
    return 'Ruim';
  };

  const getPerformanceColor = (level: string) => {
    switch (level) {
      case 'Excelente':
        return 'bg-green-500';
      case 'Ótimo':
        return 'bg-blue-500';
      case 'Bom':
        return 'bg-yellow-500';
      case 'Ruim':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  const currentLevel = getPerformanceLevel(collaborator.performance);

  const handleExportReport = () => {
    // Em produção: chamar API para gerar e baixar relatório
    alert('Exportar Relatório: em breve integração com backend.');
  };

  const handleSaveRules = () => {
    setIsEditingRules(false);
    // Em produção: persistir regras no backend
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mb-8">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Voltar ao Painel
        </button>

        <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-8">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-full bg-black flex items-center justify-center text-white font-bold text-4xl">
                {collaborator.avatar}
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{collaborator.name}</h1>
                <div className="flex items-center gap-3">
                  <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-bold ${getPerformanceColor(currentLevel)} text-white`}>
                    {currentLevel}
                  </span>
                  <span className="text-2xl font-bold text-gray-900">{collaborator.performance}%</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportReport}
              className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium shadow-sm"
            >
              <Download className="w-4 h-4" />
              Exportar Relatório
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-xl border-2 border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <TrendingUp className="w-6 h-6 text-green-500" />
          </div>
          <p className="text-sm text-gray-600 mb-1">Arrecadado no Mês</p>
          <p className="text-2xl font-bold text-gray-900">R$ {collaborator.collected.toLocaleString('pt-BR')}</p>
          <p className="text-xs text-gray-500 mt-1">Meta: R$ {collaborator.meta.toLocaleString('pt-BR')}</p>
        </div>

        <div className="bg-white rounded-xl border-2 border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center">
              <Phone className="w-6 h-6 text-white" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Total de Ligações</p>
          <p className="text-2xl font-bold text-gray-900">{collaborator.totalCalls}</p>
          <p className="text-xs text-gray-500 mt-1">Últimos 30 dias</p>
        </div>

        <div className="bg-white rounded-xl border-2 border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-black flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
          </div>
          <p className="text-sm text-gray-600 mb-1">Taxa de Sucesso</p>
          <p className="text-2xl font-bold text-gray-900">{collaborator.successRate}%</p>
          <p className="text-xs text-gray-500 mt-1">Acordos fechados</p>
        </div>
      </div>

      {/* Regras de Desempenho */}
      <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Regras de Desempenho</h2>
            <p className="text-sm text-gray-600 mt-1">Configure os critérios de avaliação de desempenho</p>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingRules(!isEditingRules)}
            className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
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
              <div className="bg-red-50 border-2 border-red-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-red-900 mb-2">Ruim (≤ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.ruim}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, ruim: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white"
                />
                <p className="text-xs text-red-700 mt-2">Desempenho inferior ou igual a este valor</p>
              </div>

              <div className="bg-yellow-50 border-2 border-yellow-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-yellow-900 mb-2">Bom (≥ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.bom}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, bom: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 border border-yellow-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-transparent bg-white"
                />
                <p className="text-xs text-yellow-700 mt-2">Desempenho superior ou igual a este valor</p>
              </div>

              <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-blue-900 mb-2">Ótimo (≥ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.otimo}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, otimo: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                />
                <p className="text-xs text-blue-700 mt-2">Desempenho superior ou igual a este valor</p>
              </div>

              <div className="bg-green-50 border-2 border-green-300 rounded-lg p-4">
                <label className="block text-sm font-semibold text-green-900 mb-2">Excelente (≥ %)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={performanceRules.excelente}
                  onChange={(e) => setPerformanceRules((r) => ({ ...r, excelente: Number(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 border border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent bg-white"
                />
                <p className="text-xs text-green-700 mt-2">Desempenho superior ou igual a este valor</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={() => setIsEditingRules(false)}
                className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveRules}
                className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                <Save className="w-4 h-4" />
                Salvar Regras
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-red-900">Ruim</span>
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <p className="text-2xl font-bold text-red-900">≤ {performanceRules.ruim}%</p>
              <p className="text-xs text-red-700 mt-1">Precisa melhorar</p>
            </div>

            <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-yellow-900">Bom</span>
                <Target className="w-5 h-5 text-yellow-600" />
              </div>
              <p className="text-2xl font-bold text-yellow-900">≥ {performanceRules.bom}%</p>
              <p className="text-xs text-yellow-700 mt-1">No caminho certo</p>
            </div>

            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-blue-900">Ótimo</span>
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-blue-900">≥ {performanceRules.otimo}%</p>
              <p className="text-xs text-blue-700 mt-1">Acima da média</p>
            </div>

            <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-green-900">Excelente</span>
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-2xl font-bold text-green-900">≥ {performanceRules.excelente}%</p>
              <p className="text-xs text-green-700 mt-1">Performance máxima</p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Desempenho Mensal
          </h2>
          <div className="space-y-4">
            {monthlyPerformanceData.map((month, index) => {
              const level = getPerformanceLevel(month.percentage);
              return (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-900">{month.month}</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${getPerformanceColor(level)} text-white`}>
                        {level} {month.percentage}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${getPerformanceColor(level)} transition-all duration-500`}
                      style={{ width: `${Math.min(month.percentage, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-600 mt-2">
                    <span>R$ {month.collected.toLocaleString('pt-BR')}</span>
                    <span>Meta: R$ {month.meta.toLocaleString('pt-BR')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border-2 border-gray-200 p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Atividades Recentes</h2>
          <div className="space-y-4">
            {recentActivitiesData.map((activity, index) => (
              <div key={index} className="border-l-4 border-blue-500 bg-blue-50 rounded-r-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900">{activity.action}</p>
                    <p className="text-sm text-gray-600 mt-1">{activity.client}</p>
                  </div>
                  <span className="text-xs text-gray-500 whitespace-nowrap ml-2">{activity.date}</span>
                </div>
                <p className="text-sm text-blue-900 font-medium">{activity.result}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
