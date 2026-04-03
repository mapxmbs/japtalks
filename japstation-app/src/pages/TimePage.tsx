import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, BarChart3, ChevronRight, X, CheckCircle2, FolderKanban, MessageSquare, Calendar, TrendingUp, Clock, Cake, Building2, Smile, AlertTriangle, ArrowUpDown, ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { useAuthGuard } from '@/hooks/useAuthGuard';
import { teamService, type TeamMember, type WorkloadItem, type MemberTaskItem, type MemberProfileStats } from '@/services/team.service';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingView } from '@/components/ui/LoadingView';
import { DesignTokens } from '@/constants/designTokens';
import { PageToolbar } from '@/components/layout/PageToolbar';
import { formatDateBR } from '@/utils/formatDate';

const TABS = [
  { id: 'visao', label: 'Visão geral', icon: Users },
  { id: 'carga', label: 'Carga de trabalho', icon: BarChart3 },
] as const;

const STATUS_SEGMENTS = [
  { key: 'NAO_INICIADA', label: 'Não iniciadas', color: '#94a3b8' },
  { key: 'EM_ANDAMENTO', label: 'Em andamento', color: '#3b82f6' },
  { key: 'EM_REVISAO', label: 'Em revisão', color: '#f59e0b' },
  { key: 'BLOQUEADA', label: 'Bloqueadas', color: '#ef4444' },
  { key: 'CONCLUIDA', label: 'Concluídas', color: '#10b981' },
] as const;

const ESPECIALIDADE_COLOR: Record<string, string> = {
  Backend: 'bg-blue-100 text-blue-800',
  Frontend: 'bg-violet-100 text-violet-800',
  'UI/UX': 'bg-pink-100 text-pink-800',
  DevOps: 'bg-orange-100 text-orange-800',
  QA: 'bg-green-100 text-green-800',
  PM: 'bg-amber-100 text-amber-800',
  Data: 'bg-teal-100 text-teal-800',
  Membro: 'bg-zinc-100 text-zinc-700',
  default: 'bg-zinc-100 text-zinc-700',
};

const JAP_ROLE_LABELS: Record<string, string> = {
  HEAD: 'Head',
  DIRETORA: 'Diretora',
  DESENVOLVEDOR: 'Desenvolvedor',
  ESTAGIARIO: 'Estagiário',
  SUPORTE: 'Suporte',
  VISUALIZADOR: 'Visualizador',
  MEMBRO: 'Membro',
};

function roleToEspecialidade(role: string): string {
  const r = role.toUpperCase();
  if (r === 'HEAD' || r === 'DIRETORA') return 'PM';
  return 'Membro';
}

function roleToCargo(role: string): string {
  const r = role.toUpperCase();
  return JAP_ROLE_LABELS[r] ?? role;
}

function hashToColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h) + name.charCodeAt(i);
  const hue = Math.abs(h % 360);
  return `hsl(${hue}, 55%, 42%)`;
}

function availabilityLabel(activeTasks: number): string {
  if (activeTasks >= 20) return 'Sobrecarregado';
  if (activeTasks >= 15) return 'Parcialmente ocupado';
  return 'Disponível';
}

function availabilityVariant(activeTasks: number): 'success' | 'warning' | 'danger' {
  if (activeTasks >= 20) return 'danger';
  if (activeTasks >= 15) return 'warning';
  return 'success';
}

