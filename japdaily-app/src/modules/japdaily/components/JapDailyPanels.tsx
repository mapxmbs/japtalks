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
  ListChecks,
  Mic,
  Pause,
  Play,
  Plus,
  Search,
  Shield,
  TrendingDown,
  TrendingUp,
  Users,
  Vote,
  X,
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
  type TaskPriority,
  type TaskComplexity,
  type AlertSeverity,
} from '../constants';

// ---------------------------------------------------------------------------
// Atoms reutilizáveis
// ---------------------------------------------------------------------------

function ScoreBar({ score, size = 'md' }: { score: number; size?: 'sm' | 'md' }) {
  const cls = getScoreClassification(score);
  return (
    <div className={clsx('w-full rounded-full overflow-hidden', size === 'sm' ? 'h-1.5' : 'h-2', 'bg-neutral-100')}>
      <div className={clsx('h-full rounded-full transition-all duration-700', cls.bar)} style={{ width: `${Math.max(Math.min(score, 100), 2)}%` }} />
    </div>
  );
}

function StatusBadge({ status }: { status: TaskStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={clsx('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium', cfg.color, cfg.bg)}>
      <span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', cfg.dot)} aria-hidden />
      {cfg.label}
    </span>
  );
}

function TrendBadge({ value }: { value: number }) {
  if (value === 0) return null;
  const up = value > 0;
  return (
    <span className={clsx('inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs font-medium tabular-nums', up ? 'text-success-700 bg-success-50' : 'text-error-700 bg-error-50')}>
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {up ? '+' : ''}{value}
    </span>
  );
}

