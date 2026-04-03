import { useState, useMemo, useEffect } from 'react';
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
import { LoadingView } from '../../../components/ui/LoadingView';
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
  useMyAlerts,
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
  return <LoadingView inline />;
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
              <button onClick={() => nav('organizer')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)} title="Vencidas hoje">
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
          <MetricCard icon={CheckCircle2} title="Concluídas" value={`${summary.totalCompleted}/${summary.totalTasks}`} variant="success" caption={`${Math.round((summary.totalCompleted / Math.max(summary.totalTasks, 1)) * 100)}% de conclusão`} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('organizer')} />
          <MetricCard icon={AlertCircle} title="Vencidas" value={String(summary.totalOverdue)} variant="warning" caption={summary.totalOverdue > 0 ? 'Requerem atenção imediata' : 'Tudo em dia'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('organizer')} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(summary.totalBlocked)} variant="danger" caption={summary.totalBlocked > 0 ? 'Aguardando desbloqueio' : 'Nenhum impedimento'} layout="compact" className={jappayMetricCardClass} onActivate={() => nav('organizer')} />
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

// ── Team Member enriched profile (extends API data with UI-only mock fields) ──
interface TeamMemberProfile {
  id: string;
  name: string;
  role: string;
  avatar: string;
  score: number;
  weekTrend: number;
  totalTasks: number;
  completed: number;
  inProgress: number;
  overdue: number;
  blocked: number;
  area: string;
  areaId: string;
  isManager: boolean;
  bio: string;
  workDays: string;
  workHours: string;
  joinedAt: string;
  email: string;
}

const TEAM_MOCK_EXTRA: Record<string, Partial<TeamMemberProfile>> = {
  default: { bio: '', workDays: 'Seg–Sex', workHours: '09:00–18:00', joinedAt: '2024-03-01', email: '', isManager: false },
};

function enrichMember(m: any, areaLabel: string, idx: number): TeamMemberProfile {
  const bios = [
    '"Disciplina é a ponte entre metas e conquistas."',
    '"Entregar com qualidade é meu padrão."',
    '"A organização vence o caos."',
    '"Produtividade com propósito."',
    '"Cada tarefa concluída é um passo a mais."',
    '"O detalhe faz a diferença."',
    '"Crescer junto com o time."',
    '"Eficiência e criatividade caminham juntas."',
  ];
  const schedules = ['Seg–Sex', 'Seg–Sáb', 'Ter–Sáb', 'Seg–Sex'];
  const hours = ['08:00–17:00', '09:00–18:00', '10:00–19:00', '08:30–17:30'];
  const joinDates = ['2023-01-15', '2023-06-20', '2024-02-10', '2024-08-01', '2022-11-05', '2025-01-08'];

  return {
    id: m.id,
    name: m.name,
    role: m.role,
    avatar: m.avatar,
    score: m.score,
    weekTrend: m.weekTrend,
    totalTasks: m.totalTasks,
    completed: m.completed,
    inProgress: m.inProgress,
    overdue: m.overdue,
    blocked: m.blocked,
    area: areaLabel || (m as any).area || 'Geral',
    areaId: (m as any).areaId || '',
    isManager: idx === 0,
    bio: bios[idx % bios.length]!,
    workDays: schedules[idx % schedules.length]!,
    workHours: hours[idx % hours.length]!,
    joinedAt: joinDates[idx % joinDates.length]!,
    email: `${(m.name ?? 'user').split(' ')[0]?.toLowerCase() ?? 'user'}@japhub.com`,
  };
}

