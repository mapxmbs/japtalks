import { useState, useMemo } from 'react';
import clsx from 'clsx';
import { DesignTokens, PageToolbar } from '@japhub/shared';
import { useSearchParams } from 'react-router-dom';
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
  Filter,
  Flag,
  Gavel,
  Hash,
  ListChecks,
  Mic,
  Pause,
  Play,
  Shield,
  SortAsc,
  TrendingDown,
  TrendingUp,
  Users,
  Vote,
  X,
  XCircle,
} from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid3, jappayMetricGrid4, jappayMetricCardClass, jappayToolbarIconClass } from '../../jappay/jappayUi';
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
} from '../constants';

// ---------------------------------------------------------------------------
// Atoms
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

function useNav() {
  const [, setSearchParams] = useSearchParams();
  return (section: string) => setSearchParams({ section }, { replace: false });
}

// ---------------------------------------------------------------------------
// 1. VISÃO EXECUTIVA (COO)
// ---------------------------------------------------------------------------

export function JapDailyExecutivePanel() {
  const nav = useNav();
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');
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
    const critical = MOCK_AREA_METRICS.filter(a => a.score < 50).length;
    const attention = MOCK_AREA_METRICS.filter(a => a.score >= 50 && a.score < 70).length;
    const healthy = MOCK_AREA_METRICS.filter(a => a.score >= 70).length;
    return { total, avgScore, totalOverdue, totalBlocked, totalAlerts, areasAttention, totalCompleted, totalTasks, critical, attention, healthy };
  }, []);

  const areaFilters = useMemo(() => [
    { id: 'all', label: `Todas ${summary.total}`, icon: BarChart3 },
    { id: 'critical', label: `Críticas ${summary.critical}`, icon: XCircle },
    { id: 'attention', label: `Atenção ${summary.attention}`, icon: AlertTriangle },
    { id: 'healthy', label: `Saudáveis ${summary.healthy}`, icon: CheckCircle2 },
  ], [summary]);

  const sorted = useMemo(() => {
    let arr = [...MOCK_AREA_METRICS];
    if (search) { const q = search.toLowerCase(); arr = arr.filter(a => a.area.toLowerCase().includes(q)); }
    if (areaFilter === 'critical') arr = arr.filter(a => a.score < 50);
    else if (areaFilter === 'attention') arr = arr.filter(a => a.score >= 50 && a.score < 70);
    else if (areaFilter === 'healthy') arr = arr.filter(a => a.score >= 70);
    if (sortBy === 'score') arr.sort((a, b) => a.score - b.score);
    else if (sortBy === 'overdue') arr.sort((a, b) => b.overdue - a.overdue || a.score - b.score);
    else arr.sort((a, b) => a.area.localeCompare(b.area));
    return arr;
  }, [sortBy, search, areaFilter]);

  const avgCls = getScoreClassification(summary.avgScore);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={areaFilters}
          activeFilter={areaFilter}
          onFilterChange={setAreaFilter}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar área..."
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Vencidas hoje">
                <AlertCircle className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Vencidas</span>
                {summary.totalOverdue > 0 && <span className="rounded bg-error-100 text-error-700 px-1 text-xs font-bold tabular-nums">{summary.totalOverdue}</span>}
              </button>
              <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Bloqueadas">
                <Pause className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Bloqueadas</span>
                {summary.totalBlocked > 0 && <span className="rounded bg-warning-100 text-warning-700 px-1 text-xs font-bold tabular-nums">{summary.totalBlocked}</span>}
              </button>
              <button onClick={() => nav('alerts')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Alertas">
                <Bell className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Alertas</span>
                {summary.totalAlerts > 0 && <span className="rounded bg-error-100 text-error-700 px-1 text-xs font-bold tabular-nums">{summary.totalAlerts}</span>}
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
          <MetricCard icon={BarChart3} title="Score médio" value={String(summary.avgScore)} variant={summary.avgScore >= 70 ? 'success' : summary.avgScore >= 50 ? 'warning' : 'danger'} caption={avgCls.text} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={CheckCircle2} title="Concluídas" value={`${summary.totalCompleted}/${summary.totalTasks}`} variant="success" caption="Este mês" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={AlertCircle} title="Vencidas" value={String(summary.totalOverdue)} variant={summary.totalOverdue > 0 ? 'danger' : 'neutral'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(summary.totalBlocked)} variant={summary.totalBlocked > 0 ? 'warning' : 'neutral'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} />
          <MetricCard icon={Bell} title="Alertas ativos" value={String(summary.totalAlerts)} variant={summary.totalAlerts > 3 ? 'danger' : summary.totalAlerts > 0 ? 'warning' : 'neutral'} caption={`${summary.areasAttention} área(s) em atenção`} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('alerts')} />
        </section>
      }
      secondaryBar={
        <div className="flex items-center gap-2">
          <SortAsc className="h-3.5 w-3.5 text-japhub-gray-medium" />
          <span className={clsx(DesignTokens.typography.bodySmall, '!text-xs')}>Ordenar:</span>
          {(['score', 'overdue', 'area'] as const).map(s => (
            <button key={s} onClick={() => setSortBy(s)} className={clsx('h-7 rounded-lg px-2.5 text-xs font-medium transition-colors', sortBy === s ? 'bg-japhub-gray-dark text-white' : 'bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light')}>
              {s === 'score' ? 'Score' : s === 'overdue' ? 'Vencidas' : 'Área A–Z'}
            </button>
          ))}
        </div>
      }
    >
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-japhub-gray-medium/15 bg-japhub-gray-light/40">
                {['Área', 'Score', 'Sem.', 'Status', 'Tarefas', 'Vencidas', 'Bloq.', 'Alerta'].map((h, i) => (
                  <th key={h} className={clsx('px-4 py-3 font-semibold text-xs uppercase tracking-wide text-japhub-gray-medium', [2, 4, 5, 6].includes(i) ? 'text-center' : 'text-left', i === 1 && 'w-[180px]')}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr><td colSpan={8}><EmptyState icon={BarChart3} message="Nenhuma área encontrada." /></td></tr>
              ) : sorted.map(row => {
                const cls = getScoreClassification(row.score);
                return (
                  <tr key={row.areaId} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/30 transition-colors">
                    <td className="px-4 py-3"><span className={clsx(DesignTokens.typography.label, '!text-japhub-black whitespace-nowrap')}>{row.area}</span></td>
                    <td className="px-4 py-3"><div className="flex items-center gap-2.5"><span className={clsx('text-sm font-bold tabular-nums w-8 text-right', cls.tone)}>{row.score}</span><div className="flex-1 min-w-[80px]"><ScoreBar score={row.score} /></div></div></td>
                    <td className="px-4 py-3 text-center"><TrendBadge value={row.weekTrend} /></td>
                    <td className="px-4 py-3"><span className={clsx('inline-flex items-center gap-1.5 text-sm font-medium', cls.tone)}><span className={clsx('h-2 w-2 rounded-full shrink-0', cls.dot)} />{cls.text}</span></td>
                    <td className="px-4 py-3 text-center"><span className="text-sm tabular-nums text-japhub-gray-dark"><span className="font-semibold">{row.completed}</span><span className="text-japhub-gray-medium">/{row.totalTasks}</span></span></td>
                    <td className="px-4 py-3 text-center">{row.overdue > 0 ? <span className="inline-flex items-center justify-center h-6 min-w-6 rounded-md bg-error-50 px-1.5 text-xs font-bold text-error-700 tabular-nums">{row.overdue}</span> : <span className="text-sm text-japhub-gray-medium">—</span>}</td>
                    <td className="px-4 py-3 text-center">{row.blocked > 0 ? <span className="inline-flex items-center justify-center h-6 min-w-6 rounded-md bg-warning-50 px-1.5 text-xs font-bold text-warning-700 tabular-nums">{row.blocked}</span> : <span className="text-sm text-japhub-gray-medium">—</span>}</td>
                    <td className="px-4 py-3"><span className="text-sm text-japhub-gray-dark max-w-[180px] truncate block">{row.topAlert}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 2. MEU TIME (GESTOR)
// ---------------------------------------------------------------------------

export function JapDailyTeamPanel() {
  const nav = useNav();
  const [search, setSearch] = useState('');
  const [perfFilter, setPerfFilter] = useState('all');

  const teamSummary = useMemo(() => {
    const avg = Math.round(MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.score, 0) / MOCK_TEAM_MEMBERS.length);
    const totalOverdue = MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.overdue, 0);
    const totalBlocked = MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.blocked, 0);
    const completionRate = Math.round((MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.completed, 0) / Math.max(MOCK_TEAM_MEMBERS.reduce((s, m) => s + m.totalTasks, 0), 1)) * 100);
    const attention = MOCK_TEAM_MEMBERS.filter(m => m.score < 60).length;
    const highlight = MOCK_TEAM_MEMBERS.filter(m => m.score >= 80).length;
    const overloaded = MOCK_TEAM_MEMBERS.filter(m => m.overdue >= 3 || m.blocked >= 2).length;
    return { avg, totalOverdue, totalBlocked, completionRate, attention, highlight, overloaded };
  }, []);

  const perfFilters = useMemo(() => [
    { id: 'all', label: `Todos ${MOCK_TEAM_MEMBERS.length}`, icon: Users },
    { id: 'attention', label: `Atenção ${teamSummary.attention}`, icon: AlertTriangle },
    { id: 'highlight', label: `Destaque ${teamSummary.highlight}`, icon: TrendingUp },
    { id: 'overloaded', label: `Sobrecarga ${teamSummary.overloaded}`, icon: AlertCircle },
  ], [teamSummary]);

  const filtered = useMemo(() => {
    let arr = [...MOCK_TEAM_MEMBERS];
    if (search) { const q = search.toLowerCase(); arr = arr.filter(m => m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)); }
    if (perfFilter === 'attention') arr = arr.filter(m => m.score < 60);
    else if (perfFilter === 'highlight') arr = arr.filter(m => m.score >= 80);
    else if (perfFilter === 'overloaded') arr = arr.filter(m => m.overdue >= 3 || m.blocked >= 2);
    return arr;
  }, [search, perfFilter]);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={perfFilters}
          activeFilter={perfFilter}
          onFilterChange={setPerfFilter}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar colaborador..."
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Tarefas do time">
                <ListChecks className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Tarefas</span>
              </button>
              <button onClick={() => nav('alerts')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Alertas">
                <Bell className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Alertas</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard icon={BarChart3} title="Score do time" value={String(teamSummary.avg)} variant={teamSummary.avg >= 70 ? 'success' : 'warning'} caption={getScoreClassification(teamSummary.avg).text} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={CheckCircle2} title="Conclusão no prazo" value={`${teamSummary.completionRate}%`} variant={teamSummary.completionRate >= 70 ? 'success' : 'warning'} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={AlertCircle} title="Tarefas vencidas" value={String(teamSummary.totalOverdue)} variant={teamSummary.totalOverdue > 0 ? 'danger' : 'neutral'} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(teamSummary.totalBlocked)} variant={teamSummary.totalBlocked > 0 ? 'warning' : 'neutral'} layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
        <div className="divide-y divide-japhub-gray-medium/8">
          {filtered.length === 0 ? <EmptyState icon={Users} message="Nenhum colaborador encontrado." /> : filtered.map(member => {
            const cls = getScoreClassification(member.score);
            return (
              <div key={member.id} className="px-4 py-3.5 hover:bg-japhub-gray-light/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-white text-sm font-bold">{member.avatar}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5"><span className={clsx(DesignTokens.typography.label, '!text-japhub-black truncate')}>{member.name}</span><TrendBadge value={member.weekTrend} /></div>
                    <span className={DesignTokens.typography.bodySmall}>{member.role}</span>
                  </div>
                  <div className="text-right shrink-0 w-20"><div className="flex items-center justify-end gap-1.5 mb-1"><span className={clsx('text-lg font-bold tabular-nums', cls.tone)}>{member.score}</span></div><ScoreBar score={member.score} size="sm" /></div>
                  <div className="hidden sm:flex items-center gap-3 shrink-0 ml-2">
                    {[{ l: 'Total', v: member.totalTasks, c: 'text-japhub-black' }, { l: 'Feitas', v: member.completed, c: 'text-success-700' }, ...(member.overdue > 0 ? [{ l: 'Vencidas', v: member.overdue, c: 'text-error-700' }] : []), ...(member.blocked > 0 ? [{ l: 'Bloq.', v: member.blocked, c: 'text-warning-700' }] : [])].map(st => (
                      <div key={st.l} className="text-center min-w-[3rem]"><p className={DesignTokens.typography.bodySmall}>{st.l}</p><p className={clsx('text-sm font-semibold tabular-nums', st.c)}>{st.v}</p></div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 3. MEU DIA (COLABORADOR)
// ---------------------------------------------------------------------------

const AREA_OPTIONS = JAPDAILY_AREAS.map(a => a.label);
const PRIORITY_OPTIONS: TaskPriority[] = ['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'];
const COMPLEXITY_OPTIONS: TaskComplexity[] = ['SIMPLES', 'MEDIA', 'ESTRATEGICA'];

export function JapDailyMyDayPanel() {
  const nav = useNav();
  const score = 72;
  const weekTrend = 8;
  const cls = getScoreClassification(score);

  const [showNewTask, setShowNewTask] = useState(false);
  const [dayFilter, setDayFilter] = useState('all');
  const [newTask, setNewTask] = useState({ title: '', area: AREA_OPTIONS[0], priority: 'NORMAL' as TaskPriority, complexity: 'SIMPLES' as TaskComplexity, dueDate: '', description: '' });
  const [localTasks, setLocalTasks] = useState(MOCK_MY_DAY_TASKS);

  const groups = useMemo(() => ({
    em_andamento: localTasks.filter(t => t.status === 'em_andamento'),
    aguardando:   localTasks.filter(t => t.status === 'aguardando'),
    para_iniciar: localTasks.filter(t => t.status === 'para_iniciar'),
    concluida:    localTasks.filter(t => t.status === 'concluida'),
  }), [localTasks]);

  const dayFilters = useMemo(() => [
    { id: 'all', label: `Todas ${localTasks.length}`, icon: ListChecks },
    { id: 'em_andamento', label: `Em andamento ${groups.em_andamento.length}`, icon: Play },
    { id: 'aguardando', label: `Aguardando ${groups.aguardando.length}`, icon: Clock },
    { id: 'para_iniciar', label: `Iniciar ${groups.para_iniciar.length}`, icon: Flag },
    { id: 'concluida', label: `Concluídas ${groups.concluida.length}`, icon: CheckCircle2 },
  ], [localTasks, groups]);

  const groupConfig = [
    { key: 'em_andamento' as const, label: 'Em andamento',         icon: Play,         color: 'border-l-info-500' },
    { key: 'aguardando' as const,   label: 'Aguardando aprovação', icon: Clock,         color: 'border-l-warning-500' },
    { key: 'para_iniciar' as const, label: 'Para iniciar',         icon: ListChecks,    color: 'border-l-neutral-400' },
    { key: 'concluida' as const,    label: 'Concluídas hoje',      icon: CheckCircle2,  color: 'border-l-success-500' },
  ];

  const visibleGroups = useMemo(() => {
    if (dayFilter === 'all') return groupConfig;
    return groupConfig.filter(g => g.key === dayFilter);
  }, [dayFilter]);

  function handleAddTask() {
    if (!newTask.title.trim() || newTask.title.trim().length < 10) return;
    setLocalTasks(prev => [...prev, { id: `new-${Date.now()}`, title: newTask.title.trim(), area: newTask.area, dueTime: newTask.dueDate ? new Date(newTask.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo', priority: newTask.priority, status: 'para_iniciar' as const, hasFlag: newTask.priority === 'URGENTE' || newTask.priority === 'ALTA' }]);
    setNewTask({ title: '', area: AREA_OPTIONS[0], priority: 'NORMAL', complexity: 'SIMPLES', dueDate: '', description: '' });
    setShowNewTask(false);
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={dayFilters}
          activeFilter={dayFilter}
          onFilterChange={setDayFilter}
          showPrimaryAction
          primaryActionLabel="Nova tarefa"
          onPrimaryAction={() => setShowNewTask(v => !v)}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Todas as tarefas">
                <ListChecks className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Tarefas</span>
              </button>
              <button onClick={() => nav('meetings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Reuniões">
                <Mic className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Reuniões</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className="grid items-stretch gap-3 grid-cols-2 sm:grid-cols-4">
          <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 col-span-2 sm:col-span-1 flex flex-col items-center justify-center text-center')}>
            <p className="text-xs font-medium uppercase tracking-wide text-japhub-gray-medium mb-2">Score hoje</p>
            <div className={clsx('w-20 h-20 rounded-full flex items-center justify-center border-4 mb-2', cls.tone === 'text-success-700' ? 'border-success-200' : cls.tone === 'text-info-700' ? 'border-info-200' : cls.tone === 'text-warning-700' ? 'border-warning-200' : 'border-error-200')}>
              <span className={clsx('text-3xl font-bold tabular-nums', cls.tone)}>{score}</span>
            </div>
            <span className={clsx('inline-flex items-center gap-1.5 text-sm font-medium', cls.tone)}><span className={clsx('h-2 w-2 rounded-full shrink-0', cls.dot)} />{cls.text}</span>
          </div>
          <MetricCard icon={TrendingUp} title="Semana" value={`+${weekTrend} pts`} variant="success" caption="vs. semana anterior" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={AlertCircle} title="Vencem hoje" value="2" variant="warning" caption="1 de alta prioridade" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={CheckCircle2} title="Concluídas hoje" value={String(groups.concluida.length)} variant="success" layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      {showNewTask && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark animate-fade-in')}>
          <div className="flex items-center justify-between mb-4"><h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Criar tarefa</h3><button onClick={() => setShowNewTask(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors"><X className="h-4 w-4 text-japhub-gray-medium" /></button></div>
          <div className="space-y-3">
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Título *</label><input type="text" value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} placeholder="Mínimo 10 caracteres" className={DesignTokens.japhub.form.control} /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Área *</label><select value={newTask.area} onChange={e => setNewTask(p => ({ ...p, area: e.target.value }))} className={DesignTokens.japhub.form.control}>{AREA_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prioridade *</label><select value={newTask.priority} onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as TaskPriority }))} className={DesignTokens.japhub.form.control}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Complexidade *</label><select value={newTask.complexity} onChange={e => setNewTask(p => ({ ...p, complexity: e.target.value as TaskComplexity }))} className={DesignTokens.japhub.form.control}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{COMPLEXITY_CONFIG[c].label}</option>)}</select></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prazo</label><input type="date" value={newTask.dueDate} onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))} className={DesignTokens.japhub.form.control} /></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Descrição</label><input type="text" value={newTask.description} onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))} placeholder="Opcional" className={DesignTokens.japhub.form.control} /></div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button onClick={() => setShowNewTask(false)} className={DesignTokens.japhub.button.secondary}>Cancelar</button>
              <button onClick={handleAddTask} disabled={newTask.title.trim().length < 10} className={clsx(DesignTokens.japhub.button.primary, newTask.title.trim().length < 10 && 'opacity-50 cursor-not-allowed')}>Criar tarefa</button>
            </div>
          </div>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {visibleGroups.map(g => {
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
                {tasks.length === 0 ? <p className={clsx(DesignTokens.typography.bodySmall, 'py-3 text-center')}>Nenhuma tarefa</p> : tasks.map(task => {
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
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 4. TAREFAS
// ---------------------------------------------------------------------------

export function JapDailyTasksPanel() {
  const nav = useNav();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showNewTask, setShowNewTask] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', area: AREA_OPTIONS[0], responsible: '', priority: 'NORMAL' as TaskPriority, complexity: 'SIMPLES' as TaskComplexity, dueDate: '' });
  const [localTasks, setLocalTasks] = useState(MOCK_TASKS);

  const statusFilters = useMemo(() => {
    const map: Record<string, number> = { ALL: localTasks.length };
    localTasks.forEach(t => { map[t.status] = (map[t.status] || 0) + 1; });
    return [
      { id: 'ALL', label: `Todas ${map.ALL}` },
      { id: 'EM_ANDAMENTO', label: `Em andamento ${map.EM_ANDAMENTO || 0}` },
      { id: 'ABERTA', label: `Abertas ${map.ABERTA || 0}` },
      { id: 'BLOQUEADA', label: `Bloqueadas ${map.BLOQUEADA || 0}` },
      { id: 'AGUARDANDO_APROVACAO', label: `Aprovação ${map.AGUARDANDO_APROVACAO || 0}` },
      { id: 'CONCLUIDA', label: `Concluídas ${map.CONCLUIDA || 0}` },
    ];
  }, [localTasks]);

  const filtered = useMemo(() => {
    return localTasks.filter(t => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (search) { const q = search.toLowerCase(); return t.title.toLowerCase().includes(q) || t.area.toLowerCase().includes(q) || t.responsible.toLowerCase().includes(q); }
      return true;
    });
  }, [search, statusFilter, localTasks]);

  function handleAddTask() {
    if (!newTask.title.trim() || newTask.title.trim().length < 10) return;
    setLocalTasks(prev => [{ id: `new-${Date.now()}`, title: newTask.title.trim(), area: newTask.area, responsible: newTask.responsible || 'Você', dueDate: newTask.dueDate, complexity: newTask.complexity, priority: newTask.priority, status: 'ABERTA' as TaskStatus, origin: 'Auto-registro', tags: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, ...prev]);
    setNewTask({ title: '', area: AREA_OPTIONS[0], responsible: '', priority: 'NORMAL', complexity: 'SIMPLES', dueDate: '' });
    setShowNewTask(false);
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={statusFilters}
          activeFilter={statusFilter}
          onFilterChange={setStatusFilter}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar tarefa, área ou responsável..."
          showPrimaryAction
          primaryActionLabel="Nova tarefa"
          onPrimaryAction={() => setShowNewTask(v => !v)}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('my-day')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Meu dia">
                <CalendarClock className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Meu dia</span>
              </button>
              <button onClick={() => {}} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Filtros avançados">
                <Filter className={jappayToolbarIconClass} strokeWidth={2} />
              </button>
            </div>
          }
        />
      }
    >
      {showNewTask && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark animate-fade-in')}>
          <div className="flex items-center justify-between mb-4"><h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Criar tarefa</h3><button onClick={() => setShowNewTask(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors"><X className="h-4 w-4 text-japhub-gray-medium" /></button></div>
          <div className="space-y-3">
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Título *</label><input type="text" value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} placeholder="Mínimo 10 caracteres" className={DesignTokens.japhub.form.control} /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Área *</label><select value={newTask.area} onChange={e => setNewTask(p => ({ ...p, area: e.target.value }))} className={DesignTokens.japhub.form.control}>{AREA_OPTIONS.map(a => <option key={a} value={a}>{a}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prioridade *</label><select value={newTask.priority} onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as TaskPriority }))} className={DesignTokens.japhub.form.control}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Complexidade *</label><select value={newTask.complexity} onChange={e => setNewTask(p => ({ ...p, complexity: e.target.value as TaskComplexity }))} className={DesignTokens.japhub.form.control}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{COMPLEXITY_CONFIG[c].label}</option>)}</select></div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Responsável</label><input type="text" value={newTask.responsible} onChange={e => setNewTask(p => ({ ...p, responsible: e.target.value }))} placeholder="Nome (opcional)" className={DesignTokens.japhub.form.control} /></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prazo</label><input type="date" value={newTask.dueDate} onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))} className={DesignTokens.japhub.form.control} /></div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1"><button onClick={() => setShowNewTask(false)} className={DesignTokens.japhub.button.secondary}>Cancelar</button><button onClick={handleAddTask} disabled={newTask.title.trim().length < 10} className={clsx(DesignTokens.japhub.button.primary, newTask.title.trim().length < 10 && 'opacity-50 cursor-not-allowed')}>Criar tarefa</button></div>
          </div>
        </section>
      )}

      {filtered.length === 0 ? <EmptyState icon={ListChecks} message="Nenhuma tarefa encontrada." /> : (
        <div className="space-y-2">
          {filtered.map(task => {
            const pCfg = PRIORITY_CONFIG[task.priority]; const cCfg = COMPLEXITY_CONFIG[task.complexity];
            const noPrazo = !task.dueDate; const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(task.status);
            return (
              <div key={task.id} className={clsx('rounded-xl border bg-white p-4 hover:border-japhub-gray-medium/25 transition-colors', isOverdue ? 'border-l-4 border-l-error-500 border-japhub-gray-medium/15' : 'border-japhub-gray-medium/15')}>
                <div className="flex items-start gap-3 min-w-0">
                  <div className={clsx('h-3 w-3 rounded-full shrink-0 mt-1', STATUS_CONFIG[task.status].dot)} title={STATUS_CONFIG[task.status].label} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{task.title}</h4><StatusBadge status={task.status} /></div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}><Hash className="h-3 w-3" /> {task.area}</span>
                      <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}><Users className="h-3 w-3" /> {task.responsible}</span>
                      <span className={clsx('flex items-center gap-1 text-xs', isOverdue ? 'text-error-600 font-medium' : noPrazo ? 'text-warning-600' : 'text-japhub-gray-medium')}><CalendarClock className="h-3 w-3" />{noPrazo ? 'Sem prazo' : new Date(task.dueDate).toLocaleDateString('pt-BR')}</span>
                      <span className={clsx('text-xs', cCfg.color)}>{cCfg.label}</span>
                    </div>
                    {task.tags.length > 0 && <div className="flex items-center gap-1 mt-1.5 flex-wrap">{task.tags.map(tag => <span key={tag} className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-xs text-japhub-gray-medium">{tag}</span>)}</div>}
                  </div>
                  <span className={clsx('shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <SectionLabel>Fluxo de status</SectionLabel>
        <div className="flex flex-wrap items-center gap-1.5 mt-3">
          {(['ABERTA', 'EM_ANDAMENTO', 'BLOQUEADA', 'AGUARDANDO_APROVACAO', 'APROVADA', 'DEVOLVIDA', 'CONCLUIDA', 'CANCELADA'] as TaskStatus[]).map((st, i, arr) => (
            <span key={st} className="flex items-center gap-1.5">
              <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium', STATUS_CONFIG[st].color, STATUS_CONFIG[st].bg)}><span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', STATUS_CONFIG[st].dot)} />{STATUS_CONFIG[st].label}</span>
              {i < arr.length - 1 && <ArrowRight className="h-3 w-3 text-japhub-gray-medium/40" />}
            </span>
          ))}
        </div>
      </section>
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 5. JAPMEETING
// ---------------------------------------------------------------------------

export function JapDailyMeetingsPanel() {
  const nav = useNav();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [meetingFilter, setMeetingFilter] = useState('all');

  const meetingFilters = useMemo(() => {
    const agendadas = MOCK_MEETINGS.filter(m => m.status === 'agendada').length;
    const concluidas = MOCK_MEETINGS.filter(m => m.status === 'concluida').length;
    const emAndamento = MOCK_MEETINGS.filter(m => m.status === 'em_andamento').length;
    const canceladas = MOCK_MEETINGS.filter(m => m.status === 'cancelada').length;
    return [
      { id: 'all', label: `Todas ${MOCK_MEETINGS.length}`, icon: Mic },
      { id: 'agendada', label: `Agendadas ${agendadas}`, icon: CalendarClock },
      { id: 'concluida', label: `Concluídas ${concluidas}`, icon: CheckCircle2 },
      { id: 'em_andamento', label: `Em andamento ${emAndamento}`, icon: Play },
      ...(canceladas > 0 ? [{ id: 'cancelada', label: `Canceladas ${canceladas}`, icon: XCircle }] : []),
    ];
  }, []);

  const meetings = useMemo(() => {
    let arr = [...MOCK_MEETINGS];
    if (meetingFilter !== 'all') arr = arr.filter(m => m.status === meetingFilter);
    if (search) { const q = search.toLowerCase(); arr = arr.filter(m => m.title.toLowerCase().includes(q) || m.area.toLowerCase().includes(q)); }
    return arr;
  }, [search, meetingFilter]);

  const upcoming = meetings.filter(m => m.status === 'agendada');
  const recent = meetings.filter(m => m.status !== 'agendada');

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={meetingFilters}
          activeFilter={meetingFilter}
          onFilterChange={setMeetingFilter}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar reunião..."
          showPrimaryAction
          primaryActionLabel="Nova reunião"
          onPrimaryAction={() => {}}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Tarefas criadas">
                <ListChecks className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Tarefas</span>
              </button>
              <button onClick={() => nav('board')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Diretoria">
                <Gavel className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Diretoria</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard icon={Mic} title="Reuniões este mês" value={String(MOCK_MEETINGS.length)} variant="neutral" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={FileText} title="Atas geradas" value={String(MOCK_MEETINGS.filter(m => m.hasAta).length)} variant="success" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={ListChecks} title="Tarefas criadas" value={String(MOCK_MEETINGS.reduce((s, m) => s + m.tasksCreated, 0))} variant="info" layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} />
          <MetricCard icon={CalendarClock} title="Próximas agendadas" value={String(MOCK_MEETINGS.filter(m => m.status === 'agendada').length)} variant="neutral" layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      {upcoming.length > 0 && (
        <section><SectionLabel>Próximas reuniões</SectionLabel><div className="space-y-2 mt-3">
          {upcoming.map(m => { const sCfg = MEETING_STATUS_CONFIG[m.status]; return (
            <div key={m.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 border-l-4 border-l-info-400')}>
              <div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-50 text-info-700"><CalendarClock className="h-5 w-5" strokeWidth={1.8} /></div><div className="flex-1 min-w-0"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{m.title}</h4><p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>{new Date(m.date).toLocaleDateString('pt-BR')} às {m.time} · {m.duration} · {m.participants.length} participantes</p></div><span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium shrink-0', sCfg.color, sCfg.bg)}>{sCfg.label}</span></div>
            </div>); })}
        </div></section>
      )}

      {recent.length > 0 && (
        <section><SectionLabel>Reuniões recentes</SectionLabel><div className="space-y-2 mt-3">
          {recent.map(m => { const sCfg = MEETING_STATUS_CONFIG[m.status]; const isExp = expanded === m.id; return (
            <div key={m.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
              <button type="button" onClick={() => setExpanded(isExp ? null : m.id)} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', m.hasAta ? 'bg-success-50 text-success-700' : m.status === 'em_andamento' ? 'bg-warning-50 text-warning-700' : 'bg-japhub-gray-light text-japhub-gray-medium')}><Mic className="h-5 w-5" strokeWidth={1.8} /></div>
                  <div className="flex-1 min-w-0"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{m.title}</h4><p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>{new Date(m.date).toLocaleDateString('pt-BR')} às {m.time} · {m.duration} · {m.area}</p></div>
                  <div className="flex items-center gap-2 shrink-0"><span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span>{isExp ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}</div>
                </div>
              </button>
              {isExp && (
                <div className="px-4 pb-4 border-t border-japhub-gray-medium/8 pt-3 animate-fade-in">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-3">
                    {[{ label: 'Gravação', done: m.hasRecording, icon: Mic }, { label: 'Transcrição', done: m.hasTranscription, icon: FileText }, { label: 'Ata gerada', done: m.hasAta, icon: ClipboardList }, { label: 'Tarefas criadas', done: m.tasksCreated > 0, icon: ListChecks, extra: m.tasksCreated > 0 ? String(m.tasksCreated) : undefined }].map(out => (
                      <div key={out.label} className={clsx('rounded-lg border p-2.5 flex items-center gap-2', out.done ? 'border-success-200 bg-success-50' : 'border-japhub-gray-medium/15 bg-white')}>
                        {out.done ? <CheckCircle2 className="h-4 w-4 text-success-600 shrink-0" strokeWidth={2} /> : <out.icon className="h-4 w-4 text-japhub-gray-medium shrink-0" strokeWidth={1.8} />}
                        <span className={clsx('text-xs font-medium', out.done ? 'text-success-700' : 'text-japhub-gray-medium')}>{out.label}{out.extra && <span className="ml-1 font-bold">({out.extra})</span>}</span>
                      </div>))}
                  </div>
                  <div className="flex items-center gap-1 flex-wrap"><span className={clsx(DesignTokens.typography.bodySmall, 'mr-1')}>Participantes:</span>{m.participants.map(p => <span key={p} className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-xs text-japhub-gray-dark">{p}</span>)}</div>
                </div>
              )}
            </div>); })}
        </div></section>
      )}

      {meetings.length === 0 && <EmptyState icon={Mic} message="Nenhuma reunião encontrada." />}

      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <SectionLabel>Stack de IA</SectionLabel>
        <div className="flex flex-wrap gap-2 mt-3">
          {[{ label: 'Whisper API', desc: 'Transcrição PT-BR' }, { label: 'Claude API', desc: 'Resumo, ata e tarefas' }, { label: 'Supabase Storage', desc: 'Gravações' }, { label: 'Google Drive', desc: 'Atas por área' }].map(s => (
            <span key={s.label} className="rounded-lg border border-japhub-gray-medium/15 bg-white px-3 py-2 text-xs"><span className="font-medium text-japhub-black">{s.label}</span> <span className="text-japhub-gray-medium">— {s.desc}</span></span>))}
        </div>
      </section>
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 6. ÁREA DE DIRETORIA
// ---------------------------------------------------------------------------

export function JapDailyBoardPanel() {
  const nav = useNav();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filters = useMemo(() => [
    { id: 'all', label: `Todas ${MOCK_DELIBERATIONS.length}`, icon: Gavel },
    { id: 'em_votacao', label: `Em votação ${MOCK_DELIBERATIONS.filter(d => d.status === 'em_votacao').length}`, icon: Vote },
    { id: 'em_execucao', label: `Em execução ${MOCK_DELIBERATIONS.filter(d => d.status === 'em_execucao').length}`, icon: Activity },
    { id: 'concluida', label: `Concluídas ${MOCK_DELIBERATIONS.filter(d => d.status === 'concluida').length}`, icon: CheckCircle2 },
  ], []);

  const filtered = useMemo(() => {
    let arr = filter === 'all' ? [...MOCK_DELIBERATIONS] : MOCK_DELIBERATIONS.filter(d => d.status === filter);
    if (search) { const q = search.toLowerCase(); arr = arr.filter(d => d.title.toLowerCase().includes(q) || d.responsible.toLowerCase().includes(q)); }
    return arr;
  }, [filter, search]);

  const summary = useMemo(() => ({ total: MOCK_DELIBERATIONS.length, emVotacao: MOCK_DELIBERATIONS.filter(d => d.status === 'em_votacao').length, emExecucao: MOCK_DELIBERATIONS.filter(d => d.status === 'em_execucao').length, concluidas: MOCK_DELIBERATIONS.filter(d => d.status === 'concluida').length }), []);

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={filters}
          activeFilter={filter}
          onFilterChange={setFilter}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar deliberação..."
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('meetings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Reuniões">
                <Mic className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Reuniões</span>
              </button>
              <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Visão executiva">
                <BarChart3 className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Executiva</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard icon={Gavel} title="Deliberações" value={String(summary.total)} variant="neutral" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={Vote} title="Em votação" value={String(summary.emVotacao)} variant={summary.emVotacao > 0 ? 'info' : 'neutral'} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={Activity} title="Em execução" value={String(summary.emExecucao)} variant="warning" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={CheckCircle2} title="Concluídas" value={String(summary.concluidas)} variant="success" layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      {filtered.length === 0 ? <EmptyState icon={Gavel} message="Nenhuma deliberação encontrada." /> : (
        <div className="space-y-2">
          {filtered.map(delib => { const sCfg = DELIBERATION_STATUS_CONFIG[delib.status]; const isExp = expanded === delib.id; const hasVotes = delib.votes.favor + delib.votes.contra + delib.votes.abstencao > 0; const vp = hasVotes ? Math.round(((delib.votes.favor + delib.votes.contra + delib.votes.abstencao) / delib.votes.total) * 100) : 0;
            return (
              <div key={delib.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
                <button type="button" onClick={() => setExpanded(isExp ? null : delib.id)} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
                  <div className="flex items-start gap-3"><div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', sCfg.bg)}><Gavel className={clsx('h-4 w-4', sCfg.color)} strokeWidth={1.8} /></div><div className="flex-1 min-w-0"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black mb-0.5')}>{delib.title}</h4><p className={DesignTokens.typography.bodySmall}>{new Date(delib.date).toLocaleDateString('pt-BR')} · {delib.responsible}{delib.deadline && ` · Prazo: ${new Date(delib.deadline).toLocaleDateString('pt-BR')}`}</p></div><div className="flex items-center gap-2 shrink-0"><span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}><span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', sCfg.dot)} />{sCfg.label}</span>{isExp ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}</div></div>
                </button>
                {isExp && (
                  <div className="px-4 pb-4 border-t border-japhub-gray-medium/8 pt-3 animate-fade-in space-y-3">
                    <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-dark')}>{delib.description}</p>
                    {(delib.status === 'em_votacao' || hasVotes) && (
                      <div className="rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/30 p-3">
                        <div className="flex items-center justify-between mb-2"><SectionLabel>Votação</SectionLabel><span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums')}>{vp}% votaram</span></div>
                        <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden mb-3"><div className="h-full bg-info-500 rounded-full transition-all duration-500" style={{ width: `${vp}%` }} /></div>
                        <div className="flex items-center gap-4">{[{ l: 'A favor', v: delib.votes.favor, d: 'bg-success-500' }, { l: 'Contra', v: delib.votes.contra, d: 'bg-error-500' }, { l: 'Abstenção', v: delib.votes.abstencao, d: 'bg-neutral-400' }].map(vv => <div key={vv.l} className="flex items-center gap-1.5"><span className={clsx('h-3 w-3 rounded-full shrink-0', vv.d)} /><span className={DesignTokens.typography.bodySmall}>{vv.l}: <strong className="font-semibold text-japhub-gray-dark">{vv.v}</strong></span></div>)}</div>
                      </div>)}
                    <div className="flex flex-wrap gap-1.5"><span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-dark font-medium flex items-center gap-1"><Shield className="h-3 w-3" /> CONFIDENCIAL</span><span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-medium">Google Drive</span><span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-medium">Auditável</span></div>
                  </div>)}
              </div>); })}
        </div>
      )}
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 7. ALERTAS
// ---------------------------------------------------------------------------

export function JapDailyAlertsPanel() {
  const nav = useNav();
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [search, setSearch] = useState('');

  const grouped = useMemo(() => ({ active: MOCK_ALERTS.filter(a => a.status === 'ativo'), silenced: MOCK_ALERTS.filter(a => a.status === 'silenciado') }), []);
  const filtered = useMemo(() => {
    let arr = filterSeverity === 'all' ? [...grouped.active] : grouped.active.filter(a => a.severity === filterSeverity);
    if (search) { const q = search.toLowerCase(); arr = arr.filter(a => a.title.toLowerCase().includes(q) || a.area.toLowerCase().includes(q) || a.person.toLowerCase().includes(q)); }
    return arr;
  }, [filterSeverity, grouped.active, search]);

  const severityFilters = useMemo(() => [
    { id: 'all', label: `Todos ${grouped.active.length}`, icon: Bell },
    { id: 'critical', label: `Críticos ${grouped.active.filter(a => a.severity === 'critical').length}`, icon: XCircle },
    { id: 'warning', label: `Atenção ${grouped.active.filter(a => a.severity === 'warning').length}`, icon: AlertTriangle },
    { id: 'info', label: `Info ${grouped.active.filter(a => a.severity === 'info').length}`, icon: AlertCircle },
  ], [grouped.active]);

  function formatAlertTime(ts: string) { const d = Date.now() - new Date(ts).getTime(); const m = Math.floor(d / 60000); if (m < 60) return `${m}min`; const h = Math.floor(m / 60); if (h < 24) return `${h}h`; return `${Math.floor(h / 24)}d`; }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={severityFilters}
          activeFilter={filterSeverity}
          onFilterChange={setFilterSeverity}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar alerta, área ou pessoa..."
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Visão executiva">
                <BarChart3 className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Executiva</span>
              </button>
              <button onClick={() => nav('team')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Meu time">
                <Users className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Meu time</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid3}>
          <MetricCard icon={AlertCircle} title="Alertas ativos" value={String(grouped.active.length)} variant={grouped.active.length > 3 ? 'danger' : 'warning'} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={BellOff} title="Silenciados" value={String(grouped.silenced.length)} variant="neutral" caption="Log visível p/ COO (5 dias)" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={XCircle} title="Críticos" value={String(grouped.active.filter(a => a.severity === 'critical').length)} variant={grouped.active.some(a => a.severity === 'critical') ? 'danger' : 'neutral'} layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      {filtered.length === 0 ? <EmptyState icon={CheckCircle2} message="Nenhum alerta encontrado." /> : (
        <div className="space-y-2">
          {filtered.map(alert => { const sCfg = ALERT_SEVERITY_CONFIG[alert.severity]; return (
            <div key={alert.id} className={clsx('rounded-xl border border-l-4 bg-white p-4 transition-colors border-japhub-gray-medium/15', sCfg.border)}>
              <div className="flex items-start gap-3">
                <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', sCfg.bg)}>
                  {alert.severity === 'critical' ? <AlertCircle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} /> : alert.severity === 'warning' ? <AlertTriangle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} /> : <Bell className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5 flex-wrap"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{alert.title}</h4><span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span></div>
                  <p className={clsx(DesignTokens.typography.bodySmall, 'mb-1.5')}>{alert.description}</p>
                  <div className={clsx('flex items-center gap-3 flex-wrap', DesignTokens.typography.bodySmall)}><span className="flex items-center gap-1"><Users className="h-3 w-3" /> {alert.person}</span><span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {alert.area}</span><span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatAlertTime(alert.timestamp)}</span></div>
                </div>
              </div>
            </div>); })}
        </div>
      )}

      {grouped.silenced.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-3"><BellOff className="h-3.5 w-3.5 text-japhub-gray-medium" /><SectionLabel>Alertas silenciados</SectionLabel></div>
          <div className="space-y-2">{grouped.silenced.map(a => <div key={a.id} className="flex items-center gap-2 rounded-lg bg-japhub-gray-light/50 px-3 py-2 opacity-60"><AlertTriangle className="h-3.5 w-3.5 text-japhub-gray-medium shrink-0" /><span className="text-sm text-japhub-gray-dark truncate">{a.title}</span><span className="text-xs text-japhub-gray-medium ml-auto shrink-0">{a.area}</span></div>)}</div>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2')}>Silenciamentos são registrados e visíveis para COO por 5 dias úteis.</p>
        </section>
      )}

      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
        <SectionLabel>Regras de disparo</SectionLabel>
        <div className="space-y-2 mt-3">
          {[{ trigger: 'Urgente sem movimentação 4h', action: 'Slack DM ao responsável', severity: 'critical' as const }, { trigger: 'Score < 60 por 3 dias seguidos', action: 'Slack DM ao gestor', severity: 'warning' as const }, { trigger: 'Score < 40 por 2 dias', action: 'Alerta direto para COO', severity: 'critical' as const }, { trigger: 'Tarefa bloqueada há 24h+', action: 'Notificação ao gestor', severity: 'warning' as const }, { trigger: 'Tarefa sem prazo por 48h', action: 'Alerta ao responsável', severity: 'info' as const }, { trigger: 'Gestor silencia alerta', action: 'Log visível para COO (5 dias)', severity: 'info' as const }].map(rule => {
            const rCfg = ALERT_SEVERITY_CONFIG[rule.severity]; return (
              <div key={rule.trigger} className="flex items-start gap-2.5 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2.5">
                <span className={clsx('mt-1 h-2 w-2 rounded-full shrink-0', rCfg.border.replace('border-l-', 'bg-'))} />
                <div className="min-w-0"><p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{rule.trigger}</p><p className={DesignTokens.typography.bodySmall}>{rule.action}</p></div>
              </div>); })}
        </div>
      </section>
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// REFERÊNCIA: Áreas do MVP
// ---------------------------------------------------------------------------

export function JapDailyAreasReference() {
  return (
    <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 mt-6')}>
      <div className="flex items-center gap-2 mb-3"><ClipboardList className="h-4 w-4 text-japhub-gray-medium" /><SectionLabel>Áreas do MVP — 11 setores operacionais</SectionLabel></div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {JAPDAILY_AREAS.map(a => (
          <div key={a.id} className="flex items-center gap-2 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-japhub-gray-dark shrink-0" />
            <span className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{a.label}</span>
            <span className={clsx('ml-auto rounded px-1.5 py-0.5 text-xs font-medium', a.gestorTipo === 'Diretoria' ? 'text-info-700 bg-info-50' : 'text-japhub-gray-medium bg-japhub-gray-light')}>{a.gestorTipo}</span>
          </div>))}
      </div>
    </section>
  );
}
