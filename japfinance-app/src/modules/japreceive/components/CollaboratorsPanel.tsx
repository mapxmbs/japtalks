import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, TrendingUp, TrendingDown, Users } from 'lucide-react';
import { PageToolbar } from '@japhub/shared';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { CollaboratorDetail } from './CollaboratorDetail';
import type { CollaboratorDetailData } from './CollaboratorDetail';
import { japreceiveApi } from '../../../services/japreceive/japreceiveApi';

const MOCK_COLLABORATORS: CollaboratorDetailData[] = [
  {
    id: '1',
    name: 'Maria Santos',
    avatar: 'MS',
    performance: 92,
    performanceLevel: 'Excelente',
    meta: 150_000,
    collected: 138_000,
    totalCalls: 245,
    successRate: 78,
    pendingTitles: 12,
  },
  {
    id: '2',
    name: 'João Pereira',
    avatar: 'JP',
    performance: 85,
    performanceLevel: 'Ótimo',
    meta: 120_000,
    collected: 102_000,
    totalCalls: 198,
    successRate: 72,
    pendingTitles: 18,
  },
  {
    id: '3',
    name: 'Ana Costa',
    avatar: 'AC',
    performance: 76,
    performanceLevel: 'Bom',
    meta: 100_000,
    collected: 76_000,
    totalCalls: 167,
    successRate: 65,
    pendingTitles: 24,
  },
  {
    id: '4',
    name: 'Carlos Mendes',
    avatar: 'CM',
    performance: 68,
    performanceLevel: 'Bom',
    meta: 130_000,
    collected: 88_400,
    totalCalls: 210,
    successRate: 60,
    pendingTitles: 31,
  },
  {
    id: '5',
    name: 'Fernanda Lopes',
    avatar: 'FL',
    performance: 45,
    performanceLevel: 'Ruim',
    meta: 110_000,
    collected: 49_500,
    totalCalls: 134,
    successRate: 42,
    pendingTitles: 45,
  },
  {
    id: '6',
    name: 'Roberto Almeida',
    avatar: 'RA',
    performance: 95,
    performanceLevel: 'Excelente',
    meta: 160_000,
    collected: 152_000,
    totalCalls: 278,
    successRate: 82,
    pendingTitles: 8,
  },
];

interface CollaboratorsPanelProps {
  onBack?: () => void;
}

export function CollaboratorsPanel({ onBack }: CollaboratorsPanelProps) {
  const [collaborators, setCollaborators] = useState<CollaboratorDetailData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCollaborator, setSelectedCollaborator] = useState<CollaboratorDetailData | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    japreceiveApi
      .getCobradoresResumo()
      .then((data) => setCollaborators(data.length === 0 ? MOCK_COLLABORATORS : data))
      .catch(() => setCollaborators(MOCK_COLLABORATORS))
      .finally(() => setLoading(false));
  }, []);

  const filteredCollaborators = useMemo(() => {
    if (!search) return collaborators;
    const term = search.toLowerCase();
    return collaborators.filter(c => c.name.toLowerCase().includes(term));
  }, [search, collaborators]);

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
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          leadingSlot={
            onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="flex items-center gap-2 text-japhub-gray-medium hover:text-japhub-black transition-colors font-medium"
              >
                <ArrowLeft className="w-5 h-5" />
                Voltar
              </button>
            ) : undefined
          }
          searchPlaceholder="Buscar colaborador..."
          searchValue={search}
          onSearchChange={setSearch}
          rightActions={
            <div className="flex-shrink-0 h-10 inline-flex items-center gap-2 px-3 whitespace-nowrap rounded-lg bg-zinc-100 border-0 text-zinc-900 text-sm font-medium">
              <Users className="w-4 h-4" />
              <span className="font-semibold">{loading ? '—' : collaborators.length}</span>
            </div>
          }
        />
      }
    >

      {loading && (
        <div className="text-center py-12 text-japhub-gray-medium">Carregando colaboradores...</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {!loading && filteredCollaborators.map((collaborator) => {
          const metaPct = collaborator.meta > 0 ? (collaborator.collected / collaborator.meta) * 100 : 0;
          const metaPctClamped = Math.min(metaPct, 100);

          return (
            <button
              type="button"
              key={collaborator.id}
              onClick={() => setSelectedCollaborator(collaborator)}
              className="bg-white rounded-xl border border-japhub-gray-medium/15 px-4 py-3.5 hover:border-japhub-gray-medium/30 transition-all duration-150 cursor-pointer group text-left"
            >
              {/* Header: avatar + nome + desempenho */}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-japhub-gray-dark flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                  {collaborator.avatar}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-japhub-black truncate">{collaborator.name}</h3>
                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-sm font-medium border ${getPerformanceColor(collaborator.performanceLevel)}`}>
                    {collaborator.performanceLevel}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-right flex-shrink-0">
                  <span className="text-xl font-bold text-japhub-black tabular-nums">{collaborator.performance}%</span>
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
                  <span className="text-sm font-medium text-japhub-gray-medium">Meta</span>
                  <span className="text-sm font-semibold text-japhub-black tabular-nums">{metaPct.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 bg-japhub-gray-light rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${getProgressBarColor(collaborator.performance)} transition-all duration-500`}
                    style={{ width: `${metaPctClamped}%` }}
                  />
                </div>
                <div className="flex justify-between mt-0.5">
                  <span className="text-sm text-japhub-gray-medium/30 tabular-nums">
                    R$ {collaborator.collected.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-sm text-japhub-gray-medium/30 tabular-nums">
                    R$ {collaborator.meta.toLocaleString('pt-BR')}
                  </span>
                </div>
              </div>

              {/* Stats inline */}
              <div className="flex items-center gap-4 pt-2.5 border-t border-japhub-gray-light text-sm">
                <div>
                  <span className="text-japhub-gray-medium/30">Ligações</span>
                  <span className="ml-1 font-semibold text-japhub-black tabular-nums">{collaborator.totalCalls}</span>
                </div>
                <div>
                  <span className="text-japhub-gray-medium/30">Sucesso</span>
                  <span className="ml-1 font-semibold text-japhub-black tabular-nums">{collaborator.successRate}%</span>
                </div>
                <div>
                  <span className="text-japhub-gray-medium/30">Pendentes</span>
                  <span className="ml-1 font-semibold text-japhub-black tabular-nums">{collaborator.pendingTitles}</span>
                </div>
                <span className="ml-auto text-japhub-gray-medium/30 group-hover:text-japhub-gray-medium transition-colors">→</span>
              </div>
            </button>
          );
        })}
      </div>
    </JappayPageScaffold>
  );
}
