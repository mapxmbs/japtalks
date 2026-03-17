import React, { useState, useEffect } from 'react';
import { formatDistanceToNow, isToday, isYesterday, isThisWeek } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { projetosService, type JapActivityLogItem } from '@/services/projetos.service';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Activity } from 'lucide-react';

interface LogTabProps {
  projectId: string;
}

function groupByDate(items: JapActivityLogItem[]): { label: string; items: JapActivityLogItem[] }[] {
  const groups: { label: string; items: JapActivityLogItem[] }[] = [];
  let currentLabel = '';
  let currentItems: JapActivityLogItem[] = [];

  for (const item of items) {
    const d = new Date(item.criadoEm);
    let label: string;
    if (isToday(d)) label = 'Hoje';
    else if (isYesterday(d)) label = 'Ontem';
    else if (isThisWeek(d, { weekStartsOn: 0 })) label = 'Esta semana';
    else label = 'Mais antigos';

    if (label !== currentLabel) {
      if (currentItems.length) groups.push({ label: currentLabel, items: currentItems });
      currentLabel = label;
      currentItems = [];
    }
    currentItems.push(item);
  }
  if (currentItems.length) groups.push({ label: currentLabel, items: currentItems });
  return groups;
}

function actionText(item: JapActivityLogItem): string {
  const tipo = item.tipoAcao ?? 'alteração';
  const ref = item.refTipo === 'task' ? 'tarefa' : item.refTipo === 'milestone' ? 'marco' : 'item';
  return `${tipo} em ${ref}`;
}

export function LogTab({ projectId }: LogTabProps) {
  const [logs, setLogs] = useState<JapActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    projetosService.getLogs(projectId).then((res) => {
      const data = (res.data as { data?: JapActivityLogItem[] })?.data ?? [];
      setLogs(Array.isArray(data) ? data : []);
    }).catch(() => setLogs([])).finally(() => setLoading(false));
  }, [projectId]);

  const grouped = groupByDate(logs);

  if (loading) return <div className="animate-pulse h-24 bg-zinc-100 rounded-xl" />;
  if (logs.length === 0) {
    return (
      <EmptyState
        icon={<Activity className="h-12 w-12" />}
        title="Nenhuma atividade"
        description="As ações no projeto aparecerão aqui."
      />
    );
  }

  return (
    <div className="space-y-6">
      {grouped.map((g) => (
        <section key={g.label}>
          <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">{g.label}</h3>
          <ul className="space-y-2">
            {g.items.map((item) => (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-lg border border-zinc-100 bg-white p-3"
              >
                <Avatar
                  initials={item.autor?.name?.slice(0, 2).toUpperCase() ?? '?'}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-zinc-800">
                    <span className="font-medium">{item.autor?.name ?? 'Usuário'}</span>
                    {' '}{actionText(item)}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {formatDistanceToNow(new Date(item.criadoEm), { addSuffix: true, locale: ptBR })}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
