import React, { useState, useEffect } from 'react';
import { formatDistanceToNow, isToday, isYesterday, isThisWeek, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Activity, Search, Filter, RefreshCw, CheckCircle, Edit, Trash2, Plus, Users, FileText, Target, History } from 'lucide-react';
import clsx from 'clsx';
import { projetosService, type JapActivityLogItem } from '@/services/projetos.service';
import { Avatar } from '@/components/ui/Avatar';

const STYLES = {
  section: 'rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl transition-all duration-200',
  label: 'text-sm font-semibold text-zinc-700',
  body: 'text-sm text-zinc-700 leading-relaxed',
  muted: 'text-sm text-zinc-500',
  small: 'text-xs text-zinc-600',
};

interface LogTabProps {
  projectId: string;
  onShowHistory?: () => void;
}

const ACTION_ICONS: Record<string, React.ElementType> = {
  criação: Plus,
  conclusão: CheckCircle,
  edição: Edit,
  exclusão: Trash2,
  atribuição: Users,
  alteração: Edit,
};

const ACTION_COLORS: Record<string, string> = {
  criação: 'bg-emerald-100 text-emerald-600',
  conclusão: 'bg-blue-100 text-blue-600',
  edição: 'bg-amber-100 text-amber-600',
  exclusão: 'bg-red-100 text-red-600',
  atribuição: 'bg-violet-100 text-violet-600',
  alteração: 'bg-zinc-100 text-zinc-600',
};

const REF_ICONS: Record<string, React.ElementType> = {
  task: CheckCircle,
  milestone: Target,
  note: FileText,
  project: Activity,
};

