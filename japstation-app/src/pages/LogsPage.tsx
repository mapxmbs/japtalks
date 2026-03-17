import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Activity } from 'lucide-react';
import { useConfig } from '@/context/ConfigContext';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function LogsPage() {
  const { activityLog } = useConfig();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Link
          to="/inicio"
          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao Início
        </Link>
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-zinc-100 p-2">
            <Activity className="h-6 w-6 text-zinc-700" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-zinc-900">Log de atividades</h1>
            <p className="text-sm text-zinc-500">Tudo o que cada usuário fez no módulo</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white shadow-card overflow-hidden">
        <ul className="divide-y divide-zinc-100">
          {activityLog.map((entry) => (
            <li key={entry.id} className="px-4 py-4 hover:bg-zinc-50/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900">{entry.userName}</p>
                  <p className="text-sm text-zinc-700 mt-0.5">{entry.action}</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    {entry.entityType} · {entry.entityName}
                  </p>
                </div>
                <time className="text-xs text-zinc-500 whitespace-nowrap" title={new Date(entry.timestamp).toLocaleString('pt-BR')}>
                  {formatDistanceToNow(new Date(entry.timestamp), { addSuffix: true, locale: ptBR })}
                </time>
              </div>
            </li>
          ))}
        </ul>
        {activityLog.length === 0 && (
          <div className="px-4 py-12 text-center text-zinc-500">Nenhuma atividade registrada.</div>
        )}
      </div>
    </div>
  );
}
