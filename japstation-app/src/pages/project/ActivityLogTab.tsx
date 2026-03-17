import React, { useState } from 'react';
import { MOCK_ACTIVITY } from '@/data/mockProject';

const FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'project', label: 'Relacionadas ao projeto' },
  { id: 'task', label: 'Relacionadas a tarefas' },
  { id: 'notes', label: 'Notas' },
];

export const ActivityLogTab: React.FC = () => {
  const [filter, setFilter] = useState('all');

  const fmtDate = (s: string) => new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
              filter === f.id
                ? 'bg-japhub-gray-dark text-white border-japhub-gray-dark'
                : 'bg-white text-japhub-text border-gray-200 hover:border-japhub-gray-medium'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-md border border-gray-200 divide-y divide-gray-100">
        {MOCK_ACTIVITY.map((entry) => (
          <div key={entry.id} className="px-6 py-4 flex gap-4">
            <div className="w-10 h-10 rounded-full bg-japhub-gray-light flex items-center justify-center text-sm font-semibold text-japhub-gray-dark flex-shrink-0">
              {entry.authorName.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-japhub-text">
                <span className="font-medium">{entry.authorName}</span>
                {' '}{entry.action}
              </p>
              {entry.dueDateContext && (
                <p className="text-xs text-japhub-gray-medium mt-0.5">{entry.dueDateContext}</p>
              )}
              <p className="text-xs text-japhub-gray-medium mt-1">{fmtDate(entry.createdAt)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