function calculateTimeAtCompany(startDate: string): string {
  const start = new Date(startDate);
  const now = new Date();
  const diffDays = Math.floor(Math.abs(now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 30) return `${diffDays} ${diffDays === 1 ? 'dia' : 'dias'}`;
  if (diffDays < 365) {
    const m = Math.floor(diffDays / 30);
    return `${m} ${m === 1 ? 'mês' : 'meses'}`;
  }
  const y = Math.floor(diffDays / 365);
  const rm = Math.floor((diffDays % 365) / 30);
  return rm === 0
    ? `${y} ${y === 1 ? 'ano' : 'anos'}`
    : `${y} ${y === 1 ? 'ano' : 'anos'} e ${rm} ${rm === 1 ? 'mês' : 'meses'}`;
}

export const TimePage = () => {
  const { user } = useAuthGuard();
  const [searchParams] = useSearchParams();
  const view = searchParams.get('view');
  const [tab, setTab] = useState<'visao' | 'carga'>(view === 'carga' ? 'carga' : 'visao');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [workload, setWorkload] = useState<WorkloadItem[]>([]);
  const [workloadPeriod, setWorkloadPeriod] = useState<'all' | 'week' | '2weeks' | 'month' | 'currentYear' | '2027' | '2028'>('all');
  const [loadingVisao, setLoadingVisao] = useState(true);
  const [loadingCarga, setLoadingCarga] = useState(false);
  const [modalUserId, setModalUserId] = useState<string | null>(null);
  const [modalMember, setModalMember] = useState<TeamMember | null>(null);
  const [modalTasks, setModalTasks] = useState<MemberTaskItem[]>([]);
  const [modalProfile, setModalProfile] = useState<MemberProfileStats | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [memberStatus, setMemberStatus] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'ativas' | 'concluidas' | 'total'>('ativas');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const canEditStatus = modalUserId && user?.id && modalUserId === user.id;

  const loadMembers = useCallback(() => {
    setLoadingVisao(true);
    teamService.listar()
      .then((res) => {
        const data = (res.data as { data?: TeamMember[] })?.data ?? [];
        setMembers(Array.isArray(data) ? data : []);
      })
      .catch(() => setMembers([]))
      .finally(() => setLoadingVisao(false));
  }, []);

  const loadWorkload = useCallback((period: 'all' | 'week' | '2weeks' | 'month' | 'currentYear' | '2027' | '2028') => {
    setLoadingCarga(true);
    teamService.workload(period)
      .then((res) => {
        const data = (res.data as { data?: WorkloadItem[] })?.data ?? [];
        setWorkload(Array.isArray(data) ? data : []);
      })
      .catch(() => setWorkload([]))
      .finally(() => setLoadingCarga(false));
  }, []);

  useEffect(() => {
    if (tab === 'visao') loadMembers();
    else loadWorkload(workloadPeriod);
  }, [tab, loadMembers, loadWorkload, workloadPeriod]);

  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !m.name.toLowerCase().includes(q) &&
          !(m.email?.toLowerCase().includes(q) ?? false) &&
          !m.especialidadePrincipal.toLowerCase().includes(q) &&
          !(m.especialidadesSecundarias ?? []).some((e) => e.toLowerCase().includes(q))
        ) {
          return false;
        }
      }
      return true;
    });
  }, [members, search]);

  const defaultStatus = { NAO_INICIADA: 0, EM_ANDAMENTO: 0, EM_REVISAO: 0, BLOQUEADA: 0, CONCLUIDA: 0 };

  const workloadSummary = useMemo(() => {
    let totalAtivas = 0, totalConcluidas = 0, totalBloqueadas = 0;
    for (const w of workload) {
      const s = w.tasksByStatus ?? defaultStatus;
      totalAtivas += s.NAO_INICIADA + s.EM_ANDAMENTO + s.EM_REVISAO + s.BLOQUEADA;
      totalConcluidas += s.CONCLUIDA;
      totalBloqueadas += s.BLOQUEADA;
    }
    return { totalMembers: workload.length, totalAtivas, totalConcluidas, totalBloqueadas };
  }, [workload]);

  const sortedWorkload = useMemo(() => {
    return [...workload].sort((a, b) => {
      const sa = a.tasksByStatus ?? defaultStatus;
      const sb = b.tasksByStatus ?? defaultStatus;
      let va: number | string = 0, vb: number | string = 0;
      switch (sortBy) {
        case 'name': va = a.name.toLowerCase(); vb = b.name.toLowerCase(); break;
        case 'ativas': va = sa.NAO_INICIADA + sa.EM_ANDAMENTO + sa.EM_REVISAO + sa.BLOQUEADA; vb = sb.NAO_INICIADA + sb.EM_ANDAMENTO + sb.EM_REVISAO + sb.BLOQUEADA; break;
        case 'concluidas': va = sa.CONCLUIDA; vb = sb.CONCLUIDA; break;
        case 'total': va = a.totalTarefas; vb = b.totalTarefas; break;
      }
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [workload, sortBy, sortDir]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir(col === 'name' ? 'asc' : 'desc'); }
  };

  const SortIcon = ({ col }: { col: typeof sortBy }) => {
    if (sortBy !== col) return <ArrowUpDown className="w-3 h-3 opacity-40" />;
    return sortDir === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />;
  };

  const openModal = (userId: string) => {
    const member = members.find(m => m.id === userId);
    setModalUserId(userId);
    setModalMember(member || null);
    setModalProfile(null);
    setModalLoading(true);

    Promise.allSettled([
      teamService.getMemberTasks(userId),
      teamService.getMemberProfile(userId),
    ]).then(([tasksResult, profileResult]) => {
      if (tasksResult.status === 'fulfilled') {
        const tasks = (tasksResult.value.data as { data?: MemberTaskItem[] })?.data ?? [];
        setModalTasks(Array.isArray(tasks) ? tasks : []);
      } else {
        setModalTasks([]);
      }
      if (profileResult.status === 'fulfilled') {
        const profile = (profileResult.value.data as { data?: MemberProfileStats })?.data ?? null;
        setModalProfile(profile);
      } else {
        setModalProfile(null);
      }
    }).finally(() => setModalLoading(false));
  };

  const tasksByProject = modalTasks.reduce<Record<string, MemberTaskItem[]>>((acc, t) => {
    if (!acc[t.projetoId]) acc[t.projetoId] = [];
    acc[t.projetoId].push(t);
    return acc;
  }, {});

  const filterOptions = TABS.map(t => ({ id: t.id, label: t.label, icon: t.icon }));

  const periodFilterOptions = [
    { id: 'all', label: 'Todas' },
    { id: 'week', label: 'Semana atual' },
    { id: '2weeks', label: 'Próximas 2 semanas' },
    { id: 'month', label: 'Mês' },
    { id: 'currentYear', label: 'Ano vigente' },
    { id: '2027', label: '2027' },
    { id: '2028', label: '2028' },
  ];

  return (
    <div className={DesignTokens.spacing.section}>
      <PageToolbar
        filters={filterOptions}
        activeFilter={tab}
        onFilterChange={(id) => setTab(id as 'visao' | 'carga')}
        searchPlaceholder="Buscar por nome ou especialidade..."
        searchValue={search}
        onSearchChange={setSearch}
        customActions={
          tab === 'carga' ? (
            <div className="flex-shrink-0 flex items-center gap-2">
              {periodFilterOptions.map((p) => {
                const isActive = workloadPeriod === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setWorkloadPeriod(p.id as 'all' | 'week' | '2weeks' | 'month' | 'currentYear' | '2027' | '2028')}
                    className={clsx(
                      DesignTokens.projectTab.pill,
                      isActive ? DesignTokens.projectTab.pillActive : DesignTokens.projectTab.pillInactive
                    )}
                  >
                    <span className="truncate">{p.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null
        }
      />

      <div className={clsx(DesignTokens.card.base, DesignTokens.card.padding, 'min-h-[320px]', DesignTokens.animation.transition)}>
        {tab === 'visao' && (
          <>
            {loadingVisao ? (
              <LoadingView variant="embedded" message="Carregando time…" className="min-h-[320px]" />
            ) : filteredMembers.length === 0 ? (
              <div className={clsx('py-12 text-center', DesignTokens.border.radius, DesignTokens.bg.tertiary)}>
                <p className={clsx(DesignTokens.text.secondary, 'font-medium')}>Nenhum membro encontrado.</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>Ajuste o filtro ou tente novamente mais tarde.</p>
              </div>
            ) : (
              <div className={clsx('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', DesignTokens.spacing.gap)}>
                {filteredMembers.map((m) => {
                  const esp = roleToEspecialidade(m.especialidadePrincipal);
                  const sec = (m.especialidadesSecundarias ?? []).slice(0, 2);
                  const extra = (m.especialidadesSecundarias ?? []).length - 2;
                  const ocupacaoPct = Math.min(100, m.activeTasks * 25);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => openModal(m.id)}
                      className={clsx('text-left', DesignTokens.card.base, DesignTokens.card.paddingSmall, DesignTokens.card.hover)}
                    >
                      <div className="flex items-start gap-3">
                        <Avatar
                          src={m.picture}
                          initials={m.name.slice(0, 2).toUpperCase()}
                          alt={m.name}
                          size="lg"
                          className={m.picture ? '' : 'text-white font-semibold'}
                          style={m.picture ? undefined : { backgroundColor: hashToColor(m.name) }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className={clsx('font-medium', DesignTokens.text.primary, 'truncate')}>{m.apelido || m.name}</p>
                          {m.apelido && <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary, 'truncate')}>{m.name}</p>}
                          <p className={DesignTokens.typography.cardSubtitle}>{roleToCargo(m.role)}</p>
                          <div className="flex flex-wrap gap-1 mt-2">
                            <span className={clsx('px-2 py-0.5 rounded text-xs font-medium', ESPECIALIDADE_COLOR[esp] ?? ESPECIALIDADE_COLOR.default)}>
                              {esp}
                            </span>
                            {sec.map((s) => (
                              <span key={s} className={clsx('px-2 py-0.5 rounded text-xs', DesignTokens.bg.tertiary, DesignTokens.text.secondary)}>
                                {s}
                              </span>
                            ))}
                            {extra > 0 && <span className={clsx('px-2 py-0.5 rounded text-xs', DesignTokens.bg.tertiary, DesignTokens.text.tertiary)}>+{extra}</span>}
                          </div>
                          <div className="mt-3">
                            <ProgressBar
                              value={ocupacaoPct}
                              max={100}
                              showLabel={false}
                              variant={ocupacaoPct >= 75 ? 'danger' : ocupacaoPct >= 50 ? 'warning' : 'default'}
                            />
                          </div>
                          <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>
                            {m.projectCount} projetos ativos · {m.activeTasks} tarefas abertas
                          </p>
                          <Badge variant={availabilityVariant(m.activeTasks)} className="mt-2">
                            {availabilityLabel(m.activeTasks)}
                          </Badge>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'carga' && (
          <>
            {loadingCarga ? (
              <LoadingView variant="embedded" message="Carregando carga de trabalho…" className="min-h-[240px]" />
            ) : workload.length === 0 ? (
              <div className={clsx('py-12 text-center', DesignTokens.border.radius, DesignTokens.bg.tertiary)}>
                <p className={clsx(DesignTokens.text.secondary, 'font-medium')}>Nenhum dado de carga para o período.</p>
                <p className={clsx(DesignTokens.typography.bodySmall, 'mt-1')}>Selecione outro período ou tente novamente.</p>
              </div>
            ) : (
              <>
                {/* KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                  <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, 'p-4')}>
                    <div className="flex items-center gap-2 mb-1">
                      <Users className={clsx('w-4 h-4', DesignTokens.text.secondary)} />
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>Membros</span>
                    </div>
                    <p className="text-2xl font-semibold tabular-nums">{workloadSummary.totalMembers}</p>
                  </div>
                  <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, 'p-4')}>
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-blue-500" />
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>Tarefas ativas</span>
                    </div>
                    <p className="text-2xl font-semibold tabular-nums">{workloadSummary.totalAtivas}</p>
                  </div>
                  <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, 'p-4')}>
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>Concluídas</span>
                    </div>
                    <p className="text-2xl font-semibold tabular-nums">{workloadSummary.totalConcluidas}</p>
                  </div>
                  <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, 'p-4')}>
                    <div className="flex items-center gap-2 mb-1">
                      <AlertTriangle className={clsx('w-4 h-4', workloadSummary.totalBloqueadas > 0 ? 'text-red-500' : DesignTokens.text.secondary)} />
                      <span className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.secondary)}>Bloqueadas</span>
                    </div>
                    <p className={clsx('text-2xl font-semibold tabular-nums', workloadSummary.totalBloqueadas > 0 && 'text-red-500')}>{workloadSummary.totalBloqueadas}</p>
                  </div>
                </div>

                {/* Legenda compacta */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-4">
                  {STATUS_SEGMENTS.map((seg) => (
                    <div key={seg.key} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm flex-shrink-0" style={{ backgroundColor: seg.color }} />
                      <span className={clsx('text-xs', DesignTokens.text.tertiary)}>{seg.label}</span>
                    </div>
                  ))}
                </div>

                {/* Tabela unificada com barra inline */}
                <div className={clsx('overflow-x-auto', DesignTokens.border.radiusSmall, 'border border-zinc-200/60 bg-white')}>
                  <table className={clsx('w-full', DesignTokens.typography.bodySmall)}>
                    <thead>
                      <tr className="border-b border-zinc-100">
                        <th
                          className={clsx('text-left py-3 px-4 font-semibold cursor-pointer select-none hover:bg-zinc-50', DesignTokens.text.secondary)}
                          onClick={() => toggleSort('name')}
                        >
                          <span className="inline-flex items-center gap-1">Membro <SortIcon col="name" /></span>
                        </th>
                        <th className={clsx('text-left py-3 px-4 font-semibold', DesignTokens.text.secondary, 'min-w-[200px]')}>
                          Distribuição
                        </th>
                        <th
                          className={clsx('text-right py-3 px-4 font-semibold cursor-pointer select-none hover:bg-zinc-50', DesignTokens.text.secondary)}
                          onClick={() => toggleSort('ativas')}
                        >
                          <span className="inline-flex items-center justify-end gap-1">Ativas <SortIcon col="ativas" /></span>
                        </th>
                        <th
                          className={clsx('text-right py-3 px-4 font-semibold cursor-pointer select-none hover:bg-zinc-50', DesignTokens.text.secondary)}
                          onClick={() => toggleSort('concluidas')}
                        >
                          <span className="inline-flex items-center justify-end gap-1">Concluídas <SortIcon col="concluidas" /></span>
                        </th>
                        <th
                          className={clsx('text-right py-3 px-4 font-semibold cursor-pointer select-none hover:bg-zinc-50', DesignTokens.text.secondary)}
                          onClick={() => toggleSort('total')}
                        >
                          <span className="inline-flex items-center justify-end gap-1">Total <SortIcon col="total" /></span>
                        </th>
                        <th className={clsx('text-center py-3 px-4 font-semibold', DesignTokens.text.secondary)}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedWorkload.map((w) => {
                        const s = w.tasksByStatus ?? defaultStatus;
                        const active = s.NAO_INICIADA + s.EM_ANDAMENTO + s.EM_REVISAO + s.BLOQUEADA;
                        const total = w.totalTarefas || 1;
                        const tooltipParts = STATUS_SEGMENTS
                          .map((seg) => `${seg.label}: ${s[seg.key as keyof typeof s] ?? 0}`)
                          .join('\n');
                        return (
                          <tr key={w.userId} className="border-b border-zinc-50 last:border-0 hover:bg-zinc-50/60 transition-colors">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <Avatar
                                  src={w.picture}
                                  initials={w.name.slice(0, 2).toUpperCase()}
                                  alt={w.name}
                                  size="sm"
                                  className={w.picture ? '' : 'text-white'}
                                  style={w.picture ? undefined : { backgroundColor: hashToColor(w.name) }}
                                />
                                <span className={clsx('font-medium truncate max-w-[140px]', DesignTokens.text.primary)}>{w.name}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="h-3 rounded-full bg-zinc-100 overflow-hidden flex" title={tooltipParts}>
                                {STATUS_SEGMENTS.map((seg) => {
                                  const count = s[seg.key as keyof typeof s] ?? 0;
                                  if (count === 0) return null;
                                  const pct = (count / total) * 100;
                                  return (
                                    <div
                                      key={seg.key}
                                      className="h-full first:rounded-l last:rounded-r"
                                      style={{ width: `${pct}%`, backgroundColor: seg.color, minWidth: 3 }}
                                    />
                                  );
                                })}
                              </div>
                            </td>
                            <td className={clsx('py-3 px-4 text-right tabular-nums', active >= 15 ? 'font-semibold text-amber-600' : DesignTokens.text.secondary)}>
                              {active}
                            </td>
                            <td className={clsx('py-3 px-4 text-right tabular-nums', DesignTokens.text.secondary)}>{s.CONCLUIDA}</td>
                            <td className={clsx('py-3 px-4 text-right tabular-nums font-medium', DesignTokens.text.primary)}>{w.totalTarefas}</td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant={active >= 20 ? 'danger' : active >= 15 ? 'warning' : 'success'}>
                                {active >= 20 ? 'Sobrecarregado' : active >= 15 ? 'Parc. ocupado' : 'Disponível'}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Modal de perfil do membro */}
      {modalUserId !== null && modalMember && (
        <div className={DesignTokens.modal.overlay} onClick={() => setModalUserId(null)}>
          <div
            className={clsx(DesignTokens.modal.container, 'max-w-3xl')}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className={clsx('flex items-center justify-between', DesignTokens.modal.header)}>
              <div className="flex items-center gap-3">
                <Avatar
                  src={modalMember.picture}
                  initials={modalMember.name.slice(0, 2).toUpperCase()}
                  alt={modalMember.name}
                  size="md"
                  className={modalMember.picture ? '' : 'text-white font-semibold'}
                  style={modalMember.picture ? undefined : { backgroundColor: hashToColor(modalMember.name) }}
                />
                <div>
                  <h2 className={DesignTokens.typography.sectionTitle}>{modalMember.apelido || modalMember.name}</h2>
                  {modalMember.apelido && <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>{modalMember.name}</p>}
                  <p className={DesignTokens.typography.cardSubtitle}>{modalMember.email}</p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <Badge variant="default" className="text-[10px] px-1.5 py-0.5">{roleToCargo(modalMember.role)}</Badge>
                    <span className={clsx('px-1.5 py-0.5 rounded text-[10px] font-medium', ESPECIALIDADE_COLOR[roleToEspecialidade(modalMember.especialidadePrincipal)] ?? ESPECIALIDADE_COLOR.default)}>
                      {roleToEspecialidade(modalMember.especialidadePrincipal)}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalUserId(null)}
                className={DesignTokens.button.icon}
                aria-label="Fechar"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* Conteúdo */}
            <div className={clsx('flex-1 overflow-y-auto', DesignTokens.card.paddingSmall)}>
              {modalLoading ? (
                <LoadingView variant="embedded" message="Carregando perfil…" className="min-h-[200px] py-6" />
              ) : (
                <>
                  {/* Informações pessoais */}
                  <div className="mb-4 space-y-3">
                    <div className={clsx('flex items-center gap-4', DesignTokens.typography.bodySmall)}>
                      {modalProfile?.dataAniversario && (
                        <div className="flex items-center gap-1.5">
                          <Cake className="w-3.5 h-3.5" />
                          <span>
                            Aniversário: {formatDateBR(modalProfile.dataAniversario, { day: '2-digit', month: '2-digit' })}
                          </span>
                        </div>
                      )}
                      {modalProfile?.dataInicioEmpresa && (
                        <div className="flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5" />
                          <span>Tempo de empresa: {calculateTimeAtCompany(modalProfile.dataInicioEmpresa)}</span>
                        </div>
                      )}
                    </div>

                    {/* Status */}
                    <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                      <div className="flex items-start gap-2">
                        <Smile className={clsx('w-4 h-4', DesignTokens.text.success, 'mt-0.5 flex-shrink-0')} />
                        <div className="flex-1 min-w-0">
                          <label className={clsx(DesignTokens.typography.sectionSubtitle, 'mb-1 block')}>Status</label>
                          {canEditStatus ? (
                            <textarea
                              value={memberStatus[modalUserId] ?? (modalProfile?.statusMessage || '')}
                              onChange={(e) => setMemberStatus({ ...memberStatus, [modalUserId]: e.target.value })}
                              placeholder="Como você está se sentindo?"
                              className={clsx('w-full', DesignTokens.typography.bodySmall, DesignTokens.text.primary, 'bg-transparent border-0 p-0 resize-none focus:outline-none focus:ring-0')}
                              rows={2}
                            />
                          ) : (
                            <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.primary)}>
                              {modalProfile?.statusMessage || 'Sem status definido'}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Métricas */}
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <CheckCircle2 className={clsx('w-3.5 h-3.5', DesignTokens.text.success)} />
                        <span className={DesignTokens.typography.sectionSubtitle}>Tarefas Concluídas</span>
                      </div>
                      <p className={DesignTokens.typography.value}>{modalProfile?.tarefasConcluidas ?? '—'}</p>
                    </div>
                    <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Clock className={clsx('w-3.5 h-3.5', DesignTokens.text.warning)} />
                        <span className={DesignTokens.typography.sectionSubtitle}>Tarefas Abertas</span>
                      </div>
                      <p className={DesignTokens.typography.value}>{modalTasks.length}</p>
                    </div>
                    <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <MessageSquare className={clsx('w-3.5 h-3.5', DesignTokens.text.secondary)} />
                        <span className={DesignTokens.typography.sectionSubtitle}>Notas Feitas</span>
                      </div>
                      <p className={DesignTokens.typography.value}>{modalProfile?.notasFeitas ?? '—'}</p>
                    </div>
                  </div>

                  {/* Projetos */}
                  {(modalProfile?.projetos ?? []).length > 0 && (
                    <div className="mb-4">
                      <h3 className={clsx(DesignTokens.typography.cardTitle, 'mb-2 flex items-center gap-1.5')}>
                        <FolderKanban className="w-5 h-5" />
                        Projetos ({modalProfile!.projetos.length})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {modalProfile!.projetos.map((proj) => (
                          <Link
                            key={proj.id}
                            to={`/projetos/${proj.id}`}
                            className={clsx('block p-2.5', DesignTokens.border.radiusSmall, 'border-0 bg-zinc-50/60 shadow-sm', DesignTokens.animation.transition, 'hover:bg-zinc-100/80 hover:shadow-md')}
                          >
                            <div className="flex items-center justify-between">
                              <span className={clsx(DesignTokens.typography.body, 'font-medium')}>{proj.nome}</span>
                              <Badge variant={proj.status === 'EM_ANDAMENTO' ? 'warning' : 'default'} className="text-[10px] px-1.5 py-0.5">
                                {proj.status}
                              </Badge>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tarefas abertas */}
                  <div className="mb-4">
                    <h3 className={clsx(DesignTokens.typography.cardTitle, 'mb-2 flex items-center gap-1.5')}>
                      <CheckCircle2 className="w-5 h-5" />
                      Tarefas Abertas ({modalTasks.length})
                    </h3>
                    {Object.keys(tasksByProject).length === 0 ? (
                      <p className={clsx(DesignTokens.typography.bodySmall, DesignTokens.text.tertiary)}>Nenhuma tarefa aberta.</p>
                    ) : (
                      <div className="space-y-2">
                        {Object.entries(tasksByProject).map(([projetoId, tasks]) => {
                          const nome = tasks[0]?.projeto?.nome ?? projetoId;
                          return (
                            <div key={projetoId} className={clsx(DesignTokens.border.radiusSmall, 'p-2.5')}>
                              <Link
                                to={`/projetos/${projetoId}`}
                                className={clsx(DesignTokens.typography.bodySmall, 'font-semibold hover:underline flex items-center gap-1 mb-2')}
                              >
                                {nome}
                                <ChevronRight className="w-3 h-3" />
                              </Link>
                              <ul className="space-y-1.5">
                                {tasks.map((t) => (
                                  <li key={t.id}>
                                    <Link
                                      to={`/projetos/${projetoId}`}
                                      className={clsx('block px-2 py-1.5 rounded border-0 bg-zinc-50/80 hover:bg-zinc-100/80', DesignTokens.typography.bodySmall)}
                                    >
                                      {t.titulo}
                                      {t.milestone && <span className={clsx('text-[10px]', DesignTokens.text.tertiary, 'ml-1')}>· {t.milestone.nome}</span>}
                                      {t.prazo && (
                                        <span className={clsx('text-[10px]', DesignTokens.text.tertiary, 'ml-1')}>
                                          · Prazo: {formatDateBR(t.prazo)}
                                        </span>
                                      )}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Stats adicionais */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <TrendingUp className={clsx('w-3.5 h-3.5', DesignTokens.text.secondary)} />
                        <span className={DesignTokens.typography.sectionSubtitle}>Tarefas Atrasadas</span>
                      </div>
                      <p className={DesignTokens.typography.value}>{modalProfile?.tarefasAtrasadas ?? '—'}</p>
                    </div>
                    <div className={clsx(DesignTokens.bg.secondary, DesignTokens.border.radiusSmall, DesignTokens.card.paddingSmall)}>
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Calendar className={clsx('w-3.5 h-3.5', DesignTokens.text.secondary)} />
                        <span className={DesignTokens.typography.sectionSubtitle}>Projetos Ativos</span>
                      </div>
                      <p className={DesignTokens.typography.value}>{modalMember.projectCount}</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
