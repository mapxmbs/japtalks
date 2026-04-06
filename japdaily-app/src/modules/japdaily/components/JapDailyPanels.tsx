import { useState, useMemo, useEffect, useCallback } from 'react';
import clsx from 'clsx';
import { DesignTokens, PageToolbar, getUser } from '@japhub/shared';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { KanbanBoard } from './KanbanBoard';
import { PersonalBoard } from './PersonalBoard';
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
  Hash,
  KanbanSquare,
  LayoutList,
  ListChecks,
  Lock,
  Mail,
  Mic,
  Phone,
  Quote,
  Smile,
  User,
    UserMinus,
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
  Linkedin,
  ExternalLink,
  Link2,
  X,
  XCircle,
} from 'lucide-react';
import { JappayPageScaffold } from '../../jappay/JappayPageScaffold';
import { jappayMetricGrid4, jappayMetricCardClass, jappayToolbarIconClass } from '../../jappay/jappayUi';
import { MetricCard } from '../../../components/ui/MetricCard';
import { LoadingView } from '../../../components/ui/LoadingView';
import {
  JAPDAILY_AREAS,
  STATUS_CONFIG,
  PRIORITY_CONFIG,
  COMPLEXITY_CONFIG,
  MEETING_STATUS_CONFIG,

  ALERT_SEVERITY_CONFIG,
  getScoreClassification,
  type TaskStatus,
  type TaskPriority,
  type TaskComplexity,
} from '../constants';
import { japdailyApi, type AreaMetricsData, type DailyTaskData, type AlertData, type MeetingAttachmentItem } from '../../../services/japdailyApi';
import {
  useExecutiveDashboard,
  useAreaDetail,
  useTeamDashboard,
  useJapDailyTasks,
  useMyDay,
  useJapDailyMeetings,

  useJapDailyAlerts,
  useMyAlerts,
  useAreas,
  useUsers,
  invalidateCache,
} from '../../../hooks/useJapDailyData';
import { MemberDetailModal, type TeamMemberProfile } from './MemberDetailModal';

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
  return <LoadingView inline />;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <h3 className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium')}>{children}</h3>;
}

function useNav() {
  const [, setSearchParams] = useSearchParams();
  return useCallback(
    (section: string, extra?: Record<string, string>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('section', section);
          if (extra) {
            for (const [k, v] of Object.entries(extra)) {
              if (v != null && String(v) !== '') next.set(k, String(v));
              else next.delete(k);
            }
          }
          if (section !== 'area-detail') next.delete('areaId');
          return next;
        },
        { replace: false },
      );
    },
    [setSearchParams],
  );
}

const AREA_OPTIONS = JAPDAILY_AREAS.map(a => a.label);
const PRIORITY_OPTIONS: TaskPriority[] = ['BAIXA', 'NORMAL', 'ALTA', 'URGENTE'];
const COMPLEXITY_OPTIONS: TaskComplexity[] = ['SIMPLES', 'MEDIA', 'ESTRATEGICA'];

// ---------------------------------------------------------------------------
// 1. VISÃO EXECUTIVA (COO)
// ---------------------------------------------------------------------------

export function JapDailyExecutivePanel() {
  const nav = useNav();
  const { data: execDash, loading, error: execError, reload: reloadExec } = useExecutiveDashboard();
  const metrics = execDash?.metrics ?? [];
  const scope = execDash?.scope ?? 'full';
  const { data: myAlerts } = useMyAlerts();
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

  if (execError && !execDash) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertCircle className="h-10 w-10 text-red-400" />
        <p className="text-sm text-zinc-600 text-center max-w-md">Erro ao carregar o dashboard: {execError}</p>
        <button onClick={reloadExec} className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition-colors">Tentar novamente</button>
      </div>
    );
  }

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
          rightActions={undefined}
        />
      }
      notice={
        scope === 'personal' ? (
          <p className="text-xs text-zinc-600 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
            Visão das suas tarefas (atribuídas ou co-responsável) e dos seus alertas nos setores em que participa — incluindo avisos pessoais e avisos gerais do setor enviados pelo gestor ou admin. Gestores e diretoria veem o consolidado de todas as áreas.
          </p>
        ) : undefined
      }
      metrics={
        <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
          <MetricCard icon={BarChart3} title="Score médio" value={String(summary.avgScore)} variant={summary.avgScore >= 70 ? 'success' : summary.avgScore >= 50 ? 'warning' : 'danger'} caption={avgCls.text} layout="compact" className={jappayMetricCardClass} onActivate={() => nav(scope === 'personal' ? 'my-day' : 'team')} />
          <MetricCard icon={CheckCircle2} title="Concluídas" value={`${summary.totalCompleted}/${summary.totalTasks}`} variant="success" caption={`${Math.round((summary.totalCompleted / Math.max(summary.totalTasks, 1)) * 100)}% de conclusão`} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks', { taskStatus: 'CONCLUIDA' })} />
          <MetricCard icon={AlertCircle} title="Vencidas" value={String(summary.totalOverdue)} variant="warning" caption={summary.totalOverdue > 0 ? 'Requerem atenção imediata' : 'Tudo em dia'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks', { taskFilter: 'overdue' })} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(summary.totalBlocked)} variant="danger" caption={summary.totalBlocked > 0 ? 'Aguardando desbloqueio' : 'Nenhum impedimento'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('tasks', { taskStatus: 'BLOQUEADA' })} />
          <MetricCard icon={Bell} title="Alertas ativos" value={String(summary.totalAlerts)} variant="info" caption={`${summary.areasAttention} área(s) em atenção`} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('alerts')} />
        </section>
      }
      secondaryBar={
        <div className="flex items-center gap-2">
          <SortAsc className="h-3.5 w-3.5 text-zinc-400" />
          <span className="text-xs text-zinc-500 font-medium">Ordenar:</span>
          {(['score', 'overdue', 'area'] as const).map(s => (
            <button key={s} onClick={() => setSortBy(s)} className={clsx(DesignTokens.projectTab.pill, '!h-8 !text-xs !px-3', sortBy === s ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)}>
              {s === 'score' ? 'Score' : s === 'overdue' ? 'Vencidas' : 'Área A–Z'}
            </button>
          ))}
        </div>
      }
    >
      {(myAlerts?.length ?? 0) > 0 && (
        <button
          onClick={() => nav('my-day')}
          className="w-full flex items-center gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 mb-4 hover:bg-zinc-100 transition-colors text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 text-white shrink-0">
            <Bell className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-zinc-800">Você tem {myAlerts!.length} alerta{myAlerts!.length > 1 ? 's' : ''} pendente{myAlerts!.length > 1 ? 's' : ''}</p>
            <p className="text-xs text-zinc-500">Clique para ver no My Day</p>
          </div>
          <ArrowRight className="h-4 w-4 text-zinc-400" />
        </button>
      )}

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

export type { TeamMemberProfile } from './MemberDetailModal';

function enrichMember(m: any, areaLabel: string, _idx: number): TeamMemberProfile {
  return {
    id: m.id,
    name: m.name ?? '',
    role: m.role ?? '',
    avatar: m.avatar ?? (m.name ? m.name.charAt(0).toUpperCase() : '?'),
    score: m.score ?? 0,
    weekTrend: m.weekTrend ?? 0,
    totalTasks: m.totalTasks ?? 0,
    completed: m.completed ?? 0,
    inProgress: m.inProgress ?? 0,
    overdue: m.overdue ?? 0,
    blocked: m.blocked ?? 0,
    area: areaLabel || (m as any).area || 'Geral',
    areaId: (m as any).areaId || '',
    isManager: !!(m as any).isManager,
    email: m.email ?? '',
    apelido: m.apelido ?? '',
    bio: m.bio ?? '',
    phone: m.phone ?? '',
    picture: m.picture ?? '',
    statusMessage: m.statusMessage ?? '',
    coverImage: m.coverImage ?? '',
    profileColor: m.profileColor ?? '',
    linkedinUrl: m.linkedinUrl ?? '',
  };
}

export { MemberDetailModal } from './MemberDetailModal';

