import { useState, useEffect } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, Users, Target } from 'lucide-react';
import { CollaboratorDetail } from './CollaboratorDetail';
import type { CollaboratorDetailData } from './CollaboratorDetail';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';

interface CollaboratorsPanelProps {
  onBack?: () => void;
}

export function CollaboratorsPanel({ onBack }: CollaboratorsPanelProps) {
  const [collaborators, setCollaborators] = useState<CollaboratorDetailData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCollaborator, setSelectedCollaborator] = useState<CollaboratorDetailData | null>(null);

  useEffect(() => {
    japreceiveApi.getCobradoresResumo()
      .then((data) => setCollaborators(data))
      .catch(() => setCollaborators([]))
      .finally(() => setLoading(false));
  }, []);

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
        return 'bg-success-100 text-success-800 border-success-300';
      case 'Ótimo':
        return 'bg-info-100 text-info-800 border-info-300';
      case 'Bom':
        return 'bg-warning-100 text-warning-800 border-warning-300';
      case 'Ruim':
        return 'bg-error-100 text-error-800 border-error-300';
      default:
        return 'bg-japhub-gray-light text-japhub-black border-japhub-gray-light';
    }
  };

  const getProgressBarColor = (performance: number) => {
    if (performance >= 100) return 'bg-success-500';
    if (performance >= 80) return 'bg-info-500';
    if (performance >= 60) return 'bg-warning-500';
    return 'bg-error-500';
  };

  return (
    <div className="min-h-screen bg-japhub-gray-light px-0 pb-8 pt-0">
      <div className="mb-6">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-japhub-gray-medium hover:text-japhub-black mb-4 transition-colors font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            Voltar
          </button>
        )}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-japhub-black">Painel dos Colaboradores</h1>
            <p className="text-japhub-gray-medium mt-1">Acompanhe o desempenho de cada cobrador em tempo real</p>
          </div>
          <div className="flex items-center gap-3 bg-white rounded-xl px-6 py-3 border-2 border-japhub-gray-light shadow-sm">
            <Users className="w-5 h-5 text-japhub-gray-medium" />
            <div>
              <p className="text-sm text-japhub-gray-medium">Total de Colaboradores</p>
              <p className="text-2xl font-bold text-japhub-black">{loading ? '—' : collaborators.length}</p>
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="text-center py-12 text-japhub-gray-medium">Carregando colaboradores...</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {!loading && collaborators.map((collaborator) => (
          <button
            type="button"
            key={collaborator.id}
            onClick={() => setSelectedCollaborator(collaborator)}
            className="bg-white rounded-xl border-2 border-japhub-gray-light p-6 hover:shadow-lg hover:-translate-y-1 duration-200 cursor-pointer group text-left"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-bold text-2xl group-hover:scale-110 transition-transform flex-shrink-0">
                  {collaborator.avatar}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-japhub-black">{collaborator.name}</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border mt-1 ${getPerformanceColor(collaborator.performanceLevel)}`}>
                    {collaborator.performanceLevel}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-2xl font-bold text-japhub-black">
                  {collaborator.performance}%
                  {collaborator.performance >= 60 ? (
                    <TrendingUp className="w-5 h-5 text-success-600" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-error-600" />
                  )}
                </div>
                <p className="text-sm text-japhub-gray-medium">Desempenho</p>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-semibold text-japhub-gray-medium flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Meta de Cobrança
                </span>
                <span className="text-sm font-bold text-japhub-black">
                  {((collaborator.collected / collaborator.meta) * 100).toFixed(0)}%
                </span>
              </div>
              <div className="h-3 bg-japhub-gray-light rounded-full overflow-hidden">
                <div
                  className={`h-full ${getProgressBarColor(collaborator.performance)} transition-all duration-500`}
                  style={{ width: `${collaborator.meta > 0 ? Math.min((collaborator.collected / collaborator.meta) * 100, 100) : 0}%` }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-xs text-japhub-gray-medium">
                  R$ {collaborator.collected.toLocaleString('pt-BR')}
                </span>
                <span className="text-xs text-japhub-gray-medium">
                  R$ {collaborator.meta.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-japhub-gray-light rounded-lg p-3 border border-neutral-200">
                <p className="text-xs text-japhub-gray-medium font-medium mb-1">Ligações</p>
                <p className="text-lg font-bold text-japhub-black">{collaborator.totalCalls}</p>
              </div>
              <div className="bg-japhub-gray-light rounded-lg p-3 border border-neutral-200">
                <p className="text-xs text-japhub-gray-medium font-medium mb-1">Taxa Sucesso</p>
                <p className="text-lg font-bold text-japhub-black">{collaborator.successRate}%</p>
              </div>
              <div className="bg-japhub-gray-light rounded-lg p-3 border border-neutral-200">
                <p className="text-xs text-japhub-gray-medium font-medium mb-1">Pendentes</p>
                <p className="text-lg font-bold text-japhub-black">{collaborator.pendingTitles}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-japhub-gray-light">
              <p className="text-center text-sm text-japhub-gray-medium group-hover:text-japhub-gray-dark transition-colors">
                Clique para ver detalhes completos e editar configurações →
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