// ── Member Detail Modal ──
function MemberDetailModal({ member, onClose }: { member: TeamMemberProfile; onClose: () => void }) {
  const cls = getScoreClassification(member.score);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] bg-black/50 backdrop-blur-sm animate-fade-in overflow-y-auto pb-10" onClick={onClose}>
      <div className="relative w-full max-w-lg mx-4 rounded-2xl bg-white shadow-2xl border border-zinc-200" onClick={e => e.stopPropagation()}>
        {/* Color top bar based on score */}
        <div className={clsx('h-24 rounded-t-2xl relative', cls.tone === 'text-success-700' ? 'bg-emerald-600' : cls.tone === 'text-info-700' ? 'bg-zinc-700' : cls.tone === 'text-warning-700' ? 'bg-amber-600' : 'bg-red-600')}>
          <button onClick={onClose} className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors"><X className="h-4 w-4" /></button>
        </div>

        {/* Avatar floating */}
        <div className="flex justify-center -mt-10">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-zinc-800 text-white text-2xl font-bold border-4 border-white shadow-lg">
            {member.avatar}
          </div>
        </div>

        <div className="px-6 pt-3 pb-6 space-y-5">
          {/* Name, role, bio */}
          <div className="text-center">
            <h3 className="text-xl font-bold text-zinc-900">{member.name}</h3>
            <div className="flex items-center justify-center gap-2 mt-1">
              <span className="text-sm text-zinc-500">{member.role}</span>
              {member.isManager && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700 uppercase tracking-wide">Gerente</span>}
            </div>
            {member.bio && <p className="text-sm text-zinc-400 italic mt-2 max-w-xs mx-auto">{member.bio}</p>}
          </div>

          {/* Score ring */}
          <div className="flex justify-center">
            <div className="flex flex-col items-center">
              <div className={clsx('w-16 h-16 rounded-full flex items-center justify-center border-4', cls.tone === 'text-success-700' ? 'border-emerald-200' : cls.tone === 'text-info-700' ? 'border-blue-200' : cls.tone === 'text-warning-700' ? 'border-amber-200' : 'border-red-200')}>
                <span className={clsx('text-2xl font-bold tabular-nums', cls.tone)}>{member.score}</span>
              </div>
              <span className={clsx('text-xs font-medium mt-1', cls.tone)}>{cls.text}</span>
              <TrendBadge value={member.weekTrend} />
            </div>
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3">
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mb-1">Área</p>
              <p className="text-sm font-semibold text-zinc-800">{member.area}</p>
            </div>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3">
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mb-1">E-mail</p>
              <p className="text-sm font-medium text-zinc-700 truncate">{member.email}</p>
            </div>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3">
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mb-1">Dias</p>
              <p className="text-sm font-semibold text-zinc-800">{member.workDays}</p>
            </div>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3">
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mb-1">Horário</p>
              <p className="text-sm font-semibold text-zinc-800">{member.workHours}</p>
            </div>
            <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 col-span-2">
              <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mb-1">Desde</p>
              <p className="text-sm font-semibold text-zinc-800">{new Date(member.joinedAt).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</p>
            </div>
          </div>

          {/* Task stats */}
          <div>
            <p className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wide mb-2">Desempenho</p>
            <div className="grid grid-cols-5 gap-1.5">
              {[
                { l: 'Total', v: member.totalTasks, c: 'text-zinc-800 bg-zinc-100 border-zinc-200' },
                { l: 'Feitas', v: member.completed, c: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
                { l: 'Andamento', v: member.inProgress, c: 'text-blue-700 bg-blue-50 border-blue-200' },
                { l: 'Vencidas', v: member.overdue, c: 'text-red-700 bg-red-50 border-red-200' },
                { l: 'Bloq.', v: member.blocked, c: 'text-amber-700 bg-amber-50 border-amber-200' },
              ].map(st => (
                <div key={st.l} className={clsx('rounded-xl border p-2.5 text-center', st.c)}>
                  <p className="text-lg font-bold tabular-nums">{st.v}</p>
                  <p className="text-[10px] font-medium opacity-70">{st.l}</p>
                </div>
              ))}
            </div>
            <div className="mt-2"><ScoreBar score={member.score} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function JapDailyTeamPanel() {
  const nav = useNav();
  const { data: members, loading } = useTeamDashboard();
  const { data: execMetrics } = useExecutiveDashboard();
  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [perfFilter, setPerfFilter] = useState('all');
  const [selectedMember, setSelectedMember] = useState<TeamMemberProfile | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const enrichedMembers: TeamMemberProfile[] = useMemo(() => {
    if (!members) return [];
    const areaMap = new Map<string, string>();
    execMetrics?.forEach(a => areaMap.set(a.areaId, a.area));
    return members.map((m, i) => {
      const areaId = (m as any).areaId || '';
      return enrichMember(m, areaMap.get(areaId) ?? (m as any).area ?? 'Geral', i);
    });
  }, [members, execMetrics]);

  const teamSummary = useMemo(() => {
    if (!enrichedMembers.length) return { avg: 0, totalOverdue: 0, totalBlocked: 0, completionRate: 0, attention: 0, highlight: 0, total: 0, managers: 0 };
    const avg = Math.round(enrichedMembers.reduce((s, m) => s + m.score, 0) / enrichedMembers.length);
    const totalOverdue = enrichedMembers.reduce((s, m) => s + m.overdue, 0);
    const totalBlocked = enrichedMembers.reduce((s, m) => s + m.blocked, 0);
    const completionRate = Math.round((enrichedMembers.reduce((s, m) => s + m.completed, 0) / Math.max(enrichedMembers.reduce((s, m) => s + m.totalTasks, 0), 1)) * 100);
    return { avg, totalOverdue, totalBlocked, completionRate, attention: enrichedMembers.filter(m => m.score < 60).length, highlight: enrichedMembers.filter(m => m.score >= 80).length, total: enrichedMembers.length, managers: enrichedMembers.filter(m => m.isManager).length };
  }, [enrichedMembers]);

  const sectorRows: SectorRow[] = useMemo(() => {
    if (!execMetrics) return [];
    const areaMembers = new Map<string, TeamMemberProfile[]>();
    enrichedMembers.forEach(m => {
      const key = m.areaId || m.area;
      if (!areaMembers.has(key)) areaMembers.set(key, []);
      areaMembers.get(key)!.push(m);
    });

    return execMetrics.map(a => {
      const ms = areaMembers.get(a.areaId) ?? areaMembers.get(a.area) ?? [];
      const avgScore = ms.length ? Math.round(ms.reduce((s, m) => s + m.score, 0) / ms.length) : 0;
      return {
        id: a.areaId,
        label: a.area,
        score: avgScore,
        trend: a.weekTrend,
        metrics: { membros: ms.length, destaques: ms.filter(m => m.score >= 80).length, atencao: ms.filter(m => m.score < 60).length, concluidas: ms.reduce((s, m) => s + m.completed, 0) },
      };
    });
  }, [execMetrics, enrichedMembers]);

  const sectorColumns: SectorMetric[] = [
    { key: 'membros', label: 'Membros', color: 'text-zinc-800', bg: 'bg-zinc-100', barColor: 'bg-zinc-700' },
    { key: 'destaques', label: 'Destaques', color: 'text-emerald-700', bg: 'bg-emerald-50', barColor: 'bg-emerald-500' },
    { key: 'atencao', label: 'Atenção', color: 'text-red-700', bg: 'bg-red-50', barColor: 'bg-red-500' },
    { key: 'concluidas', label: 'Concluídas', color: 'text-blue-700', bg: 'bg-blue-50', barColor: 'bg-blue-500' },
  ];

  const sectorSummary: SectorSummaryCard[] = [
    { icon: Users, title: 'Colaboradores', value: String(teamSummary.total), variant: 'info', caption: `${teamSummary.managers} gerente(s)` },
    { icon: TrendingUp, title: 'Destaques', value: String(teamSummary.highlight), variant: 'success', caption: 'Score ≥ 80' },
    { icon: AlertTriangle, title: 'Atenção', value: String(teamSummary.attention), variant: 'danger', caption: 'Score < 60' },
    { icon: BarChart3, title: 'Score médio', value: String(teamSummary.avg), variant: teamSummary.avg >= 70 ? 'success' : 'warning', caption: getScoreClassification(teamSummary.avg).text },
    { icon: CheckCircle2, title: 'Conclusão', value: `${teamSummary.completionRate}%`, variant: teamSummary.completionRate >= 70 ? 'success' : 'warning', caption: 'Taxa de entrega' },
  ];

  const perfFilters = useMemo(() => [
    { id: 'all', label: `Todos ${enrichedMembers.length}`, icon: Users },
    { id: 'highlight', label: `Destaques ${teamSummary.highlight}`, icon: TrendingUp },
    { id: 'attention', label: `Atenção ${teamSummary.attention}`, icon: AlertTriangle },
    { id: 'managers', label: `Gerentes ${teamSummary.managers}`, icon: Shield },
  ], [enrichedMembers, teamSummary]);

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

  if (loading) return <LoadingState />;

  if (!selectedArea) {
    return (
      <SectorOverview
        title="JapTeam — Times & Desempenho"
        sectors={sectorRows}
        columns={sectorColumns}
        summaryCards={sectorSummary}
        chartMetric="membros"
        chartLabel="Membros"
        onSelectSector={setSelectedArea}
        showScore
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
              <button onClick={() => setViewMode('grid')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'grid' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Grade"><Users className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Grade</span></button>
              <button onClick={() => setViewMode('list')} className={clsx(DesignTokens.projectTab.pill, viewMode === 'list' ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive)} title="Lista"><LayoutList className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Lista</span></button>
              <span className="w-px h-5 bg-japhub-gray-medium/20 mx-1" />
              <button onClick={() => nav('settings')} className={clsx(DesignTokens.projectTab.pill, DesignTokens.projectTab.pillInactive)}><Edit3 className={jappayToolbarIconClass} strokeWidth={2} /><span className="hidden sm:inline">Meu perfil</span></button>
            </div>
          }
        />
      }
      metrics={
        <section className="grid items-stretch gap-3 grid-cols-2 lg:grid-cols-5">
          <MetricCard icon={Users} title="Membros" value={String(filtered.length)} variant="info" caption={`${filtered.filter(m => m.isManager).length} gerente(s)`} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={TrendingUp} title="Destaques" value={String(filtered.filter(m => m.score >= 80).length)} variant="success" caption="Score ≥ 80" layout="compact" className={jappayMetricCardClass} onActivate={() => setPerfFilter('highlight')} />
          <MetricCard icon={AlertTriangle} title="Atenção" value={String(filtered.filter(m => m.score < 60).length)} variant="danger" caption="Score < 60" layout="compact" className={jappayMetricCardClass} onActivate={() => setPerfFilter('attention')} />
          <MetricCard icon={BarChart3} title="Score médio" value={String(filtered.length ? Math.round(filtered.reduce((s, m) => s + m.score, 0) / filtered.length) : 0)} variant={filtered.length && Math.round(filtered.reduce((s, m) => s + m.score, 0) / filtered.length) >= 70 ? 'success' : 'warning'} caption={getScoreClassification(filtered.length ? Math.round(filtered.reduce((s, m) => s + m.score, 0) / filtered.length) : 0).text} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={CheckCircle2} title="Conclusão" value={`${filtered.length ? Math.round(filtered.reduce((s, m) => s + m.completed, 0) / Math.max(filtered.reduce((s, m) => s + m.totalTasks, 0), 1) * 100) : 0}%`} variant="info" caption="Taxa de entrega" layout="compact" className={jappayMetricCardClass} />
        </section>
      }
    >
      <SectorBackButton label="visão por setores" onClick={() => setSelectedArea(null)} />
      <h2 className="text-lg font-bold text-zinc-800 mb-1">{selectedAreaLabel}</h2>

      {/* Manager spotlight */}
      {manager && (
        <div onClick={() => setSelectedMember(manager)} className="rounded-2xl bg-zinc-900 text-white p-5 mb-4 cursor-pointer hover:shadow-xl transition-shadow">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/10 text-xl font-bold">{manager.avatar}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-base font-bold truncate">{manager.name}</span>
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-zinc-900 uppercase tracking-wide">Gerente</span>
                <TrendBadge value={manager.weekTrend} />
              </div>
              <p className="text-sm text-white/70">{manager.role}</p>
              {manager.bio && <p className="text-xs text-white/50 italic mt-1">{manager.bio}</p>}
            </div>
            <div className="text-right shrink-0">
              <div className={clsx('w-12 h-12 rounded-full flex items-center justify-center border-2', manager.score >= 80 ? 'border-emerald-400' : manager.score >= 60 ? 'border-amber-400' : 'border-red-400')}>
                <span className="text-lg font-bold tabular-nums">{manager.score}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Members */}
      {filtered.length === 0 ? <EmptyState icon={Users} message="Nenhum colaborador encontrado." /> : viewMode === 'grid' ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.filter(m => !m.isManager || !manager).concat(manager && filtered.includes(manager) ? [] : []).map(member => {
            const cls = getScoreClassification(member.score);
            return (
              <div key={member.id} onClick={() => setSelectedMember(member)} className="rounded-2xl bg-white border border-zinc-200 shadow-lg hover:shadow-xl transition-all cursor-pointer overflow-hidden group">
                <div className={clsx('h-1.5', cls.tone === 'text-success-700' ? 'bg-emerald-500' : cls.tone === 'text-info-700' ? 'bg-blue-500' : cls.tone === 'text-warning-700' ? 'bg-amber-500' : 'bg-red-500')} />
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-800 text-white text-lg font-bold shrink-0">{member.avatar}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-zinc-900 truncate">{member.name}</span>
                        {member.isManager && <Shield className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                      </div>
                      <p className="text-xs text-zinc-500 truncate">{member.role}</p>
                      {member.bio && <p className="text-[11px] text-zinc-400 italic mt-1 line-clamp-1">{member.bio}</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <span className={clsx('text-lg font-bold tabular-nums', cls.tone)}>{member.score}</span>
                      <div className="mt-0.5"><TrendBadge value={member.weekTrend} /></div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-[11px] text-zinc-500">
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{member.workHours}</span>
                    <span className="text-zinc-300">·</span>
                    <span>{member.workDays}</span>
                  </div>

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
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <section className="rounded-2xl bg-white border border-zinc-200 shadow-lg overflow-hidden">
          <div className="divide-y divide-zinc-100">
            {filtered.map(member => {
              const cls = getScoreClassification(member.score);
              return (
                <div key={member.id} onClick={() => setSelectedMember(member)} className="px-5 py-4 hover:bg-zinc-50 transition-colors cursor-pointer group">
                  <div className="flex items-center gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-white text-sm font-bold">{member.avatar}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-bold text-zinc-900 truncate">{member.name}</span>
                        {member.isManager && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">Gerente</span>}
                        <TrendBadge value={member.weekTrend} />
                      </div>
                      <div className="flex items-center gap-3 text-xs text-zinc-500">
                        <span>{member.role}</span>
                        <span className="text-zinc-300">·</span>
                        <span>{member.workDays} {member.workHours}</span>
                      </div>
                      {member.bio && <p className="text-[11px] text-zinc-400 italic mt-0.5">{member.bio}</p>}
                    </div>
                    <div className="text-right shrink-0 w-16">
                      <span className={clsx('text-xl font-bold tabular-nums', cls.tone)}>{member.score}</span>
                      <ScoreBar score={member.score} size="sm" />
                    </div>
                    <div className="hidden md:flex items-center gap-2 shrink-0 ml-2">
                      {[
                        { l: 'Total', v: member.totalTasks, c: 'text-zinc-800' },
                        { l: 'Feitas', v: member.completed, c: 'text-emerald-700' },
                        { l: 'Vencidas', v: member.overdue, c: member.overdue > 0 ? 'text-red-600' : 'text-zinc-400' },
                        { l: 'Bloq.', v: member.blocked, c: member.blocked > 0 ? 'text-amber-600' : 'text-zinc-400' },
                      ].map(st => (
                        <div key={st.l} className="text-center min-w-[3rem]">
                          <p className="text-[10px] text-zinc-400">{st.l}</p>
                          <p className={clsx('text-sm font-bold tabular-nums', st.c)}>{st.v}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {selectedMember && <MemberDetailModal member={selectedMember} onClose={() => setSelectedMember(null)} />}
    </JappayPageScaffold>
  );
}

// ---------------------------------------------------------------------------
// 3. MEU DIA (COLABORADOR)
// ---------------------------------------------------------------------------

export function JapDailyMyDayPanel() {
  return <PersonalBoard />;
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
    if (selectedArea) arr = arr.filter(t => t.area?.id === selectedArea || t.area?.label === selectedArea);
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

  const selectedAreaLabel = useMemo(() => taskSectorRows.find(s => s.id === selectedArea)?.label ?? '', [taskSectorRows, selectedArea]);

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
          <MetricCard icon={AlertCircle} title="Vencidas" value={String(sectorMetrics.overdue)} variant="warning" caption={sectorMetrics.overdue > 0 ? 'Fora do prazo' : 'Tudo no prazo'} layout="compact" className={jappayMetricCardClass} />
          <MetricCard icon={Pause} title="Bloqueadas" value={String(sectorMetrics.blocked)} variant="danger" caption={sectorMetrics.blocked > 0 ? 'Com impedimento' : 'Sem bloqueios'} layout="compact" className={jappayMetricCardClass} onActivate={() => setStatusFilter('BLOQUEADA')} />
        </section>
      }
    >
      <SectorBackButton label="visão por setores" onClick={() => setSelectedArea(null)} />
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

export function JapDailyMeetingsPanel() {
  const nav = useNav();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [areaFilter, setAreaFilter] = useState('all');
  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const [viewMode, setViewMode] = useState<'timeline' | 'grid'>('timeline');
  const { data: areas } = useAreas();
  const [newMeeting, setNewMeeting] = useState({ title: '', areaId: '', date: '', time: '', duration: '30min', participantIds: [] as string[] });
  const [allUsers, setAllUsers] = useState<{ id: string; name: string; email: string }[]>([]);
  const [participantSearch, setParticipantSearch] = useState('');

  useEffect(() => { japdailyApi.getUsers().then(setAllUsers).catch(() => {}); }, []);

  const meetingParams = useMemo(() => {
    const p: Record<string, string> = {};
    if (statusFilter !== 'all') p.status = statusFilter.toUpperCase();
    if (areaFilter !== 'all') p.areaId = areaFilter;
    if (search) p.search = search;
    return p;
  }, [statusFilter, areaFilter, search]);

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

  const grouped = useMemo(() => {
    const upcoming = allMeetings.filter(m => m.status === 'AGENDADA' || m.status === 'EM_ANDAMENTO');
    const past = allMeetings.filter(m => m.status === 'CONCLUIDA' || m.status === 'CANCELADA');
    return { upcoming, past };
  }, [allMeetings]);

  async function handleCreateMeeting() {
    if (!newMeeting.title || !newMeeting.areaId || !newMeeting.date || !newMeeting.time) return;
    try {
      await japdailyApi.createMeeting({
        title: newMeeting.title,
        areaId: newMeeting.areaId,
        date: newMeeting.date,
        time: newMeeting.time,
        duration: newMeeting.duration,
        participantIds: newMeeting.participantIds,
      });
      toast.success('Reunião criada com sucesso!');
      setNewMeeting({ title: '', areaId: '', date: '', time: '', duration: '30min', participantIds: [] });
      setShowNewMeeting(false);
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao criar reunião.');
    }
  }

  async function handleStatusChange(id: string, status: string) {
    try {
      await japdailyApi.updateMeeting(id, { status });
      toast.success('Status atualizado!');
      reload();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Erro ao atualizar status.');
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Excluir esta reunião?')) return;
    try {
      await japdailyApi.deleteMeeting(id);
      toast.success('Reunião excluída.');
      reload();
    } catch (err: any) { toast.error('Erro ao excluir.'); }
  }

  function formatDate(d: string) {
    const date = new Date(d);
    const today = new Date();
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    if (date.toDateString() === today.toDateString()) return 'Hoje';
    if (date.toDateString() === tomorrow.toDateString()) return 'Amanhã';
    return date.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short' });
  }

  const filteredSearchUsers = allUsers.filter(u =>
    !newMeeting.participantIds.includes(u.id) &&
    (u.name.toLowerCase().includes(participantSearch.toLowerCase()) || u.email.toLowerCase().includes(participantSearch.toLowerCase()))
  );

  if (loading) return <LoadingView />;

  const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string; border: string }> = {
    AGENDADA: { bg: 'bg-sky-50', text: 'text-sky-700', dot: 'bg-sky-500', border: 'border-sky-300' },
    EM_ANDAMENTO: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', border: 'border-amber-300' },
    CONCLUIDA: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', border: 'border-emerald-300' },
    CANCELADA: { bg: 'bg-zinc-50', text: 'text-zinc-500', dot: 'bg-zinc-400', border: 'border-zinc-300' },
  };
  const STATUS_LABELS: Record<string, string> = { AGENDADA: 'Agendada', EM_ANDAMENTO: 'Em andamento', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada' };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl bg-zinc-900 p-6 text-white shadow-lg">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">JapMeeting</h1>
            <p className="text-zinc-400 text-sm mt-0.5">Gerenciamento de reuniões e atas</p>
          </div>
          <button onClick={() => setShowNewMeeting(v => !v)} className={DesignTokens.button.primary}>
            <Plus className="h-4 w-4" /> Nova Reunião
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-zinc-800 border border-zinc-700/50 px-4 py-3">
            <p className="text-2xl font-extrabold">{stats.total}</p>
            <p className="text-xs text-zinc-400 font-medium">Total de reuniões</p>
          </div>
          <div className="rounded-xl bg-zinc-800 border border-zinc-700/50 px-4 py-3">
            <p className="text-2xl font-extrabold">{stats.agendadas + stats.emAndamento}</p>
            <p className="text-xs text-zinc-400 font-medium">Próximas / Em andamento</p>
          </div>
          <div className="rounded-xl bg-zinc-800 border border-zinc-700/50 px-4 py-3">
            <p className="text-2xl font-extrabold">{stats.atas}</p>
            <p className="text-xs text-zinc-400 font-medium">Atas geradas</p>
          </div>
          <div className="rounded-xl bg-zinc-800 border border-zinc-700/50 px-4 py-3">
            <p className="text-2xl font-extrabold">{stats.participantesUnicos}</p>
            <p className="text-xs text-zinc-400 font-medium">Participantes únicos</p>
          </div>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Activity className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar reunião..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-200 bg-white text-sm outline-none focus:ring-2 focus:ring-zinc-300/70 shadow-sm" />
        </div>
        <div className="flex items-center rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          {[
            { id: 'all', label: 'Todas' },
            { id: 'agendada', label: 'Agendadas' },
            { id: 'em_andamento', label: 'Em andamento' },
            { id: 'concluida', label: 'Concluídas' },
          ].map(f => (
            <button key={f.id} onClick={() => setStatusFilter(f.id)} className={clsx('px-3 py-2 text-xs font-semibold transition-colors', statusFilter === f.id ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-50')}>
              {f.label}
            </button>
          ))}
        </div>
        {areas && (
          <select value={areaFilter} onChange={e => setAreaFilter(e.target.value)} className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-zinc-300/70 shadow-sm">
            <option value="all">Todos os setores</option>
            {areas.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        )}
        <div className="flex items-center rounded-xl border border-zinc-200 bg-white shadow-sm overflow-hidden ml-auto">
          <button onClick={() => setViewMode('timeline')} className={clsx('px-3 py-2 text-xs font-semibold transition-colors', viewMode === 'timeline' ? 'bg-zinc-800 text-white' : 'text-zinc-600 hover:bg-zinc-50')}>
            <Clock className="h-3.5 w-3.5 inline mr-1" />Timeline
          </button>
          <button onClick={() => setViewMode('grid')} className={clsx('px-3 py-2 text-xs font-semibold transition-colors', viewMode === 'grid' ? 'bg-zinc-800 text-white' : 'text-zinc-600 hover:bg-zinc-50')}>
            <LayoutList className="h-3.5 w-3.5 inline mr-1" />Grid
          </button>
        </div>
      </div>

      {/* New Meeting Form */}
      {showNewMeeting && (
        <div className={clsx(DesignTokens.japhub.card.baseBordered, 'p-6')}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-zinc-800">Agendar Nova Reunião</h3>
            <button onClick={() => setShowNewMeeting(false)} className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-400 hover:text-zinc-600"><X className="h-4 w-4" /></button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="text-xs font-bold text-zinc-600 mb-1 block">Título da reunião *</label>
              <input type="text" value={newMeeting.title} onChange={e => setNewMeeting(p => ({ ...p, title: e.target.value }))} placeholder="Ex: Sprint Planning Q2" className={DesignTokens.form.control} />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-600 mb-1 block">Setor *</label>
              <select value={newMeeting.areaId} onChange={e => setNewMeeting(p => ({ ...p, areaId: e.target.value }))} className={DesignTokens.form.control}>
                <option value="">Selecione o setor...</option>
                {(areas ?? []).map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-600 mb-1 block">Data *</label>
              <input type="date" value={newMeeting.date} onChange={e => setNewMeeting(p => ({ ...p, date: e.target.value }))} className={DesignTokens.form.control} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-zinc-600 mb-1 block">Hora *</label>
                <input type="time" value={newMeeting.time} onChange={e => setNewMeeting(p => ({ ...p, time: e.target.value }))} className={DesignTokens.form.control} />
              </div>
              <div>
                <label className="text-xs font-bold text-zinc-600 mb-1 block">Duração</label>
                <select value={newMeeting.duration} onChange={e => setNewMeeting(p => ({ ...p, duration: e.target.value }))} className={DesignTokens.form.control}>
                  {['15min', '30min', '45min', '1h', '1h30', '2h'].map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="text-xs font-bold text-zinc-600 mb-1 block">Participantes</label>
              {newMeeting.participantIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {newMeeting.participantIds.map(pid => {
                    const u = allUsers.find(u => u.id === pid);
                    return (
                      <span key={pid} className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 text-zinc-700 px-2 py-1 text-xs font-medium">
                        {u?.name ?? pid}
                        <button onClick={() => setNewMeeting(p => ({ ...p, participantIds: p.participantIds.filter(i => i !== pid) }))} className="text-zinc-400 hover:text-zinc-600"><X className="h-3 w-3" /></button>
                      </span>
                    );
                  })}
                </div>
              )}
              <input value={participantSearch} onChange={e => setParticipantSearch(e.target.value)} placeholder="Buscar pessoa..." className={DesignTokens.form.control} />
              {participantSearch && (
                <div className="mt-1 max-h-32 overflow-y-auto rounded-xl border border-zinc-200 bg-white shadow-lg">
                  {filteredSearchUsers.slice(0, 8).map(u => (
                    <button key={u.id} onClick={() => { setNewMeeting(p => ({ ...p, participantIds: [...p.participantIds, u.id] })); setParticipantSearch(''); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-zinc-50 transition flex items-center gap-2">
                      <div className="h-5 w-5 rounded-full bg-zinc-200 text-zinc-700 text-[9px] font-bold flex items-center justify-center">{u.name.charAt(0)}</div>
                      {u.name} <span className="text-zinc-400 text-xs">({u.email})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-5">
            <button onClick={() => setShowNewMeeting(false)} className={DesignTokens.button.secondary}>Cancelar</button>
            <button onClick={handleCreateMeeting} disabled={!newMeeting.title || !newMeeting.areaId || !newMeeting.date || !newMeeting.time} className={clsx(DesignTokens.button.primary, (!newMeeting.title || !newMeeting.areaId || !newMeeting.date || !newMeeting.time) && 'opacity-50 cursor-not-allowed')}>
              Agendar Reunião
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      {allMeetings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-zinc-100 flex items-center justify-center mb-4">
            <Mic className="h-8 w-8 text-zinc-400" strokeWidth={1.5} />
          </div>
          <h3 className="text-lg font-bold text-zinc-700 mb-1">Nenhuma reunião encontrada</h3>
          <p className="text-sm text-zinc-500 max-w-sm">Agende uma nova reunião ou ajuste os filtros para visualizar suas reuniões.</p>
          <button onClick={() => setShowNewMeeting(true)} className={clsx(DesignTokens.button.primary, 'mt-4')}>
            <Plus className="h-4 w-4" /> Agendar Reunião
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allMeetings.map(m => {
            const sc = STATUS_COLORS[m.status] ?? STATUS_COLORS.AGENDADA;
            const label = STATUS_LABELS[m.status] ?? m.status;
            return (
              <div key={m.id} onClick={() => setExpanded(expanded === m.id ? null : m.id)} className={clsx('rounded-2xl border-2 bg-white shadow-md hover:shadow-xl transition-all cursor-pointer group overflow-hidden', sc.border)}>
                <div className={clsx('h-1.5', sc.dot.replace('bg-', 'bg-'))} style={{ backgroundColor: sc.dot === 'bg-sky-500' ? '#0ea5e9' : sc.dot === 'bg-amber-500' ? '#f59e0b' : sc.dot === 'bg-emerald-500' ? '#10b981' : '#a1a1aa' }} />
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <h4 className="text-sm font-bold text-zinc-800 group-hover:text-zinc-900 transition-colors line-clamp-2">{m.title}</h4>
                    <span className={clsx('rounded-lg px-2 py-0.5 text-[10px] font-bold shrink-0 whitespace-nowrap', sc.bg, sc.text)}>{label}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-zinc-500 mb-3">
                    <span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5 text-zinc-400" />{formatDate(m.date)}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-zinc-400" />{m.time}</span>
                    <span className="font-medium text-zinc-600">{m.duration}</span>
                  </div>
                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="rounded-lg bg-zinc-100 text-zinc-700 px-2 py-0.5 text-[10px] font-bold">{m.area?.label ?? '—'}</span>
                    {m.ataContent && <span className="rounded-lg bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">Ata</span>}
                    {(m.tasks?.length ?? 0) > 0 && <span className="rounded-lg bg-sky-50 text-sky-700 px-2 py-0.5 text-[10px] font-bold">{m.tasks.length} tarefa(s)</span>}
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex -space-x-2">
                      {(m.participants ?? []).slice(0, 4).map(p => (
                        <div key={p.userId} className="h-6 w-6 rounded-full bg-zinc-200 text-zinc-700 text-[9px] font-bold flex items-center justify-center border-2 border-white" title={p.user.name}>
                          {p.user.name.charAt(0).toUpperCase()}
                        </div>
                      ))}
                      {(m.participants?.length ?? 0) > 4 && (
                        <div className="h-6 w-6 rounded-full bg-zinc-100 text-zinc-500 text-[9px] font-bold flex items-center justify-center border-2 border-white">+{(m.participants?.length ?? 0) - 4}</div>
                      )}
                    </div>
                    <span className="text-[10px] text-zinc-400">por {m.createdBy.name}</span>
                  </div>
                </div>
                {expanded === m.id && (
                  <MeetingDetailExpanded meeting={m} statusColors={STATUS_COLORS} onStatusChange={handleStatusChange} onDelete={handleDelete} />
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Timeline View */
        <div className="space-y-6">
          {grouped.upcoming.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 rounded-xl bg-zinc-900 text-white flex items-center justify-center"><CalendarClock className="h-4 w-4" /></div>
                <h2 className="text-base font-bold text-zinc-800">Próximas & Em andamento</h2>
                <div className="flex-1 h-px bg-zinc-200" />
                <span className="text-xs font-bold text-zinc-600 bg-zinc-100 rounded-lg px-2.5 py-1">{grouped.upcoming.length}</span>
              </div>
              <div className="relative pl-10 space-y-4">
                <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-zinc-300" />
                {grouped.upcoming.map(m => {
                  const sc = STATUS_COLORS[m.status] ?? STATUS_COLORS.AGENDADA;
                  const isExp = expanded === m.id;
                  return (
                    <div key={m.id} className="relative">
                      <div className={clsx('absolute -left-10 top-5 h-3.5 w-3.5 rounded-full border-[3px] border-white shadow', m.status === 'EM_ANDAMENTO' ? 'bg-amber-500 animate-pulse' : 'bg-zinc-800')} />
                      <div className={clsx('rounded-2xl border bg-white shadow-md hover:shadow-lg transition-all overflow-hidden', isExp ? 'ring-2 ring-zinc-300' : 'border-zinc-200')}>
                        <button type="button" onClick={() => setExpanded(isExp ? null : m.id)} className="w-full text-left p-4">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="text-sm font-bold text-zinc-800 truncate">{m.title}</h4>
                                <span className={clsx('rounded-lg px-2 py-0.5 text-[10px] font-bold shrink-0', sc.bg, sc.text)}>{STATUS_LABELS[m.status]}</span>
                              </div>
                              <div className="flex items-center gap-3 text-xs text-zinc-500">
                                <span className="flex items-center gap-1 font-semibold text-zinc-700"><CalendarClock className="h-3 w-3" />{formatDate(m.date)} · {m.time}</span>
                                <span>{m.duration}</span>
                                <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-medium text-zinc-600">{m.area?.label ?? '—'}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <div className="flex -space-x-1.5">
                                {(m.participants ?? []).slice(0, 3).map(p => (
                                  <div key={p.userId} className="h-6 w-6 rounded-full bg-zinc-200 text-zinc-700 text-[9px] font-bold flex items-center justify-center border-2 border-white">{p.user?.name?.charAt(0) ?? '?'}</div>
                                ))}
                                {(m.participants?.length ?? 0) > 3 && <div className="h-6 w-6 rounded-full bg-zinc-100 text-zinc-500 text-[9px] font-bold flex items-center justify-center border-2 border-white">+{(m.participants?.length ?? 0) - 3}</div>}
                              </div>
                              {isExp ? <ChevronUp className="h-4 w-4 text-zinc-400" /> : <ChevronDown className="h-4 w-4 text-zinc-400" />}
                            </div>
                          </div>
                        </button>
                        {isExp && <MeetingDetailExpanded meeting={m} statusColors={STATUS_COLORS} onStatusChange={handleStatusChange} onDelete={handleDelete} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {grouped.past.length > 0 && (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 rounded-xl bg-zinc-700 text-white flex items-center justify-center"><CheckCircle2 className="h-4 w-4" /></div>
                <h2 className="text-base font-bold text-zinc-800">Histórico</h2>
                <div className="flex-1 h-px bg-zinc-200" />
                <span className="text-xs font-bold text-zinc-600 bg-zinc-100 rounded-lg px-2.5 py-1">{grouped.past.length}</span>
              </div>
              <div className="relative pl-10 space-y-3">
                <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-zinc-200" />
                {grouped.past.map(m => {
                  const sc = STATUS_COLORS[m.status] ?? STATUS_COLORS.CONCLUIDA;
                  const isExp = expanded === m.id;
                  return (
                    <div key={m.id} className="relative">
                      <div className={clsx('absolute -left-10 top-5 h-3 w-3 rounded-full border-[3px] border-white shadow', m.status === 'CONCLUIDA' ? 'bg-emerald-500' : 'bg-zinc-400')} />
                      <div className={clsx('rounded-2xl border bg-white shadow-sm hover:shadow-md transition-all overflow-hidden', isExp ? 'ring-2 ring-zinc-300' : 'border-zinc-100')}>
                        <button type="button" onClick={() => setExpanded(isExp ? null : m.id)} className="w-full text-left p-4">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h4 className="text-sm font-semibold text-zinc-700 truncate">{m.title}</h4>
                                <span className={clsx('rounded-lg px-2 py-0.5 text-[10px] font-bold shrink-0', sc.bg, sc.text)}>{STATUS_LABELS[m.status]}</span>
                                {m.ataContent && <span className="rounded-lg bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">Ata</span>}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-zinc-400">
                                <span>{new Date(m.date).toLocaleDateString('pt-BR')} · {m.time}</span>
                                <span>{m.duration}</span>
                                <span className="rounded bg-zinc-50 px-1.5 py-0.5 text-zinc-500">{m.area?.label ?? '—'}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-xs text-zinc-400">{m.participants?.length ?? 0} part.</span>
                              {isExp ? <ChevronUp className="h-4 w-4 text-zinc-300" /> : <ChevronDown className="h-4 w-4 text-zinc-300" />}
                            </div>
                          </div>
                        </button>
                        {isExp && <MeetingDetailExpanded meeting={m} statusColors={STATUS_COLORS} onStatusChange={handleStatusChange} onDelete={handleDelete} />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MeetingDetailExpanded({ meeting: m, statusColors, onStatusChange, onDelete }: {
  meeting: any;
  statusColors: Record<string, { bg: string; text: string; dot: string; border: string }>;
  onStatusChange: (id: string, status: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="border-t border-zinc-100 bg-zinc-50/50 px-5 py-4 space-y-4 animate-fade-in">
      {/* Output Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { label: 'Gravação', done: !!m.recordingUrl, icon: Mic },
          { label: 'Transcrição', done: !!m.transcriptionText, icon: FileText },
          { label: 'Ata', done: !!m.ataContent, icon: ClipboardList },
          { label: 'Tarefas', done: (m.tasks?.length ?? 0) > 0, icon: ListChecks, extra: m.tasks?.length },
        ].map(o => (
          <div key={o.label} className={clsx('rounded-xl border p-3 flex items-center gap-2.5 transition-colors', o.done ? 'border-emerald-200 bg-emerald-50' : 'border-zinc-200 bg-white')}>
            <div className={clsx('h-7 w-7 rounded-lg flex items-center justify-center', o.done ? 'bg-emerald-100' : 'bg-zinc-100')}>
              {o.done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <o.icon className="h-3.5 w-3.5 text-zinc-400" />}
            </div>
            <div>
              <p className={clsx('text-xs font-bold', o.done ? 'text-emerald-700' : 'text-zinc-500')}>{o.label}</p>
              {o.extra && <p className="text-[10px] text-emerald-600 font-medium">{o.extra} gerada(s)</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Participants */}
      <div>
        <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Participantes ({m.participants?.length ?? 0})</p>
        <div className="flex flex-wrap gap-1.5">
          {(m.participants ?? []).map((p: any) => (
            <span key={p.userId} className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-700 shadow-sm">
              <div className="h-4 w-4 rounded-full bg-zinc-200 text-zinc-700 text-[8px] font-bold flex items-center justify-center">{p.user.name.charAt(0)}</div>
              {p.user.name}
            </span>
          ))}
        </div>
      </div>

      {/* Ata preview */}
      {m.ataContent && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider mb-1">Ata da Reunião</p>
          <p className="text-xs text-emerald-800 whitespace-pre-wrap line-clamp-4">{m.ataContent}</p>
        </div>
      )}

      {/* Tasks generated */}
      {m.tasks?.length > 0 && (
        <div>
          <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-2">Tarefas Geradas</p>
          <div className="space-y-1">
            {m.tasks.map((t: any) => (
              <div key={t.taskId} className="flex items-center gap-2 rounded-lg bg-white border border-zinc-100 px-3 py-1.5">
                <CheckCircle2 className="h-3 w-3 text-zinc-400 shrink-0" />
                <span className="text-xs text-zinc-700 truncate">{t.task.title}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-2 border-t border-zinc-200">
        {m.status === 'AGENDADA' && (
          <button onClick={(e) => { e.stopPropagation(); onStatusChange(m.id, 'EM_ANDAMENTO'); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-amber-700 bg-amber-50 rounded-lg hover:bg-amber-100 transition border border-amber-200">
            <Play className="h-3 w-3" /> Iniciar
          </button>
        )}
        {(m.status === 'AGENDADA' || m.status === 'EM_ANDAMENTO') && (
          <button onClick={(e) => { e.stopPropagation(); onStatusChange(m.id, 'CONCLUIDA'); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition border border-emerald-200">
            <CheckCircle2 className="h-3 w-3" /> Concluir
          </button>
        )}
        {m.status === 'AGENDADA' && (
          <button onClick={(e) => { e.stopPropagation(); onStatusChange(m.id, 'CANCELADA'); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-zinc-500 bg-zinc-50 rounded-lg hover:bg-zinc-100 transition border border-zinc-200">
            <XCircle className="h-3 w-3" /> Cancelar
          </button>
        )}
        <div className="flex-1" />
        <button onClick={(e) => { e.stopPropagation(); onDelete(m.id); }} className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-50 rounded-lg transition">
          <Trash2 className="h-3 w-3" /> Excluir
        </button>
      </div>
    </div>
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
                  <div className="flex items-start gap-3"><div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', sCfg.bg)}><Gavel className={clsx('h-4 w-4', sCfg.color)} strokeWidth={1.8} /></div><div className="flex-1 min-w-0"><h4 className={clsx(DesignTokens.typography.label, '!text-japhub-black mb-0.5')}>{delib.title}</h4><p className={DesignTokens.typography.bodySmall}>{new Date(delib.date).toLocaleDateString('pt-BR')} · {delib.responsible?.name ?? '—'}{delib.deadline && ` · Prazo: ${new Date(delib.deadline).toLocaleDateString('pt-BR')}`}</p></div><div className="flex items-center gap-2 shrink-0"><span className={clsx('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium', sCfg.color, sCfg.bg)}><span className={clsx('h-1.5 w-1.5 rounded-full shrink-0', sCfg.dot)} />{sCfg.label}</span>{isExp ? <ChevronUp className="h-4 w-4 text-japhub-gray-medium" /> : <ChevronDown className="h-4 w-4 text-japhub-gray-medium" />}</div></div>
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
      <div className="flex items-center gap-1 mb-4 overflow-x-auto pb-1">
        {tabs.map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap',
                activeTab === tab.id ? 'bg-zinc-900 text-white shadow' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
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
  const [allUsers, setAllUsers] = useState<{ id: string; name: string; email: string }[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { japdailyApi.getUsers().then(setAllUsers).catch(() => {}); }, []);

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
  bio: string;
  workDays: string;
  workHours: string;
  phone: string;
  notifyEmail: boolean;
  notifyPush: boolean;
  theme: 'light' | 'dark' | 'auto';
}

function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { bio: '', workDays: 'Seg–Sex', workHours: '09:00–18:00', phone: '', notifyEmail: true, notifyPush: true, theme: 'light' };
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

  const userName = (myDay as any)?.user?.name ?? 'Usuário';
  const userEmail = (myDay as any)?.user?.email ?? 'email@japhub.com';

  const tabs = [
    { id: 'profile', label: 'Perfil', icon: Users },
    { id: 'work', label: 'Trabalho', icon: Clock },
    { id: 'notifications', label: 'Notificações', icon: Bell },
  ];

  function handleSave() {
    saveProfile(profile);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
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
          <MetricCard icon={Users} title="Nome" value={userName} variant="info" caption={userEmail} layout="compact" className={jappayMetricCardClass} />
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
                <input type="text" value={userName} disabled className={clsx(DesignTokens.japhub.form.control, 'bg-japhub-gray-light/50 cursor-not-allowed')} />
                <p className="text-[10px] text-japhub-gray-medium mt-0.5">Alterado via administrador do sistema.</p>
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">E-mail</label>
                <input type="email" value={userEmail} disabled className={clsx(DesignTokens.japhub.form.control, 'bg-japhub-gray-light/50 cursor-not-allowed')} />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-japhub-gray-medium mb-1 block">Telefone / WhatsApp</label>
                <input type="tel" value={profile.phone} onChange={e => update({ phone: e.target.value })} placeholder="(11) 99999-0000" className={DesignTokens.japhub.form.control} />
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