export function JapDailyTeamPanel() {
  const nav = useNav();
  const { data: teamData, loading, reload: refetchTeam } = useTeamDashboard();
  const { data: execDash } = useExecutiveDashboard();
  const execMetrics = execDash?.metrics;
  const { data: areasData } = useAreas();
  const { users: allSystemUsers } = useUsers();
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [perfFilter, setPerfFilter] = useState('all');
  const [selectedMember, setSelectedMember] = useState<TeamMemberProfile | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [addMemberSearch, setAddMemberSearch] = useState('');
  const [addMemberSelected, setAddMemberSelected] = useState<Set<string>>(new Set());
  const [addMemberRoles, setAddMemberRoles] = useState<Map<string, 'member' | 'manager'>>(new Map());
  const [addingMembers, setAddingMembers] = useState(false);

  const currentUser = getUser();
  const isAppAdmin = currentUser?.role === 'admin';

  const members = teamData?.members ?? [];
  const canViewPerformance = teamData?.canViewPerformance ?? false;
  const managedAreaIds = useMemo(() => new Set(teamData?.managedAreaIds ?? []), [teamData]);

  const canViewAreaPerformance = (areaId: string) => canViewPerformance || managedAreaIds.has(areaId);

  const enrichedMembers: TeamMemberProfile[] = useMemo(() => {
    if (!members.length) return [];
    const areaMap = new Map<string, string>();
    execMetrics?.forEach(a => areaMap.set(a.areaId, a.area));
    if (!areaMap.size && areasData) {
      areasData.forEach(a => areaMap.set(a.id, a.label));
    }
    return members.map((m, i) => {
      const areaId = (m as any).areaId || '';
      return enrichMember(m, areaMap.get(areaId) ?? (m as any).area ?? 'Geral', i);
    });
  }, [members, execMetrics, areasData]);

  const teamSummary = useMemo(() => {
    if (!enrichedMembers.length) return { avg: 0, totalOverdue: 0, totalBlocked: 0, completionRate: 0, attention: 0, highlight: 0, total: 0, managers: 0 };
    const avg = Math.round(enrichedMembers.reduce((s, m) => s + m.score, 0) / enrichedMembers.length);
    const totalOverdue = enrichedMembers.reduce((s, m) => s + m.overdue, 0);
    const totalBlocked = enrichedMembers.reduce((s, m) => s + m.blocked, 0);
    const completionRate = Math.round((enrichedMembers.reduce((s, m) => s + m.completed, 0) / Math.max(enrichedMembers.reduce((s, m) => s + m.totalTasks, 0), 1)) * 100);
    return { avg, totalOverdue, totalBlocked, completionRate, attention: enrichedMembers.filter(m => m.score < 60).length, highlight: enrichedMembers.filter(m => m.score >= 80).length, total: enrichedMembers.length, managers: enrichedMembers.filter(m => m.isManager).length };
  }, [enrichedMembers]);

  const sectorRows: SectorRow[] = useMemo(() => {
    const areaMembers = new Map<string, TeamMemberProfile[]>();
    enrichedMembers.forEach(m => {
      const key = m.areaId || m.area;
      if (!areaMembers.has(key)) areaMembers.set(key, []);
      areaMembers.get(key)!.push(m);
    });

    if (execMetrics && execMetrics.length > 0) {
      return execMetrics.map(a => {
        const ms = areaMembers.get(a.areaId) ?? areaMembers.get(a.area) ?? [];
        const avgScore = ms.length ? Math.round(ms.reduce((s, m) => s + m.score, 0) / ms.length) : 0;
        return {
          id: a.areaId,
          label: a.area,
          score: canViewPerformance ? avgScore : 0,
          trend: canViewPerformance ? a.weekTrend : 0,
          metrics: canViewPerformance
            ? { membros: ms.length, destaques: ms.filter(m => m.score >= 80).length, atencao: ms.filter(m => m.score < 60).length, concluidas: ms.reduce((s, m) => s + m.completed, 0) }
            : { membros: ms.length, destaques: 0, atencao: 0, concluidas: 0 },
        };
      });
    }

    if (areasData && areasData.length > 0) {
      return areasData.map(a => {
        const ms = areaMembers.get(a.id) ?? areaMembers.get(a.label) ?? [];
        const avgScore = ms.length ? Math.round(ms.reduce((s, m) => s + m.score, 0) / ms.length) : 0;
        return {
          id: a.id,
          label: a.label,
          score: canViewPerformance ? avgScore : 0,
          trend: 0,
          metrics: canViewPerformance
            ? { membros: ms.length, destaques: ms.filter(m => m.score >= 80).length, atencao: ms.filter(m => m.score < 60).length, concluidas: ms.reduce((s, m) => s + m.completed, 0) }
            : { membros: ms.length, destaques: 0, atencao: 0, concluidas: 0 },
        };
      });
    }

    return [];
  }, [execMetrics, areasData, enrichedMembers, canViewPerformance]);

  const sectorColumns: SectorMetric[] = canViewPerformance ? [
    { key: 'membros', label: 'Membros', color: 'text-zinc-800', bg: 'bg-zinc-100', barColor: 'bg-zinc-700' },
    { key: 'destaques', label: 'Destaques', color: 'text-emerald-700', bg: 'bg-emerald-50', barColor: 'bg-emerald-500' },
    { key: 'atencao', label: 'Atenção', color: 'text-red-700', bg: 'bg-red-50', barColor: 'bg-red-500' },
    { key: 'concluidas', label: 'Concluídas', color: 'text-blue-700', bg: 'bg-blue-50', barColor: 'bg-blue-500' },
  ] : [
    { key: 'membros', label: 'Membros', color: 'text-zinc-800', bg: 'bg-zinc-100', barColor: 'bg-zinc-700' },
  ];

  const sectorSummary: SectorSummaryCard[] = canViewPerformance ? [
    { icon: Users, title: 'Colaboradores', value: String(teamSummary.total), variant: 'info', caption: `${teamSummary.managers} gerente(s)` },
    { icon: TrendingUp, title: 'Destaques', value: String(teamSummary.highlight), variant: 'success', caption: 'Score ≥ 80' },
    { icon: AlertTriangle, title: 'Atenção', value: String(teamSummary.attention), variant: 'danger', caption: 'Score < 60' },
    { icon: BarChart3, title: 'Score médio', value: String(teamSummary.avg), variant: teamSummary.avg >= 70 ? 'success' : 'warning', caption: getScoreClassification(teamSummary.avg).text },
    { icon: CheckCircle2, title: 'Conclusão', value: `${teamSummary.completionRate}%`, variant: teamSummary.completionRate >= 70 ? 'success' : 'warning', caption: 'Taxa de entrega' },
  ] : [
    { icon: Users, title: 'Colaboradores', value: String(teamSummary.total), variant: 'info', caption: `${teamSummary.managers} gerente(s)` },
    { icon: Lock, title: 'Desempenho', value: '—', variant: 'warning', caption: 'Apenas gestores podem visualizar' },
  ];

  const perfFilters = useMemo(() => {
    const base = [
      { id: 'all', label: `Todos ${enrichedMembers.length}`, icon: Users },
    ];
    if (canViewPerformance) {
      base.push(
        { id: 'highlight', label: `Destaques ${teamSummary.highlight}`, icon: TrendingUp },
        { id: 'attention', label: `Atenção ${teamSummary.attention}`, icon: AlertTriangle },
      );
    }
    base.push({ id: 'managers', label: `Gerentes ${teamSummary.managers}`, icon: Shield });
    return base;
  }, [enrichedMembers, teamSummary, canViewPerformance]);

  const selectedAreaLabel = useMemo(() => sectorRows.find(s => s.id === selectedArea)?.label ?? '', [sectorRows, selectedArea]);

  const filtered = useMemo(() => {
    let arr = [...enrichedMembers];
    if (selectedArea) arr = arr.filter(m => m.areaId === selectedArea || m.area === selectedAreaLabel);
    if (search) { const q = search.toLowerCase(); arr = arr.filter(m => m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)); }
    if (perfFilter === 'attention') arr = arr.filter(m => m.score < 60);
    else if (perfFilter === 'highlight') arr = arr.filter(m => m.score >= 80);
    else if (perfFilter === 'managers') arr = arr.filter(m => m.isManager);
    arr.sort((a, b) => b.score - a.score);
    return arr;
  }, [search, perfFilter, enrichedMembers, selectedArea, selectedAreaLabel]);

  const manager = useMemo(() => filtered.find(m => m.isManager), [filtered]);

  const canManageArea = isAppAdmin || (selectedArea ? managedAreaIds.has(selectedArea) : false);

  const handleRemoveMember = async (e: React.MouseEvent, memberId: string, memberName: string) => {
    e.stopPropagation();
    if (!selectedArea) return;
    if (!window.confirm(`Remover ${memberName} do time?`)) return;
    try {
      await japdailyApi.removeAreaMember(selectedArea, memberId);
      toast.success(`${memberName} removido do time.`);
      invalidateCache('team');
      invalidateCache('executive');
      refetchTeam();
    } catch { toast.error('Erro ao remover membro.'); }
  };

  const handleToggleRole = async (e: React.MouseEvent, memberId: string, currentlyManager: boolean) => {
    e.stopPropagation();
    if (!selectedArea) return;
    const newRole = currentlyManager ? 'member' : 'manager';
    try {
      await japdailyApi.updateAreaMemberRole(selectedArea, memberId, newRole);
      toast.success(newRole === 'manager' ? 'Promovido a gerente.' : 'Alterado para membro.');
      invalidateCache('team');
      invalidateCache('executive');
      refetchTeam();
    } catch { toast.error('Erro ao alterar função.'); }
  };

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    return (
      <SectorOverview
        title={canViewPerformance ? 'JapTeam — Times & Desempenho' : 'JapTeam — Times'}
        sectors={sectorRows}
        columns={sectorColumns}
        summaryCards={sectorSummary}
        chartMetric="membros"
        chartLabel="Membros"
        onSelectSector={setSelectedArea}
        showScore={canViewPerformance}
        toolbarRightActions={
          <div className="flex items-center gap-1">
            <button onClick={() => nav('settings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
              <Edit3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Meu perfil</span>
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
          filters={perfFilters} activeFilter={perfFilter} onFilterChange={setPerfFilter}
          onSearchChange={setSearch} searchValue={search} searchPlaceholder="Buscar por nome, função ou e-mail..."
          rightActions={
            <div className="flex items-center gap-1">
              {canViewPerformance && (
                <>
                  <button onClick={() => {
                    if (!selectedArea) { toast.error('Selecione um setor primeiro.'); return; }
                    setAddMemberSearch(''); setAddMemberSelected(new Set()); setAddMemberRoles(new Map()); setShowAddMemberModal(true);
                  }} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Adicionar membro"><Plus className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Adicionar</span></button>
                  <span className="w-px h-5 bg-japhub-gray-medium/20 mx-1" />
                </>
              )}
              <button onClick={() => setViewMode('grid')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'grid' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Grade"><Users className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Grade</span></button>
              <button onClick={() => setViewMode('list')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'list' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Lista"><LayoutList className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Lista</span></button>
              <span className="w-px h-5 bg-japhub-gray-medium/20 mx-1" />
              <button onClick={() => nav('settings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Edit3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Meu perfil</span></button>
            </div>
          }
        />
      }
      metrics={
        selectedArea && canViewAreaPerformance(selectedArea) ? (
          <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
            <MetricCard icon={Users} title="Membros" value={String(filtered.length)} variant="info" caption={`${filtered.filter(m => m.isManager).length} gerente(s)`} layout="compact" className={jappayMetricCardClass} />
            <MetricCard icon={TrendingUp} title="Destaques" value={String(filtered.filter(m => m.score >= 80).length)} variant="success" caption="Score ≥ 80" layout="compact" className={jappayMetricCardClass} onActivate={() => setPerfFilter('highlight')} />
            <MetricCard icon={AlertTriangle} title="Atenção" value={String(filtered.filter(m => m.score < 60).length)} variant="danger" caption="Score < 60" layout="compact" className={jappayMetricCardClass} onActivate={() => setPerfFilter('attention')} />
            <MetricCard icon={BarChart3} title="Score médio" value={String(filtered.length ? Math.round(filtered.reduce((s, m) => s + m.score, 0) / filtered.length) : 0)} variant={filtered.length && Math.round(filtered.reduce((s, m) => s + m.score, 0) / filtered.length) >= 70 ? 'success' : 'warning'} caption={getScoreClassification(filtered.length ? Math.round(filtered.reduce((s, m) => s + m.score, 0) / filtered.length) : 0).text} layout="compact" className={jappayMetricCardClass} />
            <MetricCard icon={CheckCircle2} title="Conclusão" value={`${filtered.length ? Math.round(filtered.reduce((s, m) => s + m.completed, 0) / Math.max(filtered.reduce((s, m) => s + m.totalTasks, 0), 1) * 100) : 0}%`} variant="info" caption="Taxa de entrega" layout="compact" className={jappayMetricCardClass} />
          </section>
        ) : (
          <section className="grid items-stretch gap-3 grid-cols-1 lg:grid-cols-2">
            <MetricCard icon={Users} title="Membros" value={String(filtered.length)} variant="info" caption={`${filtered.filter(m => m.isManager).length} gerente(s)`} layout="compact" className={jappayMetricCardClass} />
            <div className="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3">
              <Lock className="h-4 w-4 text-zinc-400 shrink-0" />
              <p className="text-xs text-zinc-500">Métricas de desempenho visíveis apenas para o gestor deste setor.</p>
            </div>
          </section>
        )
      }
    >
      <h2 className="text-lg font-bold text-zinc-800 mb-1">{selectedAreaLabel}</h2>

      {/* Manager spotlight */}
      {manager && (
        <div onClick={() => setSelectedMember(manager)} className="rounded-2xl bg-zinc-900 text-white p-5 mb-4 cursor-pointer hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-4">
            {manager.picture ? (
              <img src={manager.picture} alt={manager.name} referrerPolicy="no-referrer" className="h-14 w-14 rounded-xl object-cover" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/10 text-xl font-bold">{manager.avatar}</div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-base font-bold truncate">{manager.name}</span>
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-zinc-900 uppercase tracking-wide">Gerente</span>
                {canViewPerformance && <TrendBadge value={manager.weekTrend} />}
              </div>
              <p className="text-sm text-white/70">{manager.role}</p>
            </div>
            {canViewPerformance ? (
              <div className="text-right shrink-0">
                <div className={clsx('w-12 h-12 rounded-full flex items-center justify-center border-2', manager.score >= 80 ? 'border-emerald-400' : manager.score >= 60 ? 'border-amber-400' : 'border-red-400')}>
                  <span className="text-lg font-bold tabular-nums">{manager.score}</span>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Members */}
      {filtered.length === 0 ? <EmptyState icon={Users} message="Nenhum colaborador encontrado." /> : viewMode === 'grid' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.filter(m => !m.isManager || !manager).map(member => {
            const showPerf = canViewAreaPerformance(member.areaId);
            const cls = getScoreClassification(member.score);
            return (
              <div key={member.id} onClick={() => setSelectedMember(member)} className="rounded-2xl bg-white border border-zinc-200 shadow-lg hover:shadow-xl transition-all cursor-pointer overflow-hidden group">
                <div className={clsx('h-1.5', showPerf ? (cls.tone === 'text-success-700' ? 'bg-emerald-500' : cls.tone === 'text-info-700' ? 'bg-blue-500' : cls.tone === 'text-warning-700' ? 'bg-amber-500' : 'bg-red-500') : 'bg-zinc-300')} />
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    {member.picture ? (
                      <img src={member.picture} alt={member.name} referrerPolicy="no-referrer" className="h-12 w-12 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800 text-white text-lg font-bold shrink-0">{member.avatar}</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-zinc-900 truncate">{member.name}</span>
                        {member.isManager && <Shield className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                      </div>
                      <p className="text-xs text-zinc-500 truncate">{member.role}</p>
                      <p className="text-[11px] text-zinc-400 truncate mt-0.5">{member.email}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {showPerf && (
                        <div className="text-right">
                          <span className={clsx('text-lg font-bold tabular-nums', cls.tone)}>{member.score}</span>
                          <div className="mt-0.5"><TrendBadge value={member.weekTrend} /></div>
                        </div>
                      )}
                      {canManageArea && (
                        <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-1">
                          {isAppAdmin && (
                            <button onClick={(e) => handleToggleRole(e, member.id, member.isManager)}
                              className={clsx('p-1 rounded-lg transition-colors', member.isManager ? 'bg-amber-100 text-amber-600 hover:bg-amber-200' : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200')}
                              title={member.isManager ? 'Remover de gerente' : 'Promover a gerente'}>
                              <Shield className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button onClick={(e) => handleRemoveMember(e, member.id, member.name)}
                            className="p-1 rounded-lg bg-zinc-100 text-zinc-400 hover:bg-red-100 hover:text-red-500 transition-colors"
                            title="Remover do time">
                            <UserMinus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {showPerf && (
                    <>
                      <div className="mt-2.5 grid grid-cols-4 gap-1">
                        {[
                          { l: 'Total', v: member.totalTasks, c: 'bg-zinc-100 text-zinc-700' },
                          { l: 'Feitas', v: member.completed, c: 'bg-emerald-50 text-emerald-700' },
                          { l: 'Vencidas', v: member.overdue, c: member.overdue > 0 ? 'bg-red-50 text-red-700' : 'bg-zinc-50 text-zinc-400' },
                          { l: 'Bloq.', v: member.blocked, c: member.blocked > 0 ? 'bg-amber-50 text-amber-700' : 'bg-zinc-50 text-zinc-400' },
                        ].map(st => (
                          <div key={st.l} className={clsx('rounded-lg p-1.5 text-center', st.c)}>
                            <p className="text-sm font-bold tabular-nums">{st.v}</p>
                            <p className="text-[9px] font-medium opacity-70">{st.l}</p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2"><ScoreBar score={member.score} size="sm" /></div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <section className="rounded-2xl bg-white border border-zinc-200 shadow-lg overflow-hidden">
          <div className="divide-y divide-zinc-100">
            {filtered.map(member => {
              const showPerf = canViewAreaPerformance(member.areaId);
              const cls = getScoreClassification(member.score);
              return (
                <div key={member.id} onClick={() => setSelectedMember(member)} className="px-5 py-4 hover:bg-zinc-50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    {member.picture ? (
                      <img src={member.picture} alt={member.name} referrerPolicy="no-referrer" className="h-11 w-11 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-white text-sm font-bold">{member.avatar}</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-bold text-zinc-900 truncate">{member.name}</span>
                        {member.isManager && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">Gerente</span>}
                        {showPerf && <TrendBadge value={member.weekTrend} />}
                      </div>
                      <p className="text-xs text-zinc-500">{member.role}</p>
                    </div>
                    {showPerf ? (
                      <div className="text-right shrink-0 w-16">
                        <span className={clsx('text-xl font-bold tabular-nums', cls.tone)}>{member.score}</span>
                        <ScoreBar score={member.score} size="sm" />
                      </div>
                    ) : (
                      <div className="shrink-0"><Lock className="h-4 w-4 text-zinc-300" /></div>
                    )}
                    {canManageArea && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
                        {isAppAdmin && (
                          <button onClick={(e) => handleToggleRole(e, member.id, member.isManager)}
                            className={clsx('p-1.5 rounded-lg transition-colors', member.isManager ? 'bg-amber-100 text-amber-600 hover:bg-amber-200' : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200')}
                            title={member.isManager ? 'Remover de gerente' : 'Promover a gerente'}>
                            <Shield className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button onClick={(e) => handleRemoveMember(e, member.id, member.name)}
                          className="p-1.5 rounded-lg bg-zinc-100 text-zinc-400 hover:bg-red-100 hover:text-red-500 transition-colors"
                          title="Remover do time">
                          <UserMinus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {selectedMember && <MemberDetailModal member={selectedMember} onClose={() => setSelectedMember(null)} canViewPerformance={canViewAreaPerformance(selectedMember.areaId)} />}

      {showAddMemberModal && selectedArea && (() => {
        const existingIds = new Set(enrichedMembers.filter(m => m.areaId === selectedArea).map(m => m.id));
        const available = (allSystemUsers ?? []).filter(u => !existingIds.has(u.id));
        const q = addMemberSearch.toLowerCase();
        const shown = q ? available.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) : available;

        const toggleUser = (id: string) => {
          setAddMemberSelected(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
          });
        };

        const handleConfirm = async () => {
          if (addMemberSelected.size === 0) return;
          setAddingMembers(true);
          try {
            const allIds = [...addMemberSelected];
            const managerIds = allIds.filter(id => addMemberRoles.get(id) === 'manager');
            const result = await japdailyApi.addAreaMembers(selectedArea, allIds, managerIds.length > 0 ? managerIds : undefined);
            toast.success(`${result.added} membro(s) adicionado(s) ao time!`);
            setShowAddMemberModal(false);
            invalidateCache('team');
            invalidateCache('executive');
            refetchTeam();
          } catch { toast.error('Erro ao adicionar membros.'); }
          finally { setAddingMembers(false); }
        };

        return (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto pb-10" onClick={() => setShowAddMemberModal(false)}>
            <div className="relative w-full max-w-md mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100">
                <h3 className="text-base font-bold text-zinc-800">Adicionar ao time</h3>
                <button onClick={() => setShowAddMemberModal(false)} className="p-1 rounded-lg hover:bg-zinc-100 transition-colors"><X className="h-4 w-4 text-zinc-500" /></button>
              </div>

              <div className="px-5 py-3 border-b border-zinc-100">
                <input
                  type="text" value={addMemberSearch} onChange={e => setAddMemberSearch(e.target.value)}
                  placeholder="Buscar por nome ou e-mail..."
                  className={clsx(DesignTokens.japhub.form.control, 'text-sm')}
                  autoFocus
                />
              </div>

              <div className="max-h-[40vh] overflow-y-auto px-2 py-2">
                {shown.length === 0 ? (
                  <p className="text-center text-sm text-zinc-400 py-6">Nenhum usuário disponível.</p>
                ) : shown.map(user => {
                  const selected = addMemberSelected.has(user.id);
                  const role = addMemberRoles.get(user.id) ?? 'member';
                  return (
                    <div key={user.id} className={clsx('rounded-xl px-3 py-2.5 transition-colors', selected ? 'bg-indigo-50 ring-1 ring-indigo-300' : 'hover:bg-zinc-50')}>
                      <button type="button" onClick={() => toggleUser(user.id)} className="w-full flex items-center gap-3 text-left">
                        <div className={clsx('flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold shrink-0',
                          selected ? 'bg-indigo-600 text-white' : 'bg-zinc-200 text-zinc-600')}>
                          {(user.name ?? '?').charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-zinc-800 truncate">{user.name}</p>
                          <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
                        </div>
                        {selected && <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />}
                      </button>
                      {selected && isAppAdmin && (
                        <div className="flex items-center gap-2 mt-2 ml-12">
                          <button type="button" onClick={() => setAddMemberRoles(prev => { const n = new Map(prev); n.set(user.id, 'member'); return n; })}
                            className={clsx('text-[10px] font-semibold px-2.5 py-1 rounded-full transition-colors', role === 'member' ? 'bg-indigo-600 text-white' : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200')}>
                            Membro
                          </button>
                          <button type="button" onClick={() => setAddMemberRoles(prev => { const n = new Map(prev); n.set(user.id, 'manager'); return n; })}
                            className={clsx('text-[10px] font-semibold px-2.5 py-1 rounded-full transition-colors', role === 'manager' ? 'bg-amber-500 text-white' : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200')}>
                            Gerente
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between px-5 py-3 border-t border-zinc-100">
                <span className="text-xs text-zinc-400">{addMemberSelected.size} selecionado(s)</span>
                <div className="flex gap-2">
                  <button onClick={() => setShowAddMemberModal(false)} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive, 'text-xs')}>Cancelar</button>
                  <button onClick={handleConfirm} disabled={addMemberSelected.size === 0 || addingMembers}
                    className={clsx(DesignTokens.projectTab.pill, 'text-xs bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed')}>
                    {addingMembers ? 'Adicionando...' : 'Adicionar'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 3. MEU DIA (COLABORADOR)
// ---------------------------------------------------------------------------

export function JapDailyMyDayPanel() {
  return (
    <div className="space-y-0">
      <PersonalBoard />
    </div>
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
              <p className="text-sm font-medium text-japhub-gray-dark flex items-center gap-1.5"><Hash className="h-3.5 w-3.5 text-japhub-gray-medium" />{task.area?.label ?? '—'}</p>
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


const TASK_STATUS_FILTER_IDS = ['EM_ANDAMENTO', 'ABERTA', 'BLOQUEADA', 'AGUARDANDO_APROVACAO', 'CONCLUIDA'] as const;

function initialTaskAreaFromSearch(sp: URLSearchParams): string | null {
  const tf = sp.get('taskFilter');
  const ts = sp.get('taskStatus');
  if (tf === 'overdue') return '__all__';
  if (ts && (TASK_STATUS_FILTER_IDS as readonly string[]).includes(ts)) return '__all__';
  return null;
}

function initialTaskStatusFromSearch(sp: URLSearchParams): string {
  if (sp.get('taskFilter') === 'overdue') return 'OVERDUE';
  const ts = sp.get('taskStatus');
  if (ts && (TASK_STATUS_FILTER_IDS as readonly string[]).includes(ts)) return ts;
  return 'ALL';
}

export function JapDailyTasksPanel() {
  const nav = useNav();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>(() => initialTaskStatusFromSearch(searchParams));
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [showNewTask, setShowNewTask] = useState(false);
  const [selectedTask, setSelectedTask] = useState<DailyTaskData | null>(null);
  const [selectedArea, setSelectedArea] = useState<string | null>(() => initialTaskAreaFromSearch(searchParams));
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const { data: areas } = useAreas();
  const { data: execDash } = useExecutiveDashboard();
  const execMetrics = execDash?.metrics;

  useEffect(() => {
    const tf = searchParams.get('taskFilter');
    const ts = searchParams.get('taskStatus');
    if (tf === 'overdue') {
      setSelectedArea('__all__');
      setStatusFilter('OVERDUE');
      return;
    }
    if (ts && (TASK_STATUS_FILTER_IDS as readonly string[]).includes(ts)) {
      setSelectedArea('__all__');
      setStatusFilter(ts);
    }
  }, [searchParams]);

  const params = useMemo(() => {
    const p: Record<string, string> = {};
    if (statusFilter !== 'ALL' && statusFilter !== 'OVERDUE') p.status = statusFilter;
    if (search) p.search = search;
    return p;
  }, [statusFilter, search]);
  const { data: result, loading, reload } = useJapDailyTasks(params);
  const allTasks = result?.data ?? [];

  const tasks = useMemo(() => {
    let arr = allTasks;
    if (selectedArea && selectedArea !== '__all__') arr = arr.filter(t => t.area?.id === selectedArea || t.area?.label === selectedArea);
    if (priorityFilter !== 'ALL') arr = arr.filter(t => t.priority === priorityFilter);
    if (statusFilter === 'OVERDUE') {
      arr = arr.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status));
    }
    return arr;
  }, [allTasks, selectedArea, priorityFilter, statusFilter]);

  const taskSectorRows: SectorRow[] = useMemo(() => {
    if (!execMetrics) return [];
    return execMetrics.map(a => ({
      id: a.areaId,
      label: a.area,
      score: a.score,
      metrics: {
        total: a.totalTasks,
        inProgress: allTasks.filter(t => (t.area?.id === a.areaId || t.area?.label === a.area) && t.status === 'EM_ANDAMENTO').length,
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
    { id: 'OVERDUE', label: 'Vencidas' },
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

  async function handleDuplicateTask(task: DailyTaskData) {
    try {
      await japdailyApi.createTask({
        title: `${task.title} (cópia)`,
        areaId: task.areaId,
        priority: task.priority as any,
        complexity: task.complexity as any,
        dueDate: task.dueDate || undefined,
      });
      toast.success('Tarefa duplicada!');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao duplicar tarefa.');
    }
  }

  const selectedAreaLabel = useMemo(() => {
    if (selectedArea === '__all__') return 'Todas as áreas';
    return taskSectorRows.find(s => s.id === selectedArea)?.label ?? '';
  }, [taskSectorRows, selectedArea]);

  function goTasksOverview() {
    setSelectedArea(null);
    setSearchParams({ section: 'tasks' }, { replace: true });
  }

  function handleSelectSector(id: string) {
    setSelectedArea(id);
    setSearchParams({ section: 'tasks' }, { replace: true });
  }

  const [memberFilter, setMemberFilter] = useState<string>('all');

  const teamMembers = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number; completed: number; overdue: number }>();
    tasks.forEach(t => {
      const key = t.assignedTo?.id ?? '__none__';
      const name = t.assignedTo?.name ?? 'Sem responsável';
      if (!map.has(key)) map.set(key, { id: key, name, count: 0, completed: 0, overdue: 0 });
      const m = map.get(key)!;
      m.count++;
      if (t.status === 'CONCLUIDA') m.completed++;
      if (t.dueDate && new Date(t.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status)) m.overdue++;
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    if (memberFilter === 'all') return tasks;
    if (memberFilter === '__none__') return tasks.filter(t => !t.assignedTo);
    return tasks.filter(t => t.assignedTo?.id === memberFilter);
  }, [tasks, memberFilter]);

  const sectorMetrics = useMemo(() => ({
    total: tasks.length,
    inProgress: tasks.filter(t => t.status === 'EM_ANDAMENTO').length,
    completed: tasks.filter(t => t.status === 'CONCLUIDA').length,
    overdue: tasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length,
    blocked: tasks.filter(t => t.status === 'BLOQUEADA').length,
    members: teamMembers.length,
  }), [tasks, teamMembers]);

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    const totalT = allTasks.length;
    const inProg = allTasks.filter(t => t.status === 'EM_ANDAMENTO').length;
    const compT = allTasks.filter(t => t.status === 'CONCLUIDA').length;
    const overdueT = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && !['CONCLUIDA', 'CANCELADA'].includes(t.status)).length;
    const blockedT = allTasks.filter(t => t.status === 'BLOQUEADA').length;
    return (
      <SectorOverview
        title="JapTask — Tarefas por Setor"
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
        onSelectSector={handleSelectSector}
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
          searchPlaceholder={`Buscar em ${selectedAreaLabel}...`}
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
          <MetricCard icon={Users} title="Membros" value={String(sectorMetrics.members)} variant="info" caption={`${sectorMetrics.total} tarefas no setor`} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={Play} title="Em andamento" value={String(sectorMetrics.inProgress)} variant="info" caption="Sendo executadas" layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('EM_ANDAMENTO')} />
          <MetricCard icon={CheckCircle2} title="Concluídas" value={String(sectorMetrics.completed)} variant="success" caption={`${Math.round((sectorMetrics.completed / Math.max(sectorMetrics.total, 1)) * 100)}% do total`} layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('CONCLUIDA')} />
          <MetricCard icon={AlertCircle} title="Vencidas" value={String(sectorMetrics.overdue)} variant="warning" caption={sectorMetrics.overdue > 0 ? 'Fora do prazo' : 'Tudo no prazo'} layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('OVERDUE')} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(sectorMetrics.blocked)} variant="danger" caption={sectorMetrics.blocked > 0 ? 'Com impedimento' : 'Sem bloqueios'} layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('BLOQUEADA')} />
        </section>
      }
    >
      <SectorBackButton label="visão por setores" onClick={goTasksOverview} />
      <h2 className="text-lg font-bold text-japhub-gray-dark mb-1">{selectedAreaLabel}</h2>
      <p className={clsx(DesignTokens.typography.bodySmall, 'mb-4')}>{sectorMetrics.members} membro(s) · {sectorMetrics.total} tarefa(s) · Visão integrada do time</p>

      {/* Team members bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-3">
        <button onClick={() => setMemberFilter('all')} className={clsx('shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors border', memberFilter === 'all' ? 'bg-japhub-gray-dark text-white border-japhub-gray-dark' : 'bg-white text-japhub-gray-dark border-japhub-gray-medium/20 hover:border-japhub-gray-medium/40')}>
          <Users className="h-3.5 w-3.5" /> Todos ({tasks.length})
        </button>
        {teamMembers.map(tm => (
          <button key={tm.id} onClick={() => setMemberFilter(tm.id)} className={clsx('shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors border', memberFilter === tm.id ? 'bg-japhub-gray-dark text-white border-japhub-gray-dark' : 'bg-white text-japhub-gray-dark border-japhub-gray-medium/20 hover:border-japhub-gray-medium/40')}>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-japhub-gray-dark text-[9px] font-bold text-white shrink-0">{tm.name[0]}</span>
            {tm.name.split(' ')[0]}
            <span className="text-[10px] opacity-60">{tm.count}</span>
            {tm.overdue > 0 && <span className="flex h-4 w-4 items-center justify-center rounded-full bg-error-500 text-[9px] font-bold text-white">{tm.overdue}</span>}
          </button>
        ))}
      </div>

      {showFilters && (
        <div className="flex items-center gap-3 flex-wrap rounded-lg border border-japhub-gray-medium/15 bg-japhub-gray-light/40 px-4 py-3 animate-fade-in mb-3">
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
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 border-l-4 border-l-japhub-gray-dark animate-fade-in mb-3')}>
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
          tasks={filteredTasks}
          onStatusChange={async (taskId, newStatus) => { await handleStatusChange(taskId, newStatus); }}
          onOpenDetail={task => setSelectedTask(task)}
          onAddTask={() => setShowNewTask(true)}
          onDuplicateTask={handleDuplicateTask}
        />
      ) : (
        <>
          {filteredTasks.length === 0 ? <EmptyState icon={ListChecks} message={memberFilter !== 'all' ? 'Nenhuma tarefa para este membro.' : 'Nenhuma tarefa encontrada.'} /> : (
        <div className="space-y-2">
              {filteredTasks.map(task => {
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
                          <span className={clsx(DesignTokens.typography.bodySmall, 'flex items-center gap-1')}>
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-japhub-gray-dark text-[8px] font-bold text-white">{(task.assignedTo?.name ?? '?')[0]}</span>
                            {task.assignedTo?.name ?? 'Sem responsável'}
                          </span>
                          <span className={clsx('flex items-center gap-1 text-xs', isOverdue ? 'text-error-600 font-medium' : noPrazo ? 'text-warning-600' : 'text-japhub-gray-medium')}><CalendarClock className="h-3 w-3" />{noPrazo ? 'Sem prazo' : new Date(task.dueDate!).toLocaleDateString('pt-BR')}</span>
                          <span className={clsx('rounded-md px-1.5 py-0.5 text-xs font-medium', pCfg.color, pCfg.bg)}>{pCfg.label}</span>
                      <span className={clsx('text-xs', cCfg.color)}>{cCfg.label}</span>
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
                </div>
              </div>
            );
          })}
        </div>
          )}
        </>
      )}

      {selectedTask && <TaskDetailModal task={selectedTask} onClose={() => setSelectedTask(null)} onStatusChange={handleStatusChange} onDelete={handleDeleteTask} />}
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 5. JAPMEETING
// ---------------------------------------------------------------------------

const MEETING_SC: Record<string, { bg: string; text: string; dot: string }> = {
  AGENDADA:      { bg: 'bg-info-50',    text: 'text-info-700',    dot: 'bg-info-500' },
  EM_ANDAMENTO:  { bg: 'bg-warning-50', text: 'text-warning-700', dot: 'bg-warning-500' },
  CONCLUIDA:     { bg: 'bg-success-50', text: 'text-success-700', dot: 'bg-success-500' },
  CANCELADA:     { bg: 'bg-neutral-50', text: 'text-neutral-500', dot: 'bg-neutral-400' },
};
const MEETING_SL: Record<string, string> = { AGENDADA: 'Agendada', EM_ANDAMENTO: 'Em andamento', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada' };

function formatMeetingDate(d: string) {
  const date = new Date(d);
  const today = new Date();
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  if (date.toDateString() === today.toDateString()) return 'Hoje';
  if (date.toDateString() === tomorrow.toDateString()) return 'Amanhã';
  return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
}

function parseMeetingAttachmentLines(text: string): MeetingAttachmentItem[] {
  if (!text.trim()) return [];
  return text
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(line => {
      const pipe = line.indexOf('|');
      if (pipe > 0) {
        const label = line.slice(0, pipe).trim();
        const url = line.slice(pipe + 1).trim();
        return { label: label || 'Link', url };
      }
      return { label: 'Link', url: line };
    })
    .filter(a => /^https?:\/\//i.test(a.url));
}

export function JapDailyMeetingsPanel() {
  const nav = useNav();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const { data: areas } = useAreas();
  const [newMeeting, setNewMeeting] = useState({
    title: '',
    areaId: '',
    date: '',
    time: '',
    duration: '30min',
    participantIds: [] as string[],
    meetingLink: '',
    attachmentLines: '',
  });
  const { users: allUsers } = useUsers();
  const [participantSearch, setParticipantSearch] = useState('');

  const meetingParams = useMemo(() => {
    const p: Record<string, string> = {};
    if (statusFilter !== 'all') p.status = statusFilter.toUpperCase();
    if (search) p.search = search;
    return p;
  }, [statusFilter, search]);

  const { data: meetings, loading, reload } = useJapDailyMeetings(meetingParams);
  const allMeetings = meetings ?? [];

  const stats = useMemo(() => {
    const total = allMeetings.length;
    const agendadas = allMeetings.filter(m => m.status === 'AGENDADA').length;
    const concluidas = allMeetings.filter(m => m.status === 'CONCLUIDA').length;
    const emAndamento = allMeetings.filter(m => m.status === 'EM_ANDAMENTO').length;
    const atas = allMeetings.filter(m => m.ataContent).length;
    const tarefas = allMeetings.reduce((s, m) => s + (m.tasks?.length ?? 0), 0);
    const participantesUnicos = new Set(allMeetings.flatMap(m => (m.participants ?? []).map(p => p.userId))).size;
    return { total, agendadas, concluidas, emAndamento, atas, tarefas, participantesUnicos };
  }, [allMeetings]);

  const sectorRows: SectorRow[] = useMemo(() => {
    const byArea = new Map<string, { id: string; label: string; total: number; agendadas: number; concluidas: number; atas: number }>();
    for (const m of allMeetings) {
      const key = m.area?.id ?? 'unknown';
      const label = m.area?.label ?? 'Sem setor';
      if (!byArea.has(key)) byArea.set(key, { id: key, label, total: 0, agendadas: 0, concluidas: 0, atas: 0 });
      const r = byArea.get(key)!;
      r.total++;
      if (m.status === 'AGENDADA' || m.status === 'EM_ANDAMENTO') r.agendadas++;
      if (m.status === 'CONCLUIDA') r.concluidas++;
      if (m.ataContent) r.atas++;
    }
    return Array.from(byArea.values()).map(r => ({
      id: r.id, label: r.label,
      metrics: { total: r.total, agendadas: r.agendadas, concluidas: r.concluidas, atas: r.atas },
    }));
  }, [allMeetings]);

  async function handleCreateMeeting() {
    if (!newMeeting.title || !newMeeting.areaId || !newMeeting.date || !newMeeting.time) return;
    try {
      const attachmentsJson = parseMeetingAttachmentLines(newMeeting.attachmentLines);
      await japdailyApi.createMeeting({
        title: newMeeting.title,
        areaId: newMeeting.areaId,
        date: newMeeting.date,
        time: newMeeting.time,
        duration: newMeeting.duration,
        participantIds: newMeeting.participantIds,
        meetingLink: newMeeting.meetingLink.trim() || undefined,
        attachmentsJson: attachmentsJson.length ? attachmentsJson : undefined,
      });
      toast.success('Reunião criada!');
      setNewMeeting({
        title: '',
        areaId: '',
        date: '',
        time: '',
        duration: '30min',
        participantIds: [],
        meetingLink: '',
        attachmentLines: '',
      });
      setShowNewMeeting(false);
      reload();
    } catch (err: any) { toast.error(err?.response?.data?.message || 'Erro ao criar reunião.'); }
  }

  async function handleStatusChange(id: string, status: string) {
    try { await japdailyApi.updateMeeting(id, { status }); toast.success('Status atualizado!'); reload(); }
    catch (err: any) { toast.error(err?.response?.data?.message || 'Erro ao atualizar status.'); }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Excluir esta reunião?')) return;
    try { await japdailyApi.deleteMeeting(id); toast.success('Reunião excluída.'); reload(); }
    catch (err: any) { toast.error('Erro ao excluir.'); }
  }

  const filteredSearchUsers = allUsers.filter(u =>
    !newMeeting.participantIds.includes(u.id) &&
    (u.name.toLowerCase().includes(participantSearch.toLowerCase()) || u.email.toLowerCase().includes(participantSearch.toLowerCase()))
  );

  const visibleMeetings = useMemo(() => {
    if (!selectedArea) return allMeetings;
    return allMeetings.filter(m => m.area?.id === selectedArea);
  }, [allMeetings, selectedArea]);

  const selectedAreaLabel = sectorRows.find(s => s.id === selectedArea)?.label ?? '';

  const filters = useMemo(() => [
    { id: 'all', label: `Todas ${visibleMeetings.length}`, icon: Mic },
    { id: 'agendada', label: 'Agendadas', icon: CalendarClock },
    { id: 'em_andamento', label: 'Em andamento', icon: Activity },
    { id: 'concluida', label: 'Concluídas', icon: CheckCircle2 },
  ], [visibleMeetings]);

  const filteredMeetings = useMemo(() => {
    if (statusFilter === 'all') return visibleMeetings;
    return visibleMeetings.filter(m => m.status === statusFilter.toUpperCase());
  }, [visibleMeetings, statusFilter]);

  const upcoming = filteredMeetings.filter(m => m.status === 'AGENDADA' || m.status === 'EM_ANDAMENTO');
  const past = filteredMeetings.filter(m => m.status === 'CONCLUIDA' || m.status === 'CANCELADA');

  const areaStats = useMemo(() => {
    const total = visibleMeetings.length;
    const prox = visibleMeetings.filter(m => m.status === 'AGENDADA' || m.status === 'EM_ANDAMENTO').length;
    const done = visibleMeetings.filter(m => m.status === 'CONCLUIDA').length;
    const atas = visibleMeetings.filter(m => m.ataContent).length;
    return { total, prox, done, atas };
  }, [visibleMeetings]);

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    return (
      <div className="space-y-4">
        {showNewMeeting && (
          <NewMeetingForm
            areas={areas ?? []}
            newMeeting={newMeeting}
            setNewMeeting={setNewMeeting}
            participantSearch={participantSearch}
            setParticipantSearch={setParticipantSearch}
            filteredSearchUsers={filteredSearchUsers}
            allUsers={allUsers}
            onClose={() => setShowNewMeeting(false)}
            onCreate={handleCreateMeeting}
          />
        )}
        <SectorOverview
          title="JapMeeting — Reuniões por setor"
          sectors={sectorRows}
          columns={[
            { key: 'total', label: 'Total', color: 'text-japhub-black', bg: 'bg-japhub-gray-light', barColor: 'bg-info-500' },
            { key: 'agendadas', label: 'Próximas', color: 'text-info-700', bg: 'bg-info-50', barColor: 'bg-info-400' },
            { key: 'concluidas', label: 'Concluídas', color: 'text-success-700', bg: 'bg-success-50', barColor: 'bg-success-500' },
            { key: 'atas', label: 'Com ata', color: 'text-warning-700', bg: 'bg-warning-50', barColor: 'bg-warning-500' },
          ]}
          summaryCards={[
            { icon: Mic, title: 'Total reuniões', value: String(stats.total), variant: 'info', caption: 'Registradas no sistema' },
            { icon: CalendarClock, title: 'Próximas', value: String(stats.agendadas + stats.emAndamento), variant: 'info', caption: 'Agendadas ou em andamento' },
            { icon: CheckCircle2, title: 'Concluídas', value: String(stats.concluidas), variant: 'success', caption: 'Finalizadas' },
            { icon: ClipboardList, title: 'Atas geradas', value: String(stats.atas), variant: 'warning', caption: `${stats.tarefas} tarefa(s) extraída(s)` },
            { icon: Users, title: 'Participantes', value: String(stats.participantesUnicos), variant: 'info', caption: 'Pessoas únicas' },
          ]}
          chartMetric="total"
          chartLabel="Reuniões"
          onSelectSector={setSelectedArea}
          toolbarRightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => setShowNewMeeting(true)} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <Plus className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Nova Reunião</span>
              </button>
              <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <BarChart3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Dashboard</span>
              </button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={filters}
          activeFilter={statusFilter}
          onFilterChange={setStatusFilter}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar reunião..."
          showPrimaryAction
          primaryActionLabel="Nova Reunião"
          onPrimaryAction={() => setShowNewMeeting(v => !v)}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <BarChart3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Dashboard</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard icon={Mic} title="Total" value={String(areaStats.total)} variant="info" caption="Reuniões do setor" layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('all')} />
          <MetricCard icon={CalendarClock} title="Próximas" value={String(areaStats.prox)} variant="info" caption="Agendadas ou em andamento" layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('agendada')} />
          <MetricCard icon={CheckCircle2} title="Concluídas" value={String(areaStats.done)} variant="success" caption="Finalizadas" layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('concluida')} />
          <MetricCard icon={ClipboardList} title="Com ata" value={String(areaStats.atas)} variant="warning" caption="Atas geradas" layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      <SectorBackButton label="visão por setores" onClick={() => { setSelectedArea(null); setStatusFilter('all'); }} />
      <h2 className="text-lg font-bold text-japhub-gray-dark mb-3">{selectedAreaLabel}</h2>

      {showNewMeeting && (
        <div className="mb-4">
          <NewMeetingForm
            areas={areas ?? []}
            newMeeting={newMeeting}
            setNewMeeting={setNewMeeting}
            participantSearch={participantSearch}
            setParticipantSearch={setParticipantSearch}
            filteredSearchUsers={filteredSearchUsers}
            allUsers={allUsers}
            onClose={() => setShowNewMeeting(false)}
            onCreate={handleCreateMeeting}
          />
        </div>
      )}

      {/* Meeting List */}
      {filteredMeetings.length === 0 ? (
        <EmptyState icon={Mic} message="Nenhuma reunião encontrada neste setor." />
      ) : (
        <div className="space-y-4">
      {upcoming.length > 0 && (
            <div>
              <SectionLabel>Próximas & Em andamento ({upcoming.length})</SectionLabel>
              <div className="mt-2 space-y-2">
                {upcoming.map(m => <MeetingCard key={m.id} m={m} isExpanded={expanded === m.id} onToggle={() => setExpanded(expanded === m.id ? null : m.id)} onStatusChange={handleStatusChange} onDelete={handleDelete} />)}
              </div>
            </div>
          )}
          {past.length > 0 && (
            <div>
              <SectionLabel>Histórico ({past.length})</SectionLabel>
              <div className="mt-2 space-y-2">
                {past.map(m => <MeetingCard key={m.id} m={m} isExpanded={expanded === m.id} onToggle={() => setExpanded(expanded === m.id ? null : m.id)} onStatusChange={handleStatusChange} onDelete={handleDelete} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </JappayPageScaffold>
  );
}

function MeetingCard({ m, isExpanded, onToggle, onStatusChange, onDelete }: { m: any; isExpanded: boolean; onToggle: () => void; onStatusChange: (id: string, s: string) => void; onDelete: (id: string) => void }) {
  const sc = MEETING_SC[m.status] ?? MEETING_SC.AGENDADA;
  return (
    <div className={clsx(DesignTokens.japhub.card.baseBordered, 'overflow-hidden')}>
      <button type="button" onClick={onToggle} className="w-full text-left p-4 hover:bg-japhub-gray-light/30 transition-colors">
        <div className="flex items-start gap-3">
          <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', sc.bg)}>
            {m.status === 'EM_ANDAMENTO' ? <Activity className={clsx('h-4 w-4', sc.text)} strokeWidth={1.8} /> : <Mic className={clsx('h-4 w-4', sc.text)} strokeWidth={1.8} />}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black mb-0.5')}>{m.title}</h4>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={DesignTokens.typography.bodySmall}>{formatMeetingDate(m.date)} · {m.time} · {m.duration}</span>
              <span className="rounded bg-japhub-gray-light px-1.5 py-0.5 text-[10px] font-medium text-japhub-gray-dark">{m.area?.label ?? '—'}</span>
              {m.meetingLink && <span className="inline-flex items-center gap-0.5 rounded bg-info-50 px-1.5 py-0.5 text-[10px] font-medium text-info-700"><Link2 className="h-3 w-3" />Link</span>}
              {m.ataContent && <span className="rounded bg-success-50 px-1.5 py-0.5 text-[10px] font-medium text-success-700">Ata</span>}
              {(m.tasks?.length ?? 0) > 0 && <span className="rounded bg-info-50 px-1.5 py-0.5 text-[10px] font-medium text-info-700">{m.tasks.length} tarefa(s)</span>}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', sc.text, sc.bg)}>
              <span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', sc.dot)} />
              {MEETING_SL[m.status] ?? m.status}
            </span>
            <div className="flex -space-x-1.5">
              {(m.participants ?? []).slice(0, 3).map((p: any) => (
                <div key={p.userId} className="h-6 w-6 rounded-full bg-japhub-gray-dark text-white text-[9px] font-bold flex items-center justify-center border-2 border-white" title={p.user?.name}>{p.user?.name?.charAt(0) ?? '?'}</div>
              ))}
              {(m.participants?.length ?? 0) > 3 && <div className="h-6 w-6 rounded-full bg-japhub-gray-light text-japhub-gray-medium text-[9px] font-bold flex items-center justify-center border-2 border-white">+{(m.participants?.length ?? 0) - 3}</div>}
            </div>
            {isExpanded ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}
          </div>
                </div>
              </button>
      {isExpanded && <MeetingDetailExpanded meeting={m} statusColors={MEETING_SC} onStatusChange={onStatusChange} onDelete={onDelete} />}
                  </div>
  );
}

function MeetingDetailExpanded({ meeting: m, statusColors, onStatusChange, onDelete }: {
  meeting: any;
  statusColors: Record<string, { bg: string; text: string; dot: string }>;
  onStatusChange: (id: string, status: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="border-t border-japhub-gray-medium/10 bg-japhub-gray-light/30 px-5 py-4 space-y-4">
      {(m.meetingLink || (m.attachmentsJson && m.attachmentsJson.length > 0)) && (
        <div className="rounded-lg border border-japhub-gray-medium/15 bg-white p-3 space-y-2">
          {m.meetingLink && (
            <a
              href={m.meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-info-700 hover:underline"
            >
              <Link2 className="h-4 w-4 shrink-0" />
              Abrir link da reunião (Meet, Teams…)
              <ExternalLink className="h-3.5 w-3.5 opacity-70" />
            </a>
          )}
          {m.attachmentsJson && m.attachmentsJson.length > 0 && (
            <div>
              <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium !text-[11px] mb-1.5')}>Materiais e anexos (URLs)</p>
              <ul className="space-y-1">
                {m.attachmentsJson.map((item: MeetingAttachmentItem, i: number) => (
                  <li key={`${item.url}-${i}`}>
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-japhub-gray-dark hover:text-info-700">
                      <Paperclip className="h-3 w-3 shrink-0 text-japhub-gray-medium" />
                      <span className="font-medium">{item.label}</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      {/* Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Gravação', done: !!m.recordingUrl, icon: Mic },
          { label: 'Transcrição', done: !!m.transcriptionText, icon: FileText },
          { label: 'Ata', done: !!m.ataContent, icon: ClipboardList },
          { label: 'Tarefas', done: (m.tasks?.length ?? 0) > 0, icon: ListChecks, extra: m.tasks?.length },
        ].map(o => (
          <div key={o.label} className={clsx('rounded-lg border p-2.5 flex items-center gap-2', o.done ? 'border-success-200 bg-success-50' : 'border-japhub-gray-medium/15 bg-white')}>
            <div className={clsx('h-7 w-7 rounded-lg flex items-center justify-center', o.done ? 'bg-success-100' : 'bg-japhub-gray-light')}>
              {o.done ? <CheckCircle2 className="h-3.5 w-3.5 text-success-600" /> : <o.icon className="h-3.5 w-3.5 text-japhub-gray-medium" />}
            </div>
            <div>
              <p className={clsx('text-xs font-semibold', o.done ? 'text-success-700' : 'text-japhub-gray-medium')}>{o.label}</p>
              {o.extra && <p className="text-[10px] text-success-600 font-medium">{o.extra} gerada(s)</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Participants */}
      <div>
        <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium !text-[11px] mb-2')}>Participantes ({m.participants?.length ?? 0})</p>
        <div className="flex flex-wrap gap-1.5">
          {(m.participants ?? []).map((p: any) => (
            <span key={p.userId} className="inline-flex items-center gap-1.5 rounded-md bg-white border border-japhub-gray-medium/15 px-2 py-1 text-xs font-medium text-japhub-gray-dark">
              <div className="h-4 w-4 rounded-full bg-japhub-gray-dark text-white text-[8px] font-bold flex items-center justify-center">{p.user.name.charAt(0)}</div>
              {p.user.name}
            </span>
          ))}
        </div>
      </div>

      {/* Ata preview */}
      {m.ataContent && (
        <div className="rounded-lg border border-success-200 bg-success-50 p-3">
          <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-success-700 !text-[11px] mb-1')}>Ata da Reunião</p>
          <p className="text-xs text-success-800 whitespace-pre-wrap line-clamp-4">{m.ataContent}</p>
                </div>
              )}

      {/* Tasks */}
      {m.tasks?.length > 0 && (
        <div>
          <p className={clsx(DesignTokens.typography.sectionSubtitle, '!text-japhub-gray-medium !text-[11px] mb-2')}>Tarefas Geradas</p>
          <div className="space-y-1">
            {m.tasks.map((t: any) => (
              <div key={t.taskId} className="flex items-center gap-2 rounded-lg bg-white border border-japhub-gray-medium/10 px-3 py-1.5">
                <CheckCircle2 className="h-3 w-3 text-japhub-gray-medium shrink-0" />
                <span className="text-xs text-japhub-gray-dark truncate">{t.task.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-2 border-t border-japhub-gray-medium/15">
        {m.status === 'AGENDADA' && (
          <button onClick={(e) => { e.stopPropagation(); onStatusChange(m.id, 'EM_ANDAMENTO'); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-warning-700 bg-warning-50 rounded-lg hover:bg-warning-100 transition border border-warning-200">
            <Play className="h-3 w-3" /> Iniciar
          </button>
        )}
        {(m.status === 'AGENDADA' || m.status === 'EM_ANDAMENTO') && (
          <button onClick={(e) => { e.stopPropagation(); onStatusChange(m.id, 'CONCLUIDA'); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-success-700 bg-success-50 rounded-lg hover:bg-success-100 transition border border-success-200">
            <CheckCircle2 className="h-3 w-3" /> Concluir
          </button>
        )}
        {m.status === 'AGENDADA' && (
          <button onClick={(e) => { e.stopPropagation(); onStatusChange(m.id, 'CANCELADA'); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-japhub-gray-medium bg-japhub-gray-light rounded-lg hover:bg-neutral-200 transition border border-japhub-gray-medium/20">
            <XCircle className="h-3 w-3" /> Cancelar
          </button>
        )}
        <div className="flex-1" />
        <button onClick={(e) => { e.stopPropagation(); onDelete(m.id); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-error-500 hover:bg-error-50 rounded-lg transition">
          <Trash2 className="h-3 w-3" /> Excluir
        </button>
      </div>
    </div>
  );
}

function NewMeetingForm({ areas, newMeeting, setNewMeeting, participantSearch, setParticipantSearch, filteredSearchUsers, allUsers, onClose, onCreate }: {
  areas: { id: string; label: string }[];
  newMeeting: {
    title: string;
    areaId: string;
    date: string;
    time: string;
    duration: string;
    participantIds: string[];
    meetingLink: string;
    attachmentLines: string;
  };
  setNewMeeting: React.Dispatch<React.SetStateAction<{
    title: string;
    areaId: string;
    date: string;
    time: string;
    duration: string;
    participantIds: string[];
    meetingLink: string;
    attachmentLines: string;
  }>>;
  participantSearch: string;
  setParticipantSearch: (v: string) => void;
  filteredSearchUsers: { id: string; name: string; email: string }[];
  allUsers: { id: string; name: string; email: string }[];
  onClose: () => void;
  onCreate: () => void;
}) {
  const canSubmit = Boolean(newMeeting.title && newMeeting.areaId && newMeeting.date && newMeeting.time);
  return (
    <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5')}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-japhub-gray-dark">Agendar Nova Reunião</h3>
        <button onClick={onClose} className="text-japhub-gray-medium hover:text-japhub-gray-dark"><X className="h-4 w-4" /></button>
        </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Título *</label>
          <input type="text" value={newMeeting.title} onChange={e => setNewMeeting(p => ({ ...p, title: e.target.value }))} placeholder="Ex: Sprint Planning Q2" className={DesignTokens.form.controlSm} />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Link da reunião (opcional)</label>
          <input
            type="url"
            value={newMeeting.meetingLink}
            onChange={e => setNewMeeting(p => ({ ...p, meetingLink: e.target.value }))}
            placeholder="https://meet.google.com/… ou Teams, Zoom…"
            className={DesignTokens.form.controlSm}
          />
          <p className="text-[11px] text-japhub-gray-medium mt-1">Enquanto não houver integração com Meet, use o link manual para os participantes entrarem.</p>
        </div>
        <div>
          <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Setor *</label>
          <select value={newMeeting.areaId} onChange={e => setNewMeeting(p => ({ ...p, areaId: e.target.value }))} className={DesignTokens.form.controlSm}>
            <option value="">Selecione...</option>
            {areas.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Data *</label>
          <input type="date" value={newMeeting.date} onChange={e => setNewMeeting(p => ({ ...p, date: e.target.value }))} className={DesignTokens.form.controlSm} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Hora *</label>
            <input type="time" value={newMeeting.time} onChange={e => setNewMeeting(p => ({ ...p, time: e.target.value }))} className={DesignTokens.form.controlSm} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Duração</label>
            <select value={newMeeting.duration} onChange={e => setNewMeeting(p => ({ ...p, duration: e.target.value }))} className={DesignTokens.form.controlSm}>
              {['15min', '30min', '45min', '1h', '1h30', '2h'].map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Participantes</label>
          {newMeeting.participantIds.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {newMeeting.participantIds.map(pid => {
                const u = allUsers.find(u => u.id === pid);
                return (
                  <span key={pid} className="inline-flex items-center gap-1 rounded-md bg-japhub-gray-light px-2 py-0.5 text-xs font-medium text-japhub-gray-dark">
                    {u?.name ?? pid}
                    <button onClick={() => setNewMeeting(p => ({ ...p, participantIds: p.participantIds.filter(i => i !== pid) }))} className="text-japhub-gray-medium hover:text-japhub-gray-dark"><X className="h-3 w-3" /></button>
                  </span>
                );
              })}
            </div>
          )}
          <input value={participantSearch} onChange={e => setParticipantSearch(e.target.value)} placeholder="Buscar pessoa..." className={clsx(DesignTokens.form.controlSm, 'mb-1')} />
          {participantSearch && (
            <div className="max-h-32 overflow-y-auto space-y-0.5">
              {filteredSearchUsers.slice(0, 8).map(u => (
                <label key={u.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-japhub-gray-light/50 cursor-pointer text-sm" onClick={() => { setNewMeeting(p => ({ ...p, participantIds: [...p.participantIds, u.id] })); setParticipantSearch(''); }}>
                  <div className="h-5 w-5 rounded-full bg-japhub-gray-dark text-white text-[9px] font-bold flex items-center justify-center">{u.name.charAt(0)}</div>
                  {u.name} <span className="text-japhub-gray-medium text-xs">({u.email})</span>
                </label>
              ))}
            </div>
          )}
          <p className="text-[11px] text-japhub-gray-medium mt-2">Os participantes recebem o evento no Google Calendar (com delegação de domínio configurada).</p>
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <label className="block text-xs font-semibold text-japhub-gray-medium mb-1">Materiais (URLs, opcional)</label>
          <textarea
            value={newMeeting.attachmentLines}
            onChange={e => setNewMeeting(p => ({ ...p, attachmentLines: e.target.value }))}
            placeholder={'Uma URL por linha. Ex.: https://docs.google.com/…\nAta da reunião|https://…\nNotas Gemini|https://…'}
            rows={4}
            className={clsx(DesignTokens.form.controlSm, 'min-h-[88px] font-mono text-xs')}
          />
          <p className="text-[11px] text-japhub-gray-medium mt-1">Ata, anotações (Gemini), gravação, etc. Use <span className="font-medium">rótulo|url</span> por linha ou só a URL.</p>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-4">
        <button onClick={onClose} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>Cancelar</button>
        <button onClick={onCreate} disabled={!canSubmit} className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}>Agendar Reunião</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. ALERTAS
// ---------------------------------------------------------------------------

export function JapDailyAlertsPanel() {
  const nav = useNav();
  const currentUser = getUser();
  const userIsAdmin = currentUser?.role === 'admin';
  const [activeTab, setActiveTab] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const alertParams = useMemo(() => {
    const p: Record<string, string> = {};
    if (filterSeverity !== 'all') p.severity = filterSeverity.toUpperCase();
    if (search) p.search = search;
    if (activeTab === 'created-by-me') p.scope = 'created-by-me';
    else if (activeTab === 'assigned-to-me') p.scope = 'assigned-to-me';
    else if (activeTab === 'my-area') p.scope = 'my-area';
    else if (activeTab === 'my-team') p.scope = 'my-team';
    return p;
  }, [filterSeverity, search, activeTab]);

  const { data: alerts, loading, reload } = useJapDailyAlerts(alertParams);
  const { data: areas } = useAreas();

  const grouped = useMemo(() => ({
    active: (alerts ?? []).filter(a => a.status === 'ATIVO'),
    silenced: (alerts ?? []).filter(a => a.status === 'SILENCIADO'),
    resolved: (alerts ?? []).filter(a => a.status === 'RESOLVIDO'),
  }), [alerts]);

  async function handleSilence(alertId: string) {
    try { await japdailyApi.silenceAlert(alertId); toast.success('Alerta silenciado.'); reload(); }
    catch (err: any) { toast.error(err?.response?.data?.message || 'Erro ao silenciar alerta.'); }
  }

  async function handleResolve(alertId: string) {
    try { await japdailyApi.resolveAlert(alertId); toast.success('Alerta resolvido.'); reload(); }
    catch (err: any) { toast.error(err?.response?.data?.message || 'Erro ao resolver alerta.'); }
  }

  async function handleDeleteAlert(alertId: string) {
    if (!window.confirm('Tem certeza que deseja excluir este alerta permanentemente?')) return;
    try { await japdailyApi.deleteAlert(alertId); toast.success('Alerta excluído.'); reload(); }
    catch (err: any) { toast.error(err?.response?.data?.message || 'Erro ao excluir alerta.'); }
  }

  function formatAlertTime(ts: string) { const d = Date.now() - new Date(ts).getTime(); const m = Math.floor(d / 60000); if (m < 60) return `${m}min`; const h = Math.floor(m / 60); if (h < 24) return `${h}h`; return `${Math.floor(h / 24)}d`; }

  const tabs = [
    { id: 'all', label: 'Todos', icon: Bell },
    { id: 'created-by-me', label: 'Criados por mim', icon: Edit3 },
    { id: 'assigned-to-me', label: 'Atribuídos a mim', icon: Users },
    { id: 'my-area', label: 'Por setor', icon: BarChart3 },
    { id: 'my-team', label: 'Por time', icon: Activity },
  ];

  const severityFilters = useMemo(() => [
    { id: 'all', label: `Todos ${alerts?.length ?? 0}`, icon: Bell },
    { id: 'critical', label: `Críticos`, icon: XCircle },
    { id: 'warning', label: `Atenção`, icon: AlertTriangle },
    { id: 'info', label: `Info`, icon: AlertCircle },
  ], [alerts]);

  if (loading) return <LoadingView />;

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={severityFilters}
          activeFilter={filterSeverity}
          onFilterChange={setFilterSeverity}
          onSearchChange={setSearch}
          searchValue={search}
          searchPlaceholder="Buscar alerta ou pessoa..."
          showPrimaryAction
          primaryActionLabel="Criar Alerta"
          onPrimaryAction={() => setShowCreateForm(v => !v)}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('executive')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><BarChart3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Dashboard</span></button>
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard icon={AlertCircle} title="Alertas ativos" value={String(grouped.active.length)} variant={grouped.active.length > 3 ? 'danger' : 'warning'} caption="Pendentes de resolução" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilterSeverity('all')} />
          <MetricCard icon={BellOff} title="Silenciados" value={String(grouped.silenced.length)} variant="info" caption="Temporariamente silenciados" layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={XCircle} title="Críticos" value={String(grouped.active.filter(a => a.severity === 'CRITICAL').length)} variant="danger" caption="Ação imediata necessária" layout="compact" className={jappayMetricCardClass} onActivate={() => setFilterSeverity('critical')} />
          <MetricCard icon={CheckCircle2} title="Resolvidos" value={String(grouped.resolved.length)} variant="success" caption="Concluídos com sucesso" layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      {/* Tabs */}
      <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                DesignTokens.projectTab.pill,
                '!h-8 !text-xs !px-3',
                activeTab === tab.id ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive,
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Create Alert Form */}
      {showCreateForm && areas && (
        <AlertCreateForm areas={areas} onClose={() => setShowCreateForm(false)} onCreated={() => { setShowCreateForm(false); reload(); }} />
      )}

      {/* Alert List */}
      {grouped.active.length === 0 && grouped.silenced.length === 0 ? (
        <EmptyState icon={CheckCircle2} message="Nenhum alerta encontrado para esta visualização." />
      ) : (
        <div className="space-y-2">
          {grouped.active.map(alert => {
            const sevKey = alert.severity.toLowerCase() as keyof typeof ALERT_SEVERITY_CONFIG;
            const sCfg = ALERT_SEVERITY_CONFIG[sevKey] ?? ALERT_SEVERITY_CONFIG.info;
            return (
              <div key={alert.id} className={clsx('rounded-xl border border-l-4 bg-white p-4 transition-colors border-japhub-gray-medium/15', sCfg.border)}>
                <div className="flex items-start gap-3">
                  <div className={clsx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', sCfg.bg)}>
                    {sevKey === 'critical' ? <AlertCircle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} /> : sevKey === 'warning' ? <AlertTriangle className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} /> : <Bell className={clsx('h-4 w-4', sCfg.icon)} strokeWidth={2} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>{alert.title}</h4>
                      <span className={clsx('rounded px-1.5 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}>{sCfg.label}</span>
                      {(alert as any).type === 'MANUAL' && <span className="rounded px-1.5 py-0.5 text-[10px] font-bold bg-zinc-200 text-zinc-700">Manual</span>}
                    </div>
                    {alert.description && <p className={clsx(DesignTokens.typography.bodySmall, 'mb-1.5')}>{alert.description}</p>}
                    <div className={clsx('flex items-center gap-3 flex-wrap', DesignTokens.typography.bodySmall)}>
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {alert.person?.name ?? '—'}</span>
                      <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {alert.area?.label ?? '—'}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {formatAlertTime(alert.createdAt)}</span>
                      {(alert as any).createdBy && <span className="flex items-center gap-1 text-zinc-500"><Edit3 className="h-3 w-3" /> {(alert as any).createdBy.name}</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button onClick={() => handleSilence(alert.id)} className="rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-200 transition-colors flex items-center gap-1"><BellOff className="h-3 w-3" /> Silenciar</button>
                      <button onClick={() => handleResolve(alert.id)} className="rounded-md bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-100 transition-colors flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Resolver</button>
                      {userIsAdmin && (
                        <button onClick={() => handleDeleteAlert(alert.id)} className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100 transition-colors flex items-center gap-1 ml-auto"><Trash2 className="h-3 w-3" /> Excluir</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>);
          })}
        </div>
      )}

      {grouped.silenced.length > 0 && (
        <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4 mt-4')}>
          <div className="flex items-center gap-2 mb-3"><BellOff className="h-3.5 w-3.5 text-japhub-gray-medium" /><SectionLabel>Alertas silenciados</SectionLabel></div>
          <div className="space-y-2">{grouped.silenced.map(a => <div key={a.id} className="flex items-center gap-2 rounded-lg bg-japhub-gray-light/50 px-3 py-2 opacity-60"><AlertTriangle className="h-3.5 w-3.5 text-japhub-gray-medium shrink-0" /><span className="text-sm text-japhub-gray-dark truncate">{a.title}</span><span className="text-xs text-japhub-gray-medium ml-auto shrink-0">{a.area?.label ?? '—'}</span></div>)}</div>
        </section>
      )}
    </JappayPageScaffold>
  );
}

function AlertCreateForm({ areas, onClose, onCreated }: { areas: { id: string; label: string }[]; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('INFO');
  const [targetType, setTargetType] = useState<'PERSON' | 'AREA'>('PERSON');
  const [areaId, setAreaId] = useState(areas[0]?.id ?? '');
  const [targetUserIds, setTargetUserIds] = useState<string[]>([]);
  const { users: allUsers } = useUsers();
  const [userSearch, setUserSearch] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredUsers = allUsers.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const handleSubmit = async () => {
    if (!title.trim()) { toast.error('Título é obrigatório.'); return; }
    setSaving(true);
    try {
      await japdailyApi.createAlert({
        title: title.trim(),
        description: description.trim() || undefined,
        severity,
        targetType,
        areaId,
        targetUserIds: targetType === 'PERSON' ? targetUserIds : undefined,
      });
      toast.success('Alerta(s) criado(s)!');
      onCreated();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao criar alerta.');
    } finally { setSaving(false); }
  };

  return (
    <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 mb-4')}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-zinc-800">Criar Novo Alerta</h3>
        <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600"><X className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-600 mb-1">Título</label>
          <input value={title} onChange={e => setTitle(e.target.value)} className={DesignTokens.form.controlSm} placeholder="Título do alerta..." />
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-600 mb-1">Severidade</label>
          <select value={severity} onChange={e => setSeverity(e.target.value)} className={DesignTokens.form.controlSm}>
            <option value="INFO">Informativo</option>
            <option value="WARNING">Atenção</option>
            <option value="CRITICAL">Crítico</option>
          </select>
        </div>
      </div>
      <div className="mb-3">
        <label className="block text-xs font-semibold text-zinc-600 mb-1">Descrição (opcional)</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className={clsx(DesignTokens.form.controlSm, 'resize-none')} />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs font-semibold text-zinc-600 mb-1">Setor</label>
          <select value={areaId} onChange={e => setAreaId(e.target.value)} className={DesignTokens.form.controlSm}>
            {areas.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-600 mb-1">Destino</label>
          <select value={targetType} onChange={e => setTargetType(e.target.value as 'PERSON' | 'AREA')} className={DesignTokens.form.controlSm}>
            <option value="PERSON">Pessoas específicas</option>
            <option value="AREA">Setor inteiro</option>
          </select>
        </div>
      </div>
      {targetType === 'PERSON' && (
        <div className="mb-3">
          <label className="block text-xs font-semibold text-zinc-600 mb-1">Destinatários</label>
          <input value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="Buscar pessoa..." className={clsx(DesignTokens.form.controlSm, 'mb-2')} />
          <div className="max-h-32 overflow-y-auto space-y-1">
            {filteredUsers.slice(0, 15).map(u => (
              <label key={u.id} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-zinc-50 cursor-pointer text-sm">
                <input type="checkbox" checked={targetUserIds.includes(u.id)} onChange={() => setTargetUserIds(prev => prev.includes(u.id) ? prev.filter(i => i !== u.id) : [...prev, u.id])} className="h-3.5 w-3.5 rounded accent-zinc-900" />
                {u.name} <span className="text-zinc-400 text-xs">({u.email})</span>
              </label>
            ))}
          </div>
          {targetUserIds.length > 0 && <p className="text-xs text-zinc-600 font-medium mt-1">{targetUserIds.length} pessoa(s) selecionada(s)</p>}
        </div>
      )}
      <div className="flex justify-end gap-2">
        <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-100 rounded-lg">Cancelar</button>
        <button onClick={handleSubmit} disabled={saving} className={clsx(DesignTokens.button.primary, 'disabled:opacity-50')}>
          {saving ? 'Criando...' : 'Criar Alerta'}
        </button>
      </div>
    </div>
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

  async function handleDuplicateTask(task: DailyTaskData) {
    try {
      await japdailyApi.createTask({
        title: `${task.title} (cópia)`,
        areaId: task.areaId,
        priority: task.priority as any,
        complexity: task.complexity as any,
        dueDate: task.dueDate || undefined,
      });
      toast.success('Tarefa duplicada!');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao duplicar tarefa.');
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
              <button onClick={() => nav('organizer')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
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
                        {(member as any).picture ? (
                          <img src={(member as any).picture} alt={member.name} referrerPolicy="no-referrer" className="h-11 w-11 rounded-full object-cover shrink-0" />
                        ) : (
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-japhub-gray-dark text-white text-sm font-bold">{member.avatar}</div>
                        )}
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
              <button key={st} onClick={() => setTaskFilter(st)} className={clsx(DesignTokens.projectTab.pill, '!h-8 !text-xs !px-3', taskFilter === st ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)}>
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
          onDuplicateTask={handleDuplicateTask}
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
                    <p className="text-xs text-japhub-gray-medium">{new Date(m.date).toLocaleDateString('pt-BR')} às {m.time} · {m.duration} · {m.participants?.length ?? 0} participantes</p>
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

// ---------------------------------------------------------------------------
// CONFIGURAÇÕES / PERFIL
// ---------------------------------------------------------------------------

const PROFILE_STORAGE_KEY = 'japdaily-profile';

interface UserProfile {
  nickname: string;
  bio: string;
  workDays: string;
  workHours: string;
  phone: string;
  linkedinUrl: string;
  notifyEmail: boolean;
  notifyPush: boolean;
  theme: 'light' | 'dark' | 'auto';
  profileColor: string;
  coverImage: string;
}

function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) { const parsed = JSON.parse(raw); return { ...{ nickname: '', bio: '', workDays: 'Seg–Sex', workHours: '09:00–18:00', phone: '', linkedinUrl: '', notifyEmail: true, notifyPush: true, theme: 'light', profileColor: '#6366f1', coverImage: '' }, ...parsed }; }
  } catch { /* ignore */ }
  return { nickname: '', bio: '', workDays: 'Seg–Sex', workHours: '09:00–18:00', phone: '', linkedinUrl: '', notifyEmail: true, notifyPush: true, theme: 'light', profileColor: '#6366f1', coverImage: '' };
}

function saveProfile(p: UserProfile) {
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p));
}

export function JapDailySettingsPanel() {
  const nav = useNav();
  const { data: myDay } = useMyDay();
  const score = myDay?.score ?? 0;
  const cls = getScoreClassification(score);
  const [profile, setProfile] = useState<UserProfile>(loadProfile);
  const [saved, setSaved] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const authUser = getUser();
  const [editableName, setEditableName] = useState<string>(authUser?.name ?? '');
  const [savingName, setSavingName] = useState(false);
  const userEmail = authUser?.email ?? '';

  const tabs = [
    { id: 'profile', label: 'Perfil', icon: Users },
    { id: 'work', label: 'Trabalho', icon: Clock },
    { id: 'notifications', label: 'Notificações', icon: Bell },
  ];

  async function handleSave() {
    saveProfile(profile);
    try {
      await japdailyApi.updateMyProfile({
        apelido: profile.nickname || undefined,
        bio: profile.bio || undefined,
        phone: profile.phone || undefined,
        linkedinUrl: profile.linkedinUrl || undefined,
        profileColor: profile.profileColor || undefined,
        coverImage: profile.coverImage || undefined,
      });
    } catch { /* salvo localmente de qualquer forma */ }
    setSaved(true);
    toast.success('Configurações salvas!');
    setTimeout(() => setSaved(false), 2500);
  }

  async function handleSaveName() {
    if (!editableName.trim()) return toast.error('Nome não pode ser vazio.');
    setSavingName(true);
    try {
      const updated = await japdailyApi.updateMyProfile({ name: editableName.trim() });
      const stored = getUser();
      if (stored) {
        stored.name = (updated as any).name;
        localStorage.setItem('japhub_user', JSON.stringify(stored));
      }
      toast.success('Nome atualizado!');
    } catch { toast.error('Erro ao salvar nome.'); }
    finally { setSavingName(false); }
  }

  function update(patch: Partial<UserProfile>) {
    setProfile(p => ({ ...p, ...patch }));
    setSaved(false);
  }

  return (
    <JappayPageScaffold
      toolbar={
        <PageToolbar
          filters={tabs}
          activeFilter={activeTab}
          onFilterChange={setActiveTab}
          rightActions={
            <div className="flex items-center gap-1">
              <button onClick={() => nav('team')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <Users className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">JapTeam</span>
              </button>
              <button onClick={() => nav('my-day')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <CalendarClock className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">My Day</span>
              </button>
              <button onClick={() => nav('organizer')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}>
                <ListChecks className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">JapTask</span>
              </button>
            </div>
          }
        />
      }
      metrics={
        <section className={jappayMetricGrid4}>
          <MetricCard icon={Users} title="Nome" value={profile.nickname || editableName || 'Usuário'} variant="info" caption={userEmail} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={BarChart3} title="Score" value={String(score)} variant={score >= 70 ? 'success' : score >= 50 ? 'warning' : 'danger'} caption={cls.text} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('my-day')} />
          <MetricCard icon={Clock} title="Horário" value={profile.workHours || '–'} variant="info" caption={profile.workDays || 'Não definido'} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={Bell} title="Notificações" value={[profile.notifyEmail && 'E-mail', profile.notifyPush && 'Push'].filter(Boolean).join(', ') || 'Desligadas'} variant={profile.notifyEmail || profile.notifyPush ? 'success' : 'warning'} caption="Canais ativos" layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      {/* ── Tab: Perfil ── */}
      {activeTab === 'profile' && (
        <div className="space-y-4 animate-fade-in">
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4')}>
            <div className="flex items-center gap-2 mb-1">
              <Edit3 className="h-4 w-4 text-japhub-gray-medium" />
              <SectionLabel>Informações pessoais</SectionLabel>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Nome completo</label>
                <div className="flex gap-2">
                  <input type="text" value={editableName} onChange={e => setEditableName(e.target.value)} placeholder="Seu nome..." className={clsx(DesignTokens.japhub.form.control, 'flex-1')} />
                  <button onClick={handleSaveName} disabled={savingName || !editableName.trim() || editableName.trim() === (authUser?.name ?? '')}
                    className={clsx(DesignTokens.projectTab.pill, 'text-xs px-3 bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed shrink-0')}>
                    {savingName ? '...' : 'Salvar'}
                  </button>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Apelido / Nome de exibição</label>
                <input type="text" value={profile.nickname} onChange={e => update({ nickname: e.target.value })} placeholder="Como deseja ser chamado(a)..." className={DesignTokens.japhub.form.control} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">E-mail</label>
                <input type="email" value={userEmail} disabled className={clsx(DesignTokens.japhub.form.control, 'bg-japhub-gray-light/50 cursor-not-allowed')} />
                <p className="text-[10px] text-japhub-gray-medium mt-0.5">Preenchido automaticamente pela sua conta.</p>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Telefone / WhatsApp</label>
                <input type="tel" value={profile.phone} onChange={e => update({ phone: e.target.value })} placeholder="(11) 99999-0000" className={DesignTokens.japhub.form.control} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">LinkedIn</label>
                <div className="relative">
                  <Linkedin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#0A66C2]" />
                  <input type="url" value={profile.linkedinUrl} onChange={e => update({ linkedinUrl: e.target.value })} placeholder="https://linkedin.com/in/seu-perfil" className={clsx(DesignTokens.japhub.form.control, 'pl-10')} />
                </div>
                <p className="text-[10px] text-japhub-gray-medium mt-0.5">Visível no seu perfil para todos os membros.</p>
              </div>
            </div>
          </section>

          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4')}>
            <div className="flex items-center gap-2 mb-1">
              <FileText className="h-4 w-4 text-japhub-gray-medium" />
              <SectionLabel>Frase pessoal / bio</SectionLabel>
            </div>
            <textarea
              value={profile.bio}
              onChange={e => update({ bio: e.target.value })}
              placeholder="Escreva a frase que te define — ela aparecerá no seu perfil do JapTeam..."
              className={clsx(DesignTokens.japhub.form.control, 'min-h-[80px] resize-y')}
            />
            <p className="text-[10px] text-japhub-gray-medium">Visível para os membros do seu time e gestores.</p>
          </section>

          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4')}>
            <div className="flex items-center gap-2 mb-1">
              <Activity className="h-4 w-4 text-japhub-gray-medium" />
              <SectionLabel>Personalização do perfil</SectionLabel>
            </div>

            <div>
              <label className="text-xs font-medium text-japhub-gray-medium mb-2 block">Cor do perfil</label>
              <div className="flex flex-wrap gap-2">
                {['#6366f1', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#1e293b', '#78716c'].map(c => (
                  <button key={c} onClick={() => update({ profileColor: c })}
                    className={clsx('w-8 h-8 rounded-full border-2 transition-all', profile.profileColor === c ? 'border-zinc-800 scale-110 shadow-md' : 'border-transparent hover:scale-105')}
                    style={{ backgroundColor: c }} />
                ))}
                <label className="relative w-8 h-8 rounded-full border-2 border-dashed border-zinc-300 flex items-center justify-center cursor-pointer hover:border-zinc-500 transition-colors" title="Cor personalizada">
                  <Plus className="h-3.5 w-3.5 text-zinc-400" />
                  <input type="color" value={profile.profileColor} onChange={e => update({ profileColor: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" />
                </label>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-japhub-gray-medium mb-2 block">Capa do perfil (URL da imagem)</label>
              <input type="url" value={profile.coverImage} onChange={e => update({ coverImage: e.target.value })} placeholder="https://exemplo.com/minha-capa.jpg" className={DesignTokens.japhub.form.control} />
              <p className="text-[10px] text-japhub-gray-medium mt-0.5">Aparece como capa no seu perfil, estilo LinkedIn.</p>
              {profile.coverImage && (
                <div className="mt-2 rounded-lg overflow-hidden border border-zinc-200 h-20">
                  <img src={profile.coverImage} alt="Preview" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />
                </div>
              )}
            </div>

            <div className="rounded-xl overflow-hidden border border-zinc-200 mt-3">
              <div className="h-16 relative" style={profile.coverImage ? undefined : { background: `linear-gradient(135deg, ${profile.profileColor}, ${profile.profileColor}dd)` }}>
                {profile.coverImage && <img src={profile.coverImage} alt="" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.display = 'none')} />}
              </div>
              <div className="bg-white px-4 pb-3 -mt-6 relative">
                <div className="flex items-end gap-3">
                  {authUser?.picture ? (
                    <img src={authUser.picture} alt="" referrerPolicy="no-referrer" className="h-12 w-12 rounded-full border-2 border-white shadow-sm object-cover" />
                  ) : (
                    <div className="h-12 w-12 rounded-full border-2 border-white shadow-sm flex items-center justify-center text-white font-bold" style={{ background: profile.profileColor }}>
                      {(editableName || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="pt-7">
                    <p className="text-sm font-semibold text-zinc-800">{profile.nickname || editableName || 'Usuário'}</p>
                    <p className="text-[10px] text-zinc-400">{userEmail}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ── Tab: Trabalho ── */}
      {activeTab === 'work' && (
        <div className="space-y-4 animate-fade-in">
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-4')}>
            <div className="flex items-center gap-2 mb-1">
              <CalendarClock className="h-4 w-4 text-japhub-gray-medium" />
              <SectionLabel>Jornada de trabalho</SectionLabel>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Dias da semana</label>
                <input type="text" value={profile.workDays} onChange={e => update({ workDays: e.target.value })} placeholder="Ex: Seg–Sex" className={DesignTokens.japhub.form.control} />
              </div>
              <div>
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Horário</label>
                <input type="text" value={profile.workHours} onChange={e => update({ workHours: e.target.value })} placeholder="Ex: 09:00–18:00" className={DesignTokens.japhub.form.control} />
              </div>
            </div>
            <p className="text-[10px] text-japhub-gray-medium">Essas informações aparecem no seu card de membro no JapTeam.</p>
          </section>

          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5')}>
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="h-4 w-4 text-japhub-gray-medium" />
              <SectionLabel>Desempenho atual</SectionLabel>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4 text-center">
                <p className={clsx('text-2xl font-bold tabular-nums', cls.tone)}>{score}</p>
                <p className="text-xs text-japhub-gray-medium mt-0.5">Score do dia</p>
                <ScoreBar score={score} />
              </div>
              <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4 text-center">
                <p className="text-2xl font-bold tabular-nums text-success-700">{myDay?.completedToday ?? 0}</p>
                <p className="text-xs text-japhub-gray-medium mt-0.5">Concluídas hoje</p>
              </div>
              <div className="rounded-xl border border-japhub-gray-medium/12 bg-white p-4 text-center">
                <p className="text-2xl font-bold tabular-nums text-warning-700">{myDay?.dueToday ?? 0}</p>
                <p className="text-xs text-japhub-gray-medium mt-0.5">Vencem hoje</p>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ── Tab: Notificações ── */}
      {activeTab === 'notifications' && (
        <div className="space-y-4 animate-fade-in">
          <section className={clsx(DesignTokens.japhub.card.baseBordered, 'p-5 space-y-5')}>
            <div className="flex items-center gap-2 mb-1">
              <Bell className="h-4 w-4 text-japhub-gray-medium" />
              <SectionLabel>Canais de notificação</SectionLabel>
            </div>

            <label className="flex items-center gap-4 p-4 rounded-xl border border-japhub-gray-medium/12 bg-white hover:border-japhub-gray-medium/25 transition-colors cursor-pointer">
              <input type="checkbox" checked={profile.notifyEmail} onChange={e => update({ notifyEmail: e.target.checked })} className="h-5 w-5 rounded border-japhub-gray-medium/30 text-japhub-gray-dark focus:ring-japhub-gray-medium/30" />
              <div className="flex-1">
                <p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Alertas por e-mail</p>
                <p className={DesignTokens.typography.bodySmall}>Receber resumos diários e alertas críticos por e-mail.</p>
              </div>
            </label>

            <label className="flex items-center gap-4 p-4 rounded-xl border border-japhub-gray-medium/12 bg-white hover:border-japhub-gray-medium/25 transition-colors cursor-pointer">
              <input type="checkbox" checked={profile.notifyPush} onChange={e => update({ notifyPush: e.target.checked })} className="h-5 w-5 rounded border-japhub-gray-medium/30 text-japhub-gray-dark focus:ring-japhub-gray-medium/30" />
              <div className="flex-1">
                <p className={clsx(DesignTokens.typography.label, '!text-japhub-black')}>Notificações push</p>
                <p className={DesignTokens.typography.bodySmall}>Receber notificações em tempo real no navegador.</p>
              </div>
            </label>
          </section>
        </div>
      )}

      {/* Save bar */}
      <div className="flex items-center justify-end gap-3 pt-2">
        {saved && (
          <span className="flex items-center gap-1.5 text-sm font-medium text-success-700 animate-fade-in">
            <CheckCircle2 className="h-4 w-4" /> Alterações salvas!
          </span>
        )}
        <button onClick={handleSave} className={clsx(DesignTokens.japhub.button.primary, 'px-6 py-2.5 shadow-md')}>Salvar alterações</button>
      </div>
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// REFERÊNCIA: ÁREAS DO MVP
// ---------------------------------------------------------------------------

export function JapDailyAreasReference() {
  const { data: myDay, loading } = useMyDay();
  const { data: myAlerts } = useMyAlerts();

  if (loading) return null;

  const allCards = myDay?.tasks ?? [];
  const overdue = allCards.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'CONCLUIDA');
  const upcoming = allCards.filter(t => {
    if (!t.dueDate || t.status === 'CONCLUIDA') return false;
    const d = new Date(t.dueDate);
    const now = new Date();
    const threeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    return d >= now && d <= threeDays;
  });
  const totalTasks = allCards.length;
  const completedTasks = allCards.filter(t => t.status === 'CONCLUIDA').length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const pendingAlerts = (myAlerts ?? []).filter(a => a.status === 'PENDING' || a.status === 'ACTIVE');

  return (
    <section className="mt-6 space-y-4">
      {/* Performance metrics */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-2">
            <div className="h-8 w-8 rounded-xl bg-blue-100 flex items-center justify-center"><Activity className="h-4 w-4 text-blue-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Taxa de conclusão</p>
              <p className="text-lg font-bold text-zinc-900">{completionRate}%</p>
      </div>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 overflow-hidden">
            <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${completionRate}%` }} />
          </div>
        </div>

        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-1">
            <div className="h-8 w-8 rounded-xl bg-red-100 flex items-center justify-center"><AlertCircle className="h-4 w-4 text-red-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Tarefas atrasadas</p>
              <p className="text-lg font-bold text-zinc-900">{overdue.length}</p>
            </div>
          </div>
          {overdue.length > 0 && <p className="text-[10px] text-red-500 mt-1 font-medium">Requer atenção imediata</p>}
        </div>

        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-1">
            <div className="h-8 w-8 rounded-xl bg-amber-100 flex items-center justify-center"><Clock className="h-4 w-4 text-amber-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Prazos próximos</p>
              <p className="text-lg font-bold text-zinc-900">{upcoming.length}</p>
            </div>
          </div>
          {upcoming.length > 0 && <p className="text-[10px] text-amber-600 mt-1 font-medium">Nos próximos 3 dias</p>}
        </div>

        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-1">
            <div className="h-8 w-8 rounded-xl bg-purple-100 flex items-center justify-center"><Bell className="h-4 w-4 text-purple-600" /></div>
            <div>
              <p className="text-[11px] text-zinc-500 font-medium">Alertas pendentes</p>
              <p className="text-lg font-bold text-zinc-900">{pendingAlerts.length}</p>
            </div>
          </div>
          {pendingAlerts.length > 0 && <p className="text-[10px] text-purple-600 mt-1 font-medium">{pendingAlerts.length} aviso{pendingAlerts.length > 1 ? 's' : ''} não lido{pendingAlerts.length > 1 ? 's' : ''}</p>}
        </div>
      </div>

      {/* Overdue tasks */}
      {overdue.length > 0 && (
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-3"><AlertCircle className="h-4 w-4 text-red-500" /><SectionLabel>Tarefas atrasadas ({overdue.length})</SectionLabel></div>
          <div className="space-y-2">
            {overdue.slice(0, 5).map(t => (
              <div key={t.id} className="flex items-center gap-3 rounded-lg border border-red-100 bg-red-50/50 px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
                <span className="text-sm text-zinc-800 font-medium truncate flex-1">{t.title}</span>
                <span className="text-[10px] text-red-500 font-semibold shrink-0">{new Date(t.dueDate!).toLocaleDateString('pt-BR')}</span>
              </div>
            ))}
            {overdue.length > 5 && <p className="text-[11px] text-zinc-400 text-center">e mais {overdue.length - 5}...</p>}
          </div>
        </div>
      )}

      {/* Upcoming deadlines */}
      {upcoming.length > 0 && (
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-3"><Clock className="h-4 w-4 text-amber-500" /><SectionLabel>Prazos próximos ({upcoming.length})</SectionLabel></div>
          <div className="space-y-2">
            {upcoming.slice(0, 5).map(t => (
              <div key={t.id} className="flex items-center gap-3 rounded-lg border border-amber-100 bg-amber-50/50 px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                <span className="text-sm text-zinc-800 font-medium truncate flex-1">{t.title}</span>
                <span className="text-[10px] text-amber-600 font-semibold shrink-0">{new Date(t.dueDate!).toLocaleDateString('pt-BR')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending alerts */}
      {pendingAlerts.length > 0 && (
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-4')}>
          <div className="flex items-center gap-2 mb-3"><Bell className="h-4 w-4 text-purple-500" /><SectionLabel>Alertas e avisos ({pendingAlerts.length})</SectionLabel></div>
          <div className="space-y-2">
            {pendingAlerts.slice(0, 5).map(a => (
              <div key={a.id} className="flex items-center gap-3 rounded-lg border border-purple-100 bg-purple-50/50 px-3 py-2">
                <span className={clsx('h-2 w-2 rounded-full shrink-0', a.severity === 'CRITICAL' ? 'bg-red-500' : a.severity === 'WARNING' ? 'bg-amber-500' : 'bg-blue-500')} />
                <span className="text-sm text-zinc-800 font-medium truncate flex-1">{a.title}</span>
                <span className="text-[10px] text-purple-500 font-semibold shrink-0">{a.area?.label ?? '—'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
