import React from 'react';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import type { ChecklistExecution } from '@/types/vehicle';

interface ChecklistSidebarProps {
  lastExecution?: ChecklistExecution | null;
  loading?: boolean;
}

export const ChecklistSidebar: React.FC<ChecklistSidebarProps> = ({ lastExecution, loading }) => {
  const failures = lastExecution?.items.filter((i) => i.passed === false) ?? [];
  const score = lastExecution?.score ?? null;
  const scoreColor =
    score === null ? 'text-gray-400' : score >= 90 ? 'text-green-600' : score >= 70 ? 'text-yellow-600' : 'text-red-600';
  const scoreBorder =
    score === null
      ? 'border-gray-200 bg-gray-50'
      : score >= 90
      ? 'border-green-200 bg-green-50'
      : score >= 70
      ? 'border-yellow-200 bg-yellow-50'
      : 'border-red-200 bg-red-50';

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="space-y-4">
      {/* Last score */}
      <div className={`rounded-xl border p-4 ${scoreBorder}`}>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Última inspeção</p>
        {loading ? (
          <div className="animate-pulse h-8 bg-gray-200 rounded w-16" />
        ) : lastExecution ? (
          <>
            <div className={`text-3xl font-bold ${scoreColor}`}>{lastExecution.score}%</div>
            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {formatDate(lastExecution.startedAt)}
            </p>
          </>
        ) : (
          <p className="text-sm text-gray-400">Sem inspeções anteriores</p>
        )}
      </div>

      {/* Failures from last execution */}
      {failures.length > 0 && (
        <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
          <p className="text-xs font-semibold text-yellow-700 uppercase tracking-wider mb-2 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Problemas anteriores
          </p>
          <ul className="space-y-1">
            {failures.slice(0, 4).map((f) => (
              <li key={f.id} className="text-xs text-yellow-800 flex items-start gap-1.5">
                <span className="w-1 h-1 rounded-full bg-yellow-500 mt-1.5 flex-shrink-0" />
                {f.name}
              </li>
            ))}
            {failures.length > 4 && (
              <li className="text-xs text-yellow-600">+{failures.length - 4} mais</li>
            )}
          </ul>
        </div>
      )}

      {lastExecution && failures.length === 0 && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <p className="text-xs font-semibold text-green-700">Sem problemas na última inspeção</p>
          </div>
        </div>
      )}

      {/* Safety reminder */}
      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Lembrete</p>
        <p className="text-xs text-gray-600 leading-relaxed">
          Em caso de dúvidas, entre em contato com a equipe de manutenção antes de iniciar a operação.
        </p>
      </div>
    </div>
  );
};