function EmptyState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <Icon className="h-10 w-10 text-japhub-gray-medium/30 mb-3" strokeWidth={1.5} />
      <p className={DesignTokens.typography.bodySmall}>{message}</p>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h3 className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium')}>{children}</h3>;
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
    <div className="space-y-6">
      {/* KPI cards */}
      <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
        <MetricCard icon={BarChart3} title="Score médio" value={String(summary.avgScore)} variant={summary.avgScore >= 70 ? 'success' : summary.avgScore >= 50 ? 'warning' : 'danger'} caption={avgCls.text} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CheckCircle2} title="Concluídas" value={`${summary.totalCompleted}/${summary.totalTasks}`} variant="success" caption="Este mês" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={AlertCircle} title="Vencidas" value={String(summary.totalOverdue)} variant={summary.totalOverdue > 0 ? 'danger' : 'neutral'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Pause} title="Bloqueadas" value={String(summary.totalBlocked)} variant={summary.totalBlocked > 0 ? 'warning' : 'neutral'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Bell} title="Alertas ativos" value={String(summary.totalAlerts)} variant={summary.totalAlerts > 3 ? 'danger' : summary.totalAlerts > 0 ? 'warning' : 'neutral'} caption={`${summary.areasAttention} área(s) em atenção`} layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Summary counters */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {[
          { label: 'Vencidas hoje', value: summary.totalOverdue, alert: summary.totalOverdue > 0 },
          { label: 'Bloqueadas', value: summary.totalBlocked, alert: summary.totalBlocked > 0 },
          { label: 'Sem prazo', value: 12, alert: true },
          { label: 'Urgentes', value: 2, alert: true },
          { label: 'Áreas < 60', value: summary.areasAttention, alert: summary.areasAttention > 0 },
        ].map(c => (
          <span key={c.label} className={clsx(
            'rounded-lg border px-3 py-1.5 text-sm tabular-nums',
            c.alert && c.value > 0 ? 'border-error-200 bg-error-50 text-error-700' : 'border-japhub-gray-medium/20 bg-white text-japhub-gray-dark',
          )}>
            {c.label}: <strong className="font-semibold">{c.value}</strong>
          </span>
        ))}
      </div>

      {/* Sort bar */}
      <div className="flex items-center justify-center gap-2">
        <span className={clsx(DesignTokens.typography.label, '!text-japhub-gray-medium !text-xs !uppercase !tracking-wide')}>Ordenar:</span>
        {(['score', 'overdue', 'area'] as const).map(s => (
          <button
            key={s}
            onClick={() => setSortBy(s)}
            className={clsx(
              'h-8 rounded-lg px-3 text-sm font-medium transition-colors',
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
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-japhub-gray-medium/15 bg-japhub-gray-light/40">
                <th className={clsx('px-4 py-3 text-left', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Área</th>
                <th className={clsx('px-4 py-3 text-left w-[180px]', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Score</th>
                <th className={clsx('px-4 py-3 text-center', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Sem.</th>
                <th className={clsx('px-4 py-3 text-left', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Status</th>
                <th className={clsx('px-4 py-3 text-center', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Tarefas</th>
                <th className={clsx('px-4 py-3 text-center', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Vencidas</th>
                <th className={clsx('px-4 py-3 text-center', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Bloq.</th>
                <th className={clsx('px-4 py-3 text-left', DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium')}>Alerta</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(row => {
                const cls = getScoreClassification(row.score);
                return (
                  <tr key={row.areaId} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/30 transition-colors">
                    <td className="px-4 py-3">
                      <span className={clsx(DesignTokens.typography.label, '!text-japhub-black whitespace-nowrap')}>{row.area}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className={clsx('text-sm font-bold tabular-nums w-8 text-right', cls.tone)}>{row.score}</span>
                        <div className="flex-1 min-w-[80px]"><ScoreBar score={row.score} /></div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center"><TrendBadge value={row.weekTrend} /></td>
                    <td className="px-4 py-3">
                      <span className={clsx('inline-flex items-center gap-1.5 text-sm font-medium', cls.tone)}>
                        <span className={clsx('h-2 w-2 rounded-full shrink-0', cls.dot)} aria-hidden />
                        {cls.text}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-dark tabular-nums')}>
                        <span className="font-semibold">{row.completed}</span><span className="!text-japhub-gray-medium">/{row.totalTasks}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.overdue > 0
                        ? <span className="inline-flex items-center justify-center h-6 min-w-6 rounded-md bg-error-50 px-1.5 text-xs font-bold text-error-700 tabular-nums">{row.overdue}</span>
                        : <span className={DesignTokens.typography.bodySmall}>—</span>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {row.blocked > 0
                        ? <span className="inline-flex items-center justify-center h-6 min-w-6 rounded-md bg-warning-50 px-1.5 text-xs font-bold text-warning-700 tabular-nums">{row.blocked}</span>
                        : <span className={DesignTokens.typography.bodySmall}>—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-dark max-w-[180px] truncate block')}>{row.topAlert}</span>
                    </td>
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
    <div className="space-y-6">
      {/* KPI row */}
      <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={BarChart3} title="Score do time" value={String(teamSummary.avg)} variant={teamSummary.avg >= 70 ? 'success' : 'warning'} caption={getScoreClassification(teamSummary.avg).text} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CheckCircle2} title="Conclusão no prazo" value={`${teamSummary.completionRate}%`} variant={teamSummary.completionRate >= 70 ? 'success' : 'warning'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={AlertCircle} title="Tarefas vencidas" value={String(teamSummary.totalOverdue)} variant={teamSummary.totalOverdue > 0 ? 'danger' : 'neutral'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={Pause} title="Bloqueadas" value={String(teamSummary.totalBlocked)} variant={teamSummary.totalBlocked > 0 ? 'warning' : 'neutral'} layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Team members */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
        <div className="px-4 py-3 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40">
          <SectionLabel>Colaboradores</SectionLabel>
        </div>
        <div className="divide-y divide-japhub-gray-medium/8">
          {MOCK_TEAM_MEMBERS.map(member => {
            const cls = getScoreClassification(member.score);
            return (
              <div key={member.id} className="px-4 py-3.5 hover:bg-japhub-gray-light/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-white text-sm font-bold">{member.avatar}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={clsx(DesignTokens.typography.label, '!text-japhub-black truncate')}>{member.name}</span>
                      <TrendBadge value={member.weekTrend} />
                    </div>
                    <span className={DesignTokens.typography.bodySmall}>{member.role}</span>
                  </div>
                  <div className="text-right shrink-0 w-20">
                    <div className="flex items-center justify-end gap-1.5 mb-1">
                      <span className={clsx('text-lg font-bold tabular-nums', cls.tone)}>{member.score}</span>
                    </div>
                    <ScoreBar score={member.score} size="sm" />
                  </div>
                  <div className="hidden sm:flex items-center gap-3 shrink-0 ml-2">
                    {[
                      { label: 'Total', value: member.totalTasks, color: 'text-japhub-black' },
                      { label: 'Feitas', value: member.completed, color: 'text-success-700' },
                      ...(member.overdue > 0 ? [{ label: 'Vencidas', value: member.overdue, color: 'text-error-700' }] : []),
                      ...(member.blocked > 0 ? [{ label: 'Bloq.', value: member.blocked, color: 'text-warning-700' }] : []),
                    ].map(stat => (
                      <div key={stat.label} className="text-center min-w-[3rem]">
                        <p className={DesignTokens.typography.bodySmall}>{stat.label}</p>
                        <p className={clsx('text-sm font-semibold tabular-nums', stat.color)}>{stat.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex sm:hidden items-center gap-3 mt-2 ml-[52px]">
                  <span className={DesignTokens.typography.bodySmall}>{member.totalTasks} tarefas</span>
                  <span className="text-xs text-success-700 font-medium">{member.completed} feitas</span>
                  {member.overdue > 0 && <span className="text-xs text-error-700 font-medium">{member.overdue} vencidas</span>}
                  {member.blocked > 0 && <span className="text-xs text-warning-700 font-medium">{member.blocked} bloq.</span>}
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

const AREA_OPTIONS = JAPDAILY_AREAS.map(a => a.label);
const PRIORITY_OPTIONS: TaskPriority[] = ['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'];
const COMPLEXITY_OPTIONS: TaskComplexity[] = ['SIMPLES', 'MEDIA', 'ESTRATEGICA'];

export function JapDailyMyDayPanel() {
  const score = 72;
  const weekTrend = 8;
  const cls = getScoreClassification(score);

  const [showNewTask, setShowNewTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', area: AREA_OPTIONS[0], priority: 'NORMAL' as TaskPriority, complexity: 'SIMPLES' as TaskComplexity, dueDate: '', description: '' });
  const [localTasks, setLocalTasks] = useState(MOCK_MY_DAY_TASKS);

  const groups = useMemo(() => ({
    em_andamento: localTasks.filter(t => t.status === 'em_andamento'),
    aguardando:   localTasks.filter(t => t.status === 'aguardando'),
    para_iniciar: localTasks.filter(t => t.status === 'para_iniciar'),
    concluida:    localTasks.filter(t => t.status === 'concluida'),
  }), [localTasks]);

  const groupConfig = [
    { key: 'em_andamento' as const, label: 'Em andamento',         icon: Play,         color: 'border-l-info-500' },
    { key: 'aguardando' as const,   label: 'Aguardando aprovação', icon: Clock,         color: 'border-l-warning-500' },
    { key: 'para_iniciar' as const, label: 'Para iniciar',         icon: ListChecks,    color: 'border-l-neutral-400' },
    { key: 'concluida' as const,    label: 'Concluídas hoje',      icon: CheckCircle2,  color: 'border-l-success-500' },
  ];

  function handleAddTask() {
    if (!newTask.title.trim() || newTask.title.trim().length < 10) return;
    const task = {
      id: `new-${Date.now()}`,
      title: newTask.title.trim(),
      area: newTask.area,
      dueTime: newTask.dueDate ? new Date(newTask.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo',
      priority: newTask.priority,
      status: 'para_iniciar' as const,
      hasFlag: newTask.priority === 'URGENTE' || newTask.priority === 'ALTA',
    };
    setLocalTasks(prev => [...prev, task]);
    setNewTask({ title: '', area: AREA_OPTIONS[0], priority: 'NORMAL', complexity: 'SIMPLES', dueDate: '', description: '' });
    setShowNewTask(false);
  }

  return (
    <div className="space-y-6">
      {/* Score + KPIs */}
      <section className="grid items-stretch gap-3 grid-cols-2 sm:grid-cols-4">
        {/* Score big */}
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 col-span-2 sm:col-span-1 flex flex-col items-center justify-center text-center')}>
          <p className={clsx(DesignTokens.typography.label, '!text-xs !uppercase !tracking-wide !text-japhub-gray-medium mb-2')}>Score hoje</p>
          <div className={clsx('w-20 h-20 rounded-full flex items-center justify-center border-4 mb-2',
            cls.tone === 'text-success-700' ? 'border-success-200' : cls.tone === 'text-info-700' ? 'border-info-200' : cls.tone === 'text-warning-700' ? 'border-warning-200' : 'border-error-200'
          )}>
            <span className={clsx('text-3xl font-bold tabular-nums', cls.tone)}>{score}</span>
          </div>
          <span className={clsx('inline-flex items-center gap-1.5 text-sm font-medium', cls.tone)}>
            <span className={clsx('h-2 w-2 rounded-full shrink-0', cls.dot)} aria-hidden />
            {cls.text}
          </span>
        </div>
        <MetricCard icon={TrendingUp} title="Semana" value={`+${weekTrend} pts`} variant="success" caption="vs. semana anterior" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={AlertCircle} title="Vencem hoje" value="2" variant="warning" caption="1 de alta prioridade" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CheckCircle2} title="Concluídas hoje" value={String(groups.concluida.length)} variant="success" layout="compact" className="h-full flex flex-col" />
      </section>

      {/* New task button / form */}
      {!showNewTask ? (
        <div className="flex justify-center">
          <button
            onClick={() => setShowNewTask(true)}
            className={clsx(DesignTokens.japhub.button.primary, 'gap-2')}
          >
            <Plus className="h-4 w-4" strokeWidth={2} />
            Nova tarefa
          </button>
        </div>
      ) : (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark')}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Criar tarefa</h3>
            <button onClick={() => setShowNewTask(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors">
              <X className="h-4 w-4 text-japhub-gray-medium" />
            </button>
          </div>
          <div className="space-y-3">
            {/* Título */}
            <div>
              <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Título *</label>
              <input
                type="text"
                value={newTask.title}
                onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))}
                placeholder="Mínimo 10 caracteres"
                className={DesignTokens.japhub.form.control}
              />
            </div>
            {/* Área + Prioridade + Complexidade */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Área *</label>
                <select
                  value={newTask.area}
                  onChange={e => setNewTask(p => ({ ...p, area: e.target.value }))}
                  className={DesignTokens.japhub.form.control}
                >
                  {AREA_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Prioridade *</label>
                <select
                  value={newTask.priority}
                  onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as TaskPriority }))}
                  className={DesignTokens.japhub.form.control}
                >
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
                </select>
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Complexidade *</label>
                <select
                  value={newTask.complexity}
                  onChange={e => setNewTask(p => ({ ...p, complexity: e.target.value as TaskComplexity }))}
                  className={DesignTokens.japhub.form.control}
                >
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{COMPLEXITY_CONFIG[c].label}</option>)}
                </select>
              </div>
            </div>
            {/* Prazo + Descrição */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Prazo</label>
                <input
                  type="date"
                  value={newTask.dueDate}
                  onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))}
                  className={DesignTokens.japhub.form.control}
                />
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Descrição</label>
                <input
                  type="text"
                  value={newTask.description}
                  onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))}
                  placeholder="Opcional"
                  className={DesignTokens.japhub.form.control}
                />
              </div>
            </div>
            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button onClick={() => setShowNewTask(false)} className={DesignTokens.japhub.button.secondary}>Cancelar</button>
              <button
                onClick={handleAddTask}
                disabled={newTask.title.trim().length < 10}
                className={clsx(DesignTokens.japhub.button.primary, newTask.title.trim().length < 10 && 'opacity-50 cursor-not-allowed')}
              >
                Criar tarefa
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Task groups */}
      <div className="grid gap-4 md:grid-cols-2">
        {groupConfig.map(g => {
          const tasks = groups[g.key];
          const GroupIcon = g.icon;
          return (
            <section key={g.key} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden border-l-4', g.color)}>
              <div className="px-4 py-2.5 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40 flex items-center gap-2">
                <GroupIcon className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />
                <SectionLabel>{g.label}</SectionLabel>
                <span className="ml-auto text-xs font-bold text-japhub-gray-dark tabular-nums bg-japhub-gray-light rounded-md px-1.5 py-0.5">{tasks.length}</span>
              </div>
              <div className="p-3 space-y-2">
                {tasks.length === 0 ? (
                  <p className={clsx(DesignTokens.typography.bodySmall, 'py-3 text-center')}>Nenhuma tarefa</p>
                ) : tasks.map(task => {
                  const pCfg = PRIORITY_CONFIG[task.priority];
                  return (
                    <div key={task.id} className={clsx('rounded-xl border border-japhub-gray-medium/12 bg-white p-3 hover:border-japhub-gray-medium/25 transition-colors', task.status === 'concluida' && 'opacity-60')}>
                      <div className="flex items-start gap-2">
                        {task.hasFlag && <Flag className="h-3.5 w-3.5 text-warning-500 shrink-0 mt-0.5" strokeWidth={2} />}
                        <div className="min-w-0 flex-1">
                          <p className={clsx(DesignTokens.typography.label, '!text-japhub-black', task.status === 'concluida' && 'line-through')}>{task.title}</p>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <span className={DesignTokens.typography.bodySmall}>{task.area}</span>
                            <span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
                            <span className={clsx('text-xs tabular-nums', task.dueTime.includes('Vence hoje') || task.dueTime.includes('Hoje') ? 'text-error-600 font-medium' : task.dueTime === 'Sem prazo' ? 'text-warning-600' : 'text-japhub-gray-medium')}>{task.dueTime}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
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
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', area: AREA_OPTIONS[0], responsible: '', priority: 'NORMAL' as TaskPriority, complexity: 'SIMPLES' as TaskComplexity, dueDate: '' });
  const [localTasks, setLocalTasks] = useState(MOCK_TASKS);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: localTasks.length };
    localTasks.forEach(t => { map[t.status] = (map[t.status] || 0) + 1; });
    return map;
  }, [localTasks]);

  const filtered = useMemo(() => {
    return localTasks.filter(t => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return t.title.toLowerCase().includes(q) || t.area.toLowerCase().includes(q) || t.responsible.toLowerCase().includes(q);
      }
      return true;
    });
  }, [search, statusFilter, localTasks]);

  const statusPills: { key: TaskStatus | 'ALL'; label: string }[] = [
    { key: 'ALL', label: 'Todas' },
    { key: 'EM_ANDAMENTO', label: 'Em andamento' },
    { key: 'ABERTA', label: 'Abertas' },
    { key: 'BLOQUEADA', label: 'Bloqueadas' },
    { key: 'AGUARDANDO_APROVACAO', label: 'Aprovação' },
    { key: 'CONCLUIDA', label: 'Concluídas' },
  ];

  function handleAddTask() {
    if (!newTask.title.trim() || newTask.title.trim().length < 10) return;
    const task = {
      id: `new-${Date.now()}`,
      title: newTask.title.trim(),
      area: newTask.area,
      responsible: newTask.responsible || 'Você',
      dueDate: newTask.dueDate,
      complexity: newTask.complexity,
      priority: newTask.priority,
      status: 'ABERTA' as TaskStatus,
      origin: 'Auto-registro',
      tags: [] as string[],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setLocalTasks(prev => [task, ...prev]);
    setNewTask({ title: '', area: AREA_OPTIONS[0], responsible: '', priority: 'NORMAL', complexity: 'SIMPLES', dueDate: '' });
    setShowNewTask(false);
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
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
          <button onClick={() => setShowNewTask(v => !v)} className={clsx(DesignTokens.japhub.button.primary, 'gap-1.5 shrink-0')}>
            <Plus className="h-4 w-4" strokeWidth={2} />
            <span className="hidden sm:inline">Nova tarefa</span>
          </button>
        </div>

        {/* Status pills */}
        <div className="flex items-center justify-center gap-1.5 overflow-x-auto pb-0.5">
          {statusPills.map(p => (
            <button
              key={p.key}
              onClick={() => setStatusFilter(p.key)}
              className={clsx(
                'flex-shrink-0 h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                statusFilter === p.key ? 'bg-japhub-gray-dark text-white' : 'bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light',
              )}
            >
              {p.label}
              {statusCounts[p.key] != null && (
                <span className={clsx('rounded px-1 text-xs tabular-nums', statusFilter === p.key ? 'bg-white/20' : 'bg-japhub-gray-light')}>{statusCounts[p.key] || 0}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* New task form */}
      {showNewTask && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark animate-fade-in')}>
          <div className="flex items-center justify-between mb-4">
            <h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Criar tarefa</h3>
            <button onClick={() => setShowNewTask(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors">
              <X className="h-4 w-4 text-japhub-gray-medium" />
            </button>
          </div>
          <div className="space-y-3">
            <div>
              <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Título *</label>
              <input type="text" value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} placeholder="Mínimo 10 caracteres" className={DesignTokens.japhub.form.control} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Área *</label>
                <select value={newTask.area} onChange={e => setNewTask(p => ({ ...p, area: e.target.value }))} className={DesignTokens.japhub.form.control}>
                  {AREA_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Prioridade *</label>
                <select value={newTask.priority} onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as TaskPriority }))} className={DesignTokens.japhub.form.control}>
                  {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
                </select>
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Complexidade *</label>
                <select value={newTask.complexity} onChange={e => setNewTask(p => ({ ...p, complexity: e.target.value as TaskComplexity }))} className={DesignTokens.japhub.form.control}>
                  {COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{COMPLEXITY_CONFIG[c].label}</option>)}
                </select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Responsável</label>
                <input type="text" value={newTask.responsible} onChange={e => setNewTask(p => ({ ...p, responsible: e.target.value }))} placeholder="Nome (opcional)" className={DesignTokens.japhub.form.control} />
              </div>
              <div>
                <label className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-medium mb-1 block')}>Prazo</label>
                <input type="date" value={newTask.dueDate} onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))} className={DesignTokens.japhub.form.control} />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button onClick={() => setShowNewTask(false)} className={DesignTokens.japhub.button.secondary}>Cancelar</button>
              <button onClick={handleAddTask} disabled={newTask.title.trim().length < 10} className={clsx(DesignTokens.japhub.button.primary, newTask.title.trim().length < 10 && 'opacity-50 cursor-not-allowed')}>Criar tarefa</button>
            </div>
          </div>
        </section>
      )}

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
              <div key={task.id} className={clsx('rounded-xl border bg-white p-4 hover:border-japhub-gray-medium/25 transition-colors', isOverdue ? 'border-l-4 border-l-error-500 border-japhub-gray-medium/15' : 'border-japhub-gray-medium/15')}>
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                    <div className={clsx('h-3 w-3 rounded-full', STATUS_CONFIG[task.status].dot)} title={STATUS_CONFIG[task.status].label} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{task.title}</h4>
                      <StatusBadge status={task.status} />
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}><Hash className="h-3 w-3" /> {task.area}</span>
                      <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}><Users className="h-3 w-3" /> {task.responsible}</span>
                      <span className={clsx('flex items-center gap-1 text-xs', isOverdue ? 'text-error-600 font-medium' : noPrazo ? 'text-warning-600' : 'text-japhub-gray-medium')}>
                        <CalendarClock className="h-3 w-3" />
                        {noPrazo ? 'Sem prazo' : new Date(task.dueDate).toLocaleDateString('pt-BR')}
                      </span>
                      <span className={clsx('text-xs', cCfg.color)}>{cCfg.label}</span>
                    </div>
                    {task.tags.length > 0 && (
                      <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                        {task.tags.map(tag => (
                          <span key={tag} className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-xs text-japhub-gray-medium">{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className={clsx('shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Status flow */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <SectionLabel>Fluxo de status</SectionLabel>
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          {(['ABERTA', 'EM_ANDAMENTO', 'BLOQUEADA', 'AGUARDANDO_APROVACAO', 'APROVADA', 'DEVOLVIDA', 'CONCLUIDA', 'CANCELADA'] as TaskStatus[]).map((st, i, arr) => (
            <span key={st} className="flex items-center gap-1.5">
              <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium', STATUS_CONFIG[st].color, STATUS_CONFIG[st].bg)}>
                <span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', STATUS_CONFIG[st].dot)} />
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
    <div className="space-y-6">
      {/* KPI row */}
      <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-4">
        <MetricCard icon={Mic} title="Reuniões este mês" value={String(MOCK_MEETINGS.length)} variant="neutral" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={FileText} title="Atas geradas" value={String(MOCK_MEETINGS.filter(m => m.hasAta).length)} variant="success" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={ListChecks} title="Tarefas criadas" value={String(MOCK_MEETINGS.reduce((s, m) => s + m.tasksCreated, 0))} variant="info" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={CalendarClock} title="Próximas agendadas" value={String(upcoming.length)} variant="neutral" layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Próximas */}
      {upcoming.length > 0 && (
        <section>
          <SectionLabel>Próximas reuniões</SectionLabel>
          <div className="space-y-2 mt-3">
            {upcoming.map(meeting => {
              const sCfg = MEETING_STATUS_CONFIG[meeting.status];
              return (
                <div key={meeting.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 border-l-4 border-l-info-400')}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-50 text-info-700">
                      <CalendarClock className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{meeting.title}</h4>
                      <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>
                        {new Date(meeting.date).toLocaleDateString('pt-BR')} às {meeting.time} · {meeting.duration} · {meeting.participants.length} participantes
                      </p>
                    </div>
                    <span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium shrink-0', sCfg.color, sCfg.bg)}>{sCfg.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Recentes */}
      <section>
        <SectionLabel>Reuniões recentes</SectionLabel>
        <div className="space-y-2 mt-3">
          {recent.map(meeting => {
            const sCfg = MEETING_STATUS_CONFIG[meeting.status];
            const isExpanded = expanded === meeting.id;
            return (
              <div key={meeting.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
                <button type="button" onClick={() => setExpanded(isExpanded ? null : meeting.id)} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                      meeting.hasAta ? 'bg-success-50 text-success-700' : meeting.status === 'em_andamento' ? 'bg-warning-50 text-warning-700' : 'bg-japhub-gray-light text-japhub-gray-medium',
                    )}>
                      <Mic className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{meeting.title}</h4>
                      <p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>
                        {new Date(meeting.date).toLocaleDateString('pt-BR')} às {meeting.time} · {meeting.duration} · {meeting.area}
                      </p>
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
                      {[
                        { label: 'Gravação', done: meeting.hasRecording, icon: Mic },
                        { label: 'Transcrição', done: meeting.hasTranscription, icon: FileText },
                        { label: 'Ata gerada', done: meeting.hasAta, icon: ClipboardList },
                        { label: 'Tarefas criadas', done: meeting.tasksCreated > 0, icon: ListChecks, extra: meeting.tasksCreated > 0 ? String(meeting.tasksCreated) : undefined },
                      ].map(out => (
                        <div key={out.label} className={clsx('rounded-lg border p-2.5 flex items-center gap-2', out.done ? 'border-success-200 bg-success-50' : 'border-japhub-gray-medium/15 bg-white')}>
                          {out.done ? <CheckCircle2 className="h-4 w-4 text-success-600 shrink-0" strokeWidth={2} /> : <out.icon className="h-4 w-4 text-japhub-gray-medium shrink-0" strokeWidth={1.8} />}
                          <span className={clsx('text-xs font-medium', out.done ? 'text-success-700' : 'text-japhub-gray-medium')}>
                            {out.label}{out.extra && <span className="ml-1 font-bold">({out.extra})</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className={clsx(DesignTokens.typography.bodySmall, 'mr-1')}>Participantes:</span>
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

      {/* Stack IA */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <SectionLabel>Stack de IA</SectionLabel>
        <div className="flex flex-wrap gap-2 mt-3">
          {[
            { label: 'Whisper API', desc: 'Transcrição PT-BR' },
            { label: 'Claude API', desc: 'Resumo, ata e tarefas' },
            { label: 'Supabase Storage', desc: 'Gravações de áudio' },
            { label: 'Google Drive', desc: 'Atas por área' },
          ].map(s => (
            <span key={s.label} className="rounded-lg border border-japhub-gray-medium/15 bg-white px-3 py-2 text-xs">
              <span className={clsx(DesignTokens.typography.label, '!text-xs')}>{s.label}</span>
              <span className={DesignTokens.typography.bodySmall}> — {s.desc}</span>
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
    <div className="space-y-6">
      {/* KPIs */}
      <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-4">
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
              <button type="button" onClick={() => setExpanded(isExpanded ? null : delib.id)} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
                <div className="flex items-start gap-3">
                  <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', sCfg.bg)}>
                    <Gavel className={clsx('h-4 w-4', sCfg.color)} strokeWidth={1.8} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black mb-0.5')}>{delib.title}</h4>
                    <p className={DesignTokens.typography.bodySmall}>
                      {new Date(delib.date).toLocaleDateString('pt-BR')} · {delib.responsible}
                      {delib.deadline && ` · Prazo: ${new Date(delib.deadline).toLocaleDateString('pt-BR')}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>
                      <span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', sCfg.dot)} />
                      {sCfg.label}
                    </span>
                    {isExpanded ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}
                  </div>
                </div>
              </button>
              {isExpanded && (
                <div className="px-4 pb-4 border-t border-japhub-gray-medium/8 pt-3 animate-fade-in space-y-3">
                  <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-dark')}>{delib.description}</p>
                  {(delib.status === 'em_votacao' || hasVotes) && (
                    <div className="rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/30 p-3">
                      <div className="flex items-center justify-between mb-2">
                        <SectionLabel>Votação</SectionLabel>
                        <span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums')}>{voteProgress}% votaram</span>
                      </div>
                      <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden mb-3">
                        <div className="h-full bg-info-500 rounded-full transition-all duration-500" style={{ width: `${voteProgress}%` }} />
                      </div>
                      <div className="flex items-center gap-4">
                        {[
                          { label: 'A favor', value: delib.votes.favor, dot: 'bg-success-500' },
                          { label: 'Contra', value: delib.votes.contra, dot: 'bg-error-500' },
                          { label: 'Abstenção', value: delib.votes.abstencao, dot: 'bg-neutral-400' },
                        ].map(v => (
                          <div key={v.label} className="flex items-center gap-1.5">
                            <span className={clsx('h-3 w-3 rounded-full shrink-0', v.dot)} />
                            <span className={DesignTokens.typography.bodySmall}>{v.label}: <strong className="font-semibold text-japhub-gray-dark">{v.value}</strong></span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-dark font-medium flex items-center gap-1"><Shield className="h-3 w-3" /> CONFIDENCIAL</span>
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
    if (mins < 60) return `${mins}min`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <section className="grid items-stretch gap-3 sm:grid-cols-3">
        <MetricCard icon={AlertCircle} title="Alertas ativos" value={String(grouped.active.length)} variant={grouped.active.length > 3 ? 'danger' : 'warning'} layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={BellOff} title="Silenciados" value={String(grouped.silenced.length)} variant="neutral" caption="Log visível p/ COO (5 dias)" layout="compact" className="h-full flex flex-col" />
        <MetricCard icon={XCircle} title="Críticos" value={String(grouped.active.filter(a => a.severity === 'critical').length)} variant={grouped.active.some(a => a.severity === 'critical') ? 'danger' : 'neutral'} layout="compact" className="h-full flex flex-col" />
      </section>

      {/* Filter pills */}
      <div className="flex items-center justify-center gap-1.5">
        {severityPills.map(p => {
          const count = p.key === 'all' ? grouped.active.length : grouped.active.filter(a => a.severity === p.key).length;
          return (
            <button
              key={p.key}
              onClick={() => setFilterSeverity(p.key)}
              className={clsx(
                'flex-shrink-0 h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                filterSeverity === p.key ? 'bg-japhub-gray-dark text-white' : 'bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light',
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
              <div key={alert.id} className={clsx('rounded-xl border border-l-4 bg-white p-4 transition-colors border-japhub-gray-medium/15', sCfg.border)}>
                <div className="flex items-start gap-3">
                  <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', sCfg.bg)}>
                    {alert.severity === 'critical' ? <AlertCircle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />
                      : alert.severity === 'warning' ? <AlertTriangle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />
                      : <Bell className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{alert.title}</h4>
                      <span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span>
                    </div>
                    <p className={clsx(DesignTokens.typography.bodySmall, 'mb-1.5')}>{alert.description}</p>
                    <div className={clsx('flex items-center gap-3 flex-wrap', DesignTokens.typography.bodySmall)}>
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

      {/* Silenced */}
      {grouped.silenced.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-3">
            <BellOff className="h-3.5 w-3.5 text-japhub-gray-medium" />
            <SectionLabel>Alertas silenciados</SectionLabel>
          </div>
          <div className="space-y-2">
            {grouped.silenced.map(alert => (
              <div key={alert.id} className="flex items-center gap-2 rounded-lg bg-japhub-gray-light/50 px-3 py-2 opacity-60">
                <AlertTriangle className="h-3.5 w-3.5 text-japhub-gray-medium shrink-0" />
                <span className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-dark truncate')}>{alert.title}</span>
                <span className={clsx(DesignTokens.typography.bodySmall, 'ml-auto shrink-0')}>{alert.area}</span>
              </div>
            ))}
          </div>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2')}>Silenciamentos são registrados e visíveis para COO por 5 dias úteis.</p>
        </section>
      )}

      {/* Trigger rules */}
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <SectionLabel>Regras de disparo</SectionLabel>
        <div className="space-y-2 mt-3">
          {[
            { trigger: 'Urgente sem movimentação 4h',   action: 'Slack DM ao responsável',     severity: 'critical' as const },
            { trigger: 'Score < 60 por 3 dias seguidos', action: 'Slack DM ao gestor',          severity: 'warning' as const },
            { trigger: 'Score < 40 por 2 dias',          action: 'Alerta direto para COO',      severity: 'critical' as const },
            { trigger: 'Tarefa bloqueada há 24h+',       action: 'Notificação ao gestor',       severity: 'warning' as const },
            { trigger: 'Tarefa sem prazo por 48h',       action: 'Alerta ao responsável',       severity: 'info' as const },
            { trigger: 'Gestor silencia alerta',         action: 'Log visível para COO (5 dias)', severity: 'info' as const },
          ].map(rule => {
            const rCfg = ALERT_SEVERITY_CONFIG[rule.severity];
            return (
              <div key={rule.trigger} className="flex items-start gap-2.5 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2.5">
                <span className={clsx('mt-1 h-2 w-2 rounded-full shrink-0', rCfg.border.replace('border-l-', 'bg-'))} />
                <div className="min-w-0">
                  <p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{rule.trigger}</p>
                  <p className={DesignTokens.typography.bodySmall}>{rule.action}</p>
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
    <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 mt-6')}>
      <div className="flex items-center gap-2 mb-3">
        <ClipboardList className="h-4 w-4 text-japhub-gray-medium" />
        <SectionLabel>Áreas do MVP — 11 setores operacionais</SectionLabel>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {JAPDAILY_AREAS.map(a => (
          <div key={a.id} className="flex items-center gap-2 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-japhub-gray-dark shrink-0" />
            <span className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{a.label}</span>
            <span className={clsx('ml-auto rounded px-1.5 py-0.5 text-xs font-medium',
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
