import { useState, useMemo } from 'react';
import clsx from 'clsx';
import { DesignTokens } from '@japhub/shared';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  BellOff,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ClipboardList,
  FileText,
  Flag,
  Gavel,
  Hash,
  LayoutDashboard,
  ListChecks,
  Mic,
  Pause,
  Play,
  Search,
  Shield,
  TrendingDown,
  TrendingUp,
  Users,
  Vote,
  XCircle,
} from 'lucide-react';
import { MetricCard } from '../../../components/ui/MetricCard';
import {
  JAPDAILY_AREAS,
  MOCK_AREA_METRICS,
  MOCK_TEAM_MEMBERS,
  MOCK_TASKS,
  MOCK_MY_DAY_TASKS,
  MOCK_MEETINGS,
  MOCK_DELIBERATIONS,
  MOCK_ALERTS,
  STATUS_CONFIG,
  PRIORITY_CONFIG,
  COMPLEXITY_CONFIG,
  MEETING_STATUS_CONFIG,
  DELIBERATION_STATUS_CONFIG,
  ALERT_SEVERITY_CONFIG,
  getScoreClassification,
  type TaskStatus,
  type AlertSeverity,
} from '../constants';

// ---------------------------------------------------------------------------
// Shared UI atoms
// ---------------------------------------------------------------------------

function SectionHeader({ title, subtitle, icon: Icon }: { title: string; subtitle: string; icon: React.ElementType }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-japhub-gray-dark text-white">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
      </div>
      <div className="min-w-0">
        <h2 className="text-lg font-semibold text-japhub-black tracking-tight">{title}</h2>
        <p className={clsx('text-sm mt-0.5', DesignTokens.japhub.text.secondary)}>{subtitle}</p>
      </div>
    </div>
  );
}

function ScoreBar({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' }) {
  const cls = getScoreClassification(score);
  return (
    <div className={clsx('w-full rounded-full overflow-hidden', size === 'sm' ? 'h-1.5' : 'h-2', 'bg-neutral-100')}>
      <div
        className={clsx('h-full rounded-full transition-all duration-700', cls.bar)}
        style={{ width: `${Math.max(Math.min(score, 100), 2)}%` }}
      />
    </div>
  );
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium', cfg.color, cfg.bg)}>
      <span className={clsx('h-1.5 w-1.5 rounded-full', cfg.dot)} aria-hidden />
      {cfg.label}
    </span>
  );
}

function TrendBadge({ value }: { value: number }) {
  if (value === 0) return null;
  const up = value > 0;
  return (
    <span className={clsx(
      'inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium tabular-nums',
      up ? 'text-success-700 bg-success-50' : 'text-error-700 bg-error-50',
    )}>
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? '+' : ''}{value}
    </span>
  );
}

function EmptyState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="h-10 w-10 text-japhub-gray-medium/30 mb-3" strokeWidth={1.5} />
      <p className="text-sm text-japhub-gray-medium">{message}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 1. VISÃO EXECUTIVA (COO)
// ---------------------------------------------------------------------------

