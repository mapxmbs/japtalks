import { useState, useMemo } from 'react';
import clsx from 'clsx';
import { DesignTokens, PageToolbar } from '@japhub/shared';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KanbanBoard } from './KanbanBoard';
import { SectorOverview, SectorBackButton, type SectorRow, type SectorMetric, type SectorSummaryCard } from './SectorOverview';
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
  Edit3,
  FileText,
  Filter,
  Flag,
  Gavel,
  Hash,
  KanbanSquare,
  LayoutList,
  ListChecks,
  Mic,
  MoreHorizontal,
  Paperclip,
  Pause,
  Play,
  Plus,
  Shield,
  SortAsc,
  Trash2,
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
import { japdailyApi, type AreaMetricsData, type DailyTaskData, type AlertData } from '../../../services/japdailyApi';
import {
  useExecutiveDashboard,
  useAreaDetail,
  useTeamDashboard,
  useJapDailyTasks,
  useMyDay,
  useJapDailyMeetings,
  useJapDailyDeliberations,
  useJapDailyAlerts,
  useAreas,
} from '../../../hooks/useJapDailyData';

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

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status as TaskStatus] ?? { label: status, color: 'text-neutral-500', bg: 'bg-neutral-50', dot: 'bg-neutral-400' };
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

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-zinc-200 border-t-zinc-600" />
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h3 className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium')}>{children}</h3>;
}

function useNav() {
  const [, setSearchParams] = useSearchParams();
  return (section: string, extra?: Record<string, string>) => setSearchParams({ section, ...extra }, { replace: false });
}

const AREA_OPTIONS = JAPDAILY_AREAS.map(a => a.label);
const PRIORITY_OPTIONS: TaskPriority[] = ['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'];
const COMPLEXITY_OPTIONS: TaskComplexity[] = ['SIMPLES', 'MEDIA', 'ESTRATEGICA'];

// ---------------------------------------------------------------------------
// 1. VISÃO EXECUTIVA (COO)
// ---------------------------------------------------------------------------

