import { useState } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, Users, Target } from 'lucide-react';
import { CollaboratorDetail } from './CollaboratorDetail';
import type { CollaboratorDetailData } from './CollaboratorDetail';

const mockCollaborators: CollaboratorDetailData[] = [
  {
    id: 1,
    name: 'João Silva',
    avatar: 'J',
    meta: 50000,
    collected: 38500,
    performance: 77,
    performanceLevel: 'Bom',
    totalCalls: 245,
    successRate: 68,
    pendingTitles: 12,
    notes: 'Foco em clientes corporativos este mês. Revisitas agendadas para a próxima semana.',
    metaCumprida: false,
  },
  {
    id: 2,
    name: 'Maria Santos',
    avatar: 'M',
    meta: 35000,
    collected: 29800,
    performance: 85,
    performanceLevel: 'Ótimo',
    totalCalls: 312,
    successRate: 78,
    pendingTitles: 8,
    notes: 'Bom desempenho em ligações proativas. Manter ritmo nas revisitas.',
    metaCumprida: false,
  },
  {
    id: 3,
    name: 'Pedro Costa',
    avatar: 'P',
    meta: 25000,
    collected: 21300,
    performance: 85,
    performanceLevel: 'Ótimo',
    totalCalls: 198,
    successRate: 72,
    pendingTitles: 15,
    notes: 'Priorizar acordos pendentes de confirmação.',
    metaCumprida: false,
  },
  {
    id: 4,
    name: 'Ana Oliveira',
    avatar: 'A',
    meta: 45000,
    collected: 35600,
    performance: 79,
    performanceLevel: 'Bom',
    totalCalls: 276,
    successRate: 65,
    pendingTitles: 18,
    notes: '',
    metaCumprida: false,
  },
];

interface CollaboratorsPanelProps {
  onBack?: () => void;
}

export function CollaboratorsPanel({ onBack }: CollaboratorsPanelProps) {
  const [selectedCollaborator, setSelectedCollaborator] = useState<CollaboratorDetailData | null>(null);

  if (selectedCollaborator) {
    return (
      <CollaboratorDetail
        collaborator={selectedCollaborator}
        onBack={() => setSelectedCollaborator(null)}
      />
    );
  }

  const getPerformanceColor = (level: string) => {
    switch (level) {
      case 'Excelente':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'Ótimo':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Bom':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Ruim':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getProgressBarColor = (performance: number) => {
    if (performance >= 100) return 'bg-green-500';
    if (performance >= 80) return 'bg-blue-500';
    if (performance >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="mb-8">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4 transition-colors font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            Voltar
          </button>
        )}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Painel dos Colaboradores</h1>
            <p className="text-gray-600 mt-1">Acompanhe o desempenho de cada cobrador em tempo real</p>
          </div>
          <div className="flex items-center gap-3 bg-white rounded-xl px-6 py-3 border-2 border-gray-200 shadow-sm">
            <Users className="w-6 h-6 text-gray-600" />
            <div>
              <p className="text-sm text-gray-600">Total de Colaboradores</p>
              <p className="text-2xl font-bold text-gray-900">{mockCollaborators.length}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {mockCollaborators.map((collaborator) => (
          <button
            type="button"
            key={collaborator.id}
            onClick={() => setSelectedCollaborator(collaborator)}
            className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:shadow-xl hover:border-gray-300 transition-all cursor-pointer group text-left"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-black flex items-center justify-center text-white font-bold text-2xl group-hover:scale-110 transition-transform flex-shrink-0">
                  {collaborator.avatar}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{collaborator.name}</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border mt-1 ${getPerformanceColor(collaborator.performanceLevel)}`}>
                    {collaborator.performanceLevel}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-2xl font-bold text-gray-900">
                  {collaborator.performance}%
                  {collaborator.performance >= 60 ? (
                    <TrendingUp className="w-6 h-6 text-green-500" />
                  ) : (
                    <TrendingDown className="w-6 h-6 text-red-500" />
                  )}
                </div>
                <p className="text-sm text-gray-500">Desempenho</p>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Meta de Cobrança
                </span>
                <span className="text-sm font-bold text-gray-900">
                  {((collaborator.collected / collaborator.meta) * 100).toFixed(0)}%
                </span>
              </div>
              <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${getProgressBarColor(collaborator.performance)} transition-all duration-500`}
                  style={{ width: `${Math.min((collaborator.collected / collaborator.meta) * 100, 100)}%` }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-xs text-gray-600">
                  R$ {collaborator.collected.toLocaleString('pt-BR')}
                </span>
                <span className="text-xs text-gray-600">
                  R$ {collaborator.meta.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                <p className="text-xs text-blue-600 font-medium mb-1">Ligações</p>
                <p className="text-lg font-bold text-blue-900">{collaborator.totalCalls}</p>
              </div>
              <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                <p className="text-xs text-green-600 font-medium mb-1">Taxa Sucesso</p>
                <p className="text-lg font-bold text-green-900">{collaborator.successRate}%</p>
              </div>
              <div className="bg-orange-50 rounded-lg p-3 border border-orange-200">
                <p className="text-xs text-orange-600 font-medium mb-1">Pendentes</p>
                <p className="text-lg font-bold text-orange-900">{collaborator.pendingTitles}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <p className="text-center text-sm text-gray-500 group-hover:text-blue-600 transition-colors">
                Clique para ver detalhes completos e editar configurações →
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