export function JapDailyExecutivePanel() {
  const [sortBy, setSortBy] = useState<'score' | 'overdue' | 'area'>('score');

  const summary = useMemo(() => {
    const total = MOCK_AREA_METRICS.length;
    const avgScore = Math.round(MOCK_AREA_METRICS.reduce((s, a) => s + a.score, 0) / total);
    const totalOverdue = MOCK_AREA_METRICS.reduce((s, a) => s + a.overdue, 0);
    const totalBlocked = MOCK_AREA_METRICS.reduce((s, a) => s + a.blocked, 0);
    const totalAlerts = MOCK_AREA_METRICS.reduce((s, a) => s + a.alertCount, 0);
    const areasAttention = MOCK_AREA_METRICS.filter(a => a.score < 60).length;
    const totalCompleted = MOCK_AREA_METRICS.reduce((s, a) => s + a.completed, 0);
    const totalTasks = MOCK_AREA_METRICS.reduce((s, a) => s + a.totalTasks, 0);
    return { total, avgScore, totalOverdue, totalBlocked, totalAlerts, areasAttention, totalCompleted, totalTasks };
  }, []);

  const sorted = useMemo(() => {
    const arr = [...MOCK_AREA_METRICS];
    if (sortBy === 'score') arr.sort((a, b) => a.score - b.score);
    else if (sortBy === 'overdue') arr.sort((a, b) => b.overdue - a.overdue || a.score - b.score);
    else arr.sort((a, b) => a.area.localeCompare(b.area));
    return arr;
  }, [sortBy]);

  const avgCls = getScoreClassification(summary.avgScore);

  return (
    <div className="min-w-0 space-y-5 animate-fade-in">
      <SectionHeader
        icon={LayoutDashboard}
        title="Visão Executiva"
        subtitle="Painel COO — score por área, alertas ativos e indicadores consolidados"
      />

      {/* KPI cards */}
      <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
        <MetricCard icon={BarChart3} title="Score médio" value={String(summary.avgScore)} variant={summary.avgScore >= 70 ? 'success' : summary.avgScore >= 50 ? 'warning' : 'danger'} caption={avgCls.text} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CheckCircle2} title="Concluídas" value={`${summary.totalCompleted}/${summary.totalTasks}`} variant="success" caption="Este mês" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={AlertCircle} title="Vencidas" value={String(summary.totalOverdue)} variant={summary.totalOverdue > 0 ? 'danger' : 'neutral'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Pause} title="Bloqueadas" value={String(summary.totalBlocked)} variant={summary.totalBlocked > 0 ? 'warning' : 'neutral'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Bell} title="Alertas ativos" value={String(summary.totalAlerts)} variant={summary.totalAlerts > 3 ? 'danger' : summary.totalAlerts > 0 ? 'warning' : 'neutral'} caption={`${summary.areasAttention} área(s) em atenção`} layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Summary counters */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Vencidas hoje', value: summary.totalOverdue, alert: summary.totalOverdue > 0 },
          { label: 'Bloqueadas', value: summary.totalBlocked, alert: summary.totalBlocked > 0 },
          { label: 'Sem prazo', value: 12, alert: true },
          { label: 'Urgentes', value: 2, alert: true },
          { label: 'Áreas < 60', value: summary.areasAttention, alert: summary.areasAttention > 0 },
        ].map(c => (
          <span key={c.label} className={clsx(
            'rounded-lg border px-3 py-2 text-sm tabular-nums',
            c.alert && c.value > 0 ? 'border-error-200 bg-error-50 text-error-700' : 'border-japhub-gray-medium/20 bg-white text-japhub-gray-dark',
          )}>
            {c.label}: <strong className="font-semibold">{c.value}</strong>
          </span>
        ))}
      </div>

      {/* Sort bar */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium">Ordenar:</span>
        {(['score', 'overdue', 'area'] as const).map(s => (
          <button
            key={s}
            onClick={() => setSortBy(s)}
            className={clsx(
              'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
              sortBy === s ? 'bg-japhub-gray-dark text-white' : 'bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light',
            )}
          >
            {s === 'score' ? 'Score' : s === 'overdue' ? 'Vencidas' : 'Área A–Z'}
          </button>
        ))}
      </div>

      {/* Areas table */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-japhub-gray-medium/15 bg-japhub-gray-light/40">
                <th className="px-4 py-3 text-left font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide">Área</th>
                <th className="px-4 py-3 text-left font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide w-[180px]">Score</th>
                <th className="px-4 py-3 text-center font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide">Sem.</th>
                <th className="px-4 py-3 text-left font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide">Status</th>
                <th className="px-4 py-3 text-center font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide">Tarefas</th>
                <th className="px-4 py-3 text-center font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide">Vencidas</th>
                <th className="px-4 py-3 text-center font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide">Bloqueadas</th>
                <th className="px-4 py-3 text-left font-semibold text-japhub-gray-medium text-xs uppercase tracking-wide">Alerta</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(row => {
                const cls = getScoreClassification(row.score);
                return (
                  <tr key={row.areaId} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/30 transition-colors">
                    <td className="px-4 py-3 font-medium text-japhub-black whitespace-nowrap">{row.area}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className={clsx('text-sm font-bold tabular-nums w-8 text-right', cls.tone)}>{row.score}</span>
                        <div className="flex-1 min-w-[80px]">
                          <ScoreBar score={row.score} />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <TrendBadge value={row.weekTrend} />
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx('inline-flex items-center gap-1.5 text-sm font-medium', cls.tone)}>
                        <span className={clsx('h-2 w-2 rounded-full', cls.dot)} aria-hidden />
                        {cls.text}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm tabular-nums text-japhub-gray-dark">
                        <span className="font-semibold">{row.completed}</span>
                        <span className="text-japhub-gray-medium">/{row.totalTasks}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.overdue > 0 ? (
                        <span className="inline-flex items-center justify-center h-6 min-w-[1.5rem] rounded-md bg-error-50 px-1.5 text-xs font-bold text-error-700 tabular-nums">{row.overdue}</span>
                      ) : (
                        <span className="text-sm text-japhub-gray-medium">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.blocked > 0 ? (
                        <span className="inline-flex items-center justify-center h-6 min-w-[1.5rem] rounded-md bg-warning-50 px-1.5 text-xs font-bold text-warning-700 tabular-nums">{row.blocked}</span>
                      ) : (
                        <span className="text-sm text-japhub-gray-medium">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-japhub-gray-dark max-w-[200px] truncate">{row.topAlert}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. MEU TIME (GESTOR)
// ---------------------------------------------------------------------------

export function JapDailyTeamPanel() {
  const teamSummary = useMemo(() => {
    const avg = Math.round(MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.score, 0) / MOCK_TEAM_MEMBERS.length);
    const totalOverdue = MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.overdue, 0);
    const totalBlocked = MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.blocked, 0);
    const completionRate = Math.round(
      (MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.completed, 0) /
        Math.max(MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.totalTasks, 0), 1)) * 100
    );
    return { avg, totalOverdue, totalBlocked, completionRate };
  }, []);

  return (
    <div className="min-w-0 space-y-5 animate-fade-in">
      <SectionHeader
        icon={Users}
        title="Meu Time"
        subtitle="Score, tarefas e alertas — visível para gestores da área"
      />

      {/* KPI row */}
      <section className="grid items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={BarChart3} title="Score do time" value={String(teamSummary.avg)} variant={teamSummary.avg >= 70 ? 'success' : 'warning'} caption={getScoreClassification(teamSummary.avg).text} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CheckCircle2} title="Conclusão no prazo" value={`${teamSummary.completionRate}%`} variant={teamSummary.completionRate >= 70 ? 'success' : 'warning'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={AlertCircle} title="Tarefas vencidas" value={String(teamSummary.totalOverdue)} variant={teamSummary.totalOverdue > 0 ? 'danger' : 'neutral'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Pause} title="Bloqueadas" value={String(teamSummary.totalBlocked)} variant={teamSummary.totalBlocked > 0 ? 'warning' : 'neutral'} layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Team members */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
        <div className="px-4 py-3 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Colaboradores</h3>
        </div>
        <div className="divide-y divide-japhub-gray-medium/8">
          {MOCK_TEAM_MEMBERS.map(member => {
            const cls = getScoreClassification(member.score);
            return (
              <div key={member.id} className="px-4 py-3.5 hover:bg-japhub-gray-light/30 transition-colors">
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-white text-sm font-bold">
                    {member.avatar}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-medium text-japhub-black truncate">{member.name}</span>
                      <TrendBadge value={member.weekTrend} />
                    </div>
                    <span className="text-xs text-japhub-gray-medium">{member.role}</span>
                  </div>

                  {/* Score */}
                  <div className="text-right shrink-0 w-20">
                    <div className="flex items-center justify-end gap-1.5 mb-1">
                      <span className={clsx('text-lg font-bold tabular-nums', cls.tone)}>{member.score}</span>
                    </div>
                    <ScoreBar score={member.score} size="sm" />
                  </div>

                  {/* Task stats */}
                  <div className="hidden sm:flex items-center gap-2 shrink-0 ml-2">
                    <div className="text-center px-2">
                      <p className="text-xs text-japhub-gray-medium">Total</p>
                      <p className="text-sm font-semibold text-japhub-black tabular-nums">{member.totalTasks}</p>
                    </div>
                    <div className="text-center px-2">
                      <p className="text-xs text-japhub-gray-medium">Feitas</p>
                      <p className="text-sm font-semibold text-success-700 tabular-nums">{member.completed}</p>
                    </div>
                    {member.overdue > 0 && (
                      <div className="text-center px-2">
                        <p className="text-xs text-japhub-gray-medium">Vencidas</p>
                        <p className="text-sm font-bold text-error-700 tabular-nums">{member.overdue}</p>
                      </div>
                    )}
                    {member.blocked > 0 && (
                      <div className="text-center px-2">
                        <p className="text-xs text-japhub-gray-medium">Bloq.</p>
                        <p className="text-sm font-bold text-warning-700 tabular-nums">{member.blocked}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile task stats */}
                <div className="flex sm:hidden items-center gap-3 mt-2 ml-[52px] text-xs">
                  <span className="text-japhub-gray-medium">{member.totalTasks} tarefas</span>
                  <span className="text-success-700 font-medium">{member.completed} feitas</span>
                  {member.overdue > 0 && <span className="text-error-700 font-medium">{member.overdue} vencidas</span>}
                  {member.blocked > 0 && <span className="text-warning-700 font-medium">{member.blocked} bloq.</span>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. MEU DIA (COLABORADOR)
// ---------------------------------------------------------------------------

export function JapDailyMyDayPanel() {
  const score = 72;
  const weekTrend = 8;
  const cls = getScoreClassification(score);

  const groups = useMemo(() => ({
    em_andamento: MOCK_MY_DAY_TASKS.filter(t => t.status === 'em_andamento'),
    aguardando:   MOCK_MY_DAY_TASKS.filter(t => t.status === 'aguardando'),
    para_iniciar: MOCK_MY_DAY_TASKS.filter(t => t.status === 'para_iniciar'),
    concluida:    MOCK_MY_DAY_TASKS.filter(t => t.status === 'concluida'),
  }), []);

  const groupConfig = [
    { key: 'em_andamento' as const, label: 'Em andamento', icon: Play,         color: 'border-l-info-500' },
    { key: 'aguardando' as const,   label: 'Aguardando aprovação', icon: Clock, color: 'border-l-warning-500' },
    { key: 'para_iniciar' as const, label: 'Para iniciar', icon: ListChecks,    color: 'border-l-neutral-400' },
    { key: 'concluida' as const,    label: 'Concluídas hoje', icon: CheckCircle2, color: 'border-l-success-500' },
  ];

  return (
    <div className="min-w-0 space-y-5 animate-fade-in">
      <SectionHeader
        icon={CalendarClock}
        title="Meu Dia"
        subtitle="Prioridades, aprovações e tarefas — score visível só para você e seu gestor"
      />

      {/* Score highlight + KPIs */}
      <section className="grid items-stretch gap-3 sm:grid-cols-3">
        {/* Big score */}
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 flex flex-col items-center justify-center text-center')}>
          <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium mb-2">Score hoje</p>
          <div className="relative mb-3">
            <div className={clsx('w-20 h-20 rounded-full flex items-center justify-center border-4', cls.tone === 'text-success-700' ? 'border-success-200' : cls.tone === 'text-info-700' ? 'border-info-200' : cls.tone === 'text-warning-700' ? 'border-warning-200' : 'border-error-200')}>
              <span className={clsx('text-3xl font-bold tabular-nums', cls.tone)}>{score}</span>
            </div>
          </div>
          <span className={clsx('inline-flex items-center gap-1.5 text-sm font-medium', cls.tone)}>
            <span className={clsx('h-2 w-2 rounded-full', cls.dot)} aria-hidden />
            {cls.text}
          </span>
        </div>

        <MetricCard
          icon={TrendingUp}
          title="Semana"
          value={`+${weekTrend} pts`}
          variant="success"
          caption="vs. semana anterior"
          layout="compact"
          className="h-full flex flex-col"
        />
        <MetricCard
          icon={AlertCircle}
          title="Vencem hoje"
          value="2"
          variant="warning"
          caption="1 de alta prioridade"
          layout="compact"
          className="h-full flex flex-col"
        />
      </section>

      {/* Task groups */}
      <div className="grid gap-4 md:grid-cols-2">
        {groupConfig.map(g => {
          const tasks = groups[g.key];
          const GroupIcon = g.icon;
          return (
            <section key={g.key} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden border-l-4', g.color)}>
              <div className="px-4 py-3 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40 flex items-center gap-2">
                <GroupIcon className="h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">{g.label}</h3>
                <span className="ml-auto text-xs font-bold text-japhub-gray-dark tabular-nums bg-japhub-gray-light rounded-md px-1.5 py-0.5">{tasks.length}</span>
              </div>
              <div className="p-3 space-y-2">
                {tasks.length === 0 ? (
                  <p className="text-sm text-japhub-gray-medium py-2 text-center">Nenhuma tarefa</p>
                ) : (
                  tasks.map(task => {
                    const pCfg = PRIORITY_CONFIG[task.priority];
                    return (
                      <div
                        key={task.id}
                        className={clsx(
                          'rounded-xl border border-japhub-gray-medium/12 bg-white p-3 hover:border-japhub-gray-medium/25 transition-colors',
                          task.status === 'concluida' && 'opacity-60',
                        )}
                      >
                        <div className="flex items-start gap-2">
                          {task.hasFlag && <Flag className="h-3.5 w-3.5 text-warning-500 shrink-0 mt-0.5" strokeWidth={2} />}
                          <div className="min-w-0 flex-1">
                            <p className={clsx('text-sm font-medium text-japhub-black', task.status === 'concluida' && 'line-through')}>{task.title}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className="text-xs text-japhub-gray-medium">{task.area}</span>
                              <span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
                              <span className={clsx('text-xs tabular-nums', task.dueTime.includes('Vence hoje') ? 'text-error-600 font-medium' : 'text-japhub-gray-medium')}>{task.dueTime}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. TAREFAS
// ---------------------------------------------------------------------------

export function JapDailyTasksPanel() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: MOCK_TASKS.length };
    MOCK_TASKS.forEach(t => { map[t.status] = (map[t.status] || 0) + 1; });
    return map;
  }, []);

  const filtered = useMemo(() => {
    return MOCK_TASKS.filter(t => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return t.title.toLowerCase().includes(q) || t.area.toLowerCase().includes(q) || t.responsible.toLowerCase().includes(q);
      }
      return true;
    });
  }, [search, statusFilter]);

  const statusPills: { key: TaskStatus | 'ALL'; label: string }[] = [
    { key: 'ALL', label: 'Todas' },
    { key: 'EM_ANDAMENTO', label: 'Em andamento' },
    { key: 'ABERTA', label: 'Abertas' },
    { key: 'BLOQUEADA', label: 'Bloqueadas' },
    { key: 'AGUARDANDO_APROVACAO', label: 'Aprovação' },
    { key: 'CONCLUIDA', label: 'Concluídas' },
  ];

  return (
    <div className="min-w-0 space-y-5 animate-fade-in">
      <SectionHeader
        icon={ListChecks}
        title="Tarefas"
        subtitle="Gerenciamento de tarefas com fluxo de status, prioridade e complexidade"
      />

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-japhub-gray-medium" strokeWidth={2} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar tarefa, área ou responsável..."
            className="w-full h-10 rounded-lg border border-japhub-gray-medium/20 bg-white pl-10 pr-3 text-sm text-japhub-gray-dark placeholder:text-japhub-gray-medium focus:outline-none focus:ring-1 focus:ring-japhub-gray-dark/15"
          />
        </div>

        {/* Status pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {statusPills.map(p => (
            <button
              key={p.key}
              onClick={() => setStatusFilter(p.key)}
              className={clsx(
                'flex-shrink-0 h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors',
                statusFilter === p.key
                  ? 'bg-japhub-gray-dark text-white'
                  : 'bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light',
              )}
            >
              {p.label}
              {statusCounts[p.key] != null && (
                <span className={clsx('rounded px-1 text-xs tabular-nums', statusFilter === p.key ? 'bg-white/20' : 'bg-japhub-gray-light')}>
                  {statusCounts[p.key] || 0}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <EmptyState icon={ListChecks} message="Nenhuma tarefa encontrada com os filtros aplicados." />
      ) : (
        <div className="space-y-2">
          {filtered.map(task => {
            const pCfg = PRIORITY_CONFIG[task.priority];
            const cCfg = COMPLEXITY_CONFIG[task.complexity];
            const noPrazo = !task.dueDate;
            const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(task.status);

            return (
              <div
                key={task.id}
                className={clsx(
                  'rounded-xl border bg-white p-4 hover:border-japhub-gray-medium/25 transition-colors',
                  isOverdue ? 'border-l-4 border-l-error-500 border-japhub-gray-medium/15' : 'border-japhub-gray-medium/15',
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {/* Status + priority indicator */}
                  <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                    <div className={clsx('h-3 w-3 rounded-full', STATUS_CONFIG[task.status].dot)} title={STATUS_CONFIG[task.status].label} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h4 className="text-sm font-medium text-japhub-black">{task.title}</h4>
                      <StatusBadge status={task.status} />
                    </div>
                    <div className="flex items-center gap-3 flex-wrap text-xs text-japhub-gray-medium">
                      <span className="flex items-center gap-1">
                        <Hash className="h-3 w-3" /> {task.area}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" /> {task.responsible}
                      </span>
                      <span className={clsx('flex items-center gap-1', isOverdue && 'text-error-600 font-medium', noPrazo && 'text-warning-600')}>
                        <CalendarClock className="h-3 w-3" />
                        {noPrazo ? 'Sem prazo ⚠' : new Date(task.dueDate).toLocaleDateString('pt-BR')}
                      </span>
                      <span className={cCfg.color}>{cCfg.label}</span>
                    </div>
                    {task.tags.length > 0 && (
                      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                        {task.tags.map(tag => (
                          <span key={tag} className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-xs text-japhub-gray-medium">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Priority badge */}
                  <span className={clsx('shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold', pCfg.color, pCfg.bg)}>
                    {pCfg.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Status flow reference */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium mb-3">Fluxo de status</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ABERTA', 'EM_ANDAMENTO', 'BLOQUEADA', 'AGUARDANDO_APROVACAO', 'APROVADA', 'DEVOLVIDA', 'CONCLUIDA', 'CANCELADA'] as TaskStatus[]).map((st, i, arr) => (
            <span key={st} className="flex items-center gap-1.5">
              <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium', STATUS_CONFIG[st].color, STATUS_CONFIG[st].bg)}>
                <span className={clsx('h-1.5 w-1.5 rounded-full', STATUS_CONFIG[st].dot)} />
                {STATUS_CONFIG[st].label}
              </span>
              {i < arr.length - 1 && <ArrowRight className="h-3 w-3 text-japhub-gray-medium/40" />}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. JAPMEETING
// ---------------------------------------------------------------------------

export function JapDailyMeetingsPanel() {
  const [expanded, setExpanded] = useState<string | null>(null);

  const upcoming = MOCK_MEETINGS.filter(m => m.status === 'agendada');
  const recent = MOCK_MEETINGS.filter(m => m.status !== 'agendada');

  return (
    <div className="min-w-0 space-y-5 animate-fade-in">
      <SectionHeader
        icon={Mic}
        title="JapMeeting"
        subtitle="Gravação, transcrição (Whisper) e geração de ata/tarefas (Claude) — decisão vira tarefa em 1 clique"
      />

      {/* KPI row */}
      <section className="grid items-stretch gap-3 sm:grid-cols-4">
        <MetricCard icon={Mic} title="Reuniões este mês" value={String(MOCK_MEETINGS.length)} variant="neutral" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={FileText} title="Atas geradas" value={String(MOCK_MEETINGS.filter(m => m.hasAta).length)} variant="success" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={ListChecks} title="Tarefas criadas" value={String(MOCK_MEETINGS.reduce((s, m) => s + m.tasksCreated, 0))} variant="info" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CalendarClock} title="Próximas agendadas" value={String(upcoming.length)} variant="neutral" layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Próximas */}
      {upcoming.length > 0 && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium mb-3">Próximas reuniões</h3>
          <div className="space-y-2">
            {upcoming.map(meeting => {
              const sCfg = MEETING_STATUS_CONFIG[meeting.status];
              return (
                <div key={meeting.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 border-l-4 border-l-info-400')}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-50 text-info-700">
                      <CalendarClock className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-japhub-black">{meeting.title}</h4>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-japhub-gray-medium flex-wrap">
                        <span>{new Date(meeting.date).toLocaleDateString('pt-BR')} às {meeting.time}</span>
                        <span>·</span>
                        <span>{meeting.duration}</span>
                        <span>·</span>
                        <span>{meeting.participants.length} participantes</span>
                      </div>
                    </div>
                    <span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recentes */}
      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium mb-3">Reuniões recentes</h3>
        <div className="space-y-2">
          {recent.map(meeting => {
            const sCfg = MEETING_STATUS_CONFIG[meeting.status];
            const isExpanded = expanded === meeting.id;

            return (
              <div key={meeting.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
                <button
                  type="button"
                  onClick={() => setExpanded(isExpanded ? null : meeting.id)}
                  className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={clsx(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                      meeting.hasAta ? 'bg-success-50 text-success-700' : meeting.status === 'em_andamento' ? 'bg-warning-50 text-warning-700' : 'bg-japhub-gray-light text-japhub-gray-medium',
                    )}>
                      <Mic className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-japhub-black">{meeting.title}</h4>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-japhub-gray-medium flex-wrap">
                        <span>{new Date(meeting.date).toLocaleDateString('pt-BR')} às {meeting.time}</span>
                        <span>·</span>
                        <span>{meeting.duration}</span>
                        <span>·</span>
                        <span>{meeting.area}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span>
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-japhub-gray-medium/8 pt-3 animate-fade-in">
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-3">
                      {/* Outputs */}
                      {[
                        { label: 'Gravação', done: meeting.hasRecording, icon: Mic },
                        { label: 'Transcrição', done: meeting.hasTranscription, icon: FileText },
                        { label: 'Ata gerada', done: meeting.hasAta, icon: ClipboardList },
                        { label: 'Tarefas criadas', done: meeting.tasksCreated > 0, icon: ListChecks, extra: meeting.tasksCreated > 0 ? String(meeting.tasksCreated) : undefined },
                      ].map(out => (
                        <div key={out.label} className={clsx(
                          'rounded-lg border p-2.5 flex items-center gap-2',
                          out.done ? 'border-success-200 bg-success-50' : 'border-japhub-gray-medium/15 bg-white',
                        )}>
                          {out.done ? (
                            <CheckCircle2 className="h-4 w-4 text-success-600 shrink-0" strokeWidth={2} />
                          ) : (
                            <out.icon className="h-4 w-4 text-japhub-gray-medium shrink-0" strokeWidth={1.8} />
                          )}
                          <span className={clsx('text-xs font-medium', out.done ? 'text-success-700' : 'text-japhub-gray-medium')}>
                            {out.label}
                            {out.extra && <span className="ml-1 font-bold">({out.extra})</span>}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Participants */}
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-xs text-japhub-gray-medium mr-1">Participantes:</span>
                      {meeting.participants.map(p => (
                        <span key={p} className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-xs text-japhub-gray-dark">{p}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Tech stack info */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium mb-2">Stack de IA</h3>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Whisper API', desc: 'Transcrição PT-BR' },
            { label: 'Claude API', desc: 'Resumo, ata e tarefas' },
            { label: 'Supabase Storage', desc: 'Gravações de áudio' },
            { label: 'Google Drive', desc: 'Atas por área' },
          ].map(s => (
            <span key={s.label} className="rounded-lg border border-japhub-gray-medium/15 bg-white px-3 py-2 text-xs">
              <span className="font-medium text-japhub-black">{s.label}</span>
              <span className="text-japhub-gray-medium"> — {s.desc}</span>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. ÁREA DE DIRETORIA
// ---------------------------------------------------------------------------

export function JapDailyBoardPanel() {
  const [expanded, setExpanded] = useState<string | null>(null);

  const summary = useMemo(() => ({
    total: MOCK_DELIBERATIONS.length,
    emVotacao: MOCK_DELIBERATIONS.filter(d => d.status === 'em_votacao').length,
    emExecucao: MOCK_DELIBERATIONS.filter(d => d.status === 'em_execucao').length,
    concluidas: MOCK_DELIBERATIONS.filter(d => d.status === 'concluida').length,
  }), []);

  return (
    <div className="min-w-0 space-y-5 animate-fade-in">
      <SectionHeader
        icon={Gavel}
        title="Área de Diretoria"
        subtitle="Deliberações, votações e execução rastreável — acesso restrito"
      />

      {/* KPIs */}
      <section className="grid items-stretch gap-3 sm:grid-cols-4">
        <MetricCard icon={Gavel} title="Deliberações" value={String(summary.total)} variant="neutral" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Vote} title="Em votação" value={String(summary.emVotacao)} variant={summary.emVotacao > 0 ? 'info' : 'neutral'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Activity} title="Em execução" value={String(summary.emExecucao)} variant="warning" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CheckCircle2} title="Concluídas" value={String(summary.concluidas)} variant="success" layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Deliberations */}
      <div className="space-y-2">
        {MOCK_DELIBERATIONS.map(delib => {
          const sCfg = DELIBERATION_STATUS_CONFIG[delib.status];
          const isExpanded = expanded === delib.id;
          const hasVotes = delib.votes.favor + delib.votes.contra + delib.votes.abstencao > 0;
          const voteProgress = hasVotes ? Math.round(((delib.votes.favor + delib.votes.contra + delib.votes.abstencao) / delib.votes.total) * 100) : 0;

          return (
            <div key={delib.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
              <button
                type="button"
                onClick={() => setExpanded(isExpanded ? null : delib.id)}
                className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', sCfg.bg)}>
                    <Gavel className={clsx('h-4 w-4', sCfg.color)} strokeWidth={1.8} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-medium text-japhub-black mb-0.5">{delib.title}</h4>
                    <div className="flex items-center gap-2 text-xs text-japhub-gray-medium flex-wrap">
                      <span>{new Date(delib.date).toLocaleDateString('pt-BR')}</span>
                      <span>·</span>
                      <span>{delib.responsible}</span>
                      {delib.deadline && (
                        <>
                          <span>·</span>
                          <span>Prazo: {new Date(delib.deadline).toLocaleDateString('pt-BR')}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>
                      <span className={clsx('h-1.5 w-1.5 rounded-full', sCfg.dot)} />
                      {sCfg.label}
                    </span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 border-t border-japhub-gray-medium/8 pt-3 animate-fade-in space-y-3">
                  <p className="text-sm text-japhub-gray-dark">{delib.description}</p>

                  {/* Votes */}
                  {(delib.status === 'em_votacao' || hasVotes) && (
                    <div className="rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/30 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium">Votação</h4>
                        <span className="text-xs text-japhub-gray-medium tabular-nums">{voteProgress}% votaram</span>
                      </div>
                      <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden mb-3">
                        <div className="h-full bg-info-500 rounded-full transition-all duration-500" style={{ width: `${voteProgress}%` }} />
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5">
                          <span className="h-3 w-3 rounded-full bg-success-500" />
                          <span className="text-xs text-japhub-gray-dark">A favor: <strong className="font-semibold">{delib.votes.favor}</strong></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="h-3 w-3 rounded-full bg-error-500" />
                          <span className="text-xs text-japhub-gray-dark">Contra: <strong className="font-semibold">{delib.votes.contra}</strong></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="h-3 w-3 rounded-full bg-neutral-400" />
                          <span className="text-xs text-japhub-gray-dark">Abstenção: <strong className="font-semibold">{delib.votes.abstencao}</strong></span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-dark font-medium flex items-center gap-1">
                      <Shield className="h-3 w-3" /> CONFIDENCIAL
                    </span>
                    <span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-medium">Google Drive</span>
                    <span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-medium">Auditável</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. ALERTAS
// ---------------------------------------------------------------------------

export function JapDailyAlertsPanel() {
  const [filterSeverity, setFilterSeverity] = useState<AlertSeverity | 'all'>('all');

  const grouped = useMemo(() => {
    const active = MOCK_ALERTS.filter(a => a.status === 'ativo');
    const silenced = MOCK_ALERTS.filter(a => a.status === 'silenciado');
    return { active, silenced };
  }, []);

  const filtered = useMemo(() => {
    if (filterSeverity === 'all') return grouped.active;
    return grouped.active.filter(a => a.severity === filterSeverity);
  }, [filterSeverity, grouped.active]);

  const severityPills: { key: AlertSeverity | 'all'; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'critical', label: 'Críticos' },
    { key: 'warning', label: 'Atenção' },
    { key: 'info', label: 'Informativos' },
  ];

  function formatAlertTime(timestamp: string) {
    const diff = Date.now() - new Date(timestamp).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}min atrás`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h atrás`;
    return `${Math.floor(hrs / 24)}d atrás`;
  }

  return (
    <div className="min-w-0 space-y-5 animate-fade-in">
      <SectionHeader
        icon={Bell}
        title="Alertas"
        subtitle="Gatilhos automáticos — urgentes parados 4h, score baixo sequencial, bloqueio 24h+, tarefas sem prazo"
      />

      {/* KPIs */}
      <section className="grid items-stretch gap-3 sm:grid-cols-3">
        <MetricCard icon={AlertCircle} title="Alertas ativos" value={String(grouped.active.length)} variant={grouped.active.length > 3 ? 'danger' : 'warning'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={BellOff} title="Silenciados" value={String(grouped.silenced.length)} variant="neutral" caption="Log visível para COO (5 dias úteis)" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={XCircle} title="Críticos" value={String(grouped.active.filter(a => a.severity === 'critical').length)} variant={grouped.active.some(a => a.severity === 'critical') ? 'danger' : 'neutral'} layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Filter pills */}
      <div className="flex items-center gap-1.5">
        {severityPills.map(p => {
          const count = p.key === 'all' ? grouped.active.length : grouped.active.filter(a => a.severity === p.key).length;
          return (
            <button
              key={p.key}
              onClick={() => setFilterSeverity(p.key)}
              className={clsx(
                'flex-shrink-0 h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors',
                filterSeverity === p.key
                  ? 'bg-japhub-gray-dark text-white'
                  : 'bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light',
              )}
            >
              {p.label}
              <span className={clsx('rounded px-1 text-xs tabular-nums', filterSeverity === p.key ? 'bg-white/20' : 'bg-japhub-gray-light')}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Alert list */}
      {filtered.length === 0 ? (
        <EmptyState icon={CheckCircle2} message="Nenhum alerta ativo nesta categoria." />
      ) : (
        <div className="space-y-2">
          {filtered.map(alert => {
            const sCfg = ALERT_SEVERITY_CONFIG[alert.severity];
            return (
              <div
                key={alert.id}
                className={clsx(
                  'rounded-xl border border-l-4 bg-white p-4 transition-colors',
                  sCfg.border,
                  'border-japhub-gray-medium/15',
                )}
              >
                <div className="flex items-start gap-3">
                  <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', sCfg.bg)}>
                    {alert.severity === 'critical' ? (
                      <AlertCircle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />
                    ) : alert.severity === 'warning' ? (
                      <AlertTriangle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />
                    ) : (
                      <Bell className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <h4 className="text-sm font-medium text-japhub-black">{alert.title}</h4>
                      <span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span>
                    </div>
                    <p className="text-sm text-japhub-gray-medium mb-1.5">{alert.description}</p>
                    <div className="flex items-center gap-3 text-xs text-japhub-gray-medium flex-wrap">
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {alert.person}</span>
                      <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {alert.area}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatAlertTime(alert.timestamp)}</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Silenced alerts */}
      {grouped.silenced.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium mb-3 flex items-center gap-2">
            <BellOff className="h-3.5 w-3.5" /> Alertas silenciados
          </h3>
          <div className="space-y-2">
            {grouped.silenced.map(alert => (
              <div key={alert.id} className="flex items-center gap-2 rounded-lg bg-japhub-gray-light/50 px-3 py-2 text-sm opacity-60">
                <AlertTriangle className="h-3.5 w-3.5 text-japhub-gray-medium shrink-0" />
                <span className="text-japhub-gray-dark truncate">{alert.title}</span>
                <span className="text-xs text-japhub-gray-medium ml-auto shrink-0">{alert.area}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-japhub-gray-medium mt-2">Silenciamentos são registrados e visíveis para COO por 5 dias úteis.</p>
        </section>
      )}

      {/* Trigger rules */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium mb-3">Regras de disparo</h3>
        <div className="space-y-2">
          {[
            { trigger: 'Urgente sem movimentação 4h', action: 'Slack DM ao responsável', severity: 'critical' as const },
            { trigger: 'Score < 60 por 3 dias seguidos', action: 'Slack DM ao gestor', severity: 'warning' as const },
            { trigger: 'Score < 40 por 2 dias', action: 'Alerta direto para COO', severity: 'critical' as const },
            { trigger: 'Tarefa bloqueada há 24h+', action: 'Notificação ao gestor', severity: 'warning' as const },
            { trigger: 'Tarefa sem prazo por 48h', action: 'Alerta ao responsável', severity: 'info' as const },
            { trigger: 'Gestor silencia alerta', action: 'Log visível para COO (5 dias úteis)', severity: 'info' as const },
          ].map(rule => {
            const rCfg = ALERT_SEVERITY_CONFIG[rule.severity];
            return (
              <div key={rule.trigger} className="flex items-start gap-2 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2.5">
                <span className={clsx('mt-0.5 h-2 w-2 rounded-full shrink-0', rCfg.border.replace('border-l-', 'bg-'))} />
                <div className="min-w-0">
                  <p className="text-sm text-japhub-black font-medium">{rule.trigger}</p>
                  <p className="text-xs text-japhub-gray-medium mt-0.5">{rule.action}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------------------
// REFERÊNCIA: Áreas do MVP
// ---------------------------------------------------------------------------

export function JapDailyAreasReference() {
  return (
    <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 mt-5')}>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-japhub-gray-medium mb-3 flex items-center gap-2">
        <ClipboardList className="h-4 w-4" />
        Áreas do MVP — 11 setores operacionais
      </h3>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {JAPDAILY_AREAS.map(a => (
          <div key={a.id} className="flex items-center gap-2 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-japhub-gray-dark shrink-0" />
            <span className="text-sm font-medium text-japhub-black">{a.label}</span>
            <span className={clsx(
              'ml-auto rounded px-1.5 py-0.5 text-xs font-medium',
              a.gestorTipo === 'Diretoria' ? 'text-info-700 bg-info-50' : 'text-japhub-gray-medium bg-japhub-gray-light',
            )}>
              {a.gestorTipo}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
