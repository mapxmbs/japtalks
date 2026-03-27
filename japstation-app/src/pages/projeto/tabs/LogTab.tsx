import React, { useState, useEffect } from 'react';
import { formatDistanceToNow, isToday, isYesterday, isThisWeek, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Activity, RefreshCw, CheckCircle, Edit, Trash2, Plus, Users, FileText, Target, History, Layers, Calendar } from 'lucide-react';
import clsx from 'clsx';
import { projetosService, type JapActivityLogItem } from '@/services/projetos.service';
import { Avatar } from '@/components/ui/Avatar';
import { DesignTokens } from '@/constants/designTokens';
import {
  ProjectTabCard,
  ProjectTabToolbar,
  projectTabPillClass,
} from '@/components/layout/ProjectTabToolbar';

const STYLES = {
  section: clsx(DesignTokens.border.radiusLarge, 'border-0', DesignTokens.bg.primary, DesignTokens.card.padding, 'shadow-xl', DesignTokens.animation.transition),
  label: clsx(DesignTokens.typography.label, DesignTokens.text.secondary),
  body: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary, 'leading-relaxed'),
  muted: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary),
  small: clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary),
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
  const [logPeriod, setLogPeriod] = useState<'todas' | 'hoje' | 'semana'>('todas');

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

  const periodFiltered = logs.filter((l) => {
    const d = new Date(l.criadoEm);
    if (logPeriod === 'hoje') return isToday(d);
    if (logPeriod === 'semana') return isThisWeek(d, { weekStartsOn: 0 });
    return true;
  });

  const filteredLogs = periodFiltered.filter(
    (l) =>
      (l.autor?.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (l.tipoAcao ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const countHoje = logs.filter((l) => isToday(new Date(l.criadoEm))).length;
  const countSemana = logs.filter((l) => isThisWeek(new Date(l.criadoEm), { weekStartsOn: 0 })).length;

  const grouped = groupByDate(filteredLogs);

  if (loading) {
    return (
      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding)}>
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-zinc-200 rounded w-1/4"></div>
          <div className="h-16 bg-zinc-100 rounded"></div>
          <div className="h-16 bg-zinc-100 rounded"></div>
          <div className="h-16 bg-zinc-100 rounded"></div>
        </div>
      </div>
    );
  }

  const pt = DesignTokens.projectTab;

  return (
    <div className={DesignTokens.spacing.section}>
      <ProjectTabCard>
        <ProjectTabToolbar
          topRow={
            <>
              <button
                type="button"
                onClick={() => setLogPeriod('todas')}
                className={projectTabPillClass(logPeriod === 'todas')}
              >
                <Layers
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    logPeriod === 'todas' ? 'text-white' : DesignTokens.text.secondary
                  )}
                />
                <span className="truncate">Todas</span>
              </button>
              <button
                type="button"
                onClick={() => setLogPeriod('hoje')}
                className={projectTabPillClass(logPeriod === 'hoje')}
              >
                <Calendar
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    logPeriod === 'hoje' ? 'text-white' : 'text-blue-600'
                  )}
                />
                <span className="truncate">Hoje</span>
                {countHoje > 0 && (
                  <span
                    className={clsx(
                      'flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold',
                      logPeriod === 'hoje' ? 'bg-white/20 text-white' : 'bg-blue-500 text-white'
                    )}
                  >
                    {countHoje}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setLogPeriod('semana')}
                className={projectTabPillClass(logPeriod === 'semana')}
              >
                <Activity
                  className={clsx(
                    'h-4 w-4 flex-shrink-0',
                    logPeriod === 'semana' ? 'text-white' : 'text-emerald-600'
                  )}
                />
                <span className="truncate">Esta semana</span>
                {countSemana > 0 && (
                  <span
                    className={clsx(
                      'flex h-4 min-w-[18px] items-center justify-center rounded-full px-1 text-xs font-semibold',
                      logPeriod === 'semana' ? 'bg-white/20 text-white' : 'bg-emerald-500 text-white'
                    )}
                  >
                    {countSemana}
                  </span>
                )}
              </button>
            </>
          }
          searchPlaceholder="Buscar atividade..."
          searchValue={search}
          onSearchChange={setSearch}
          searchAriaLabel="Buscar atividade"
          trailing={
            <>
              <button
                type="button"
                onClick={handleRefresh}
                className={clsx(pt.iconBtn, refreshing && 'animate-spin')}
                title="Atualizar"
                aria-label="Atualizar log"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              {onShowHistory && (
                <button
                  type="button"
                  onClick={onShowHistory}
                  className={pt.iconBtn}
                  title="Ver histórico de alterações"
                  aria-label="Ver histórico de alterações"
                >
                  <History className="h-4 w-4" />
                </button>
              )}
            </>
          }
        />

        {/* Stats inline - padronizado */}
        <div className={clsx(DesignTokens.tabStats.container, DesignTokens.typography.bodySmall, 'pb-4 mb-4')}>
        <div className={DesignTokens.tabStats.item}>
          <span className={DesignTokens.tabStats.value}>{logs.length}</span>
          <span className={DesignTokens.tabStats.label}>atividades</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-blue-100 text-blue-700')}>
            {logs.filter((l) => isToday(new Date(l.criadoEm))).length}
          </span>
          <span className="text-blue-700 font-medium">hoje</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-emerald-100 text-emerald-700')}>
            {logs.filter((l) => isThisWeek(new Date(l.criadoEm), { weekStartsOn: 0 })).length}
          </span>
          <span className="text-emerald-700 font-medium">esta semana</span>
        </div>
        <span className={DesignTokens.tabStats.separator}>•</span>
        <div className={DesignTokens.tabStats.item}>
          <span className={clsx(DesignTokens.tabStats.badge, 'bg-violet-100 text-violet-700')}>
            {new Set(logs.map((l) => l.autor?.id)).size}
          </span>
          <span className="text-violet-700 font-medium">participantes</span>
        </div>
        </div>

        {/* Empty state / timeline */}
        {filteredLogs.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="h-12 w-12 text-zinc-300 mx-auto mb-3" />
            <p className={STYLES.muted}>Nenhuma atividade encontrada.</p>
            <p className={clsx(STYLES.small, 'mt-1')}>As ações no projeto aparecerão aqui.</p>
          </div>
        ) : (
          <div className={DesignTokens.spacing.section}>
            {grouped.map((g) => (
              <div key={g.label}>
                <div className={clsx('flex items-center mb-4', DesignTokens.spacing.gapSmall)}>
                  <h3 className={clsx(DesignTokens.typography.bodySmall, 'font-semibold', DesignTokens.text.secondary)}>{g.label}</h3>
                  <div className={clsx('flex-1 h-px', DesignTokens.bg.tertiary)}></div>
                </div>
                <div className={DesignTokens.spacing.gapSmall}>
                  {g.items.map((item) => {
                    const { action, target } = getActionText(item);
                    const tipo = item.tipoAcao ?? 'alteração';
                    const ActionIcon = ACTION_ICONS[tipo] ?? Activity;
                    const colorClass = ACTION_COLORS[tipo] ?? 'bg-zinc-100 text-zinc-600';
                    const RefIcon = REF_ICONS[item.refTipo ?? 'project'] ?? Activity;

                    return (
                      <div
                        key={item.id}
                        className={clsx('flex items-start p-4', DesignTokens.border.radius, DesignTokens.bg.secondary, 'hover:bg-zinc-100', DesignTokens.animation.transition, DesignTokens.spacing.gap)}
                      >
                        <div className={clsx('p-2 rounded-xl flex-shrink-0', colorClass)}>
                          <ActionIcon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className={clsx('flex items-center flex-wrap', DesignTokens.spacing.gapSmall)}>
                            <Avatar
                              initials={item.autor?.name?.slice(0, 2).toUpperCase() ?? '?'}
                              size="sm"
                            />
                            <span className={clsx('font-semibold', DesignTokens.text.primary)}>{item.autor?.name ?? 'Usuário'}</span>
                            <span className={STYLES.body}>{action}</span>
                            <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-lg', DesignTokens.bg.secondary, 'border-0', DesignTokens.typography.bodySmall, 'font-medium', DesignTokens.text.secondary)}>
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
      </ProjectTabCard>
    </div>
  );
}
