import React from 'react';
import { AlertTriangle, User, Building2 } from 'lucide-react';
import type { Project } from '@/types/project';

interface OverviewTabProps {
  project: Project;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ project }) => {
  const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString('pt-BR') : '—');
  const isOverdue = project.remainingDays != null && project.remainingDays < 0;
  const remainingLabel =
    project.remainingDays != null
      ? project.remainingDays < 0
        ? `${Math.abs(project.remainingDays)} dias (Atrasado)`
        : `${project.remainingDays} dias`
      : '—';

  return (
    <div className="space-y-6">
      {/* Relacionamento / stakeholders */}
      {(project.clientLabel || project.supplierLabel) && (
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-japhub-gray-medium mb-3">Relacionamento</h3>
          <div className="flex flex-wrap items-center gap-4">
            {project.supplierLabel && (
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-japhub-gray-light border flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-japhub-gray-medium" />
                </div>
                <span className="text-sm font-medium text-japhub-text">{project.supplierLabel}</span>
              </div>
            )}
            {project.clientLabel && (
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-japhub-gray-light border flex items-center justify-center">
                  <User className="w-5 h-5 text-japhub-gray-medium" />
                </div>
                <span className="text-sm font-medium text-japhub-text">{project.clientLabel}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Datas e prazos */}
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-japhub-gray-medium mb-4">Datas e prazos</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <p className="text-xs text-japhub-gray-medium">Data de início</p>
            <p className="text-sm font-medium text-japhub-text">{fmt(project.startDate)}</p>
          </div>
          <div>
            <p className="text-xs text-japhub-gray-medium">Data de término planejada</p>
            <p className="text-sm font-medium text-japhub-text">{fmt(project.plannedEndDate)}</p>
          </div>
          <div>
            <p className="text-xs text-japhub-gray-medium">Previsão de conclusão</p>
            <p className="text-sm font-medium text-japhub-text">{fmt(project.forecastEndDate)}</p>
          </div>
          <div>
            <p className="text-xs text-japhub-gray-medium">Tempo decorrido</p>
            <p className="text-sm font-medium text-japhub-text">{project.elapsedDays != null ? `${project.elapsedDays} dias` : '—'}</p>
          </div>
          <div>
            <p className="text-xs text-japhub-gray-medium">Tempo restante</p>
            <p className={`text-sm font-medium ${isOverdue ? 'text-red-600' : 'text-japhub-text'}`}>
              {remainingLabel}
            </p>
            {isOverdue && <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 inline-block" />}
          </div>
        </div>
      </div>

      {/* Barra de progresso */}
      <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
        <h3 className="text-sm font-semibold text-japhub-gray-medium mb-3">Progresso</h3>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-japhub-gray-dark rounded-full transition-all"
                style={{ width: `${project.progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-japhub-gray-medium mt-1">
              Concluído {project.progressPercent}% ({project.completedTasks} tarefas) · Restante {100 - project.progressPercent}% ({project.totalTasks - project.completedTasks} tarefas)
            </p>
          </div>
        </div>
      </div>

      {/* Marcos ativos */}
      {project.activeMilestones && project.activeMilestones.length > 0 && (
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-japhub-gray-medium mb-2">Marcos ativos</h3>
          <p className="text-sm text-japhub-text">{project.activeMilestones.join(', ')}</p>
        </div>
      )}

      {/* Cards de tarefas por entidade (referência: tarefas restantes + status) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[project.supplierLabel || 'Fornecedor', project.clientLabel || 'Cliente'].map((label, i) => (
          <div key={i} className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
            <h3 className="text-sm font-semibold text-japhub-text mb-4">{label}</h3>
            <p className="text-2xl font-bold text-japhub-black mb-2">
              {i === 0 ? project.totalTasks - project.completedTasks : 1}
            </p>
            <p className="text-xs text-japhub-gray-medium mb-4">Tarefas restantes</p>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-4">
              <div
                className="h-full bg-japhub-gray-dark rounded-full"
                style={{ width: `${project.progressPercent}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <span className="text-japhub-gray-medium">Não iniciada</span>
              <span className="font-medium text-right">0</span>
              <span className="text-japhub-gray-medium">Em andamento</span>
              <span className="font-medium text-right">{project.totalTasks - project.completedTasks}</span>
              <span className="text-japhub-gray-medium">Travado</span>
              <span className="font-medium text-right">0</span>
              <span className="text-japhub-gray-medium">Aprovar</span>
              <span className="font-medium text-right">0</span>
              <span className="text-japhub-gray-medium">Concluído</span>
              <span className="font-medium text-right">{project.completedTasks}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Staff PM */}
      {project.pmName && (
        <div className="bg-white rounded-2xl shadow-md border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-japhub-gray-medium mb-2">Gestor do projeto (PM)</h3>
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-japhub-gray-light border flex items-center justify-center text-lg font-semibold text-japhub-gray-dark">
              {project.pmName.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <p className="font-medium text-japhub-text">{project.pmName}</p>
              {project.pmContact && (
                <p className="text-sm text-japhub-gray-medium mt-0.5">{project.pmContact}</p>
              )}
              {project.pmNote && (
                <p className="text-sm text-japhub-gray-medium mt-2 p-3 bg-gray-50 rounded-lg">
                  Nota do PM: {project.pmNote}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
