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
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-bold text-japhub-black">Colaboradores</h1>
            <p className="text-xs text-japhub-gray-medium mt-0.5">Desempenho dos cobradores em tempo real</p>
          </div>
          <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-neutral-200">
            <Users className="w-4 h-4 text-japhub-gray-medium" />
            <span className="text-sm font-semibold text-japhub-black">{loading ? '—' : collaborators.length}</span>
          </div>
        </div>
      </div>

      {loading && (
        <div className="text-center py-12 text-japhub-gray-medium">Carregando colaboradores...</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {!loading && collaborators.map((collaborator) => {
          const metaPct = collaborator.meta > 0 ? (collaborator.collected / collaborator.meta) * 100 : 0;
          const metaPctClamped = Math.min(metaPct, 100);

          return (
            <button
              type="button"
              key={collaborator.id}
              onClick={() => setSelectedCollaborator(collaborator)}
              className="bg-white rounded-xl border border-neutral-200 px-4 py-3.5 hover:shadow-md hover:border-neutral-300 transition-all duration-150 cursor-pointer group text-left"
            >
              {/* Header: avatar + nome + desempenho */}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                  {collaborator.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-japhub-black truncate">{collaborator.name}</h3>
                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium border ${getPerformanceColor(collaborator.performanceLevel)}`}>
                    {collaborator.performanceLevel}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-right flex-shrink-0">
                  <span className="text-lg font-bold text-japhub-black tabular-nums">{collaborator.performance}%</span>
                  {collaborator.performance >= 60 ? (
                    <TrendingUp className="w-3.5 h-3.5 text-success-600" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5 text-error-600" />
                  )}
                </div>
              </div>

              {/* Progress bar da meta */}
              <div className="mb-3">
                <div className="flex justify-between items-baseline mb-1">
                  <span className="text-[11px] font-medium text-japhub-gray-medium">Meta</span>
                  <span className="text-[11px] font-semibold text-japhub-black tabular-nums">{metaPct.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${getProgressBarColor(collaborator.performance)} transition-all duration-500`}
                    style={{ width: `${metaPctClamped}%` }}
                  />
                </div>
                <div className="flex justify-between mt-0.5">
                  <span className="text-[10px] text-neutral-400 tabular-nums">
                    R$ {collaborator.collected.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-[10px] text-neutral-400 tabular-nums">
                    R$ {collaborator.meta.toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>

              {/* Stats inline */}
              <div className="flex items-center gap-4 pt-2.5 border-t border-neutral-100 text-[11px]">
                <div>
                  <span className="text-neutral-400">Ligações</span>
                  <span className="ml-1 font-semibold text-japhub-black tabular-nums">{collaborator.totalCalls}</span>
                </div>
                <div>
                  <span className="text-neutral-400">Sucesso</span>
                  <span className="ml-1 font-semibold text-japhub-black tabular-nums">{collaborator.successRate}%</span>
                </div>
                <div>
                  <span className="text-neutral-400">Pendentes</span>
                  <span className="ml-1 font-semibold text-japhub-black tabular-nums">{collaborator.pendingTitles}</span>
                </div>
                <span className="ml-auto text-neutral-300 group-hover:text-neutral-500 transition-colors">→</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
