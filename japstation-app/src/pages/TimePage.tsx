import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, BarChart3, ChevronRight, X } from 'lucide-react';
import clsx from 'clsx';
import { teamService, type TeamMember, type WorkloadItem, type MemberTaskItem } from '@/services/team.service';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

const TABS = [
  { id: 'visao', label: 'Visão geral', icon: Users },
  { id: 'carga', label: 'Carga de trabalho', icon: BarChart3 },
] as const;

const ESPECIALIDADES = [
  'Todas',
  'Backend',
  'Frontend',
  'UI/UX',
  'DevOps',
  'QA',
  'PM',
  'Data',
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

function roleToEspecialidade(role: string): string {
  if (role === 'GERENTE' || role === 'ADMIN') return 'PM';
  if (role === 'MEMBRO' || role === 'VISUALIZADOR') return 'Membro';
  return role;
}

function hashToColor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h) + name.charCodeAt(i);
  const hue = Math.abs(h % 360);
  const sat = 55;
  const light = 42;
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

function availabilityLabel(activeTasks: number): string {
  if (activeTasks === 0) return 'Disponível';
  if (activeTasks <= 3) return 'Ocupado';
  return 'Sobrecarregado';
}

function availabilityVariant(activeTasks: number): 'success' | 'warning' | 'danger' {
  if (activeTasks === 0) return 'success';
  if (activeTasks <= 3) return 'warning';
  return 'danger';
}