export function JapDailyExecutivePanel() {
  const nav = useNav();
  const { data: metrics, loading } = useExecutiveDashboard();
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'score' | 'overdue' | 'area'>('score');

  const summary = useMemo(() => {
    if (!metrics?.length) return { total: 0, avgScore: 0, totalOverdue: 0, totalBlocked: 0, totalAlerts: 0, areasAttention: 0, totalCompleted: 0, totalTasks: 0, critical: 0, attention: 0, healthy: 0 };
    const total = metrics.length;
    const avgScore = Math.round(metrics.reduce((s, a) => s + a.score, 0) / total);
    return {
      total, avgScore,
      totalOverdue: metrics.reduce((s, a) => s + a.overdue, 0),
      totalBlocked: metrics.reduce((s, a) => s + a.blocked, 0),
      totalAlerts: metrics.reduce((s, a) => s + a.alertCount, 0),
      areasAttention: metrics.filter(a => a.score < 60).length,
      totalCompleted: metrics.reduce((s, a) => s + a.completed, 0),
      totalTasks: metrics.reduce((s, a) => s + a.totalTasks, 0),
      critical: metrics.filter(a => a.score < 50).length,
      attention: metrics.filter(a => a.score >= 50 && a.score < 70).length,
      healthy: metrics.filter(a => a.score >= 70).length,
    };
  }, [metrics]);

  const areaFilters = useMemo(() => [
    { id: 'all', label: `Todas ${summary.total}`, icon: BarChart3 },
    { id: 'critical', label: `Críticas ${summary.critical}`, icon: XCircle },
    { id: 'attention', label: `Atenção ${summary.attention}`, icon: AlertTriangle },
    { id: 'healthy', label: `Saudáveis ${summary.healthy}`, icon: CheckCircle2 },
  ], [summary]);

  const sorted = useMemo(() => {
    if (!metrics) return [];
    let arr = [...metrics];
    if (search) { const q = search.toLowerCase(); arr = arr.filter(a => a.area.toLowerCase().includes(q)); }
    if (areaFilter === 'critical') arr = arr.filter(a => a.score < 50);
    else if (areaFilter === 'attention') arr = arr.filter(a => a.score >= 50 && a.score < 70);
    else if (areaFilter === 'healthy') arr = arr.filter(a => a.score >= 70);
    if (sortBy === 'score') arr.sort((a, b) => a.score - b.score);
    else if (sortBy === 'overdue') arr.sort((a, b) => b.overdue - a.overdue || a.score - b.score);
    else arr.sort((a, b) => a.area.localeCompare(b.area));
    return arr;
  }, [sortBy, search, areaFilter, metrics]);

  const avgCls = getScoreClassification(summary.avgScore);

  if (loading) return <LoadingState />;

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
          <MetricCard icon={BarChart3} title="Score médio" value={String(summary.avgScore)} variant={summary.avgScore >= 70 ? 'success' : summary.avgScore >= 50 ? 'warning' : 'danger'} caption={avgCls.text} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('team')} />
          <MetricCard icon={CheckCircle2} title="Concluídas" value={`${summary.totalCompleted}/${summary.totalTasks}`} variant="success" caption={`${Math.round((summary.totalCompleted / Math.max(summary.totalTasks, 1)) * 100)}% de conclusão`} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} />
          <MetricCard icon={AlertCircle} title="Vencidas" value={String(summary.totalOverdue)} variant="warning" caption={summary.totalOverdue > 0 ? 'Requerem atenção imediata' : 'Tudo em dia'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(summary.totalBlocked)} variant="danger" caption={summary.totalBlocked > 0 ? 'Aguardando desbloqueio' : 'Nenhum impedimento'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} />
          <MetricCard icon={Bell} title="Alertas ativos" value={String(summary.totalAlerts)} variant="info" caption={`${summary.areasAttention} área(s) em atenção`} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('alerts')} />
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
              ) : sorted.map((row: AreaMetricsData) => {
                const cls = getScoreClassification(row.score);
                return (
                  <tr key={row.areaId} onClick={() => nav('area-detail', { areaId: row.areaId })} className="border-b border-japhub-gray-medium/8 hover:bg-japhub-gray-light/30 transition-colors cursor-pointer group">
                    <td className="px-4 py-3"><span className={clsx(DesignTokens.typography.label, '!text-japhub-black whitespace-nowrap group-hover:text-info-700 transition-colors')}>{row.area}<ArrowRight className="inline h-3 w-3 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" /></span></td>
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
  const { data: members, loading } = useTeamDashboard();
  const { data: execMetrics } = useExecutiveDashboard();
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [perfFilter, setPerfFilter] = useState('all');

  const teamSummary = useMemo(() => {
    if (!members?.length) return { avg: 0, totalOverdue: 0, totalBlocked: 0, completionRate: 0, attention: 0, highlight: 0, overloaded: 0 };
    const avg = Math.round(members.reduce((s, m) => s + m.score, 0) / members.length);
    const totalOverdue = members.reduce((s, m) => s + m.overdue, 0);
    const totalBlocked = members.reduce((s, m) => s + m.blocked, 0);
    const completionRate = Math.round((members.reduce((s, m) => s + m.completed, 0) / Math.max(members.reduce((s, m) => s + m.totalTasks, 0), 1)) * 100);
    return { avg, totalOverdue, totalBlocked, completionRate, attention: members.filter(m => m.score < 60).length, highlight: members.filter(m => m.score >= 80).length, overloaded: members.filter(m => m.overdue >= 3 || m.blocked >= 2).length };
  }, [members]);

  const sectorRows: SectorRow[] = useMemo(() => {
    if (!execMetrics) return [];
    return execMetrics.map(a => ({
      id: a.areaId,
      label: a.area,
      score: a.score,
      trend: a.weekTrend,
      metrics: { members: 0, total: a.totalTasks, completed: a.completed, overdue: a.overdue, blocked: a.blocked },
    }));
  }, [execMetrics]);

  const sectorColumns: SectorMetric[] = [
    { key: 'total', label: 'Tarefas', color: 'text-japhub-black', bg: 'bg-japhub-gray-light', barColor: 'bg-info-500' },
    { key: 'completed', label: 'Feitas', color: 'text-success-700', bg: 'bg-success-50', barColor: 'bg-success-500' },
    { key: 'overdue', label: 'Vencidas', color: 'text-error-700', bg: 'bg-error-50', barColor: 'bg-error-500' },
    { key: 'blocked', label: 'Bloqueadas', color: 'text-warning-700', bg: 'bg-warning-50', barColor: 'bg-warning-500' },
  ];

  const sectorSummary: SectorSummaryCard[] = [
    { icon: Users, title: 'Colaboradores', value: String(members?.length ?? 0), variant: 'info', caption: 'Total no time' },
    { icon: BarChart3, title: 'Score médio', value: String(teamSummary.avg), variant: teamSummary.avg >= 70 ? 'success' : 'warning', caption: getScoreClassification(teamSummary.avg).text },
    { icon: CheckCircle2, title: 'Conclusão', value: `${teamSummary.completionRate}%`, variant: teamSummary.completionRate >= 70 ? 'success' : 'warning', caption: 'Taxa de entrega no prazo' },
    { icon: AlertCircle, title: 'Vencidas', value: String(teamSummary.totalOverdue), variant: 'warning', caption: teamSummary.totalOverdue > 0 ? 'Precisam de ação' : 'Tudo em dia' },
    { icon: Pause, title: 'Bloqueadas', value: String(teamSummary.totalBlocked), variant: 'danger', caption: teamSummary.totalBlocked > 0 ? 'Impedimentos ativos' : 'Fluxo livre' },
  ];

  const perfFilters = useMemo(() => [
    { id: 'all', label: `Todos ${members?.length ?? 0}`, icon: Users },
    { id: 'attention', label: `Atenção ${teamSummary.attention}`, icon: AlertTriangle },
    { id: 'highlight', label: `Destaque ${teamSummary.highlight}`, icon: TrendingUp },
    { id: 'overloaded', label: `Sobrecarga ${teamSummary.overloaded}`, icon: AlertCircle },
  ], [members, teamSummary]);

  const selectedAreaLabel = useMemo(() => sectorRows.find(s => s.id === selectedArea)?.label ?? '', [sectorRows, selectedArea]);

  const filtered = useMemo(() => {
    if (!members) return [];
    let arr = [...members];
    if (selectedArea) arr = arr.filter(m => (m as any).areaId === selectedArea || (m as any).area === selectedAreaLabel);
    if (search) { const q = search.toLowerCase(); arr = arr.filter(m => m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)); }
    if (perfFilter === 'attention') arr = arr.filter(m => m.score < 60);
    else if (perfFilter === 'highlight') arr = arr.filter(m => m.score >= 80);
    else if (perfFilter === 'overloaded') arr = arr.filter(m => m.overdue >= 3 || m.blocked >= 2);
    return arr;
  }, [search, perfFilter, members, selectedArea, selectedAreaLabel]);

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    return (
      <SectorOverview
        title="Meu Time"
        sectors={sectorRows}
        columns={sectorColumns}
        summaryCards={sectorSummary}
        chartMetric="total"
        chartLabel="Tarefas"
        onSelectSector={setSelectedArea}
        showScore
        toolbarRightActions={
          <div className="flex items-center gap-1">
            <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
              <ListChecks className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Tarefas</span>
            </button>
            <button onClick={() => nav('alerts')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
              <Bell className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Alertas</span>
            </button>
          </div>
        }
      />
    );
  }

  return (
    <JappayPageScaffold
      toolbar={<PageToolbar filters={perfFilters} activeFilter={perfFilter} onFilterChange={setPerfFilter} onSearchChange={setSearch} searchValue={search} searchPlaceholder="Buscar colaborador..." rightActions={<div className="flex items-center gap-1"><button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><ListChecks className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Tarefas</span></button><button onClick={() => nav('alerts')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Bell className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Alertas</span></button></div>} />}
      metrics={<section className={jappayMetricGrid4}><MetricCard icon={BarChart3} title="Score do time" value={String(teamSummary.avg)} variant={teamSummary.avg >= 70 ? 'success' : 'warning'} caption={getScoreClassification(teamSummary.avg).text} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('executive')} /><MetricCard icon={CheckCircle2} title="Conclusão no prazo" value={`${teamSummary.completionRate}%`} variant={teamSummary.completionRate >= 70 ? 'success' : 'warning'} caption="Taxa de entrega no prazo" layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} /><MetricCard icon={AlertCircle} title="Tarefas vencidas" value={String(teamSummary.totalOverdue)} variant="warning" caption={teamSummary.totalOverdue > 0 ? 'Precisam de ação' : 'Nenhuma pendência'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} /><MetricCard icon={Pause} title="Bloqueadas" value={String(teamSummary.totalBlocked)} variant="danger" caption={teamSummary.totalBlocked > 0 ? 'Impedimentos ativos' : 'Fluxo livre'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} /></section>}
    >
      <SectorBackButton label="visão por setores" onClick={() => setSelectedArea(null)} />
      <h2 className="text-lg font-bold text-japhub-gray-dark mb-3">{selectedAreaLabel}</h2>
      <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
        <div className="divide-y divide-japhub-gray-medium/8">
          {filtered.length === 0 ? <EmptyState icon={Users} message="Nenhum colaborador encontrado neste setor." /> : filtered.map(member => {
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

export function JapDailyMyDayPanel() {
  const nav = useNav();
  const { data: myDay, loading, reload } = useMyDay();
  const { data: areas } = useAreas();
  const [showNewTask, setShowNewTask] = useState(false);
  const [dayFilter, setDayFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [selectedTask, setSelectedTask] = useState<DailyTaskData | null>(null);
  const [newTask, setNewTask] = useState({ title: '', areaId: '', priority: 'NORMAL' as TaskPriority, complexity: 'SIMPLES' as TaskComplexity, dueDate: '', description: '' });

  const tasks = myDay?.tasks ?? [];
  const score = myDay?.score ?? 0;
  const weekTrend = myDay?.weekTrend ?? 0;
  const cls = getScoreClassification(score);

  const groups = useMemo(() => ({
    em_andamento: tasks.filter(t => t.status === 'EM_ANDAMENTO'),
    aguardando: tasks.filter(t => t.status === 'AGUARDANDO_APROVACAO'),
    para_iniciar: tasks.filter(t => t.status === 'ABERTA' || t.status === 'APROVADA'),
    concluida: tasks.filter(t => t.status === 'CONCLUIDA'),
  }), [tasks]);

  const dayFilters = useMemo(() => [
    { id: 'all', label: `Todas ${tasks.length}`, icon: ListChecks },
    { id: 'em_andamento', label: `Em andamento ${groups.em_andamento.length}`, icon: Play },
    { id: 'aguardando', label: `Aguardando ${groups.aguardando.length}`, icon: Clock },
    { id: 'para_iniciar', label: `Iniciar ${groups.para_iniciar.length}`, icon: Flag },
    { id: 'concluida', label: `Concluídas ${groups.concluida.length}`, icon: CheckCircle2 },
  ], [tasks, groups]);

  const groupConfig = [
    { key: 'em_andamento' as const, label: 'Em andamento', icon: Play, color: 'border-l-info-500' },
    { key: 'aguardando' as const, label: 'Aguardando aprovação', icon: Clock, color: 'border-l-warning-500' },
    { key: 'para_iniciar' as const, label: 'Para iniciar', icon: ListChecks, color: 'border-l-neutral-400' },
    { key: 'concluida' as const, label: 'Concluídas hoje', icon: CheckCircle2, color: 'border-l-success-500' },
  ];

  const visibleGroups = useMemo(() => {
    if (dayFilter === 'all') return groupConfig;
    return groupConfig.filter(g => g.key === dayFilter);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayFilter]);

  async function handleAddTask() {
    if (!newTask.title.trim() || newTask.title.trim().length < 10 || !newTask.areaId) return;
    try {
      await japdailyApi.createTask({
        title: newTask.title.trim(),
        areaId: newTask.areaId,
        priority: newTask.priority,
        complexity: newTask.complexity,
        dueDate: newTask.dueDate || undefined,
      });
      toast.success('Tarefa criada!');
      setNewTask({ title: '', areaId: '', priority: 'NORMAL', complexity: 'SIMPLES', dueDate: '', description: '' });
      setShowNewTask(false);
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao criar tarefa.');
    }
  }

  async function handleStatusChange(taskId: string, newStatus: string) {
    try {
      let payload: { conclusionText?: string; blockReason?: string } = {};
      if (newStatus === 'CONCLUIDA') {
        const text = window.prompt('Descreva a conclusão da tarefa (mín. 20 caracteres):');
        if (!text || text.trim().length < 20) { toast.error('Conclusão obrigatória (mínimo 20 caracteres).'); return; }
        payload.conclusionText = text.trim();
      }
      if (newStatus === 'BLOQUEADA') {
        const text = window.prompt('Descreva o motivo do bloqueio (mín. 30 caracteres):');
        if (!text || text.trim().length < 30) { toast.error('Motivo obrigatório (mínimo 30 caracteres).'); return; }
        payload.blockReason = text.trim();
      }
      await japdailyApi.transitionTaskStatus(taskId, newStatus, payload);
      toast.success('Status atualizado!');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao atualizar status.');
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (!window.confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    try {
      await japdailyApi.deleteTask(taskId);
      toast.success('Tarefa excluída.');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao excluir tarefa.');
    }
  }

  if (loading) return <LoadingState />;

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar filters={dayFilters} activeFilter={dayFilter} onFilterChange={setDayFilter} showPrimaryAction primaryActionLabel="Nova tarefa" onPrimaryAction={() => setShowNewTask(v => !v)} rightActions={<div className="flex items-center gap-1"><button onClick={() => setViewMode('list')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'list' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Lista"><ListChecks className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Lista</span></button><button onClick={() => setViewMode('kanban')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'kanban' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Kanban"><KanbanSquare className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Kanban</span></button><span className="w-px h-5 bg-japhub-gray-medium/20 mx-1" /><button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><ListChecks className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Tarefas</span></button><button onClick={() => nav('meetings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Mic className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Reuniões</span></button></div>} />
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
          <MetricCard icon={TrendingUp} title="Semana" value={`${weekTrend >= 0 ? '+' : ''}${weekTrend} pts`} variant={weekTrend >= 0 ? 'success' : 'danger'} caption="vs. semana anterior" layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} />
          <MetricCard icon={AlertCircle} title="Vencem hoje" value={String(myDay?.dueToday ?? 0)} variant="warning" caption={(myDay?.dueToday ?? 0) > 0 ? 'Prazo para hoje' : 'Nada vence hoje'} layout="compact" className={jappayMetricCardClass} onActivate={() => setDayFilter('em_andamento')} />
          <MetricCard icon={CheckCircle2} title="Concluídas hoje" value={String(myDay?.completedToday ?? 0)} variant="success" caption="Finalizadas no dia" layout="compact" className={jappayMetricCardClass} onActivate={() => setDayFilter('concluida')} />
        </section>
      }
    >
      {showNewTask && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark animate-fade-in')}>
          <div className="flex items-center justify-between mb-4"><h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Criar tarefa</h3><button onClick={() => setShowNewTask(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors"><X className="h-4 w-4 text-japhub-gray-medium" /></button></div>
          <div className="space-y-3">
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Título *</label><input type="text" value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} placeholder="Mínimo 10 caracteres" className={DesignTokens.japhub.form.control} /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Área *</label><select value={newTask.areaId} onChange={e => setNewTask(p => ({ ...p, areaId: e.target.value }))} className={DesignTokens.japhub.form.control}><option value="">Selecione...</option>{(areas ?? []).map(a => <option key={a.id} value={a.id}>{a.label}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prioridade *</label><select value={newTask.priority} onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as TaskPriority }))} className={DesignTokens.japhub.form.control}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Complexidade *</label><select value={newTask.complexity} onChange={e => setNewTask(p => ({ ...p, complexity: e.target.value as TaskComplexity }))} className={DesignTokens.japhub.form.control}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{COMPLEXITY_CONFIG[c].label}</option>)}</select></div>
            </div>
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prazo</label><input type="date" value={newTask.dueDate} onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))} className={DesignTokens.japhub.form.control} /></div>
            <div className="flex items-center justify-end gap-2 pt-1"><button onClick={() => setShowNewTask(false)} className={DesignTokens.japhub.button.secondary}>Cancelar</button><button onClick={handleAddTask} disabled={newTask.title.trim().length < 10 || !newTask.areaId} className={clsx(DesignTokens.japhub.button.primary, (newTask.title.trim().length < 10 || !newTask.areaId) && 'opacity-50 cursor-not-allowed')}>Criar tarefa</button></div>
          </div>
        </section>
      )}

      {viewMode === 'kanban' ? (
        <KanbanBoard
          tasks={dayFilter === 'all' ? tasks : tasks.filter(t => {
            if (dayFilter === 'em_andamento') return t.status === 'EM_ANDAMENTO';
            if (dayFilter === 'aguardando') return t.status === 'AGUARDANDO_APROVACAO';
            if (dayFilter === 'para_iniciar') return t.status === 'ABERTA' || t.status === 'APROVADA';
            if (dayFilter === 'concluida') return t.status === 'CONCLUIDA';
            return true;
          })}
          onStatusChange={async (taskId, newStatus) => { await handleStatusChange(taskId, newStatus); }}
          onOpenDetail={task => setSelectedTask(task)}
          onAddTask={() => setShowNewTask(true)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleGroups.map(g => {
            const groupTasks = groups[g.key];
            const GroupIcon = g.icon;
            return (
              <section key={g.key} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden border-l-4', g.color)}>
                <div className="px-4 py-2.5 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40 flex items-center gap-2">
                  <GroupIcon className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />
                  <SectionLabel>{g.label}</SectionLabel>
                  <span className="ml-auto text-xs font-bold text-japhub-gray-dark tabular-nums bg-japhub-gray-light rounded-md px-1.5 py-0.5">{groupTasks.length}</span>
                </div>
                <div className="p-3 space-y-2">
                  {groupTasks.length === 0 ? <p className={clsx(DesignTokens.typography.bodySmall, 'py-3 text-center')}>Nenhuma tarefa</p> : groupTasks.map((task: DailyTaskData) => {
                    const pCfg = PRIORITY_CONFIG[task.priority as TaskPriority] ?? PRIORITY_CONFIG.NORMAL;
                    const isHighPriority = task.priority === 'URGENTE' || task.priority === 'ALTA';
                    const canAct = !['CONCLUIDA', 'CANCELADA'].includes(task.status);
                    return (
                      <div key={task.id} onClick={() => setSelectedTask(task)} className={clsx('rounded-xl border border-japhub-gray-medium/12 bg-white p-3 cursor-pointer hover:border-japhub-gray-medium/25 hover:shadow-sm transition-all group', task.status === 'CONCLUIDA' && 'opacity-60')}>
                        <div className="flex items-start gap-2">
                          {isHighPriority && <Flag className="h-3.5 w-3.5 text-warning-500 shrink-0 mt-0.5" strokeWidth={2} />}
                          <div className="min-w-0 flex-1">
                            <p className={clsx(DesignTokens.typography.label, '!text-japhub-black', task.status === 'CONCLUIDA' && 'line-through')}>{task.title}</p>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className={DesignTokens.typography.bodySmall}>{task.area.label}</span>
                              <span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
                              <span className={clsx('text-xs tabular-nums', task.dueDate && new Date(task.dueDate).toDateString() === new Date().toDateString() ? 'text-error-600 font-medium' : !task.dueDate ? 'text-warning-600' : 'text-japhub-gray-medium')}>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo'}</span>
                            </div>
                            {canAct && (
                              <div className="flex items-center gap-1 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                {task.status === 'ABERTA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded bg-info-50 px-1.5 py-0.5 text-[10px] font-medium text-info-700 hover:bg-info-100">Iniciar</button>}
                                {task.status === 'EM_ANDAMENTO' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'CONCLUIDA'); }} className="rounded bg-success-50 px-1.5 py-0.5 text-[10px] font-medium text-success-700 hover:bg-success-100">Concluir</button>}
                                {task.status === 'EM_ANDAMENTO' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'BLOQUEADA'); }} className="rounded bg-error-50 px-1.5 py-0.5 text-[10px] font-medium text-error-700 hover:bg-error-100">Bloquear</button>}
                                {task.status === 'BLOQUEADA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded bg-info-50 px-1.5 py-0.5 text-[10px] font-medium text-info-700 hover:bg-info-100">Desbloquear</button>}
                              </div>
                            )}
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
      )}

      {selectedTask && <TaskDetailModal task={selectedTask} onClose={() => setSelectedTask(null)} onStatusChange={handleStatusChange} onDelete={handleDeleteTask} />}
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 4. TAREFAS (Lista + Kanban)
// ---------------------------------------------------------------------------


function TaskDetailModal({ task, onClose, onStatusChange, onDelete }: { task: DailyTaskData; onClose: () => void; onStatusChange: (id: string, status: string) => void; onDelete: (id: string) => void }) {
  const pCfg = PRIORITY_CONFIG[task.priority as TaskPriority] ?? PRIORITY_CONFIG.NORMAL;
  const cCfg = COMPLEXITY_CONFIG[task.complexity as TaskComplexity] ?? COMPLEXITY_CONFIG.SIMPLES;
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(task.status);
  const canAct = !['CONCLUIDA', 'CANCELADA'].includes(task.status);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <div className="relative w-full max-w-lg mx-4 max-h-[85vh] overflow-y-auto rounded-2xl border border-japhub-gray-medium/15 bg-white shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-2xl border-b border-japhub-gray-medium/10 bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <span className={clsx('h-3 w-3 rounded-full', (STATUS_CONFIG[task.status as TaskStatus] ?? STATUS_CONFIG.ABERTA).dot)} />
            <h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Detalhes da tarefa</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-japhub-gray-light transition-colors"><X className="h-4 w-4 text-japhub-gray-medium" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <h4 className="text-base font-semibold text-japhub-gray-dark leading-snug">{task.title}</h4>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <StatusBadge status={task.status} />
              <span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
              <span className={clsx('text-xs font-medium', cCfg.color)}>{cCfg.label}</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light/30 p-3">
              <p className="text-xs text-japhub-gray-medium mb-1">Área</p>
              <p className="text-sm font-medium text-japhub-gray-dark flex items-center gap-1.5"><Hash className="h-3.5 w-3.5 text-japhub-gray-medium" />{task.area.label}</p>
            </div>
            <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light/30 p-3">
              <p className="text-xs text-japhub-gray-medium mb-1">Responsável</p>
              <p className="text-sm font-medium text-japhub-gray-dark flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-japhub-gray-medium" />{task.assignedTo?.name ?? 'Sem responsável'}</p>
            </div>
            <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light/30 p-3">
              <p className="text-xs text-japhub-gray-medium mb-1">Prazo</p>
              <p className={clsx('text-sm font-medium flex items-center gap-1.5', isOverdue ? 'text-error-600' : 'text-japhub-gray-dark')}><CalendarClock className="h-3.5 w-3.5" />{task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo'}</p>
            </div>
            <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light/30 p-3">
              <p className="text-xs text-japhub-gray-medium mb-1">Criada em</p>
              <p className="text-sm font-medium text-japhub-gray-dark flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-japhub-gray-medium" />{new Date(task.createdAt).toLocaleDateString('pt-BR')}</p>
            </div>
          </div>

          {task.tags.length > 0 && (
            <div>
              <p className="text-xs text-japhub-gray-medium mb-1.5">Tags</p>
              <div className="flex flex-wrap gap-1">{task.tags.map(tag => <span key={tag} className="rounded-md bg-japhub-gray-light px-2 py-0.5 text-xs font-medium text-japhub-gray-dark">{tag}</span>)}</div>
            </div>
          )}

          {(task as any).conclusionText && (
            <div className="rounded-lg border border-success-200 bg-success-50 p-3">
              <p className="text-xs font-medium text-success-700 mb-1">Conclusão</p>
              <p className="text-sm text-success-800">{(task as any).conclusionText}</p>
            </div>
          )}

          {(task as any).blockReason && (
            <div className="rounded-lg border border-error-200 bg-error-50 p-3">
              <p className="text-xs font-medium text-error-700 mb-1">Motivo do bloqueio</p>
              <p className="text-sm text-error-800">{(task as any).blockReason}</p>
            </div>
          )}

          <div className="rounded-lg border border-japhub-gray-medium/12 bg-japhub-gray-light/30 p-3">
            <p className="text-xs text-japhub-gray-medium mb-2">Anexos</p>
            <button className="flex items-center gap-1.5 rounded-lg border border-dashed border-japhub-gray-medium/30 bg-white px-3 py-2 text-xs text-japhub-gray-medium hover:border-japhub-gray-medium/50 hover:text-japhub-gray-dark transition-colors w-full justify-center">
              <Paperclip className="h-3.5 w-3.5" />
              Adicionar anexo
            </button>
          </div>

          {canAct && (
            <div className="border-t border-japhub-gray-medium/10 pt-4">
              <p className="text-xs text-japhub-gray-medium mb-2">Ações rápidas</p>
              <div className="flex flex-wrap gap-2">
                {task.status === 'ABERTA' && <button onClick={() => { onStatusChange(task.id, 'EM_ANDAMENTO'); onClose(); }} className="rounded-lg bg-info-50 px-3 py-1.5 text-xs font-medium text-info-700 hover:bg-info-100 transition-colors flex items-center gap-1"><Play className="h-3 w-3" /> Iniciar</button>}
                {task.status === 'EM_ANDAMENTO' && <button onClick={() => { onStatusChange(task.id, 'CONCLUIDA'); onClose(); }} className="rounded-lg bg-success-50 px-3 py-1.5 text-xs font-medium text-success-700 hover:bg-success-100 transition-colors flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Concluir</button>}
                {task.status === 'EM_ANDAMENTO' && <button onClick={() => { onStatusChange(task.id, 'BLOQUEADA'); onClose(); }} className="rounded-lg bg-error-50 px-3 py-1.5 text-xs font-medium text-error-700 hover:bg-error-100 transition-colors flex items-center gap-1"><Pause className="h-3 w-3" /> Bloquear</button>}
                {task.status === 'EM_ANDAMENTO' && <button onClick={() => { onStatusChange(task.id, 'AGUARDANDO_APROVACAO'); onClose(); }} className="rounded-lg bg-warning-50 px-3 py-1.5 text-xs font-medium text-warning-700 hover:bg-warning-100 transition-colors flex items-center gap-1"><Clock className="h-3 w-3" /> Enviar p/ aprovação</button>}
                {task.status === 'BLOQUEADA' && <button onClick={() => { onStatusChange(task.id, 'EM_ANDAMENTO'); onClose(); }} className="rounded-lg bg-info-50 px-3 py-1.5 text-xs font-medium text-info-700 hover:bg-info-100 transition-colors flex items-center gap-1"><Play className="h-3 w-3" /> Desbloquear</button>}
                {task.status === 'AGUARDANDO_APROVACAO' && <button onClick={() => { onStatusChange(task.id, 'APROVADA'); onClose(); }} className="rounded-lg bg-success-50 px-3 py-1.5 text-xs font-medium text-success-700 hover:bg-success-100 transition-colors flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Aprovar</button>}
                {task.status === 'AGUARDANDO_APROVACAO' && <button onClick={() => { onStatusChange(task.id, 'DEVOLVIDA'); onClose(); }} className="rounded-lg bg-warning-50 px-3 py-1.5 text-xs font-medium text-warning-700 hover:bg-warning-100 transition-colors flex items-center gap-1"><ArrowRight className="h-3 w-3" /> Devolver</button>}
                <button onClick={() => { onStatusChange(task.id, 'CANCELADA'); onClose(); }} className="rounded-lg bg-neutral-100 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-200 transition-colors flex items-center gap-1"><XCircle className="h-3 w-3" /> Cancelar</button>
                <button onClick={() => { onDelete(task.id); onClose(); }} className="rounded-lg bg-error-50 px-3 py-1.5 text-xs font-medium text-error-700 hover:bg-error-100 transition-colors flex items-center gap-1 ml-auto"><Trash2 className="h-3 w-3" /> Excluir</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


export function JapDailyTasksPanel() {
  const nav = useNav();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [showNewTask, setShowNewTask] = useState(false);
  const [selectedTask, setSelectedTask] = useState<DailyTaskData | null>(null);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const { data: areas } = useAreas();
  const { data: execMetrics } = useExecutiveDashboard();
  const params = useMemo(() => {
    const p: Record<string, string> = {};
    if (statusFilter !== 'ALL') p.status = statusFilter;
    if (search) p.search = search;
    return p;
  }, [statusFilter, search]);
  const { data: result, loading, reload } = useJapDailyTasks(params);
  const allTasks = result?.data ?? [];

  const tasks = useMemo(() => {
    let arr = allTasks;
    if (selectedArea) arr = arr.filter(t => t.area.id === selectedArea || t.area.label === selectedArea);
    if (priorityFilter !== 'ALL') arr = arr.filter(t => t.priority === priorityFilter);
    return arr;
  }, [allTasks, selectedArea, priorityFilter]);

  const taskSectorRows: SectorRow[] = useMemo(() => {
    if (!execMetrics) return [];
    return execMetrics.map(a => ({
      id: a.areaId,
      label: a.area,
      score: a.score,
      metrics: {
        total: a.totalTasks,
        inProgress: allTasks.filter(t => (t.area.id === a.areaId || t.area.label === a.area) && t.status === 'EM_ANDAMENTO').length,
        completed: a.completed,
        overdue: a.overdue,
        blocked: a.blocked,
      },
    }));
  }, [execMetrics, allTasks]);

  const taskSectorColumns: SectorMetric[] = [
    { key: 'total', label: 'Total', color: 'text-japhub-black', bg: 'bg-japhub-gray-light', barColor: 'bg-info-500' },
    { key: 'inProgress', label: 'Andamento', color: 'text-info-700', bg: 'bg-info-50', barColor: 'bg-info-500' },
    { key: 'completed', label: 'Feitas', color: 'text-success-700', bg: 'bg-success-50', barColor: 'bg-success-500' },
    { key: 'overdue', label: 'Vencidas', color: 'text-error-700', bg: 'bg-error-50', barColor: 'bg-error-500' },
    { key: 'blocked', label: 'Bloq.', color: 'text-warning-700', bg: 'bg-warning-50', barColor: 'bg-warning-500' },
  ];

  const [newTask, setNewTask] = useState({ title: '', areaId: '', responsible: '', priority: 'NORMAL' as TaskPriority, complexity: 'SIMPLES' as TaskComplexity, dueDate: '', description: '' });

  const statusFilters = useMemo(() => [
    { id: 'ALL', label: `Todas ${result?.total ?? 0}` },
    { id: 'EM_ANDAMENTO', label: 'Em andamento' },
    { id: 'ABERTA', label: 'Abertas' },
    { id: 'BLOQUEADA', label: 'Bloqueadas' },
    { id: 'AGUARDANDO_APROVACAO', label: 'Aprovação' },
    { id: 'CONCLUIDA', label: 'Concluídas' },
  ], [result]);

  const taskMetrics = useMemo(() => ({
    total: allTasks.length,
    inProgress: allTasks.filter(t => t.status === 'EM_ANDAMENTO').length,
    completed: allTasks.filter(t => t.status === 'CONCLUIDA').length,
    overdue: allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length,
    blocked: allTasks.filter(t => t.status === 'BLOQUEADA').length,
  }), [allTasks]);

  async function handleAddTask() {
    if (!newTask.title.trim() || newTask.title.trim().length < 10 || !newTask.areaId) return;
    try {
      await japdailyApi.createTask({
        title: newTask.title.trim(),
        areaId: newTask.areaId,
        priority: newTask.priority,
        complexity: newTask.complexity,
        dueDate: newTask.dueDate || undefined,
      });
      toast.success('Tarefa criada!');
      setNewTask({ title: '', areaId: '', responsible: '', priority: 'NORMAL', complexity: 'SIMPLES', dueDate: '', description: '' });
      setShowNewTask(false);
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao criar tarefa.');
    }
  }

  async function handleStatusChange(taskId: string, newStatus: string) {
    try {
      let payload: { conclusionText?: string; blockReason?: string } = {};
      if (newStatus === 'CONCLUIDA') {
        const text = window.prompt('Descreva a conclusão da tarefa (mín. 20 caracteres):');
        if (!text || text.trim().length < 20) {
          toast.error('Conclusão obrigatória (mínimo 20 caracteres).');
          return;
        }
        payload.conclusionText = text.trim();
      }
      if (newStatus === 'BLOQUEADA') {
        const text = window.prompt('Descreva o motivo do bloqueio (mín. 30 caracteres):');
        if (!text || text.trim().length < 30) {
          toast.error('Motivo obrigatório (mínimo 30 caracteres).');
          return;
        }
        payload.blockReason = text.trim();
      }
      await japdailyApi.transitionTaskStatus(taskId, newStatus, payload);
      toast.success('Status atualizado!');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao atualizar status.');
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (!window.confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    try {
      await japdailyApi.deleteTask(taskId);
      toast.success('Tarefa excluída.');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao excluir tarefa.');
    }
  }

  const selectedAreaLabel = useMemo(() => taskSectorRows.find(s => s.id === selectedArea)?.label ?? '', [taskSectorRows, selectedArea]);

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    const totalT = allTasks.length;
    const inProg = allTasks.filter(t => t.status === 'EM_ANDAMENTO').length;
    const compT = allTasks.filter(t => t.status === 'CONCLUIDA').length;
    const overdueT = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
    const blockedT = allTasks.filter(t => t.status === 'BLOQUEADA').length;
    return (
      <SectorOverview
        title="Tarefas"
        sectors={taskSectorRows}
        columns={taskSectorColumns}
        summaryCards={[
          { icon: ListChecks, title: 'Total', value: String(totalT), variant: 'info', caption: 'Tarefas cadastradas' },
          { icon: Play, title: 'Em andamento', value: String(inProg), variant: 'info', caption: 'Sendo executadas' },
          { icon: CheckCircle2, title: 'Concluídas', value: String(compT), variant: 'success', caption: `${Math.round((compT / Math.max(totalT, 1)) * 100)}% do total` },
          { icon: AlertCircle, title: 'Vencidas', value: String(overdueT), variant: 'warning', caption: overdueT > 0 ? 'Fora do prazo' : 'Tudo no prazo' },
          { icon: Pause, title: 'Bloqueadas', value: String(blockedT), variant: 'danger', caption: blockedT > 0 ? 'Com impedimento' : 'Sem bloqueios' },
        ]}
        chartMetric="total"
        chartLabel="Tarefas"
        onSelectSector={setSelectedArea}
        showScore
        toolbarRightActions={
          <div className="flex items-center gap-1">
            <button onClick={() => nav('my-day')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
              <CalendarClock className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Meu dia</span>
            </button>
          </div>
        }
      />
    );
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
          searchPlaceholder="Buscar tarefa ou responsável..."
          showPrimaryAction
          primaryActionLabel="Nova tarefa"
          onPrimaryAction={() => setShowNewTask(v => !v)}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => setViewMode('list')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'list' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Lista">
                <LayoutList className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Lista</span>
              </button>
              <button onClick={() => setViewMode('kanban')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'kanban' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Kanban">
                <KanbanSquare className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Kanban</span>
              </button>
              <div className="w-px h-5 bg-japhub-gray-medium/20 mx-0.5" />
              <button onClick={() => setShowFilters(v => !v)} className={clsx(DesignTokens.projectTab.pill, showFilters ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Filtros avançados">
                <Filter className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Filtros</span>
              </button>
              <button onClick={() => nav('my-day')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Meu dia">
                <CalendarClock className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Meu dia</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
          <MetricCard icon={ListChecks} title="Total" value={String(taskMetrics.total)} variant="info" caption="Tarefas cadastradas" layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('ALL')} />
          <MetricCard icon={Play} title="Em andamento" value={String(taskMetrics.inProgress)} variant="info" caption="Sendo executadas agora" layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('EM_ANDAMENTO')} />
          <MetricCard icon={CheckCircle2} title="Concluídas" value={String(taskMetrics.completed)} variant="success" caption={`${Math.round((taskMetrics.completed / Math.max(taskMetrics.total, 1)) * 100)}% do total`} layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('CONCLUIDA')} />
          <MetricCard icon={AlertCircle} title="Vencidas" value={String(taskMetrics.overdue)} variant="warning" caption={taskMetrics.overdue > 0 ? 'Fora do prazo' : 'Tudo no prazo'} layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('ALL')} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(taskMetrics.blocked)} variant="danger" caption={taskMetrics.blocked > 0 ? 'Com impedimento' : 'Sem bloqueios'} layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('BLOQUEADA')} />
        </section>
      }
    >
      <SectorBackButton label="visão por setores" onClick={() => setSelectedArea(null)} />
      <h2 className="text-lg font-bold text-japhub-gray-dark mb-3">{selectedAreaLabel}</h2>

      {showFilters && (
        <div className="flex items-center gap-3 flex-wrap rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/40 px-4 py-3 animate-fade-in">
          <span className="text-xs font-medium text-japhub-gray-medium">Filtrar por:</span>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="h-8 rounded-lg border border-japhub-gray-medium/20 bg-white px-2 text-xs text-japhub-gray-dark">
            <option value="ALL">Todas prioridades</option>
            {PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}
          </select>
          {priorityFilter !== 'ALL' && (
            <button onClick={() => setPriorityFilter('ALL')} className="text-xs text-error-600 hover:text-error-700 font-medium flex items-center gap-0.5"><X className="h-3 w-3" /> Limpar</button>
          )}
        </div>
      )}

      {showNewTask && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark animate-fade-in')}>
          <div className="flex items-center justify-between mb-4"><h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Criar tarefa</h3><button onClick={() => setShowNewTask(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors"><X className="h-4 w-4 text-japhub-gray-medium" /></button></div>
          <div className="space-y-3">
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Título *</label><input type="text" value={newTask.title} onChange={e => setNewTask(p => ({ ...p, title: e.target.value }))} placeholder="Mínimo 10 caracteres" className={DesignTokens.japhub.form.control} /></div>
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Descrição</label><textarea value={newTask.description} onChange={e => setNewTask(p => ({ ...p, description: e.target.value }))} placeholder="Descreva detalhes da tarefa..." className={clsx(DesignTokens.japhub.form.control, 'min-h-[60px] resize-y')} /></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Área *</label><select value={newTask.areaId} onChange={e => setNewTask(p => ({ ...p, areaId: e.target.value }))} className={DesignTokens.japhub.form.control}><option value="">Selecione...</option>{(areas ?? []).map(a => <option key={a.id} value={a.id}>{a.label}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prioridade *</label><select value={newTask.priority} onChange={e => setNewTask(p => ({ ...p, priority: e.target.value as TaskPriority }))} className={DesignTokens.japhub.form.control}>{PRIORITY_OPTIONS.map(p => <option key={p} value={p}>{PRIORITY_CONFIG[p].label}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Complexidade *</label><select value={newTask.complexity} onChange={e => setNewTask(p => ({ ...p, complexity: e.target.value as TaskComplexity }))} className={DesignTokens.japhub.form.control}>{COMPLEXITY_OPTIONS.map(c => <option key={c} value={c}>{COMPLEXITY_CONFIG[c].label}</option>)}</select></div>
            </div>
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Prazo</label><input type="date" value={newTask.dueDate} onChange={e => setNewTask(p => ({ ...p, dueDate: e.target.value }))} className={DesignTokens.japhub.form.control} /></div>
            <div className="flex items-center justify-end gap-2 pt-1"><button onClick={() => setShowNewTask(false)} className={DesignTokens.japhub.button.secondary}>Cancelar</button><button onClick={handleAddTask} disabled={newTask.title.trim().length < 10 || !newTask.areaId} className={clsx(DesignTokens.japhub.button.primary, (newTask.title.trim().length < 10 || !newTask.areaId) && 'opacity-50 cursor-not-allowed')}>Criar tarefa</button></div>
          </div>
        </section>
      )}

      {viewMode === 'kanban' ? (
        <KanbanBoard
          tasks={tasks}
          onStatusChange={async (taskId, newStatus) => { await handleStatusChange(taskId, newStatus); }}
          onOpenDetail={task => setSelectedTask(task)}
          onAddTask={() => setShowNewTask(true)}
        />
      ) : (
        <>
          {tasks.length === 0 ? <EmptyState icon={ListChecks} message="Nenhuma tarefa encontrada." /> : (
            <div className="space-y-2">
              {tasks.map(task => {
                const pCfg = PRIORITY_CONFIG[task.priority as TaskPriority] ?? PRIORITY_CONFIG.NORMAL;
                const cCfg = COMPLEXITY_CONFIG[task.complexity as TaskComplexity] ?? COMPLEXITY_CONFIG.SIMPLES;
                const noPrazo = !task.dueDate;
                const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(task.status);
                return (
                  <div key={task.id} onClick={() => setSelectedTask(task)} className={clsx('rounded-xl border bg-white p-4 cursor-pointer hover:border-japhub-gray-medium/25 hover:shadow-sm transition-all', isOverdue ? 'border-l-4 border-l-error-500 border-japhub-gray-medium/15' : 'border-japhub-gray-medium/15')}>
                    <div className="flex items-start gap-3 min-w-0">
                      <div className={clsx('h-3 w-3 rounded-full shrink-0 mt-1', (STATUS_CONFIG[task.status as TaskStatus] ?? STATUS_CONFIG.ABERTA).dot)} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{task.title}</h4><StatusBadge status={task.status} /></div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}><Hash className="h-3 w-3" /> {task.area.label}</span>
                          <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}><Users className="h-3 w-3" /> {task.assignedTo?.name ?? 'Sem responsável'}</span>
                          <span className={clsx('flex items-center gap-1 text-xs', isOverdue ? 'text-error-600 font-medium' : noPrazo ? 'text-warning-600' : 'text-japhub-gray-medium')}><CalendarClock className="h-3 w-3" />{noPrazo ? 'Sem prazo' : new Date(task.dueDate!).toLocaleDateString('pt-BR')}</span>
                          <span className={clsx('text-xs', cCfg.color)}>{cCfg.label}</span>
                          {task.tags.length > 0 && task.tags.map(tag => <span key={tag} className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-[10px] text-japhub-gray-medium">{tag}</span>)}
                        </div>
                        {!['CONCLUIDA', 'CANCELADA'].includes(task.status) && (
                          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                            {task.status === 'ABERTA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded-md bg-info-50 px-2 py-0.5 text-xs font-medium text-info-700 hover:bg-info-100 transition-colors">Iniciar</button>}
                            {task.status === 'EM_ANDAMENTO' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'CONCLUIDA'); }} className="rounded-md bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700 hover:bg-success-100 transition-colors">Concluir</button>}
                            {task.status === 'EM_ANDAMENTO' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'BLOQUEADA'); }} className="rounded-md bg-error-50 px-2 py-0.5 text-xs font-medium text-error-700 hover:bg-error-100 transition-colors">Bloquear</button>}
                            {task.status === 'BLOQUEADA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded-md bg-info-50 px-2 py-0.5 text-xs font-medium text-info-700 hover:bg-info-100 transition-colors">Desbloquear</button>}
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
        </>
      )}

      {selectedTask && <TaskDetailModal task={selectedTask} onClose={() => setSelectedTask(null)} onStatusChange={handleStatusChange} onDelete={handleDeleteTask} />}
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
  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const { data: areas } = useAreas();
  const [newMeeting, setNewMeeting] = useState({ title: '', areaId: '', date: '', time: '', duration: '30min' });

  const meetingParams = useMemo(() => {
    const p: Record<string, string> = {};
    if (meetingFilter !== 'all') p.status = meetingFilter.toUpperCase();
    if (search) p.search = search;
    return p;
  }, [meetingFilter, search]);

  const { data: meetings, loading, reload } = useJapDailyMeetings(meetingParams);

  const meetingFilters = useMemo(() => {
    const list = meetings ?? [];
    return [
      { id: 'all', label: `Todas ${list.length}`, icon: Mic },
      { id: 'agendada', label: `Agendadas ${list.filter(m => m.status === 'AGENDADA').length}`, icon: CalendarClock },
      { id: 'concluida', label: `Concluídas ${list.filter(m => m.status === 'CONCLUIDA').length}`, icon: CheckCircle2 },
      { id: 'em_andamento', label: `Em andamento ${list.filter(m => m.status === 'EM_ANDAMENTO').length}`, icon: Play },
    ];
  }, [meetings]);

  const upcoming = (meetings ?? []).filter(m => m.status === 'AGENDADA' && (!selectedArea || m.area.id === selectedArea || m.area.label === selectedArea));
  const recent = (meetings ?? []).filter(m => m.status !== 'AGENDADA' && (!selectedArea || m.area.id === selectedArea || m.area.label === selectedArea));

  async function handleCreateMeeting() {
    if (!newMeeting.title || !newMeeting.areaId || !newMeeting.date || !newMeeting.time) return;
    try {
      await japdailyApi.createMeeting({
        title: newMeeting.title,
        areaId: newMeeting.areaId,
        date: newMeeting.date,
        time: newMeeting.time,
        duration: newMeeting.duration,
      });
      toast.success('Reunião criada!');
      setNewMeeting({ title: '', areaId: '', date: '', time: '', duration: '30min' });
      setShowNewMeeting(false);
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao criar reunião.');
    }
  }

  if (loading) return <LoadingState />;

  const allMeetings = meetings ?? [];
  const visibleMeetings = selectedArea ? allMeetings.filter(m => m.area.id === selectedArea || m.area.label === selectedArea) : allMeetings;
  const atasCount = visibleMeetings.filter(m => m.ataContent).length;
  const tasksCreatedCount = visibleMeetings.reduce((s, m) => s + (m.tasks?.length ?? 0), 0);

  const meetingSectorRows: SectorRow[] = useMemo(() => {
    const byArea = new Map<string, { id: string; label: string; total: number; concluidas: number; agendadas: number; atas: number }>();
    for (const m of allMeetings) {
      const key = m.area.id ?? m.area.label;
      if (!byArea.has(key)) byArea.set(key, { id: key, label: m.area.label, total: 0, concluidas: 0, agendadas: 0, atas: 0 });
      const row = byArea.get(key)!;
      row.total++;
      if (m.status === 'CONCLUIDA') row.concluidas++;
      if (m.status === 'AGENDADA') row.agendadas++;
      if (m.ataContent) row.atas++;
    }
    return Array.from(byArea.values()).map(r => ({
      id: r.id,
      label: r.label,
      metrics: { total: r.total, concluidas: r.concluidas, agendadas: r.agendadas, atas: r.atas },
    }));
  }, [allMeetings]);

  const selectedAreaLabel = meetingSectorRows.find(s => s.id === selectedArea)?.label ?? '';

  if (!selectedArea) {
    return (
      <SectorOverview
        title="Reuniões"
        sectors={meetingSectorRows}
        columns={[
          { key: 'total', label: 'Total', color: 'text-japhub-black', bg: 'bg-japhub-gray-light', barColor: 'bg-info-500' },
          { key: 'concluidas', label: 'Concluídas', color: 'text-success-700', bg: 'bg-success-50', barColor: 'bg-success-500' },
          { key: 'agendadas', label: 'Agendadas', color: 'text-warning-700', bg: 'bg-warning-50', barColor: 'bg-warning-500' },
          { key: 'atas', label: 'Atas', color: 'text-info-700', bg: 'bg-info-50', barColor: 'bg-info-400' },
        ]}
        summaryCards={[
          { icon: Mic, title: 'Reuniões', value: String(allMeetings.length), variant: 'info', caption: 'Total registradas' },
          { icon: FileText, title: 'Atas geradas', value: String(allMeetings.filter(m => m.ataContent).length), variant: 'success', caption: 'Documentação pronta' },
          { icon: ListChecks, title: 'Tarefas criadas', value: String(allMeetings.reduce((s, m) => s + (m.tasks?.length ?? 0), 0)), variant: 'info', caption: 'Originadas de reuniões' },
          { icon: CalendarClock, title: 'Próximas', value: String(upcoming.length), variant: 'warning', caption: 'Agendadas para breve' },
        ]}
        chartMetric="total"
        chartLabel="Reuniões"
        onSelectSector={setSelectedArea}
        toolbarRightActions={
          <div className="flex items-center gap-1">
            <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><ListChecks className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Tarefas</span></button>
            <button onClick={() => nav('board')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Gavel className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Diretoria</span></button>
          </div>
        }
      />
    );
  }

  return (
    <JappayPageScaffold
      toolbar={<PageToolbar filters={meetingFilters} activeFilter={meetingFilter} onFilterChange={setMeetingFilter} onSearchChange={setSearch} searchValue={search} searchPlaceholder="Buscar reunião..." showPrimaryAction primaryActionLabel="Nova reunião" onPrimaryAction={() => setShowNewMeeting(v => !v)} rightActions={<div className="flex items-center gap-1"><button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><ListChecks className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Tarefas</span></button><button onClick={() => nav('board')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Gavel className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Diretoria</span></button></div>} />}
      metrics={<section className={jappayMetricGrid4}><MetricCard icon={Mic} title="Reuniões" value={String(visibleMeetings.length)} variant="info" caption="Total registradas" layout="compact" className={jappayMetricCardClass} onActivate={() => setMeetingFilter('all')} /><MetricCard icon={FileText} title="Atas geradas" value={String(atasCount)} variant="success" caption="Documentação pronta" layout="compact" className={jappayMetricCardClass} onActivate={() => setMeetingFilter('concluida')} /><MetricCard icon={ListChecks} title="Tarefas criadas" value={String(tasksCreatedCount)} variant="info" caption="Originadas de reuniões" layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks')} /><MetricCard icon={CalendarClock} title="Próximas" value={String(visibleMeetings.filter(m => m.status === 'AGENDADA').length)} variant="warning" caption="Agendadas para breve" layout="compact" className={jappayMetricCardClass} onActivate={() => setMeetingFilter('agendada')} /></section>}
    >
      <SectorBackButton label="visão por setores" onClick={() => setSelectedArea(null)} />
      <h2 className="text-lg font-bold text-japhub-gray-dark mb-3">{selectedAreaLabel}</h2>
      {showNewMeeting && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark animate-fade-in')}>
          <div className="flex items-center justify-between mb-4"><h3 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Nova reunião</h3><button onClick={() => setShowNewMeeting(false)} className="p-1 rounded-lg hover:bg-japhub-gray-light transition-colors"><X className="h-4 w-4 text-japhub-gray-medium" /></button></div>
          <div className="space-y-3">
            <div><label className="text-xs text-japhub-gray-medium mb-1 block">Título *</label><input type="text" value={newMeeting.title} onChange={e => setNewMeeting(p => ({ ...p, title: e.target.value }))} className={DesignTokens.japhub.form.control} /></div>
            <div className="grid gap-3 sm:grid-cols-4">
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Área *</label><select value={newMeeting.areaId} onChange={e => setNewMeeting(p => ({ ...p, areaId: e.target.value }))} className={DesignTokens.japhub.form.control}><option value="">Selecione...</option>{(areas ?? []).map(a => <option key={a.id} value={a.id}>{a.label}</option>)}</select></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Data *</label><input type="date" value={newMeeting.date} onChange={e => setNewMeeting(p => ({ ...p, date: e.target.value }))} className={DesignTokens.japhub.form.control} /></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Hora *</label><input type="time" value={newMeeting.time} onChange={e => setNewMeeting(p => ({ ...p, time: e.target.value }))} className={DesignTokens.japhub.form.control} /></div>
              <div><label className="text-xs text-japhub-gray-medium mb-1 block">Duração</label><select value={newMeeting.duration} onChange={e => setNewMeeting(p => ({ ...p, duration: e.target.value }))} className={DesignTokens.japhub.form.control}><option value="15min">15min</option><option value="30min">30min</option><option value="45min">45min</option><option value="1h">1h</option><option value="1h30">1h30</option><option value="2h">2h</option></select></div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1"><button onClick={() => setShowNewMeeting(false)} className={DesignTokens.japhub.button.secondary}>Cancelar</button><button onClick={handleCreateMeeting} disabled={!newMeeting.title || !newMeeting.areaId || !newMeeting.date || !newMeeting.time} className={clsx(DesignTokens.japhub.button.primary, (!newMeeting.title || !newMeeting.areaId || !newMeeting.date || !newMeeting.time) && 'opacity-50 cursor-not-allowed')}>Criar reunião</button></div>
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section><SectionLabel>Próximas reuniões</SectionLabel><div className="space-y-2 mt-3">
          {upcoming.map(m => { const sCfg = MEETING_STATUS_CONFIG[m.status.toLowerCase()] ?? MEETING_STATUS_CONFIG.agendada; return (
            <div key={m.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 border-l-4 border-l-info-400')}>
              <div className="flex items-center gap-3"><div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-info-50 text-info-700"><CalendarClock className="h-5 w-5" strokeWidth={1.8} /></div><div className="flex-1 min-w-0"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{m.title}</h4><p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>{new Date(m.date).toLocaleDateString('pt-BR')} às {m.time} · {m.duration} · {m.participants.length} participantes</p></div><span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium shrink-0', sCfg.color, sCfg.bg)}>{sCfg.label}</span></div>
            </div>); })}
        </div></section>
      )}

      {recent.length > 0 && (
        <section><SectionLabel>Reuniões recentes</SectionLabel><div className="space-y-2 mt-3">
          {recent.map(m => { const statusKey = m.status.toLowerCase(); const sCfg = MEETING_STATUS_CONFIG[statusKey] ?? MEETING_STATUS_CONFIG.concluida; const isExp = expanded === m.id; return (
            <div key={m.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
              <button type="button" onClick={() => setExpanded(isExp ? null : m.id)} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={clsx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', m.ataContent ? 'bg-success-50 text-success-700' : statusKey === 'em_andamento' ? 'bg-warning-50 text-warning-700' : 'bg-japhub-gray-light text-japhub-gray-medium')}><Mic className="h-5 w-5" strokeWidth={1.8} /></div>
                  <div className="flex-1 min-w-0"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{m.title}</h4><p className={clsx(DesignTokens.typography.bodySmall, 'mt-0.5')}>{new Date(m.date).toLocaleDateString('pt-BR')} às {m.time} · {m.duration} · {m.area.label}</p></div>
                  <div className="flex items-center gap-2 shrink-0"><span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span>{isExp ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}</div>
                </div>
              </button>
              {isExp && (
                <div className="px-4 pb-4 border-t border-japhub-gray-medium/8 pt-3 animate-fade-in">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-3">
                    {[{ label: 'Gravação', done: !!m.recordingUrl, icon: Mic }, { label: 'Transcrição', done: !!m.transcriptionText, icon: FileText }, { label: 'Ata gerada', done: !!m.ataContent, icon: ClipboardList }, { label: 'Tarefas criadas', done: (m.tasks?.length ?? 0) > 0, icon: ListChecks, extra: m.tasks?.length ? String(m.tasks.length) : undefined }].map(out => (
                      <div key={out.label} className={clsx('rounded-lg border p-2.5 flex items-center gap-2', out.done ? 'border-success-200 bg-success-50' : 'border-japhub-gray-medium/15 bg-white')}>
                        {out.done ? <CheckCircle2 className="h-4 w-4 text-success-600 shrink-0" strokeWidth={2} /> : <out.icon className="h-4 w-4 text-japhub-gray-medium shrink-0" strokeWidth={1.8} />}
                        <span className={clsx('text-xs font-medium', out.done ? 'text-success-700' : 'text-japhub-gray-medium')}>{out.label}{out.extra && <span className="ml-1 font-bold">({out.extra})</span>}</span>
                      </div>))}
                  </div>
                  <div className="flex items-center gap-1 flex-wrap"><span className={clsx(DesignTokens.typography.bodySmall, 'mr-1')}>Participantes:</span>{m.participants.map(p => <span key={p.userId} className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-xs text-japhub-gray-dark">{p.user.name}</span>)}</div>
                </div>
              )}
            </div>); })}
        </div></section>
      )}

      {visibleMeetings.length === 0 && <EmptyState icon={Mic} message="Nenhuma reunião encontrada neste setor." />}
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
  const [selectedArea, setSelectedArea] = useState<string | null>(null);

  const deliberationParams = useMemo(() => {
    const p: Record<string, string> = {};
    if (filter !== 'all') p.status = filter.toUpperCase();
    if (search) p.search = search;
    return p;
  }, [filter, search]);

  const { data: deliberations, loading, reload } = useJapDailyDeliberations(deliberationParams);

  const filters = useMemo(() => [
    { id: 'all', label: `Todas ${deliberations?.length ?? 0}`, icon: Gavel },
    { id: 'em_votacao', label: `Em votação`, icon: Vote },
    { id: 'em_execucao', label: `Em execução`, icon: Activity },
    { id: 'concluida', label: `Concluídas`, icon: CheckCircle2 },
  ], [deliberations]);

  const summary = useMemo(() => {
    const list = deliberations ?? [];
    return { total: list.length, emVotacao: list.filter(d => d.status === 'EM_VOTACAO').length, emExecucao: list.filter(d => d.status === 'EM_EXECUCAO').length, concluidas: list.filter(d => d.status === 'CONCLUIDA').length };
  }, [deliberations]);

  async function handleVote(deliberationId: string, vote: 'FAVOR' | 'CONTRA' | 'ABSTENCAO') {
    try {
      await japdailyApi.vote(deliberationId, vote);
      toast.success('Voto registrado!');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao votar.');
    }
  }

  const boardSectorRows: SectorRow[] = useMemo(() => {
    const byArea = new Map<string, { id: string; label: string; total: number; emVotacao: number; emExecucao: number; concluidas: number }>();
    for (const d of (deliberations ?? [])) {
      const key = d.area?.id ?? d.areaId ?? 'unknown';
      const label = d.area?.label ?? 'Sem área';
      if (!byArea.has(key)) byArea.set(key, { id: key, label, total: 0, emVotacao: 0, emExecucao: 0, concluidas: 0 });
      const r = byArea.get(key)!;
      r.total++;
      if (d.status === 'EM_VOTACAO') r.emVotacao++;
      if (d.status === 'EM_EXECUCAO') r.emExecucao++;
      if (d.status === 'CONCLUIDA') r.concluidas++;
    }
    return Array.from(byArea.values()).map(r => ({
      id: r.id,
      label: r.label,
      metrics: { total: r.total, emVotacao: r.emVotacao, emExecucao: r.emExecucao, concluidas: r.concluidas },
    }));
  }, [deliberations]);

  const visibleDelibs = useMemo(() => {
    const list = deliberations ?? [];
    if (!selectedArea) return list;
    return list.filter(d => (d.area?.id ?? d.areaId) === selectedArea);
  }, [deliberations, selectedArea]);

  const selectedAreaLabel = boardSectorRows.find(s => s.id === selectedArea)?.label ?? '';

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    return (
      <SectorOverview
        title="Diretoria"
        sectors={boardSectorRows}
        columns={[
          { key: 'total', label: 'Total', color: 'text-japhub-black', bg: 'bg-japhub-gray-light', barColor: 'bg-info-500' },
          { key: 'emVotacao', label: 'Votação', color: 'text-info-700', bg: 'bg-info-50', barColor: 'bg-info-400' },
          { key: 'emExecucao', label: 'Execução', color: 'text-warning-700', bg: 'bg-warning-50', barColor: 'bg-warning-500' },
          { key: 'concluidas', label: 'Concluídas', color: 'text-success-700', bg: 'bg-success-50', barColor: 'bg-success-500' },
        ]}
        summaryCards={[
          { icon: Gavel, title: 'Deliberações', value: String(summary.total), variant: 'info', caption: 'Pautas registradas' },
          { icon: Vote, title: 'Em votação', value: String(summary.emVotacao), variant: 'info', caption: 'Aguardando votos' },
          { icon: Activity, title: 'Em execução', value: String(summary.emExecucao), variant: 'warning', caption: 'Decisões em andamento' },
          { icon: CheckCircle2, title: 'Concluídas', value: String(summary.concluidas), variant: 'success', caption: 'Finalizadas e arquivadas' },
        ]}
        chartMetric="total"
        chartLabel="Deliberações"
        onSelectSector={setSelectedArea}
        toolbarRightActions={
          <div className="flex items-center gap-1">
            <button onClick={() => nav('meetings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Mic className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Reuniões</span></button>
            <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><BarChart3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Executiva</span></button>
          </div>
        }
      />
    );
  }

  return (
    <JappayPageScaffold
      toolbar={<PageToolbar filters={filters} activeFilter={filter} onFilterChange={setFilter} onSearchChange={setSearch} searchValue={search} searchPlaceholder="Buscar deliberação..." rightActions={<div className="flex items-center gap-1"><button onClick={() => nav('meetings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Mic className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Reuniões</span></button><button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><BarChart3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Executiva</span></button></div>} />}
      metrics={<section className={jappayMetricGrid4}><MetricCard icon={Gavel} title="Deliberações" value={String(summary.total)} variant="info" caption="Pautas registradas" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilter('all')} /><MetricCard icon={Vote} title="Em votação" value={String(summary.emVotacao)} variant="info" caption="Aguardando votos" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilter('em_votacao')} /><MetricCard icon={Activity} title="Em execução" value={String(summary.emExecucao)} variant="warning" caption="Decisões em andamento" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilter('em_execucao')} /><MetricCard icon={CheckCircle2} title="Concluídas" value={String(summary.concluidas)} variant="success" caption="Finalizadas e arquivadas" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilter('concluida')} /></section>}
    >
      <SectorBackButton label="visão por setores" onClick={() => setSelectedArea(null)} />
      <h2 className="text-lg font-bold text-japhub-gray-dark mb-3">{selectedAreaLabel}</h2>
      {visibleDelibs.length === 0 ? <EmptyState icon={Gavel} message="Nenhuma deliberação encontrada neste setor." /> : (
        <div className="space-y-2">
          {visibleDelibs.map(delib => {
            const statusKey = delib.status.toLowerCase();
            const sCfg = DELIBERATION_STATUS_CONFIG[statusKey as keyof typeof DELIBERATION_STATUS_CONFIG] ?? DELIBERATION_STATUS_CONFIG.pendente;
            const isExp = expanded === delib.id;
            const favor = delib.votes.filter(v => v.vote === 'FAVOR').length;
            const contra = delib.votes.filter(v => v.vote === 'CONTRA').length;
            const abstencao = delib.votes.filter(v => v.vote === 'ABSTENCAO').length;
            const totalVotes = delib.votes.length;
            const vp = totalVotes > 0 ? Math.round((totalVotes / 5) * 100) : 0;

            return (
              <div key={delib.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
                <button type="button" onClick={() => setExpanded(isExp ? null : delib.id)} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
                  <div className="flex items-start gap-3"><div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', sCfg.bg)}><Gavel className={clsx('h-4 w-4', sCfg.color)} strokeWidth={1.8} /></div><div className="flex-1 min-w-0"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black mb-0.5')}>{delib.title}</h4><p className={DesignTokens.typography.bodySmall}>{new Date(delib.date).toLocaleDateString('pt-BR')} · {delib.responsible.name}{delib.deadline && ` · Prazo: ${new Date(delib.deadline).toLocaleDateString('pt-BR')}`}</p></div><div className="flex items-center gap-2 shrink-0"><span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}><span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', sCfg.dot)} />{sCfg.label}</span>{isExp ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}</div></div>
                </button>
                {isExp && (
                  <div className="px-4 pb-4 border-t border-japhub-gray-medium/8 pt-3 animate-fade-in space-y-3">
                    {delib.description && <p className={clsx(DesignTokens.typography.bodySmall, '!text-japhub-gray-dark')}>{delib.description}</p>}
                    {(delib.status === 'EM_VOTACAO' || totalVotes > 0) && (
                      <div className="rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/30 p-3">
                        <div className="flex items-center justify-between mb-2"><SectionLabel>Votação</SectionLabel><span className={clsx(DesignTokens.typography.bodySmall, 'tabular-nums')}>{vp}% votaram</span></div>
                        <div className="w-full h-2 bg-neutral-100 rounded-full overflow-hidden mb-3"><div className="h-full bg-info-500 rounded-full transition-all duration-500" style={{ width: `${vp}%` }} /></div>
                        <div className="flex items-center gap-4 mb-3">{[{ l: 'A favor', v: favor, d: 'bg-success-500' }, { l: 'Contra', v: contra, d: 'bg-error-500' }, { l: 'Abstenção', v: abstencao, d: 'bg-neutral-400' }].map(vv => <div key={vv.l} className="flex items-center gap-1.5"><span className={clsx('h-3 w-3 rounded-full shrink-0', vv.d)} /><span className={DesignTokens.typography.bodySmall}>{vv.l}: <strong className="font-semibold text-japhub-gray-dark">{vv.v}</strong></span></div>)}</div>
                        {delib.status === 'EM_VOTACAO' && (
                          <div className="flex gap-2 mt-2">
                            <button onClick={() => handleVote(delib.id, 'FAVOR')} className="rounded-md bg-success-50 px-3 py-1 text-xs font-medium text-success-700 hover:bg-success-100">A favor</button>
                            <button onClick={() => handleVote(delib.id, 'CONTRA')} className="rounded-md bg-error-50 px-3 py-1 text-xs font-medium text-error-700 hover:bg-error-100">Contra</button>
                            <button onClick={() => handleVote(delib.id, 'ABSTENCAO')} className="rounded-md bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-200">Abstenção</button>
                          </div>
                        )}
                      </div>)}
                    <div className="flex flex-wrap gap-1.5"><span className="rounded bg-japhub-gray-light px-2 py-0.5 text-xs text-japhub-gray-dark font-medium flex items-center gap-1"><Shield className="h-3 w-3" /> CONFIDENCIAL</span></div>
                  </div>)}
              </div>);
          })}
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
  const [selectedArea, setSelectedArea] = useState<string | null>(null);

  const alertParams = useMemo(() => {
    const p: Record<string, string> = {};
    if (filterSeverity !== 'all') p.severity = filterSeverity.toUpperCase();
    if (search) p.search = search;
    return p;
  }, [filterSeverity, search]);

  const { data: alerts, loading, reload } = useJapDailyAlerts(alertParams);

  const grouped = useMemo(() => ({
    active: (alerts ?? []).filter(a => a.status === 'ATIVO'),
    silenced: (alerts ?? []).filter(a => a.status === 'SILENCIADO'),
  }), [alerts]);

  const severityFilters = useMemo(() => [
    { id: 'all', label: `Todos ${grouped.active.length}`, icon: Bell },
    { id: 'critical', label: `Críticos ${grouped.active.filter(a => a.severity === 'CRITICAL').length}`, icon: XCircle },
    { id: 'warning', label: `Atenção ${grouped.active.filter(a => a.severity === 'WARNING').length}`, icon: AlertTriangle },
    { id: 'info', label: `Info ${grouped.active.filter(a => a.severity === 'INFO').length}`, icon: AlertCircle },
  ], [grouped.active]);

  async function handleSilence(alertId: string) {
    try {
      await japdailyApi.silenceAlert(alertId);
      toast.success('Alerta silenciado.');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao silenciar alerta.');
    }
  }

  function formatAlertTime(ts: string) { const d = Date.now() - new Date(ts).getTime(); const m = Math.floor(d / 60000); if (m < 60) return `${m}min`; const h = Math.floor(m / 60); if (h < 24) return `${h}h`; return `${Math.floor(h / 24)}d`; }

  const alertSectorRows: SectorRow[] = useMemo(() => {
    const byArea = new Map<string, { id: string; label: string; total: number; critical: number; warning: number; info: number }>();
    for (const a of grouped.active) {
      const key = a.area.id ?? a.area.label;
      if (!byArea.has(key)) byArea.set(key, { id: key, label: a.area.label, total: 0, critical: 0, warning: 0, info: 0 });
      const r = byArea.get(key)!;
      r.total++;
      if (a.severity === 'CRITICAL') r.critical++;
      else if (a.severity === 'WARNING') r.warning++;
      else r.info++;
    }
    return Array.from(byArea.values()).map(r => ({
      id: r.id,
      label: r.label,
      metrics: { total: r.total, critical: r.critical, warning: r.warning, info: r.info },
    }));
  }, [grouped.active]);

  const visibleAlerts = useMemo(() => {
    if (!selectedArea) return grouped.active;
    return grouped.active.filter(a => (a.area.id ?? a.area.label) === selectedArea);
  }, [grouped.active, selectedArea]);

  const visibleSilenced = useMemo(() => {
    if (!selectedArea) return grouped.silenced;
    return grouped.silenced.filter(a => (a.area.id ?? a.area.label) === selectedArea);
  }, [grouped.silenced, selectedArea]);

  const selectedAreaLabel = alertSectorRows.find(s => s.id === selectedArea)?.label ?? '';

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    return (
      <SectorOverview
        title="Alertas"
        sectors={alertSectorRows}
        columns={[
          { key: 'total', label: 'Total', color: 'text-japhub-black', bg: 'bg-japhub-gray-light', barColor: 'bg-warning-500' },
          { key: 'critical', label: 'Críticos', color: 'text-error-700', bg: 'bg-error-50', barColor: 'bg-error-500' },
          { key: 'warning', label: 'Atenção', color: 'text-warning-700', bg: 'bg-warning-50', barColor: 'bg-warning-400' },
          { key: 'info', label: 'Info', color: 'text-info-700', bg: 'bg-info-50', barColor: 'bg-info-400' },
        ]}
        summaryCards={[
          { icon: AlertCircle, title: 'Alertas ativos', value: String(grouped.active.length), variant: grouped.active.length > 3 ? 'danger' : 'warning', caption: 'Pendentes de resolução' },
          { icon: BellOff, title: 'Silenciados', value: String(grouped.silenced.length), variant: 'info', caption: 'Log visível p/ COO (5 dias)' },
          { icon: XCircle, title: 'Críticos', value: String(grouped.active.filter(a => a.severity === 'CRITICAL').length), variant: 'danger', caption: 'Ação imediata necessária' },
        ]}
        chartMetric="total"
        chartLabel="Alertas"
        onSelectSector={setSelectedArea}
        toolbarRightActions={
          <div className="flex items-center gap-1">
            <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><BarChart3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Executiva</span></button>
            <button onClick={() => nav('team')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Users className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Meu time</span></button>
          </div>
        }
      />
    );
  }

  return (
    <JappayPageScaffold
      toolbar={<PageToolbar filters={severityFilters} activeFilter={filterSeverity} onFilterChange={setFilterSeverity} onSearchChange={setSearch} searchValue={search} searchPlaceholder="Buscar alerta ou pessoa..." rightActions={<div className="flex items-center gap-1"><button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><BarChart3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Executiva</span></button><button onClick={() => nav('team')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Users className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Meu time</span></button></div>} />}
      metrics={<section className={jappayMetricGrid3}><MetricCard icon={AlertCircle} title="Alertas ativos" value={String(visibleAlerts.length)} variant={visibleAlerts.length > 3 ? 'danger' : 'warning'} caption="Pendentes de resolução" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilterSeverity('all')} /><MetricCard icon={BellOff} title="Silenciados" value={String(visibleSilenced.length)} variant="info" caption="Log visível p/ COO (5 dias)" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilterSeverity('all')} /><MetricCard icon={XCircle} title="Críticos" value={String(visibleAlerts.filter(a => a.severity === 'CRITICAL').length)} variant="danger" caption="Ação imediata necessária" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilterSeverity('critical')} /></section>}
    >
      <SectorBackButton label="visão por setores" onClick={() => setSelectedArea(null)} />
      <h2 className="text-lg font-bold text-japhub-gray-dark mb-3">{selectedAreaLabel}</h2>
      {visibleAlerts.length === 0 ? <EmptyState icon={CheckCircle2} message="Nenhum alerta encontrado neste setor." /> : (
        <div className="space-y-2">
          {visibleAlerts.map(alert => {
            const sevKey = alert.severity.toLowerCase() as keyof typeof ALERT_SEVERITY_CONFIG;
            const sCfg = ALERT_SEVERITY_CONFIG[sevKey] ?? ALERT_SEVERITY_CONFIG.info;
            return (
              <div key={alert.id} className={clsx('rounded-xl border border-l-4 bg-white p-4 transition-colors border-japhub-gray-medium/15', sCfg.border)}>
                <div className="flex items-start gap-3">
                  <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', sCfg.bg)}>
                    {sevKey === 'critical' ? <AlertCircle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} /> : sevKey === 'warning' ? <AlertTriangle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} /> : <Bell className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{alert.title}</h4><span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span></div>
                    {alert.description && <p className={clsx(DesignTokens.typography.bodySmall, 'mb-1.5')}>{alert.description}</p>}
                    <div className={clsx('flex items-center gap-3 flex-wrap', DesignTokens.typography.bodySmall)}>
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {alert.person.name}</span>
                      <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {alert.area.label}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatAlertTime(alert.createdAt)}</span>
                    </div>
                    <button onClick={() => handleSilence(alert.id)} className="mt-2 rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-200 transition-colors flex items-center gap-1"><BellOff className="h-3 w-3" /> Silenciar</button>
                  </div>
                </div>
              </div>);
          })}
        </div>
      )}

      {visibleSilenced.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-3"><BellOff className="h-3.5 w-3.5 text-japhub-gray-medium" /><SectionLabel>Alertas silenciados</SectionLabel></div>
          <div className="space-y-2">{visibleSilenced.map(a => <div key={a.id} className="flex items-center gap-2 rounded-lg bg-japhub-gray-light/50 px-3 py-2 opacity-60"><AlertTriangle className="h-3.5 w-3.5 text-japhub-gray-medium shrink-0" /><span className="text-sm text-japhub-gray-dark truncate">{a.title}</span><span className="text-xs text-japhub-gray-medium ml-auto shrink-0">{a.area.label}</span></div>)}</div>
          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-2')}>Silenciamentos são registrados e visíveis para COO por 5 dias úteis.</p>
        </section>
      )}
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 8. DETALHE DA ÁREA
// ---------------------------------------------------------------------------

export function JapDailyAreaDetailPanel() {
  const nav = useNav();
  const [searchParams] = useSearchParams();
  const areaId = searchParams.get('areaId') ?? '';
  const { data, loading, reload } = useAreaDetail(areaId);
  const [viewMode, setViewMode] = useState<'team' | 'tasks' | 'kanban'>('team');
  const [selectedTask, setSelectedTask] = useState<DailyTaskData | null>(null);
  const [expandedMember, setExpandedMember] = useState<string | null>(null);
  const [taskFilter, setTaskFilter] = useState('ALL');

  async function handleStatusChange(taskId: string, newStatus: string) {
    try {
      let payload: { conclusionText?: string; blockReason?: string } = {};
      if (newStatus === 'CONCLUIDA') {
        const text = window.prompt('Descreva a conclusão da tarefa (mín. 20 caracteres):');
        if (!text || text.trim().length < 20) { toast.error('Conclusão obrigatória (mínimo 20 caracteres).'); return; }
        payload.conclusionText = text.trim();
      }
      if (newStatus === 'BLOQUEADA') {
        const text = window.prompt('Descreva o motivo do bloqueio (mín. 30 caracteres):');
        if (!text || text.trim().length < 30) { toast.error('Motivo obrigatório (mínimo 30 caracteres).'); return; }
        payload.blockReason = text.trim();
      }
      await japdailyApi.transitionTaskStatus(taskId, newStatus, payload);
      toast.success('Status atualizado!');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao atualizar status.');
    }
  }

  async function handleDeleteTask(taskId: string) {
    if (!window.confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    try {
      await japdailyApi.deleteTask(taskId);
      toast.success('Tarefa excluída.');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao excluir tarefa.');
    }
  }

  async function handleSilenceAlert(alertId: string) {
    try {
      await japdailyApi.silenceAlert(alertId);
      toast.success('Alerta silenciado.');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao silenciar.');
    }
  }

  if (loading) return <LoadingState />;
  if (!data) return <EmptyState icon={BarChart3} message="Área não encontrada." />;

  const { area, metrics, members, tasks, alerts, recentHistory, meetings } = data;
  const cls = getScoreClassification(metrics.score);

  const filteredTasks = taskFilter === 'ALL' ? tasks : tasks.filter(t => t.status === taskFilter);

  const tasksByMember = new Map<string, DailyTaskData[]>();
  for (const t of tasks) {
    const key = t.assignedTo?.id ?? '__unassigned';
    if (!tasksByMember.has(key)) tasksByMember.set(key, []);
    tasksByMember.get(key)!.push(t);
  }

  const viewFilters = [
    { id: 'team' as const, label: 'Time', icon: Users },
    { id: 'tasks' as const, label: 'Tarefas', icon: ListChecks },
    { id: 'kanban' as const, label: 'Kanban', icon: KanbanSquare },
  ];

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={viewFilters}
          activeFilter={viewMode}
          onFilterChange={(id) => setViewMode(id as typeof viewMode)}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <ArrowRight className={clsx(jappayToolbarIconClass, 'rotate-180')} strokeWidth={2} />
                <span className="hidden sm:inline">Voltar</span>
              </button>
              <button onClick={() => nav('tasks')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <ListChecks className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Todas tarefas</span>
              </button>
              <button onClick={() => nav('alerts')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <Bell className={jappayToolbarIconClass} strokeWidth={2} />
                <span className="hidden sm:inline">Alertas</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <div className="space-y-3">
          <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 border-l-4', cls.tone === 'text-success-700' ? 'border-l-success-500' : cls.tone === 'text-info-700' ? 'border-l-info-500' : cls.tone === 'text-warning-700' ? 'border-l-warning-500' : 'border-l-error-500')}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-japhub-gray-dark">{area.label}</h2>
                <p className="text-sm text-japhub-gray-medium">
                  {area.gestorTipo} · Gestor: {area.manager?.name ?? 'Não definido'} · {members.length} colaborador(es)
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="flex items-center gap-1.5 justify-end">
                    <span className={clsx('text-2xl font-bold tabular-nums', cls.tone)}>{metrics.score}</span>
                    <TrendBadge value={metrics.weekTrend} />
                  </div>
                  <span className={clsx('text-xs font-medium', cls.tone)}>{cls.text}</span>
                </div>
              </div>
            </div>
            <div className="mt-2"><ScoreBar score={metrics.score} /></div>
          </div>

          <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-6">
            <MetricCard icon={ListChecks} title="Total" value={String(metrics.totalTasks)} variant="info" caption="Tarefas do setor" layout="compact" className={jappayMetricCardClass} onActivate={() => setViewMode('tasks')} />
            <MetricCard icon={Play} title="Em andamento" value={String(metrics.inProgress)} variant="info" caption="Sendo executadas" layout="compact" className={jappayMetricCardClass} onActivate={() => { setViewMode('tasks'); setTaskFilter('EM_ANDAMENTO'); }} />
            <MetricCard icon={CheckCircle2} title="Concluídas" value={String(metrics.completed)} variant="success" caption={`${Math.round((metrics.completed / Math.max(metrics.totalTasks, 1)) * 100)}% do total`} layout="compact" className={jappayMetricCardClass} onActivate={() => { setViewMode('tasks'); setTaskFilter('CONCLUIDA'); }} />
            <MetricCard icon={AlertCircle} title="Vencidas" value={String(metrics.overdue)} variant="warning" caption={metrics.overdue > 0 ? 'Fora do prazo' : 'Tudo no prazo'} layout="compact" className={jappayMetricCardClass} onActivate={() => { setViewMode('tasks'); setTaskFilter('ALL'); }} />
            <MetricCard icon={Pause} title="Bloqueadas" value={String(metrics.blocked)} variant="danger" caption={metrics.blocked > 0 ? 'Com impedimento' : 'Sem bloqueios'} layout="compact" className={jappayMetricCardClass} onActivate={() => { setViewMode('tasks'); setTaskFilter('BLOQUEADA'); }} />
            <MetricCard icon={Bell} title="Alertas" value={String(metrics.alertCount)} variant="info" caption="Pendentes nesta área" layout="compact" className={jappayMetricCardClass} onActivate={() => nav('alerts')} />
          </section>
        </div>
      }
    >
      {/* ── VIEW: TIME ── */}
      {viewMode === 'team' && (
        <div className="space-y-4">
          {members.length === 0 ? <EmptyState icon={Users} message="Nenhum colaborador com tarefas nesta área." /> : (
            <div className="space-y-2">
              {members.map(member => {
                const mCls = getScoreClassification(member.score);
                const isExpanded = expandedMember === member.id;
                const memberTasks = tasksByMember.get(member.id) ?? [];
                const overdueTasks = memberTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status));
                const blockedTasks = memberTasks.filter(t => t.status === 'BLOQUEADA');
                const inProgressTasks = memberTasks.filter(t => t.status === 'EM_ANDAMENTO');
                const completedTasks = memberTasks.filter(t => t.status === 'CONCLUIDA');
                const pendingTasks = memberTasks.filter(t => ['ABERTA', 'AGUARDANDO_APROVACAO', 'APROVADA'].includes(t.status));

                return (
                  <div key={member.id} className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
                    <button type="button" onClick={() => setExpandedMember(isExpanded ? null : member.id)} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-white text-sm font-bold">{member.avatar}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className={clsx(DesignTokens.typography.label, '!text-japhub-black truncate')}>{member.name}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-japhub-gray-medium">
                            <span>{member.totalTasks} tarefas</span>
                            {member.completed > 0 && <span className="text-success-600">{member.completed} concluídas</span>}
                            {member.overdue > 0 && <span className="text-error-600">{member.overdue} vencidas</span>}
                            {member.blocked > 0 && <span className="text-warning-600">{member.blocked} bloqueadas</span>}
                          </div>
                        </div>
                        <div className="text-right shrink-0 w-16">
                          <span className={clsx('text-lg font-bold tabular-nums', mCls.tone)}>{member.score}</span>
                          <div className="mt-0.5"><ScoreBar score={member.score} size="sm" /></div>
                        </div>
                        {isExpanded ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium shrink-0" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium shrink-0" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-japhub-gray-medium/10 animate-fade-in">
                        <div className="grid gap-3 sm:grid-cols-4 px-4 py-3 bg-japhub-gray-light/20">
                          {[
                            { label: 'Em andamento', count: inProgressTasks.length, color: 'text-info-700', bg: 'bg-info-50' },
                            { label: 'Pendentes', count: pendingTasks.length, color: 'text-neutral-700', bg: 'bg-neutral-50' },
                            { label: 'Vencidas', count: overdueTasks.length, color: 'text-error-700', bg: 'bg-error-50' },
                            { label: 'Bloqueadas', count: blockedTasks.length, color: 'text-warning-700', bg: 'bg-warning-50' },
                          ].map(s => (
                            <div key={s.label} className={clsx('rounded-lg p-2.5 text-center', s.bg)}>
                              <p className={clsx('text-lg font-bold tabular-nums', s.color)}>{s.count}</p>
                              <p className="text-[10px] font-medium text-japhub-gray-medium uppercase tracking-wide">{s.label}</p>
                            </div>
                          ))}
                        </div>

                        <div className="px-4 py-3 space-y-1.5">
                          {memberTasks.length === 0 ? (
                            <p className={clsx(DesignTokens.typography.bodySmall, 'text-center py-3')}>Nenhuma tarefa atribuída</p>
                          ) : memberTasks.map(task => {
                            const pCfg = PRIORITY_CONFIG[task.priority as TaskPriority] ?? PRIORITY_CONFIG.NORMAL;
                            const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(task.status);
                            return (
                              <div key={task.id} onClick={() => setSelectedTask(task)} className={clsx('rounded-lg border bg-white px-3 py-2.5 cursor-pointer hover:border-japhub-gray-medium/30 hover:shadow-sm transition-all group', isOverdue ? 'border-l-4 border-l-error-500 border-japhub-gray-medium/12' : 'border-japhub-gray-medium/12')}>
                                <div className="flex items-center gap-2">
                                  <span className={clsx('h-2 w-2 rounded-full shrink-0', (STATUS_CONFIG[task.status as TaskStatus] ?? STATUS_CONFIG.ABERTA).dot)} />
                                  <span className={clsx('text-sm font-medium text-japhub-gray-dark truncate flex-1', task.status === 'CONCLUIDA' && 'line-through opacity-60')}>{task.title}</span>
                                  <StatusBadge status={task.status} />
                                  <span className={clsx('rounded px-1 py-px text-[10px] font-medium shrink-0', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
                                  <span className={clsx('text-[10px] tabular-nums shrink-0', isOverdue ? 'text-error-600 font-semibold' : 'text-japhub-gray-medium')}>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo'}</span>
                                  {!['CONCLUIDA', 'CANCELADA'].includes(task.status) && (
                                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-0.5 shrink-0">
                                      {task.status === 'ABERTA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded p-1 hover:bg-info-50 text-info-600" title="Iniciar"><Play className="h-3 w-3" /></button>}
                                      {task.status === 'EM_ANDAMENTO' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'CONCLUIDA'); }} className="rounded p-1 hover:bg-success-50 text-success-600" title="Concluir"><CheckCircle2 className="h-3 w-3" /></button>}
                                      {task.status === 'BLOQUEADA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded p-1 hover:bg-info-50 text-info-600" title="Desbloquear"><Play className="h-3 w-3" /></button>}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── VIEW: TAREFAS ── */}
      {viewMode === 'tasks' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            {['ALL', 'EM_ANDAMENTO', 'ABERTA', 'BLOQUEADA', 'AGUARDANDO_APROVACAO', 'CONCLUIDA'].map(st => (
              <button key={st} onClick={() => setTaskFilter(st)} className={clsx('h-7 rounded-lg px-2.5 text-xs font-medium transition-colors', taskFilter === st ? 'bg-japhub-gray-dark text-white' : 'bg-white border border-japhub-gray-medium/20 text-japhub-gray-dark hover:bg-japhub-gray-light')}>
                {st === 'ALL' ? `Todas (${tasks.length})` : `${(STATUS_CONFIG[st as TaskStatus] ?? { label: st }).label} (${tasks.filter(t => t.status === st).length})`}
              </button>
            ))}
          </div>

          {filteredTasks.length === 0 ? <EmptyState icon={ListChecks} message="Nenhuma tarefa neste filtro." /> : (
            <div className="space-y-2">
              {filteredTasks.map(task => {
                const pCfg = PRIORITY_CONFIG[task.priority as TaskPriority] ?? PRIORITY_CONFIG.NORMAL;
                const cCfg = COMPLEXITY_CONFIG[task.complexity as TaskComplexity] ?? COMPLEXITY_CONFIG.SIMPLES;
                const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(task.status);
                return (
                  <div key={task.id} onClick={() => setSelectedTask(task)} className={clsx('rounded-xl border bg-white p-4 cursor-pointer hover:border-japhub-gray-medium/25 hover:shadow-sm transition-all', isOverdue ? 'border-l-4 border-l-error-500 border-japhub-gray-medium/15' : 'border-japhub-gray-medium/15')}>
                    <div className="flex items-start gap-3">
                      <div className={clsx('h-3 w-3 rounded-full shrink-0 mt-1', (STATUS_CONFIG[task.status as TaskStatus] ?? STATUS_CONFIG.ABERTA).dot)} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{task.title}</h4>
                          <StatusBadge status={task.status} />
                        </div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}><Users className="h-3 w-3" /> {task.assignedTo?.name ?? 'Sem responsável'}</span>
                          <span className={clsx('flex items-center gap-1 text-xs', isOverdue ? 'text-error-600 font-medium' : !task.dueDate ? 'text-warning-600' : 'text-japhub-gray-medium')}><CalendarClock className="h-3 w-3" />{task.dueDate ? new Date(task.dueDate).toLocaleDateString('pt-BR') : 'Sem prazo'}</span>
                          <span className={clsx('text-xs', cCfg.color)}>{cCfg.label}</span>
                        </div>
                        {!['CONCLUIDA', 'CANCELADA'].includes(task.status) && (
                          <div className="flex items-center gap-1.5 mt-2">
                            {task.status === 'ABERTA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded-md bg-info-50 px-2 py-0.5 text-xs font-medium text-info-700 hover:bg-info-100">Iniciar</button>}
                            {task.status === 'EM_ANDAMENTO' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'CONCLUIDA'); }} className="rounded-md bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700 hover:bg-success-100">Concluir</button>}
                            {task.status === 'EM_ANDAMENTO' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'BLOQUEADA'); }} className="rounded-md bg-error-50 px-2 py-0.5 text-xs font-medium text-error-700 hover:bg-error-100">Bloquear</button>}
                            {task.status === 'BLOQUEADA' && <button onClick={e => { e.stopPropagation(); handleStatusChange(task.id, 'EM_ANDAMENTO'); }} className="rounded-md bg-info-50 px-2 py-0.5 text-xs font-medium text-info-700 hover:bg-info-100">Desbloquear</button>}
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
        </div>
      )}

      {/* ── VIEW: KANBAN ── */}
      {viewMode === 'kanban' && (
        <KanbanBoard
          tasks={tasks}
          onStatusChange={async (taskId, newStatus) => { await handleStatusChange(taskId, newStatus); }}
          onOpenDetail={task => setSelectedTask(task)}
        />
      )}

      {/* ── ALERTAS DA ÁREA ── */}
      {alerts.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
          <div className="px-4 py-2.5 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40 flex items-center gap-2">
            <Bell className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />
            <SectionLabel>Alertas ativos ({alerts.length})</SectionLabel>
          </div>
          <div className="p-3 space-y-2">
            {alerts.map((alert: AlertData) => {
              const sevKey = alert.severity.toLowerCase() as keyof typeof ALERT_SEVERITY_CONFIG;
              const sCfg = ALERT_SEVERITY_CONFIG[sevKey] ?? ALERT_SEVERITY_CONFIG.info;
              return (
                <div key={alert.id} className={clsx('rounded-lg border border-l-4 bg-white px-3 py-2.5 border-japhub-gray-medium/12', sCfg.border)}>
                  <div className="flex items-center gap-2">
                    {sevKey === 'critical' ? <AlertCircle className={clsx('h-3.5 w-3.5 shrink-0', sCfg.icon)} /> : <AlertTriangle className={clsx('h-3.5 w-3.5 shrink-0', sCfg.icon)} />}
                    <span className="text-sm font-medium text-japhub-gray-dark truncate flex-1">{alert.title}</span>
                    <span className={clsx('rounded px-1.5 py-0.5 text-[10px] font-medium shrink-0', sCfg.color, sCfg.bg)}>{sCfg.label}</span>
                    <button onClick={() => handleSilenceAlert(alert.id)} className="rounded p-1 hover:bg-neutral-100 text-neutral-500 shrink-0" title="Silenciar"><BellOff className="h-3 w-3" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── LOGS RECENTES ── */}
      {recentHistory.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
          <div className="px-4 py-2.5 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40 flex items-center gap-2">
            <Activity className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />
            <SectionLabel>Atividade recente</SectionLabel>
          </div>
          <div className="p-3 space-y-1">
            {recentHistory.map(log => {
              const fromCfg = STATUS_CONFIG[log.fromStatus as TaskStatus];
              const toCfg = STATUS_CONFIG[log.toStatus as TaskStatus];
              return (
                <div key={log.id} className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-japhub-gray-light/30 transition-colors">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-japhub-gray-light shrink-0">
                    <Activity className="h-3 w-3 text-japhub-gray-medium" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-japhub-gray-dark truncate">
                      <span className="font-medium">{log.changedBy.name}</span>
                      {' moveu '}
                      <span className="font-medium">"{log.task.title}"</span>
                    </p>
                    <div className="flex items-center gap-1 mt-0.5">
                      {fromCfg && <span className={clsx('rounded px-1 py-px text-[9px] font-medium', fromCfg.color, fromCfg.bg)}>{fromCfg.label}</span>}
                      <ArrowRight className="h-2.5 w-2.5 text-japhub-gray-medium" />
                      {toCfg && <span className={clsx('rounded px-1 py-px text-[9px] font-medium', toCfg.color, toCfg.bg)}>{toCfg.label}</span>}
                      <span className="text-[10px] text-japhub-gray-medium ml-auto tabular-nums">{new Date(log.changedAt).toLocaleDateString('pt-BR')} {new Date(log.changedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── REUNIÕES RECENTES ── */}
      {meetings.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
          <div className="px-4 py-2.5 border-b border-japhub-gray-medium/10 bg-japhub-gray-light/40 flex items-center gap-2">
            <Mic className="h-3.5 w-3.5 text-japhub-gray-medium" strokeWidth={2} />
            <SectionLabel>Reuniões ({meetings.length})</SectionLabel>
          </div>
          <div className="p-3 space-y-1.5">
            {meetings.map(m => {
              const mStatusKey = m.status.toLowerCase();
              const mCfg = MEETING_STATUS_CONFIG[mStatusKey] ?? MEETING_STATUS_CONFIG.agendada;
              return (
                <div key={m.id} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-japhub-gray-light/30 transition-colors">
                  <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', mStatusKey === 'concluida' ? 'bg-success-50 text-success-600' : 'bg-info-50 text-info-600')}>
                    <Mic className="h-3.5 w-3.5" strokeWidth={2} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-japhub-gray-dark truncate">{m.title}</p>
                    <p className="text-xs text-japhub-gray-medium">{new Date(m.date).toLocaleDateString('pt-BR')} às {m.time} · {m.duration} · {m.participants.length} participantes</p>
                  </div>
                  <span className={clsx('rounded-md px-2 py-0.5 text-xs font-medium shrink-0', mCfg.color, mCfg.bg)}>{mCfg.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {selectedTask && <TaskDetailModal task={selectedTask} onClose={() => setSelectedTask(null)} onStatusChange={handleStatusChange} onDelete={handleDeleteTask} />}
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// REFERÊNCIA: Áreas do MVP
// ---------------------------------------------------------------------------

export function JapDailyAreasReference() {
  const { data: areas, loading } = useAreas();

  if (loading) return null;

  return (
    <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 mt-6')}>
      <div className="flex items-center gap-2 mb-3"><ClipboardList className="h-4 w-4 text-japhub-gray-medium" /><SectionLabel>Áreas do MVP — {(areas ?? []).length} setores operacionais</SectionLabel></div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {(areas ?? []).map(a => (
          <div key={a.id} className="flex items-center gap-2 rounded-lg border border-japhub-gray-medium/12 bg-white px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-japhub-gray-dark shrink-0" />
            <span className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{a.label}</span>
            <span className={clsx('ml-auto rounded px-1.5 py-0.5 text-xs font-medium', a.gestorTipo === 'Diretoria' ? 'text-info-700 bg-info-50' : 'text-japhub-gray-medium bg-japhub-gray-light')}>{a.gestorTipo}</span>
          </div>))}
      </div>
    </section>
  );
}
