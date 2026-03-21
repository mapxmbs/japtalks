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
        return 'bg-green-100 text-green-800 border-green-300';
      case 'Ótimo':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'Bom':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'Ruim':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-[#F0EFEE] text-black border-[#F0EFEE]';
    }
  };

  const getProgressBarColor = (performance: number) => {
    if (performance >= 100) return 'bg-green-500';
    if (performance >= 80) return 'bg-blue-500';
    if (performance >= 60) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  return (
    <div className="min-h-screen bg-[#F0EFEE] px-0 pb-8 pt-0">
      <div className="mb-6">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-[#827F7F] hover:text-black mb-4 transition-colors font-medium"
          >
            <ArrowLeft className="w-5 h-5" />
            Voltar
          </button>
        )}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-[30px] font-bold text-black">Painel dos Colaboradores</h1>
            <p className="text-[#827F7F] mt-1">Acompanhe o desempenho de cada cobrador em tempo real</p>
          </div>
          <div className="flex items-center gap-3 bg-white rounded-[20px] px-6 py-3 border-2 border-[#F0EFEE] shadow-sm">
            <Users className="w-5 h-5 text-[#827F7F]" />
            <div>
              <p className="text-[14px] text-[#827F7F]">Total de Colaboradores</p>
              <p className="text-[24px] font-bold text-black">{loading ? '—' : collaborators.length}</p>
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="text-center py-12 text-[#827F7F]">Carregando colaboradores...</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {!loading && collaborators.map((collaborator) => (
          <button
            type="button"
            key={collaborator.id}
            onClick={() => setSelectedCollaborator(collaborator)}
            className="bg-white rounded-[20px] border-2 border-[#F0EFEE] p-6 hover:shadow-lg hover:-translate-y-1 duration-200 cursor-pointer group text-left"
          >
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-black flex items-center justify-center text-white font-bold text-2xl group-hover:scale-110 transition-transform flex-shrink-0">
                  {collaborator.avatar}
                </div>
                <div>
                  <h3 className="text-[20px] font-bold text-black">{collaborator.name}</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-[14px] font-medium border mt-1 ${getPerformanceColor(collaborator.performanceLevel)}`}>
                    {collaborator.performanceLevel}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1 text-[24px] font-bold text-black">
                  {collaborator.performance}%
                  {collaborator.performance >= 60 ? (
                    <TrendingUp className="w-5 h-5 text-green-500" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-500" />
                  )}
                </div>
                <p className="text-[14px] text-[#827F7F]">Desempenho</p>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-[14px] font-semibold text-[#827F7F] flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Meta de Cobrança
                </span>
                <span className="text-[14px] font-bold text-black">
                  {((collaborator.collected / collaborator.meta) * 100).toFixed(0)}%
                </span>
              </div>
              <div className="h-3 bg-[#F0EFEE] rounded-full overflow-hidden">
                <div
                  className={`h-full ${getProgressBarColor(collaborator.performance)} transition-all duration-500`}
                  style={{ width: `${collaborator.meta > 0 ? Math.min((collaborator.collected / collaborator.meta) * 100, 100) : 0}%` }}
                />
              </div>
              <div className="flex justify-between mt-2">
                <span className="text-[12px] text-[#827F7F]">
                  R$ {collaborator.collected.toLocaleString('pt-BR')}
                </span>
                <span className="text-[12px] text-[#827F7F]">
                  R$ {collaborator.meta.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-50 rounded-[12px] p-3 border border-blue-200">
                <p className="text-[12px] text-blue-600 font-medium mb-1">Ligações</p>
                <p className="text-[18px] font-bold text-blue-900">{collaborator.totalCalls}</p>
              </div>
              <div className="bg-green-50 rounded-[12px] p-3 border border-green-200">
                <p className="text-[12px] text-green-600 font-medium mb-1">Taxa Sucesso</p>
                <p className="text-[18px] font-bold text-green-900">{collaborator.successRate}%</p>
              </div>
              <div className="bg-orange-50 rounded-[12px] p-3 border border-orange-200">
                <p className="text-[12px] text-orange-600 font-medium mb-1">Pendentes</p>
                <p className="text-[18px] font-bold text-orange-900">{collaborator.pendingTitles}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-[#F0EFEE]">
              <p className="text-center text-[14px] text-[#827F7F] group-hover:text-blue-600 transition-colors">
                Clique para ver detalhes completos e editar configurações →
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