function groupByDate(items: JapActivityLogItem[]): { label: string; date: string; items: JapActivityLogItem[] }[] {
  const groups: { label: string; date: string; items: JapActivityLogItem[] }[] = [];
  let currentLabel = '';
  let currentItems: JapActivityLogItem[] = [];

  for (const item of items) {
    const d = new Date(item.criadoEm);
    let label: string;
    let dateStr: string;
    if (isToday(d)) {
      label = 'Hoje';
      dateStr = format(d, "dd 'de' MMMM", { locale: ptBR });
    } else if (isYesterday(d)) {
      label = 'Ontem';
      dateStr = format(d, "dd 'de' MMMM", { locale: ptBR });
    } else if (isThisWeek(d, { weekStartsOn: 0 })) {
      label = 'Esta semana';
      dateStr = format(d, "EEEE, dd 'de' MMMM", { locale: ptBR });
    } else {
      label = 'Mais antigos';
      dateStr = format(d, "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    }

    if (label !== currentLabel) {
      if (currentItems.length) groups.push({ label: currentLabel, date: dateStr, items: currentItems });
      currentLabel = label;
      currentItems = [];
    }
    currentItems.push(item);
  }
  if (currentItems.length) groups.push({ label: currentLabel, date: '', items: currentItems });
  return groups;
}

function getActionText(item: JapActivityLogItem): { action: string; target: string } {
  const tipo = item.tipoAcao ?? 'alteração';
  const ref = item.refTipo === 'task' ? 'tarefa' : item.refTipo === 'milestone' ? 'marco' : item.refTipo === 'note' ? 'nota' : 'projeto';
  
  const actionMap: Record<string, string> = {
    criação: 'criou',
    conclusão: 'concluiu',
    edição: 'editou',
    exclusão: 'excluiu',
    atribuição: 'atribuiu',
    alteração: 'alterou',
  };

  return {
    action: actionMap[tipo] ?? tipo,
    target: ref,
  };
}

export function LogTab({ projectId, onShowHistory }: LogTabProps) {
  const [logs, setLogs] = useState<JapActivityLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchLogs = () => {
    setLoading(true);
    projetosService.getLogs(projectId).then((res) => {
      const data = (res.data as { data?: JapActivityLogItem[] })?.data ?? [];
      setLogs(Array.isArray(data) ? data : []);
    }).catch(() => setLogs([])).finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLogs();
  }, [projectId]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchLogs();
    setTimeout(() => setRefreshing(false), 500);
  };

  const filteredLogs = logs.filter((l) =>
    (l.autor?.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (l.tipoAcao ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const grouped = groupByDate(filteredLogs);

  if (loading) {
    return (
      <div className={STYLES.section}>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-zinc-200 rounded w-1/4"></div>
          <div className="h-16 bg-zinc-100 rounded"></div>
          <div className="h-16 bg-zinc-100 rounded"></div>
          <div className="h-16 bg-zinc-100 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className={STYLES.section}>
      {/* Controles */}
      <div className="flex flex-wrap items-center gap-3 mb-4 pb-4 border-b border-zinc-100">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input
            type="text"
            placeholder="Buscar atividade..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-zinc-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-zinc-400"
          />
        </div>
        <div className="flex items-center gap-3 ml-auto">
          <button className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors">
            <Filter className="h-4 w-4" />
            Filtrar
          </button>
          {onShowHistory && (
            <button
              onClick={onShowHistory}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
              title="Ver histórico de alterações"
            >
              <History className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={handleRefresh}
            className={clsx(
              'p-2 rounded-xl border border-zinc-300 text-zinc-600 hover:bg-zinc-50 transition-colors',
              refreshing && 'animate-spin'
            )}
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stats inline */}
      <div className="flex flex-wrap items-center gap-4 text-sm mb-6">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-zinc-900">{logs.length}</span>
          <span className="text-zinc-700 font-medium">atividades</span>
        </div>
        <span className="text-zinc-400">•</span>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-xs font-bold">
            {logs.filter((l) => isToday(new Date(l.criadoEm))).length}
          </span>
          <span className="text-blue-700 font-medium">hoje</span>
        </div>
        <span className="text-zinc-400">•</span>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">
            {logs.filter((l) => isThisWeek(new Date(l.criadoEm), { weekStartsOn: 0 })).length}
          </span>
          <span className="text-emerald-700 font-medium">esta semana</span>
        </div>
        <span className="text-zinc-400">•</span>
        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-violet-100 text-violet-700 text-xs font-bold">
            {new Set(logs.map((l) => l.autor?.id)).size}
          </span>
          <span className="text-violet-700 font-medium">participantes</span>
        </div>
      </div>

      {/* Empty state */}
      {filteredLogs.length === 0 ? (
        <div className="text-center py-12">
          <Activity className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
          <p className={STYLES.muted}>Nenhuma atividade encontrada.</p>
          <p className={clsx(STYLES.small, 'mt-1')}>As ações no projeto aparecerão aqui.</p>
        </div>
      ) : (
        /* Timeline */
        <div className="space-y-6">
          {grouped.map((g) => (
            <div key={g.label}>
              <div className="flex items-center gap-3 mb-4">
                <h3 className="text-sm font-semibold text-zinc-700">{g.label}</h3>
                <div className="flex-1 h-px bg-zinc-200"></div>
              </div>
              <div className="space-y-2">
                {g.items.map((item) => {
                  const { action, target } = getActionText(item);
                  const tipo = item.tipoAcao ?? 'alteração';
                  const ActionIcon = ACTION_ICONS[tipo] ?? Activity;
                  const colorClass = ACTION_COLORS[tipo] ?? 'bg-zinc-100 text-zinc-600';
                  const RefIcon = REF_ICONS[item.refTipo ?? 'project'] ?? Activity;

                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-4 p-4 rounded-xl bg-zinc-50 hover:bg-zinc-100 transition-all duration-200"
                    >
                      <div className={clsx('p-2 rounded-xl flex-shrink-0', colorClass)}>
                        <ActionIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Avatar
                            initials={item.autor?.name?.slice(0, 2).toUpperCase() ?? '?'}
                            size="sm"
                          />
                          <span className="font-semibold text-zinc-900">{item.autor?.name ?? 'Usuário'}</span>
                          <span className={STYLES.body}>{action}</span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-zinc-200 text-xs font-medium text-zinc-700">
                            <RefIcon className="h-3 w-3" />
                            {target}
                          </span>
                        </div>
                        <p className={clsx(STYLES.small, 'mt-1')}>
                          {formatDistanceToNow(new Date(item.criadoEm), { addSuffix: true, locale: ptBR })}
                          {' · '}
                          {format(new Date(item.criadoEm), 'HH:mm', { locale: ptBR })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