export const TimePage = () => {
  const [searchParams] = useSearchParams();
  const view = searchParams.get('view');
  const [tab, setTab] = useState<'visao' | 'carga'>(view === 'carga' ? 'carga' : 'visao');
  const [especialidadeFilter, setEspecialidadeFilter] = useState<string>('Todas');
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [workload, setWorkload] = useState<WorkloadItem[]>([]);
  const [workloadPeriod, setWorkloadPeriod] = useState<'week' | '2weeks' | 'month'>('week');
  const [loadingVisao, setLoadingVisao] = useState(true);
  const [loadingCarga, setLoadingCarga] = useState(false);
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null);
  const [drawerTasks, setDrawerTasks] = useState<MemberTaskItem[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);

  const getMockMembers = (): TeamMember[] => [
    { id: 'u1', name: 'Administrador JAPHub', email: 'admin@japura.com.br', activeTasks: 5, projectCount: 3, role: 'GERENTE', especialidadePrincipal: 'PM', especialidadesSecundarias: ['Backend'] },
    { id: 'u2', name: 'Maria Silva', email: 'maria@empresa.com', activeTasks: 2, projectCount: 2, role: 'MEMBRO', especialidadePrincipal: 'Frontend', especialidadesSecundarias: ['UI/UX'] },
    { id: 'u3', name: 'João Santos', email: 'joao@empresa.com', activeTasks: 6, projectCount: 2, role: 'MEMBRO', especialidadePrincipal: 'Backend', especialidadesSecundarias: ['DevOps'] },
    { id: 'u4', name: 'Ana Costa', email: 'ana@empresa.com', activeTasks: 4, projectCount: 1, role: 'MEMBRO', especialidadePrincipal: 'QA', especialidadesSecundarias: [] },
    { id: 'u5', name: 'Pedro Lima', email: 'pedro@empresa.com', activeTasks: 8, projectCount: 3, role: 'MEMBRO', especialidadePrincipal: 'Frontend', especialidadesSecundarias: ['UI/UX'] },
  ];

  const getMockWorkload = (): WorkloadItem[] => [
    { userId: 'u1', name: 'Administrador JAPHub', capacidadeHorasSemana: 40, alocadoHoras: 38, disponivelHoras: 2, percentual: 95, status: 'PARCIALMENTE_OCUPADO' },
    { userId: 'u2', name: 'Maria Silva', capacidadeHorasSemana: 40, alocadoHoras: 18, disponivelHoras: 22, percentual: 45, status: 'DISPONIVEL' },
    { userId: 'u3', name: 'João Santos', capacidadeHorasSemana: 40, alocadoHoras: 44, disponivelHoras: 0, percentual: 110, status: 'SOBRECARREGADO' },
    { userId: 'u4', name: 'Ana Costa', capacidadeHorasSemana: 40, alocadoHoras: 32, disponivelHoras: 8, percentual: 80, status: 'PARCIALMENTE_OCUPADO' },
    { userId: 'u5', name: 'Pedro Lima', capacidadeHorasSemana: 40, alocadoHoras: 42, disponivelHoras: 0, percentual: 105, status: 'SOBRECARREGADO' },
  ];

  const loadMembers = useCallback(() => {
    setLoadingVisao(true);
    teamService.listar()
      .then((res) => {
        const data = (res.data as { data?: TeamMember[] })?.data ?? [];
        setMembers(Array.isArray(data) ? data : []);
      })
      .catch(() => setMembers(getMockMembers()))
      .finally(() => setLoadingVisao(false));
  }, []);

  const loadWorkload = useCallback((period: 'week' | '2weeks' | 'month') => {
    setLoadingCarga(true);
    teamService.workload(period)
      .then((res) => {
        const data = (res.data as { data?: WorkloadItem[] })?.data ?? [];
        setWorkload(Array.isArray(data) ? data : []);
      })
      .catch(() => setWorkload(getMockWorkload()))
      .finally(() => setLoadingCarga(false));
  }, []);

  useEffect(() => {
    if (tab === 'visao') loadMembers();
    else loadWorkload(workloadPeriod);
  }, [tab, loadMembers, loadWorkload, workloadPeriod]);

  const filteredMembers = members.filter((m) => {
    if (especialidadeFilter === 'Todas') return true;
    const esp = roleToEspecialidade(m.especialidadePrincipal);
    return esp === especialidadeFilter;
  });

  const getMockMemberTasks = (userId: string): MemberTaskItem[] => {
    const byUser: Record<string, MemberTaskItem[]> = {
      u1: [
        { id: 'mt1', titulo: 'Revisar especificação da API', status: 'EM_ANDAMENTO', prazo: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10), projetoId: 'mock-p3', projeto: { id: 'mock-p3', nome: 'API de Pagamentos' }, milestone: { id: 'm1', nome: 'Backend v1' } },
        { id: 'mt2', titulo: 'Aprovar cronograma', status: 'CONCLUIDA', prazo: null, projetoId: 'mock-p1', projeto: { id: 'mock-p1', nome: 'Portal do Cliente' }, milestone: null },
      ],
      u3: [
        { id: 'mt3', titulo: 'Configurar pipeline CI/CD', status: 'EM_ANDAMENTO', prazo: new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10), projetoId: 'mock-p2', projeto: { id: 'mock-p2', nome: 'App Mobile V2' }, milestone: null },
      ],
    };
    return byUser[userId] ?? [];
  };

  const openDrawer = (userId: string) => {
    setDrawerUserId(userId);
    setDrawerLoading(true);
    teamService.getMemberTasks(userId).then((res) => {
      const data = (res.data as { data?: MemberTaskItem[] })?.data ?? [];
      setDrawerTasks(data);
    }).catch(() => setDrawerTasks(getMockMemberTasks(userId))).finally(() => setDrawerLoading(false));
  };

  const tasksByProject = drawerTasks.reduce<Record<string, MemberTaskItem[]>>((acc, t) => {
    const key = t.projetoId;
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="bg-white rounded-2xl shadow-card-strong border border-zinc-300 p-6 min-h-[320px]">
        <h2 className="text-xl font-bold text-japhub-text mb-1">Time</h2>
        <p className="text-sm text-japhub-section-label mb-6">
          Especialidade principal e secundárias; capacidade semanal em horas. Ocupação: Disponível (até 70%), Parcialmente ocupado (70–100%), Sobrecarregado (&gt;100%).
        </p>

        <div className="flex flex-wrap gap-2 border-b border-zinc-300 pb-4 mb-6">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={(e) => { e.preventDefault(); setTab(t.id); }}
                className={clsx(
                  'inline-flex items-center gap-2 min-w-0 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border shadow-sm',
                  tab === t.id
                    ? 'bg-japhub-text text-white border-zinc-700 shadow-md'
                    : 'bg-zinc-200 text-zinc-800 border-zinc-300 hover:bg-zinc-300'
                )}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 'visao' && (
          <>
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-japhub-text mb-2">Filtrar por especialidade</h3>
              <div className="flex flex-wrap gap-2">
                {ESPECIALIDADES.map((e) => (
                  <button
                    key={e}
                    type="button"
                    onClick={(ev) => { ev.preventDefault(); setEspecialidadeFilter(e); }}
                    className={clsx(
                      'inline-flex items-center justify-center min-w-[3rem] px-3 py-2 rounded-xl text-xs font-medium transition-all border shadow-sm',
                      especialidadeFilter === e
                        ? 'ring-2 ring-japhub-text ring-offset-1 border-zinc-600 bg-japhub-text text-white'
                        : e === 'Todas'
                          ? 'bg-zinc-200 text-zinc-800 border-zinc-300 hover:bg-zinc-300'
                          : (ESPECIALIDADE_COLOR[e] ?? ESPECIALIDADE_COLOR.default) + ' border border-zinc-300'
                    )}
                  >
                    <span>{e}</span>
                  </button>
                ))}
              </div>
            </div>

            {loadingVisao ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="h-44 rounded-xl bg-zinc-200" />
                ))}
              </div>
            ) : filteredMembers.length === 0 ? (
              <div className="py-12 text-center rounded-xl bg-zinc-100 border border-zinc-200">
                <p className="text-zinc-600 font-medium">Nenhum membro encontrado.</p>
                <p className="text-sm text-zinc-500 mt-1">Ajuste o filtro ou tente novamente mais tarde.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMembers.map((m) => {
                  const esp = roleToEspecialidade(m.especialidadePrincipal);
                  const sec = (m.especialidadesSecundarias ?? []).slice(0, 2);
                  const extra = (m.especialidadesSecundarias ?? []).length - 2;
                  const ocupacaoPct = Math.min(100, m.activeTasks * 25);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => openDrawer(m.id)}
                      className="text-left rounded-2xl bg-white shadow-card border border-zinc-300 p-4 hover:shadow-card-hover transition-shadow"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg flex-shrink-0"
                          style={{ backgroundColor: hashToColor(m.name) }}
                        >
                          {m.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-zinc-900 truncate">{m.name}</p>
                          <p className="text-xs text-zinc-500">{m.role}</p>
                          <div className="flex flex-wrap gap-1 mt-2">
                            <span className={clsx('px-2 py-0.5 rounded text-xs font-medium', ESPECIALIDADE_COLOR[esp] ?? ESPECIALIDADE_COLOR.default)}>
                              {esp}
                            </span>
                            {sec.map((s) => (
                              <span key={s} className="px-2 py-0.5 rounded text-xs bg-zinc-100 text-zinc-600">
                                {s}
                              </span>
                            ))}
                            {extra > 0 && <span className="px-2 py-0.5 rounded text-xs bg-zinc-100 text-zinc-500">+{extra}</span>}
                          </div>
                          <div className="mt-3">
                            <ProgressBar
                              value={ocupacaoPct}
                              max={100}
                              showLabel={false}
                              variant={ocupacaoPct >= 75 ? 'danger' : ocupacaoPct >= 50 ? 'warning' : 'default'}
                            />
                          </div>
                          <p className="text-xs text-zinc-500 mt-1">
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
            <div className="flex flex-wrap gap-2 mb-6">
              {(['week', '2weeks', 'month'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={(e) => { e.preventDefault(); setWorkloadPeriod(p); }}
                  className={clsx(
                    'inline-flex items-center justify-center min-w-[4rem] px-4 py-2 rounded-xl text-sm font-medium transition-all border shadow-sm',
                    workloadPeriod === p
                      ? 'bg-japhub-text text-white border-zinc-700 shadow-md'
                      : 'bg-zinc-200 text-zinc-800 border-zinc-300 hover:bg-zinc-300'
                  )}
                >
                  <span>{p === 'week' ? 'Semana atual' : p === '2weeks' ? 'Próximas 2 semanas' : 'Mês'}</span>
                </button>
              ))}
            </div>

            {loadingCarga ? (
              <div className="space-y-3 min-h-[200px]">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-12 rounded-lg bg-zinc-200" />
                ))}
              </div>
            ) : workload.length === 0 ? (
              <div className="py-12 text-center rounded-xl bg-zinc-100 border border-zinc-200">
                <p className="text-zinc-600 font-medium">Nenhum dado de carga para o período.</p>
                <p className="text-sm text-zinc-500 mt-1">Selecione outro período ou tente novamente.</p>
              </div>
            ) : (
              <>
                <div className="space-y-3 mb-8">
                  {workload.map((w) => {
                    const cap = Number(w.capacidadeHorasSemana) || 1;
                    const pct = Math.min(100, (Number(w.alocadoHoras) / cap) * 100);
                    return (
                      <div key={w.userId} className="flex items-center gap-4">
                        <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center text-sm font-medium text-zinc-700 flex-shrink-0">
                          {w.name.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="w-32 text-sm font-medium text-zinc-900 truncate">{w.name}</span>
                        <div className="flex-1 h-6 rounded-full bg-zinc-200 overflow-hidden">
                          <div
                            className={clsx('h-full rounded-full', pct > 100 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-emerald-500')}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                        <span className="text-sm text-zinc-600 whitespace-nowrap">{w.alocadoHoras}h / {w.capacidadeHorasSemana}h</span>
                      </div>
                    );
                  })}
                </div>

                <div className="overflow-x-auto rounded-lg border border-zinc-300 shadow-sm">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-zinc-100 border-b border-zinc-300">
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Membro</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">Capacidade (h/sem)</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">Alocado</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">Disponível</th>
                        <th className="text-right py-3 px-4 font-semibold text-zinc-700">%</th>
                        <th className="text-left py-3 px-4 font-semibold text-zinc-700">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workload.map((w) => (
                        <tr key={w.userId} className="border-b border-zinc-200 hover:bg-zinc-50">
                          <td className="py-3 px-4 font-medium text-zinc-900">{w.name}</td>
                          <td className="py-3 px-4 text-right text-zinc-600">{w.capacidadeHorasSemana}</td>
                          <td className="py-3 px-4 text-right text-zinc-600">{w.alocadoHoras}</td>
                          <td className="py-3 px-4 text-right text-zinc-600">{w.disponivelHoras}</td>
                          <td className="py-3 px-4 text-right text-zinc-600">{w.percentual}%</td>
                          <td className="py-3 px-4">
                            <Badge variant={w.percentual > 100 ? 'danger' : w.percentual >= 70 ? 'warning' : 'success'}>
                              {w.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Drawer lateral: tarefas do membro agrupadas por projeto */}
      {drawerUserId !== null && (
        <>
          <div
            className="fixed inset-0 bg-black/40 z-40"
            aria-hidden
            onClick={() => setDrawerUserId(null)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-xl z-50 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200">
              <h3 className="text-lg font-semibold text-zinc-900">Tarefas abertas</h3>
              <button
                type="button"
                onClick={() => setDrawerUserId(null)}
                className="p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {drawerLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-14 rounded-lg" />
                  ))}
                </div>
              ) : Object.keys(tasksByProject).length === 0 ? (
                <p className="text-sm text-zinc-500">Nenhuma tarefa aberta.</p>
              ) : (
                <div className="space-y-6">
                  {Object.entries(tasksByProject).map(([projetoId, tasks]) => {
                    const proj = tasks[0]?.projeto;
                    const nome = proj?.nome ?? projetoId;
                    return (
                      <div key={projetoId}>
                        <Link
                          to={`/projetos/${projetoId}`}
                          className="text-sm font-semibold text-zinc-900 hover:underline flex items-center gap-1"
                        >
                          {nome}
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                        <ul className="mt-2 space-y-1">
                          {tasks.map((t) => (
                            <li key={t.id}>
                              <Link
                                to={`/projetos/${projetoId}`}
                                className="block px-3 py-2 rounded-lg border border-zinc-100 hover:bg-zinc-50 text-sm text-zinc-700"
                              >
                                {t.titulo}
                                {t.milestone && (
                                  <span className="text-xs text-zinc-500 ml-1">· {t.milestone.nome}</span>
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
          </div>
        </>
      )}
    </div>
  );
};
