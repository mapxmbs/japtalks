import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, FileText, User, Settings } from 'lucide-react';
import clsx from 'clsx';
import { useConfig } from '@/context/ConfigContext';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';

const FILTERS = [
  { id: 'todos', label: 'Todos', icon: Activity },
  { id: 'projeto', label: 'Projetos', icon: FileText },
  { id: 'usuario', label: 'Usuários', icon: User },
  { id: 'config', label: 'Configurações', icon: Settings },
] as const;

export function LogsPage() {
  const { activityLog } = useConfig();
  const [activeFilter, setActiveFilter] = useState<string>('todos');
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    let filtered = [...activityLog];

    // Aplicar filtro por tipo
    if (activeFilter !== 'todos') {
      filtered = filtered.filter((entry) => {
        if (activeFilter === 'projeto') return entry.entityType === 'projeto';
        if (activeFilter === 'usuario') return entry.entityType === 'membro';
        if (activeFilter === 'config')
          return (
            entry.entityType === 'permissao' ||
            entry.entityType === 'integracao' ||
            entry.entityType === 'campo'
          );
        return true;
      });
    }

    // Aplicar busca
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter((entry) =>
        entry.userName.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.entityName.toLowerCase().includes(q) ||
        entry.entityType.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [activityLog, activeFilter, search]);

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={[...FILTERS]}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        searchPlaceholder="Buscar por usuário, ação ou entidade..."
        searchValue={search}
        onSearchChange={setSearch}
      />

      <div className={clsx(DesignTokens.card.base, 'overflow-hidden')}>
        <ul className="divide-y divide-zinc-100">
          {filteredLogs.map((entry) => (
            <li key={entry.id} className="px-4 py-4 hover:bg-zinc-50/50">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className={clsx(DesignTokens.typography.body, DesignTokens.text.primary, 'font-medium')}>{entry.userName}</p>
                  <p className={clsx(DesignTokens.typography.body, DesignTokens.text.secondary, 'mt-0.5')}>{entry.action}</p>
                  <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'mt-1')}>
                    {entry.entityType} · {entry.entityName}
                  </p>
                </div>
                <time className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'whitespace-nowrap')} title={new Date(entry.timestamp).toLocaleString('pt-BR')}>
                  {formatDistanceToNow(new Date(entry.timestamp), { addSuffix: true, locale: ptBR })}
                </time>
              </div>
            </li>
          ))}
        </ul>
        {filteredLogs.length === 0 && (
          <div className={clsx('px-4 py-12 text-center', DesignTokens.text.tertiary)}>
            {activityLog.length === 0
              ? 'Nenhuma atividade registrada.'
              : 'Nenhuma atividade encontrada com os filtros selecionados.'}
          </div>
        )}
      </div>
    </div>
  );
}
