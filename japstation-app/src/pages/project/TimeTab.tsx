import React from 'react';
import { UserPlus } from 'lucide-react';
import type { Project } from '@/types/project';

interface TimeTabProps {
  project: Project;
}

export const TimeTab: React.FC<TimeTabProps> = ({ project }) => {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold text-japhub-text">Time do projeto</h3>
        <button
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 bg-white text-japhub-text text-sm font-medium hover:bg-gray-50"
        >
          <UserPlus className="w-4 h-4" />
          Adicionar membros
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {project.members.map((m) => (
          <div
            key={m.id}
            className="bg-white rounded-2xl shadow-md border border-gray-200 p-6"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-japhub-gray-light border flex items-center justify-center text-lg font-semibold text-japhub-gray-dark flex-shrink-0">
                {m.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-japhub-text">{m.name}</p>
                {m.role && <p className="text-sm text-japhub-gray-medium">{m.role}</p>}
                {m.email && <p className="text-xs text-japhub-gray-medium mt-0.5">{m.email}</p>}
                {/* Carga: X/Y ativas (Z atrasadas) */}
                <div className="mt-3">
                  <p className="text-sm font-medium text-japhub-text">
                    {m.activeTasks}/{m.totalActive} ativas
                    {m.overdue > 0 && (
                      <span className="text-red-600 ml-1">({m.overdue} atrasadas)</span>
                    )}{' '}
                    · {m.planned} planejadas
                  </p>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-japhub-gray-dark rounded-full"
                      style={{
                        width: `${m.totalActive ? Math.min(100, (m.activeTasks / m.totalActive) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-3 text-sm font-medium text-japhub-gray-dark hover:underline"
                >
                  Ver tarefas
                </button>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-japhub-gray-medium">
                  {m.overviewEmails !== undefined && (
                    <span>E-mail visão geral: {m.overviewEmails ? 'Sim' : 'Não'}</span>
                  )}
                  {m.taskEmails !== undefined && (
                    <span>E-mail tarefas: {m.taskEmails ? 'Sim' : 'Não'}</span>
                  )}
                  {m.projectView && (
                    <span>Visualização: {m.projectView === 'full' ? 'Completa' : 'Restrita'}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
