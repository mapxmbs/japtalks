import React, { useState, useMemo, useEffect } from 'react';
import { Activity, FileText, User, Settings } from 'lucide-react';
import clsx from 'clsx';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { inicioService, type DashboardActivityItem } from '@/services/inicio.service';

const FILTERS = [
  { id: 'todos', label: 'Todos', icon: Activity },
  { id: 'projeto', label: 'Projetos', icon: FileText },
  { id: 'tarefa', label: 'Tarefas', icon: User },
  { id: 'milestone', label: 'Marcos', icon: Settings },
] as const;

export function LogsPage() {
  const [logs, setLogs] = useState<DashboardActivityItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>('todos');
  const [search, setSearch] = useState('');

  useEffect(() => {
    inicioService.getDashboard()
      .then((res) => {
        const d = (res.data as { data?: { feedAtividade?: DashboardActivityItem[] } })?.data;
        setLogs(d?.feedAtividade ?? []);
      })
      .catch(() => {});
  }, []);

  const filteredLogs = useMemo(() => {
    let filtered = [...logs];

    if (activeFilter !== 'todos') {
      filtered = filtered.filter((entry) => entry.refTipo === activeFilter);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((entry) =>
        (entry.autor?.name?.toLowerCase().includes(q) ?? false) ||
        entry.tipoAcao.toLowerCase().includes(q) ||
        entry.refTipo.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [logs, activeFilter, search]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchPlaceholder="Buscar por usuário, ação ou tipo..."
        searchValue={search}
        onSearchChange={setSearch}
      />

      <div className={clsx(DesignTokens.card.base, 'overflow-hidden')}>
        <ul className="divide-y divide-zinc-100">
          {filteredLogs.map((entry) => (
            <li key={entry.id} className="px-4 py-4 hover:bg-zinc-50/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, 'font-medium')}>
                    {entry.autor?.name ?? 'Usuário'}
                  </p>
                  <p className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, 'mt-0.5')}>
                    {entry.tipoAcao} em {entry.refTipo === 'task' ? 'tarefa' : entry.refTipo === 'milestone' ? 'marco' : entry.refTipo === 'project' ? 'projeto' : 'item'}
                  </p>
                </div>
                <time className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'whitespace-nowrap')} title={new Date(entry.criadoEm).toLocaleString('pt-BR')}>
                  {formatDistanceToNow(new Date(entry.criadoEm), { addSuffix: true, locale: ptBR })}
                </time>
              </div>
            </li>
          ))}
        </ul>
        {filteredLogs.length === 0 && (
          <div className={clsx('px-4 py-12 text-center', DesignTokens.text.tertiary)}>
            {logs.length === 0
              ? 'Nenhuma atividade registrada.'
              : 'Nenhuma atividade encontrada com os filtros selecionados.'}
          </div>
        )}
      </div>
    </div>
  );
}
